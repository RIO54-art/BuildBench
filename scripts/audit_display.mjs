import fs from "fs";

async function run() {
  const versionRes = await fetch("http://127.0.0.1:9222/json/version");
  const version = await versionRes.json();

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

  await new Promise((resolve) => ws.onopen = resolve);

  await send("Page.enable");
  await send("Runtime.enable");

  await send("Emulation.setDeviceMetricsOverride", {
    width: 1920,
    height: 1080,
    deviceScaleFactor: 1,
    mobile: false
  });

  await send("Page.navigate", { url: "http://localhost:3000" });

  // Wait 1 second, then click Skip Intro or call sessionStorage.setItem('bb_intro_shown', 'true')
  await new Promise((r) => setTimeout(r, 1200));

  await send("Runtime.evaluate", {
    expression: `(() => {
      const skipBtn = document.querySelector('button[aria-label="Skip intro animation"]');
      if (skipBtn) {
        skipBtn.click();
        return 'clicked skip';
      }
      return 'skip not found';
    })()`
  });

  // Wait 2 seconds for transition
  await new Promise((r) => setTimeout(r, 2000));

  // Take screenshot of main page
  const shot = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync("C:/Users/anupb/.gemini/antigravity/scratch/buildbench/screenshot_main.png", Buffer.from(shot.data, "base64"));
  console.log("Screenshot saved to screenshot_main.png");

  // Inspect DOM of main page
  const inspectRes = await send("Runtime.evaluate", {
    expression: `(() => {
      const svgs = Array.from(document.querySelectorAll('svg')).map(s => {
        const r = s.getBoundingClientRect();
        return {
          viewBox: s.getAttribute('viewBox'),
          cls: s.getAttribute('class'),
          w: Math.round(r.width),
          h: Math.round(r.height),
          top: Math.round(r.top),
          left: Math.round(r.left),
          parent: s.parentElement ? s.parentElement.tagName + '.' + s.parentElement.className : ''
        };
      });

      const largeElements = Array.from(document.querySelectorAll('*')).filter(el => {
        const r = el.getBoundingClientRect();
        return r.width > 600 && r.height > 400 && el.tagName !== 'BODY' && el.tagName !== 'HTML' && el.tagName !== 'MAIN';
      }).map(el => {
        const r = el.getBoundingClientRect();
        return {
          tag: el.tagName,
          id: el.id,
          cls: el.className,
          w: Math.round(r.width),
          h: Math.round(r.height),
          top: Math.round(r.top),
          left: Math.round(r.left)
        };
      });

      return { svgs, largeElements };
    })()`,
    returnByValue: true
  });

  console.log("Main Page DOM Inspection:", JSON.stringify(inspectRes.result.value, null, 2));

  await fetch(`http://127.0.0.1:9222/json/close/${target.id}`, { method: "PUT" });
  ws.close();
  process.exit(0);
}

run().catch(console.error);
