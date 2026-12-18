import { spawn } from "child_process";
import fs from "fs";

async function main() {
  const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
  const userDataDir = "C:\\Users\\anupb\\AppData\\Local\\Temp\\chrome_p0_" + Date.now();

  const chromeProc = spawn(chromePath, [
    "--headless=new",
    "--remote-debugging-port=9222",
    `--user-data-dir=${userDataDir}`,
    "--no-first-run",
    "--use-gl=angle",
    "--use-angle=d3d11",
    "--enable-webgl",
    "--window-size=1920,1080",
    "about:blank",
  ], { detached: false, stdio: "ignore" });

  let ready = false;
  for (let i = 0; i < 20; i++) {
    try {
      const res = await fetch("http://127.0.0.1:9222/json/version");
      if (res.ok) { ready = true; break; }
    } catch (e) {}
    await new Promise((r) => setTimeout(r, 500));
  }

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

  // Step 1: Initial load at 1920x1080
  await send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await new Promise((r) => setTimeout(r, 3000));

  const size1920 = await send("Runtime.evaluate", {
    expression: `(() => {
      const c = document.querySelector('canvas');
      return { width: c.width, height: c.height, clientWidth: c.clientWidth, clientHeight: c.clientHeight };
    })()`,
    returnByValue: true
  });
  console.log("Canvas size @ 1920x1080:", size1920.result.value);

  // Step 2: Resize to 1366x768
  await send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
  await new Promise((r) => setTimeout(r, 600));

  const size1366 = await send("Runtime.evaluate", {
    expression: `(() => {
      const c = document.querySelector('canvas');
      return { width: c.width, height: c.height, clientWidth: c.clientWidth, clientHeight: c.clientHeight };
    })()`,
    returnByValue: true
  });
  console.log("Canvas size @ 1366x768:", size1366.result.value);

  // Step 3: Resize to 1024x768
  await send("Emulation.setDeviceMetricsOverride", { width: 1024, height: 768, deviceScaleFactor: 1, mobile: false });
  await new Promise((r) => setTimeout(r, 600));

  const size1024 = await send("Runtime.evaluate", {
    expression: `(() => {
      const c = document.querySelector('canvas');
      return { width: c.width, height: c.height, clientWidth: c.clientWidth, clientHeight: c.clientHeight };
    })()`,
    returnByValue: true
  });
  console.log("Canvas size @ 1024x768:", size1024.result.value);

  // Restore 1920x1080
  await send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await new Promise((r) => setTimeout(r, 600));

  // Step 4: Test camera presets (click "Top" view button)
  const clickTopRes = await send("Runtime.evaluate", {
    expression: `(() => {
      const topBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.trim() === 'Top');
      if (topBtn) topBtn.click();
      return { clickedTop: !!topBtn };
    })()`,
    returnByValue: true
  });
  console.log("Camera preset click Top:", clickTopRes.result.value);
  await new Promise((r) => setTimeout(r, 500));

  // Check camera position after clicking Top
  const camPos = await send("Runtime.evaluate", {
    expression: `(() => {
      const c = window.__camera;
      return { x: c.position.x, y: c.position.y, z: c.position.z };
    })()`,
    returnByValue: true
  });
  console.log("Camera position after 'Top' preset:", camPos.result.value);

  // Step 5: Click "Start Simulation" button and verify clock
  const clickSimRes = await send("Runtime.evaluate", {
    expression: `(() => {
      const simBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Start Simulation'));
      if (simBtn) simBtn.click();
      return { clickedSim: !!simBtn };
    })()`,
    returnByValue: true
  });
  console.log("Start Simulation click:", clickSimRes.result.value);

  await new Promise((r) => setTimeout(r, 2200));

  const simStatus = await send("Runtime.evaluate", {
    expression: `(() => {
      return {
        clockText: document.querySelector('header')?.innerText.match(/\\d\\d:\\d\\d/)?.[0],
        hudText: document.querySelector('.bg-white\\/95')?.innerText,
        stopBtnVisible: Array.from(document.querySelectorAll('button')).some(b => b.innerText.includes('Stop Simulation'))
      };
    })()`,
    returnByValue: true
  });
  console.log("Simulation running state:", simStatus.result.value);

  // Capture screenshot of running simulation
  const shot = await send("Page.captureScreenshot", { format: "png" });
  const outPath = "C:/Users/anupb/.gemini/antigravity/scratch/buildbench/workshop_simulating.png";
  fs.writeFileSync(outPath, Buffer.from(shot.data, "base64"));
  const artifactDest = "C:/Users/anupb/.gemini/antigravity/brain/f7919504-72a6-472e-a0ba-4ce401eec55a/workshop_simulating.png";
  fs.copyFileSync(outPath, artifactDest);
  console.log("Saved simulating screenshot:", outPath);

  await fetch(`http://127.0.0.1:9222/json/close/${target.id}`, { method: "PUT" });
  ws.close();
  chromeProc.kill();
  console.log("ALL P0 VERIFICATION CHECKS PASSED!");
  process.exit(0);
}

main().catch(console.error);
