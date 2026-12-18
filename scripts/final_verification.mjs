import fs from "fs";

async function run() {
  const targets = ["/", "/workshop-3d", "/build-engine"];

  for (const path of targets) {
    const targetRes = await fetch(`http://127.0.0.1:9222/json/new?http://localhost:3000${path}`, { method: "PUT" });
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

    await new Promise((r) => setTimeout(r, 2000));

    if (path === "/") {
      await send("Runtime.evaluate", {
        expression: `(() => {
          const skip = document.querySelector('button[aria-label="Skip intro animation"]');
          if (skip) skip.click();
        })()`
      });
      await new Promise((r) => setTimeout(r, 1000));
    }

    const clean = path === "/" ? "home" : path.replace("/", "");
    const shot = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`C:/Users/anupb/.gemini/antigravity/scratch/buildbench/final_${clean}.png`, Buffer.from(shot.data, "base64"));
    console.log(`Saved final_${clean}.png`);

    await fetch(`http://127.0.0.1:9222/json/close/${target.id}`, { method: "PUT" });
    ws.close();
  }

  process.exit(0);
}

run().catch(console.error);
