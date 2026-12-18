import fs from "fs";

async function run() {
  const routes = [
    "/projects",
    "/components",
    "/workshop-3d",
    "/circuit-studio",
    "/simulation-lab",
    "/community",
    "/build-engine"
  ];

  for (const route of routes) {
    const targetRes = await fetch(`http://127.0.0.1:9222/json/new?http://localhost:3000${route}`, { method: "PUT" });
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

    await new Promise((r) => setTimeout(r, 1500));

    const cleanName = route.replace("/", "");
    const shot = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`C:/Users/anupb/.gemini/antigravity/scratch/buildbench/screenshot_${cleanName}.png`, Buffer.from(shot.data, "base64"));
    console.log(`Saved screenshot_${cleanName}.png`);

    // Check for large black elements or broken styles
    const check = await send("Runtime.evaluate", {
      expression: `(() => {
        const issues = [];
        // Check for massive black graphics
        const all = Array.from(document.querySelectorAll('*'));
        for (const el of all) {
          const r = el.getBoundingClientRect();
          const s = getComputedStyle(el);
          if (r.width > 500 && r.height > 400) {
            const isBlack = s.backgroundColor.includes('rgb(0, 0, 0)') || (s.fill && s.fill.includes('rgb(0, 0, 0)'));
            if (isBlack) {
              issues.push({ tag: el.tagName, cls: el.className, w: r.width, h: r.height, bg: s.backgroundColor, fill: s.fill });
            }
          }
        }
        return {
          title: document.title,
          issues,
          bodyW: getComputedStyle(document.body).width,
          mainW: document.querySelector('main') ? getComputedStyle(document.querySelector('main')).width : 'no-main'
        };
      })()`,
      returnByValue: true
    });

    console.log(`Route ${route}:`, JSON.stringify(check.result.value));

    await fetch(`http://127.0.0.1:9222/json/close/${target.id}`, { method: "PUT" });
    ws.close();
  }

  process.exit(0);
}

run().catch(console.error);
