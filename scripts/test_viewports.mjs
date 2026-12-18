import fs from "fs";

async function run() {
  const viewports = [
    { name: "1366", w: 1366, h: 768 },
    { name: "1600", w: 1600, h: 900 },
    { name: "1920", w: 1920, h: 1080 }
  ];

  for (const vp of viewports) {
    const targetRes = await fetch("http://127.0.0.1:9222/json/new?http://localhost:3000", { method: "PUT" });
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
    await send("Emulation.setDeviceMetricsOverride", { width: vp.w, height: vp.h, deviceScaleFactor: 1, mobile: false });

    // Skip intro
    await new Promise((r) => setTimeout(r, 1200));
    await send("Runtime.evaluate", {
      expression: `(() => {
        const skip = document.querySelector('button[aria-label="Skip intro animation"]');
        if (skip) skip.click();
      })()`
    });
    await new Promise((r) => setTimeout(r, 1500));

    const shot = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`C:/Users/anupb/.gemini/antigravity/scratch/buildbench/screenshot_vp_${vp.name}.png`, Buffer.from(shot.data, "base64"));
    console.log(`Saved screenshot_vp_${vp.name}.png`);

    await fetch(`http://127.0.0.1:9222/json/close/${target.id}`, { method: "PUT" });
    ws.close();
  }

  process.exit(0);
}

run().catch(console.error);
