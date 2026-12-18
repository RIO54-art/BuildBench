import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const ARTIFACT_DIR = "C:/Users/anupb/.gemini/antigravity/brain/f7919504-72a6-472e-a0ba-4ce401eec55a";

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function ensureChrome() {
  const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
  const userDataDir = "C:\\Users\\anupb\\AppData\\Local\\Temp\\chrome_stage3b2_" + Date.now();

  console.log("Spawning headless Chrome on port 9222...");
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

  let ready = false;
  let wsUrl = "";
  for (let i = 0; i < 25; i++) {
    await sleep(500);
    try {
      const versionResp = await fetch("http://127.0.0.1:9222/json/version");
      if (versionResp.ok) {
        const versionData = await versionResp.json();
        wsUrl = versionData.webSocketDebuggerUrl;
        ready = true;
        break;
      }
    } catch {}
  }

  if (!ready) {
    throw new Error("Failed to connect to Chrome CDP on port 9222");
  }

  console.log("Headless Chrome connected successfully.");
  return { wsUrl, spawnedProc: chromeProc };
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
          if (msg.error) {
            reject(new Error(msg.error.message));
          } else {
            resolve(msg.result);
          }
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

  onEvent(cb) {
    this.eventListeners.push(cb);
  }

  close() {
    if (this.ws) this.ws.close();
  }
}

async function captureTab(cdp, url, screenshotName, testFn) {
  console.log(`Navigating to ${url}...`);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });

  await cdp.send("Page.navigate", { url });
  await sleep(2500);

  if (testFn) {
    await testFn(cdp);
  }

  console.log(`Capturing screenshot ${screenshotName}...`);
  const { data } = await cdp.send("Page.captureScreenshot", {
    format: "png",
  });

  const outputPath = path.join(ARTIFACT_DIR, screenshotName);
  fs.writeFileSync(outputPath, Buffer.from(data, "base64"));
  console.log(`Saved screenshot to ${outputPath}`);
}

async function main() {
  const { wsUrl: browserWsUrl, spawnedProc } = await ensureChrome();
  
  // Create a new target tab to get a page WebSocket URL
  const newTargetResp = await fetch("http://127.0.0.1:9222/json/new?about:blank", { method: "PUT" });
  const targetData = await newTargetResp.json();
  const pageWsUrl = targetData.webSocketDebuggerUrl;

  const cdp = new CDPClient(pageWsUrl);
  await cdp.connect();

  try {
    // 1. Water Level Controller
    await captureTab(
      cdp,
      "http://localhost:3000/circuit-studio?project=water-level-controller",
      "stage3b2_circuit_water_level.png",
      async (client) => {
        const evalRes = await client.send("Runtime.evaluate", {
          expression: `(() => {
            const heading = document.querySelector('h1')?.innerText || '';
            const svg = document.querySelector('svg');
            const comps = Array.from(document.querySelectorAll('svg g[transform^="translate"]')).map(el => {
              const text = el.querySelector('text')?.textContent || '';
              return text;
            });
            return { heading, compCount: comps.length, sampleText: comps.slice(0, 5) };
          })()`,
          returnByValue: true,
        });
        console.log("  Water Level Controller state:", JSON.stringify(evalRes.result.value));
      }
    );

    // 2. Smart Irrigation
    await captureTab(
      cdp,
      "http://localhost:3000/circuit-studio?project=smart-irrigation",
      "stage3b2_circuit_smart_irrigation.png",
      async (client) => {
        const evalRes = await client.send("Runtime.evaluate", {
          expression: `(() => {
            const heading = document.querySelector('h1')?.innerText || '';
            const compCount = document.querySelectorAll('svg g[transform^="translate"]').length;
            return { heading, compCount };
          })()`,
          returnByValue: true,
        });
        console.log("  Smart Irrigation state:", JSON.stringify(evalRes.result.value));
      }
    );

    // 3. Line Follower
    await captureTab(
      cdp,
      "http://localhost:3000/circuit-studio?project=line-follower",
      "stage3b2_circuit_line_follower.png",
      async (client) => {
        const evalRes = await client.send("Runtime.evaluate", {
          expression: `(() => {
            const heading = document.querySelector('h1')?.innerText || '';
            const compCount = document.querySelectorAll('svg g[transform^="translate"]').length;
            return { heading, compCount };
          })()`,
          returnByValue: true,
        });
        console.log("  Line Follower state:", JSON.stringify(evalRes.result.value));
      }
    );

    // 4. Default Starter Circuit
    await captureTab(
      cdp,
      "http://localhost:3000/circuit-studio",
      "stage3b2_circuit_starter.png",
      async (client) => {
        const evalRes = await client.send("Runtime.evaluate", {
          expression: `(() => {
            const heading = document.querySelector('h1')?.innerText || '';
            const compCount = document.querySelectorAll('svg g[transform^="translate"]').length;
            return { heading, compCount };
          })()`,
          returnByValue: true,
        });
        console.log("  Default Starter state:", JSON.stringify(evalRes.result.value));
      }
    );

    // 5. Invalid Project Fallback
    await captureTab(
      cdp,
      "http://localhost:3000/circuit-studio?project=non-existent-xyz-999",
      "stage3b2_circuit_fallback.png",
      async (client) => {
        const evalRes = await client.send("Runtime.evaluate", {
          expression: `(() => {
            const heading = document.querySelector('h1')?.innerText || '';
            const compCount = document.querySelectorAll('svg g[transform^="translate"]').length;
            return { heading, compCount };
          })()`,
          returnByValue: true,
        });
        console.log("  Invalid Project Fallback state:", JSON.stringify(evalRes.result.value));
      }
    );

    // 6. Persistence & State Isolation Test
    console.log("\nTesting persistence restoration...");
    await captureTab(
      cdp,
      "http://localhost:3000/circuit-studio?project=smart-irrigation",
      "stage3b2_circuit_restored.png",
      async (client) => {
        // Save modified coordinates to localStorage
        await client.send("Runtime.evaluate", {
          expression: `(() => {
            const existing = localStorage.getItem("bb_circuit_studio_smart-irrigation");
            const project = {
              id: "smart-irrigation",
              name: "Custom Moved Irrigation Schematic",
              updatedAt: new Date().toISOString(),
              components: [
                {
                  instanceId: "u1_esp32",
                  name: "ESP32 DevKit V1 (30-pin)",
                  designator: "U1",
                  category: "Microcontrollers",
                  valueOrModel: "ESP-WROOM-32 (3.3V Logic)",
                  x: 450,
                  y: 220,
                  width: 200,
                  height: 150,
                  pins: [{ id: "vin", name: "VIN", type: "power", x: 15, y: 35 }]
                }
              ],
              wires: [],
              pan: { x: 120, y: 90 },
              zoom: 1.1
            };
            localStorage.setItem("bb_circuit_studio_smart-irrigation", JSON.stringify(project));
          })()`,
        });

        // Reload page to trigger precedence rule 1 (saved state restoration)
        await client.send("Page.reload");
        await sleep(1500);

        const restoredData = await client.send("Runtime.evaluate", {
          expression: `(() => {
            const heading = document.querySelector('h1')?.innerText || '';
            const compCount = document.querySelectorAll('svg g[transform^="translate"]').length;
            // Clean up test key
            localStorage.removeItem("bb_circuit_studio_smart-irrigation");
            return { heading, compCount };
          })()`,
          returnByValue: true,
        });
        console.log("  Restored custom project state:", JSON.stringify(restoredData.result.value));
      }
    );

    console.log("\nAll browser verification tests and screenshots completed successfully!");
  } finally {
    cdp.close();
    try {
      spawn("taskkill", ["/pid", spawnedProc.pid, "/f", "/t"]);
    } catch {}
  }
}

main().catch((err) => {
  console.error("Verification failed:", err);
  process.exit(1);
});
