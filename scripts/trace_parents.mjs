import fs from "fs";

async function run() {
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

  await new Promise((r) => setTimeout(r, 2000));

  const chain = await send("Runtime.evaluate", {
    expression: `(() => {
      let el = document.querySelector('canvas') || document.querySelector('.cursor-crosshair');
      const res = [];
      while (el && el !== document.body) {
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        res.push({
          tag: el.tagName,
          id: el.id,
          cls: el.className,
          w: Math.round(r.width),
          h: Math.round(r.height),
          computedH: cs.height,
          flex: cs.flex,
          display: cs.display
        });
        el = el.parentElement;
      }
      return res;
    })()`,
    returnByValue: true
  });

  console.log("PARENT HIERARCHY CHAIN:", JSON.stringify(chain.result.value, null, 2));

  await fetch(`http://127.0.0.1:9222/json/close/${target.id}`, { method: "PUT" });
  ws.close();
  process.exit(0);
}

run().catch(console.error);
