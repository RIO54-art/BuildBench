import { spawn } from "child_process";
import fs from "fs";

async function main() {
  const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
  const userDataDir = "C:\\Users\\anupb\\AppData\\Local\\Temp\\chrome_p1_" + Date.now();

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
  await send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });

  console.log("Waiting for Next.js to render updated 3D workshop...");
  await new Promise((r) => setTimeout(r, 4500));

  // Check scene elements
  const sceneEval = await send("Runtime.evaluate", {
    expression: `(() => {
      const s = window.__scene;
      if (!s) return { error: "no scene" };
      return {
        totalChildren: s.children.length,
        objects: s.children.map(ch => ({ name: ch.name, type: ch.type, childCount: ch.children ? ch.children.length : 0 }))
      };
    })()`,
    returnByValue: true
  });
  console.log("Scene verification:", JSON.stringify(sceneEval.result.value, null, 2));

  // 1. Capture Full View Screenshot
  const shot1 = await send("Page.captureScreenshot", { format: "png" });
  const path1 = "C:/Users/anupb/.gemini/antigravity/scratch/buildbench/p1_3d_workshop_realistic.png";
  fs.writeFileSync(path1, Buffer.from(shot1.data, "base64"));
  const artPath1 = "C:/Users/anupb/.gemini/antigravity/brain/f7919504-72a6-472e-a0ba-4ce401eec55a/p1_3d_workshop_realistic.png";
  fs.copyFileSync(path1, artPath1);
  console.log("Saved full view:", path1);

  // 2. Click "Top" view for clean orthogonal inspection
  await send("Runtime.evaluate", {
    expression: `(() => {
      const topBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.trim() === 'Top');
      if (topBtn) topBtn.click();
    })()`
  });
  await new Promise((r) => setTimeout(r, 800));

  const shotTop = await send("Page.captureScreenshot", { format: "png" });
  const pathTop = "C:/Users/anupb/.gemini/antigravity/scratch/buildbench/p1_3d_top_view.png";
  fs.writeFileSync(pathTop, Buffer.from(shotTop.data, "base64"));
  const artPathTop = "C:/Users/anupb/.gemini/antigravity/brain/f7919504-72a6-472e-a0ba-4ce401eec55a/p1_3d_top_view.png";
  fs.copyFileSync(pathTop, artPathTop);
  console.log("Saved top view:", pathTop);

  // 3. Click "Start Simulation" and wait 2 seconds
  await send("Runtime.evaluate", {
    expression: `(() => {
      const simBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Start Simulation'));
      if (simBtn) simBtn.click();
    })()`
  });
  await new Promise((r) => setTimeout(r, 2000));

  const shotSim = await send("Page.captureScreenshot", { format: "png" });
  const pathSim = "C:/Users/anupb/.gemini/antigravity/scratch/buildbench/p1_3d_simulating.png";
  fs.writeFileSync(pathSim, Buffer.from(shotSim.data, "base64"));
  const artPathSim = "C:/Users/anupb/.gemini/antigravity/brain/f7919504-72a6-472e-a0ba-4ce401eec55a/p1_3d_simulating.png";
  fs.copyFileSync(pathSim, artPathSim);
  console.log("Saved simulation view:", pathSim);

  await fetch(`http://127.0.0.1:9222/json/close/${target.id}`, { method: "PUT" });
  ws.close();
  chromeProc.kill();
  console.log("P1 visual capture complete!");
  process.exit(0);
}

main().catch(console.error);
