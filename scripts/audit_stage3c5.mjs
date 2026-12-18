import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const ARTIFACT_DIR = "C:/Users/anupb/.gemini/antigravity/brain/f7919504-72a6-472e-a0ba-4ce401eec55a";
const BASE_URL = "http://127.0.0.1:3000";

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function ensureChrome() {
  const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
  const userDataDir = "C:\\Users\\anupb\\AppData\\Local\\Temp\\chrome_stage3c5_" + Date.now();

  const chromeProc = spawn(
    chromePath,
    [
      "--headless=new",
      "--remote-debugging-port=9222",
      `--user-data-dir=${userDataDir}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--use-gl=angle",
      "--use-angle=d3d11",
      "--enable-webgl",
      "--window-size=1440,900",
      "about:blank",
    ],
    { detached: false, stdio: "ignore" }
  );

  for (let i = 0; i < 40; i++) {
    await sleep(400);
    try {
      const versionResp = await fetch("http://127.0.0.1:9222/json/version");
      if (versionResp.ok) return chromeProc;
    } catch {}
  }

  chromeProc.kill();
  throw new Error("Failed to connect to Chrome CDP on port 9222");
}

class CDPClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.id = 1;
    this.callbacks = new Map();
    this.eventListeners = [];
  }

  async connect() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.wsUrl);
      this.ws.onopen = () => resolve();
      this.ws.onerror = (err) => reject(err);
      this.ws.onmessage = (event) => {
        const msg = JSON.parse(event.data.toString());
        if (msg.id && this.callbacks.has(msg.id)) {
          const { resolve, reject } = this.callbacks.get(msg.id);
          this.callbacks.delete(msg.id);
          if (msg.error) reject(new Error(msg.error.message));
          else resolve(msg.result);
        } else if (msg.method) {
          for (const listener of this.eventListeners) {
            listener(msg.method, msg.params);
          }
        }
      };
    });
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = this.id++;
      this.callbacks.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    if (this.ws) this.ws.close();
  }
}

async function evalPage(cdp, expression) {
  const res = await cdp.send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (res.exceptionDetails) {
    throw new Error(res.exceptionDetails.text || res.exceptionDetails.exception?.description || "Runtime exception");
  }
  return res.result.value;
}

async function captureScreenshot(cdp, filename) {
  const { data } = await cdp.send("Page.captureScreenshot", { format: "png" });
  const outputPath = path.join(ARTIFACT_DIR, filename);
  fs.writeFileSync(outputPath, Buffer.from(data, "base64"));
  console.log(`  📸 Screenshot saved: ${filename}`);
  return outputPath;
}

async function auditProject(cdp, projectId, titleExpected) {
  console.log(`\n======================================================`);
  console.log(`  AUDITING: ${projectId}`);
  console.log(`======================================================`);

  await cdp.send("Page.navigate", { url: `${BASE_URL}/workshop-3d?project=${projectId}` });

  // Wait for loading & hydration
  for (let i = 0; i < 30; i++) {
    await sleep(400);
    try {
      const count = await evalPage(cdp, "window.__buildbench_scene_objects?.length ?? 0");
      if (count >= 5) break;
    } catch {}
  }

  await sleep(1500);

  const screenshotFile = `stage3c5_${projectId.replace(/-/g, "_")}.png`;
  await captureScreenshot(cdp, screenshotFile);

  const auditData = await evalPage(cdp, `
    (() => {
      const objs = window.__buildbench_scene_objects || [];
      const wires = window.__buildbench_jumper_wires || [];
      const hg = window.__buildbench_pin_hitbox_group;

      // Extract HUD elements from DOM
      const hudContainer = document.querySelector('.bg-white\\\\/95.backdrop-blur');
      const hudText = hudContainer ? hudContainer.innerText : "";

      // Extract top bar status
      const topBarText = document.body.innerText.slice(0, 500);

      // Dedicated vs generic breakout components
      const components = objs.map(o => ({
        id: o.id,
        name: o.name,
        type: o.type,
        isGenericBreakout: !!o.genericBreakout?.isGenericBreakout,
        position: o.position,
        pinsCount: o.pins?.length ?? 0
      }));

      // Wires inspection
      const wireList = wires.map(w => ({
        id: w.id,
        from: w.fromComponentId + ":" + w.fromPinId,
        to: w.toComponentId + ":" + w.toPinId,
        color: w.color,
        fromPos: w.fromPos,
        toPos: w.toPos,
        sag: w.sagHeight
      }));

      // Check for zero-length wires or overlapping endpoints
      const overlappingWires = wireList.filter(w => 
        w.fromPos[0] === w.toPos[0] && w.fromPos[1] === w.toPos[1] && w.fromPos[2] === w.toPos[2]
      );

      return {
        componentCount: objs.length,
        wireCount: wires.length,
        hitboxCount: hg?.children.length ?? 0,
        components,
        wireList,
        overlappingWiresCount: overlappingWires.length,
        hudText,
        hasErcVerified: topBarText.includes("ERC Verified") || topBarText.includes("Simulation Ready")
      };
    })()
  `);

  console.log(`  Component Count: ${auditData.componentCount}`);
  console.log(`  Wire Count: ${auditData.wireCount}`);
  console.log(`  Hitboxes: ${auditData.hitboxCount}`);
  console.log(`  HUD Text Captured: ${auditData.hudText.replace(/\\n/g, " | ")}`);

  return { projectId, ...auditData, screenshotFile };
}

async function main() {
  const spawnedProc = await ensureChrome();

  const newTargetResp = await fetch("http://127.0.0.1:9222/json/new?about:blank", { method: "PUT" });
  const targetData = await newTargetResp.json();
  const cdp = new CDPClient(targetData.webSocketDebuggerUrl);
  await cdp.connect();

  const consoleErrors = [];

  try {
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("DOM.enable");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });

    cdp.eventListeners.push((method, params) => {
      if (method === "Runtime.consoleAPICalled" && params.type === "error") {
        const text = params.args.map(a => a.value || a.description || "").join(" ");
        consoleErrors.push(text);
      }
    });

    const results = [];
    results.push(await auditProject(cdp, "water-level-controller", "Automatic Water Level Controller"));
    results.push(await auditProject(cdp, "smart-irrigation", "Smart Irrigation System"));
    results.push(await auditProject(cdp, "line-follower", "Line Following Robot"));

    fs.writeFileSync(
      path.join(ARTIFACT_DIR, "stage3c5_audit_raw.json"),
      JSON.stringify({ results, consoleErrors }, null, 2)
    );

    console.log("\n======================================================");
    console.log("  STAGE 3C.5 LIVE AUDIT COMPLETE — RAW DATA PERSISTED ");
    console.log("======================================================");

  } finally {
    cdp.close();
    if (spawnedProc) spawnedProc.kill();
  }
}

main().catch(err => {
  console.error("AUDIT FAILED:", err);
  process.exit(1);
});
