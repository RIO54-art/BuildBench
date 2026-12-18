import { spawn } from "child_process";

async function main() {
  const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
  const userDataDir = "C:\\Users\\anupb\\AppData\\Local\\Temp\\chrome_scene_" + Date.now();

  const chromeProc = spawn(chromePath, [
    "--headless=new",
    "--remote-debugging-port=9222",
    `--user-data-dir=${userDataDir}`,
    "--no-first-run",
    "--disable-gpu",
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

  await new Promise((r) => setTimeout(r, 3000));

  // Check what's rendered by reading pixels or checking WebGL state
  const debug = await send("Runtime.evaluate", {
    expression: `(() => {
      const canvas = document.querySelector('canvas');
      if (!canvas) return { error: "no canvas" };

      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      if (!gl) return { error: "no gl" };

      // Sample pixels across the canvas center
      const w = canvas.width;
      const h = canvas.height;
      const pixels = new Uint8Array(w * h * 4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);

      // Count non-background pixels (background is #f4f6f0 = rgb(244, 246, 240))
      let nonBgCount = 0;
      let sampleColors = [];
      for (let i = 0; i < pixels.length; i += 4 * 100) {
        const r = pixels[i];
        const g = pixels[i+1];
        const b = pixels[i+2];
        const a = pixels[i+3];
        // Background color is roughly 244, 246, 240
        if (Math.abs(r - 244) > 10 || Math.abs(g - 246) > 10 || Math.abs(b - 240) > 10) {
          nonBgCount++;
          if (sampleColors.length < 10) {
            sampleColors.push({ r, g, b, a });
          }
        }
      }

      return {
        canvasWidth: w,
        canvasHeight: h,
        nonBgPixelSamples: nonBgCount,
        sampleColors
      };
    })()`,
    returnByValue: true
  });

  console.log("PIXEL AUDIT:", JSON.stringify(debug.result.value, null, 2));

  await fetch(`http://127.0.0.1:9222/json/close/${target.id}`, { method: "PUT" });
  ws.close();
  chromeProc.kill();
  process.exit(0);
}

main().catch(console.error);
