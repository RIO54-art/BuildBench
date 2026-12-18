import { spawn } from "child_process";
import fs from "fs";

async function main() {
  const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
  const userDataDir = "C:\\Users\\anupb\\AppData\\Local\\Temp\\chrome_detail_" + Date.now();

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

  const targetRes = await fetch("http://127.0.0.1:9222/json/new?http://localhost:3000/circuit-studio", { method: "PUT" });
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

  await new Promise((r) => setTimeout(r, 3500));

  // Zoom into component cluster to show micro details
  await send("Runtime.evaluate", {
    expression: `(() => {
      const g = document.querySelector("svg.cursor-crosshair > g");
      if (g) {
        g.setAttribute("transform", "translate(-20, -50) scale(1.45)");
      }
    })()`
  });

  await new Promise((r) => setTimeout(r, 500));

  const shot = await send("Page.captureScreenshot", { format: "png", quality: 100 });
  const buffer = Buffer.from(shot.data, "base64");
  const localShot = "C:\\Users\\anupb\\.gemini\\antigravity\\scratch\\buildbench\\circuit_studio_detail.png";
  const artifactShot = "C:\\Users\\anupb\\.gemini\\antigravity\\brain\\f7919504-72a6-472e-a0ba-4ce401eec55a\\circuit_studio_detail.png";
  fs.writeFileSync(localShot, buffer);
  fs.writeFileSync(artifactShot, buffer);
  console.log("Captured detail screenshot:", buffer.length);

  ws.close();
  chromeProc.kill();
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
