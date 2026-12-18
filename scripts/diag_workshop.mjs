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

  await new Promise((r) => setTimeout(r, 2500));

  const diag = await send("Runtime.evaluate", {
    expression: `(() => {
      const canvas = document.querySelector('canvas');
      const container = canvas ? canvas.parentElement : null;
      const res = {};
      if (!canvas) {
        res.hasCanvas = false;
        res.allElements = document.querySelectorAll('*').length;
      } else {
        res.hasCanvas = true;
        res.canvasWidth = canvas.width;
        res.canvasHeight = canvas.height;
        res.canvasStyle = canvas.getAttribute('style');
        res.canvasRect = canvas.getBoundingClientRect();
        res.containerRect = container ? container.getBoundingClientRect() : null;
        
        // Check webgl context
        try {
          const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
          res.glSupported = !!gl;
          if (gl) {
            res.glVendor = gl.getParameter(gl.VENDOR);
            res.glRenderer = gl.getParameter(gl.RENDERER);
            const pixels = new Uint8Array(4 * 4 * 4);
            gl.readPixels(100, 100, 4, 4, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
            res.pixelSample = Array.from(pixels.slice(0, 16));
          }
        } catch (e) {
          res.glError = e.message;
        }
      }

      // Check Three.js scene objects from window or DOM
      res.componentsText = document.body.innerText.match(/Components:\\s*\\d+/)?.[0];
      res.wiresText = document.body.innerText.match(/3D Wires:\\s*\\d+/)?.[0];
      res.alertsText = document.body.innerText.match(/Alerts:\\s*\\d+/)?.[0];

      return res;
    })()`,
    returnByValue: true
  });

  console.log("3D WORKSHOP WORKSPACE DIAGNOSTICS:", JSON.stringify(diag.result.value, null, 2));

  await fetch(`http://127.0.0.1:9222/json/close/${target.id}`, { method: "PUT" });
  ws.close();
  process.exit(0);
}

run().catch(console.error);
