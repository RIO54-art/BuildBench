import fs from "fs";

async function run() {
  const targetRes = await fetch("http://127.0.0.1:9222/json/new?http://localhost:3001/workshop-3d", { method: "PUT" });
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

  // Wait 4 seconds for dev compilation of /workshop-3d
  await new Promise((r) => setTimeout(r, 4000));

  const shot = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync("C:/Users/anupb/.gemini/antigravity/scratch/buildbench/screenshot_dev_workshop3d.png", Buffer.from(shot.data, "base64"));
  console.log("Saved screenshot_dev_workshop3d.png");

  await fetch(`http://127.0.0.1:9222/json/close/${target.id}`, { method: "PUT" });
  ws.close();
  process.exit(0);
}

run().catch(console.error);
