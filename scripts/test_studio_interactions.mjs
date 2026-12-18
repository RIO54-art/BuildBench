import { spawn } from "child_process";
import fs from "fs";

async function main() {
  const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
  const userDataDir = "C:\\Users\\anupb\\AppData\\Local\\Temp\\chrome_interact_" + Date.now();

  const chromeProc = spawn(chromePath, [
    "--headless=new",
    "--remote-debugging-port=9222",
    `--user-data-dir=${userDataDir}`,
    "--no-first-run",
    "--use-gl=angle",
    "--use-angle=d3d11",
    "--enable-webgl",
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

  if (!ready) {
    console.error("Could not connect to Chrome CDP");
    process.exit(1);
  }

  const targetRes = await fetch("http://127.0.0.1:9222/json/new?http://localhost:3000/circuit-studio", { method: "PUT" });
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
  await send("Page.navigate", { url: "http://localhost:3000/circuit-studio" });

  console.log("Waiting for Circuit Studio to load...");
  for (let i = 0; i < 20; i++) {
    const chk = await send("Runtime.evaluate", {
      expression: `!!document.querySelector("svg.cursor-crosshair g.cursor-move")`
    });
    if (chk.result?.value === true) break;
    await new Promise((r) => setTimeout(r, 500));
  }

  const loc = await send("Runtime.evaluate", { expression: `({ href: window.location.href, title: document.title, bodyLength: document.body.innerHTML.length })`, returnByValue: true });
  console.log("Current Page State:", loc.result?.value);

  console.log("Testing Component Selection & Dragging...");
  const selectRes = await send("Runtime.evaluate", {
    expression: `(() => {
      const comp = document.querySelectorAll("g.cursor-move")[1]; // Resistor
      if (!comp) return { error: "No resistor found" };
      comp.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, clientX: 500, clientY: 250 }));
      return { success: true };
    })()`,
    returnByValue: true
  });
  console.log("Select Resistor:", selectRes.result?.value);

  console.log("Testing Adding Component from Palette via Button Click...");
  const addRes = await send("Runtime.evaluate", {
    expression: `(() => {
      const btns = Array.from(document.querySelectorAll("aside button"));
      const sensorBtn = btns.find(b => b.textContent.includes("HC-SR04"));
      if (!sensorBtn) return { error: "Sensor button not found" };

      // Get component count before
      const before = document.querySelectorAll("svg.cursor-crosshair g.cursor-move").length;

      // Click button
      sensorBtn.click();

      return {
        success: true,
        buttonText: sensorBtn.textContent.trim().slice(0, 30),
        beforeCount: before,
      };
    })()`,
    returnByValue: true
  });
  console.log("Add Sensor from Palette:", addRes.result?.value);

  await new Promise((r) => setTimeout(r, 1500));

  // Check count and notification toast
  const countRes = await send("Runtime.evaluate", {
    expression: `(() => {
      // Find all top-level component groups inside the zoomed g layer
      const zoomedLayer = document.querySelector("svg.cursor-crosshair > g");
      const compGroups = zoomedLayer ? Array.from(zoomedLayer.children).filter(el => el.tagName === "g" && el.getAttribute("transform")?.startsWith("translate")) : [];
      const toast = document.querySelector(".animate-in");
      return {
        totalCompGroups: compGroups.length,
        compTransforms: compGroups.map(g => g.getAttribute("transform")),
        toastText: toast ? toast.textContent.trim() : null
      };
    })()`,
    returnByValue: true
  });
  console.log("Canvas Components Count & Toast:", countRes.result?.value);

  // Test Diagnostics Drawer toggle
  const drawerRes = await send("Runtime.evaluate", {
    expression: `(() => {
      const badge = Array.from(document.querySelectorAll("button")).find(b => b.textContent.includes("Circuit Valid"));
      if (badge) {
        badge.click();
        return { clicked: true };
      }
      return { error: "Badge not found" };
    })()`,
    returnByValue: true
  });
  console.log("Toggle Diagnostics Drawer:", drawerRes.result?.value);

  await new Promise((r) => setTimeout(r, 800));

  const drawerState = await send("Runtime.evaluate", {
    expression: `(() => {
      const drawer = document.querySelector("aside.slide-in-from-right");
      return { isOpen: !!drawer, text: drawer ? drawer.querySelector("h3")?.textContent : null };
    })()`,
    returnByValue: true
  });
  console.log("Drawer State:", drawerState.result?.value);

  ws.close();
  chromeProc.kill();
  process.exit(0);
}

main().catch(err => {
  console.error("Test error:", err);
  process.exit(1);
});
