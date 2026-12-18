import { spawn } from "child_process";
import fs from "fs";

async function main() {
  console.log("Starting Chrome with remote debugging on port 9222...");
  const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
  const userDataDir = "C:\\Users\\anupb\\AppData\\Local\\Temp\\chrome_bench_" + Date.now();

  const chromeProc = spawn(chromePath, [
    "--headless=new",
    "--remote-debugging-port=9222",
    `--user-data-dir=${userDataDir}`,
    "--no-first-run",
    "--disable-gpu",
    "--window-size=1920,1080",
    "about:blank",
  ], {
    detached: false,
    stdio: "ignore",
  });

  // Wait for 9222
  let ready = false;
  for (let i = 0; i < 20; i++) {
    try {
      const res = await fetch("http://127.0.0.1:9222/json/version");
      if (res.ok) {
        ready = true;
        break;
      }
    } catch (e) {
      // wait
    }
    await new Promise((r) => setTimeout(r, 500));
  }

  if (!ready) {
    console.error("Chrome failed to open remote debugging port 9222 within 10s.");
    chromeProc.kill();
    process.exit(1);
  }

  console.log("Chrome remote debugging connected. Navigating to http://localhost:3000/workshop-3d ...");

  const targetRes = await fetch("http://127.0.0.1:9222/json/new?http://localhost:3000/workshop-3d", { method: "PUT" });
  const target = await targetRes.json();

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  let idCounter = 1;
  const pending = new Map();

  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = idCounter++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(msg.error);
      else resolve(msg.result);
    }
  };

  await new Promise((r) => ws.onopen = r);
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });

  // Wait for React and Three.js initialization
  console.log("Waiting for Three.js scene to render...");
  await new Promise((r) => setTimeout(r, 4000));

  // Initial measurement at 1920x1080
  const eval1 = await send("Runtime.evaluate", {
    expression: `(() => {
      const canvas = document.querySelector('canvas');
      const container = canvas ? canvas.parentElement : null;
      if (!canvas) return { error: "No canvas found!" };

      const rect = canvas.getBoundingClientRect();
      const parentRect = container ? container.getBoundingClientRect() : null;

      return {
        canvasWidth: canvas.width,
        canvasHeight: canvas.height,
        canvasClientWidth: canvas.clientWidth,
        canvasClientHeight: canvas.clientHeight,
        rect: { width: rect.width, height: rect.height, top: rect.top, left: rect.left },
        parentRect: parentRect ? { width: parentRect.width, height: parentRect.height } : null,
        componentsCount: document.body.innerText.match(/Components:\\s*\\d+/)?.[0],
        wiresCount: document.body.innerText.match(/3D Wires:\\s*\\d+/)?.[0],
        alertsCount: document.body.innerText.match(/Alerts:\\s*\\d+/)?.[0],
        statusText: document.querySelector('header')?.innerText,
      };
    })()`,
    returnByValue: true
  });

  console.log("Dimensions at 1920x1080:", JSON.stringify(eval1.result.value, null, 2));

  // Test Resize to 1366x768 to verify ResizeObserver
  console.log("Testing ResizeObserver with 1366x768 viewport...");
  await send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
  await new Promise((r) => setTimeout(r, 1000));

  const eval2 = await send("Runtime.evaluate", {
    expression: `(() => {
      const canvas = document.querySelector('canvas');
      return {
        canvasWidth: canvas.width,
        canvasHeight: canvas.height,
        clientWidth: canvas.clientWidth,
        clientHeight: canvas.clientHeight
      };
    })()`,
    returnByValue: true
  });

  console.log("Dimensions at 1366x768 after resize:", JSON.stringify(eval2.result.value, null, 2));

  // Restore 1920x1080 and capture screenshot
  await send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await new Promise((r) => setTimeout(r, 1000));

  const shot = await send("Page.captureScreenshot", { format: "png" });
  const outPath = "C:/Users/anupb/.gemini/antigravity/scratch/buildbench/workshop_3d_restored.png";
  fs.writeFileSync(outPath, Buffer.from(shot.data, "base64"));
  console.log("Screenshot successfully saved to " + outPath);

  // Copy to artifacts dir for embedding
  const artifactDir = "C:/Users/anupb/.gemini/antigravity/brain/f7919504-72a6-472e-a0ba-4ce401eec55a";
  const artifactDest = `${artifactDir}/workshop_3d_restored.png`;
  fs.copyFileSync(outPath, artifactDest);
  console.log("Copied screenshot to artifacts:", artifactDest);

  await fetch(`http://127.0.0.1:9222/json/close/${target.id}`, { method: "PUT" });
  ws.close();
  chromeProc.kill();
  console.log("Stage 1 test complete!");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
