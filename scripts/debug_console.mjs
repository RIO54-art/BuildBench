import { spawn } from "child_process";

async function main() {
  const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
  const userDataDir = "C:\\Users\\anupb\\AppData\\Local\\Temp\\chrome_debug_" + Date.now();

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

  const consoleLogs = [];
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.method === "Runtime.consoleAPICalled") {
      consoleLogs.push({ type: msg.params.type, args: msg.params.args });
    }
    if (msg.method === "Runtime.exceptionThrown") {
      consoleLogs.push({ type: "exception", details: msg.params.exceptionDetails });
    }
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

  const debug = await send("Runtime.evaluate", {
    expression: `(() => {
      const canvases = document.querySelectorAll('canvas');
      const container = document.querySelector('.cursor-crosshair');
      return {
        canvasCount: canvases.length,
        containerFound: !!container,
        containerInnerHTML: container ? container.innerHTML : null,
        containerRect: container ? container.getBoundingClientRect() : null,
        containerParentRect: container && container.parentElement ? container.parentElement.getBoundingClientRect() : null,
      };
    })()`,
    returnByValue: true
  });

  console.log("DOM DEBUG:", JSON.stringify(debug.result.value, null, 2));
  console.log("CONSOLE LOGS / EXCEPTIONS:", JSON.stringify(consoleLogs, null, 2));

  await fetch(`http://127.0.0.1:9222/json/close/${target.id}`, { method: "PUT" });
  ws.close();
  chromeProc.kill();
  process.exit(0);
}

main().catch(console.error);
