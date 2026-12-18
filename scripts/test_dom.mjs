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

  await new Promise((r) => setTimeout(r, 2000));

  const dom = await send("Runtime.evaluate", {
    expression: `(() => {
      return {
        url: window.location.href,
        title: document.title,
        bodyClasses: document.body.className,
        hasMain: !!document.querySelector('main'),
        mainClasses: document.querySelector('main')?.className,
        allDivs: Array.from(document.querySelectorAll('div')).slice(0, 15).map(d => ({ cls: d.className, w: d.clientWidth, h: d.clientHeight }))
      };
    })()`,
    returnByValue: true
  });

  console.log("DOM INFO:", JSON.stringify(dom.result.value, null, 2));

  await fetch(`http://127.0.0.1:9222/json/close/${target.id}`, { method: "PUT" });
  ws.close();
  process.exit(0);
}

run().catch(console.error);
