import { spawn } from "child_process";
import fs from "fs";

async function main() {
  console.log("=================================================");
  console.log("  BUILDBENCH STAGE 2 (P1) AUDIT SCRIPT           ");
  console.log("=================================================");

  const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
  const userDataDir = "C:\\Users\\anupb\\AppData\\Local\\Temp\\chrome_stage2_" + Date.now();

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
    console.error("Failed to connect to Chrome CDP");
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

  console.log("Waiting for Circuit Studio to mount...");
  let loaded = false;
  for (let i = 0; i < 30; i++) {
    const chk = await send("Runtime.evaluate", {
      expression: `!!document.querySelector("svg.cursor-crosshair g.cursor-move")`
    });
    if (chk.result?.value === true) {
      loaded = true;
      break;
    }
    await new Promise((r) => setTimeout(r, 500));
  }

  if (!loaded) {
    console.error("Circuit Studio failed to mount within 15s");
    process.exit(1);
  }

  console.log("Circuit Studio successfully mounted!\n");

  // 1. Audit Starter Components
  const starterComps = await send("Runtime.evaluate", {
    expression: `(() => {
      const compGroups = Array.from(document.querySelectorAll("svg.cursor-crosshair g.cursor-move"));
      return compGroups.map(g => {
        const texts = Array.from(g.querySelectorAll("text")).map(t => t.textContent.trim());
        const isArduino = texts.some(t => t.includes("ARDUINO"));
        const isResistor = texts.some(t => t.includes("Resistor"));
        const isLED = texts.some(t => t.includes("LED"));
        return {
          type: isArduino ? "Arduino Uno R3" : isResistor ? "220Ω Resistor" : isLED ? "5mm Indicator LED" : "Other",
          transform: g.getAttribute("transform"),
          pinCount: g.querySelectorAll("circle[stroke='#334155'], circle[stroke='#0f172a']").length,
          labels: texts
        };
      });
    })()`,
    returnByValue: true
  });
  console.log("1. Starter Components Audit:");
  console.log(JSON.stringify(starterComps.result?.value, null, 2));

  // 2. Audit Wires
  const wireAudit = await send("Runtime.evaluate", {
    expression: `(() => {
      const wireGroups = Array.from(document.querySelectorAll("svg.cursor-crosshair g.group.cursor-pointer"));
      return wireGroups.map((g, idx) => {
        const path = g.querySelector("path[stroke-linecap='round']:not([stroke='#000000']):not([stroke='#ccff00'])") || g.querySelector("path:nth-of-type(3)");
        return {
          wireIndex: idx + 1,
          d: path ? path.getAttribute("d") : null,
          stroke: path ? path.getAttribute("stroke") : null,
          strokeWidth: path ? path.getAttribute("stroke-width") : null
        };
      });
    })()`,
    returnByValue: true
  });
  console.log("\n2. Wires Audit:");
  console.log(JSON.stringify(wireAudit.result?.value, null, 2));

  // 3. Text Overlap Audit
  const overlapAudit = await send("Runtime.evaluate", {
    expression: `(() => {
      const textEls = Array.from(document.querySelectorAll("svg.cursor-crosshair text"));
      const bboxes = textEls.map(te => {
        const r = te.getBoundingClientRect();
        return { text: te.textContent.trim(), x: r.x, y: r.y, width: r.width, height: r.height };
      });

      const overlaps = [];
      for (let i = 0; i < bboxes.length; i++) {
        for (let j = i + 1; j < bboxes.length; j++) {
          const b1 = bboxes[i];
          const b2 = bboxes[j];
          const xOverlap = Math.max(0, Math.min(b1.x + b1.width, b2.x + b2.width) - Math.max(b1.x, b2.x));
          const yOverlap = Math.max(0, Math.min(b1.y + b1.height, b2.y + b2.height) - Math.max(b1.y, b2.y));
          if (xOverlap > 4 && yOverlap > 4) {
            overlaps.push({ text1: b1.text, text2: b2.text, xOverlap, yOverlap });
          }
        }
      }
      return { totalTextElements: bboxes.length, overlapCount: overlaps.length, overlaps };
    })()`,
    returnByValue: true
  });
  console.log("\n3. Text Overlap Audit:");
  console.log(JSON.stringify(overlapAudit.result?.value, null, 2));

  // 4. Capture Verified Screenshot
  const shot = await send("Page.captureScreenshot", { format: "png", quality: 100 });
  const buffer = Buffer.from(shot.data, "base64");
  const localShot = "C:\\Users\\anupb\\.gemini\\antigravity\\scratch\\buildbench\\circuit_studio_verified.png";
  const artifactShot = "C:\\Users\\anupb\\.gemini\\antigravity\\brain\\f7919504-72a6-472e-a0ba-4ce401eec55a\\circuit_studio_verified.png";
  fs.writeFileSync(localShot, buffer);
  fs.writeFileSync(artifactShot, buffer);
  console.log(`\n4. Saved High-Res Screenshot: ${localShot} (${buffer.length} bytes)`);

  // 5. Test Zoom Controls
  const beforeZoom = await send("Runtime.evaluate", {
    expression: `(() => {
      const g = document.querySelector("svg.cursor-crosshair > g");
      const zoomIn = Array.from(document.querySelectorAll("header button")).find(b => b.querySelector("svg.lucide-zoom-in"));
      if (zoomIn) zoomIn.click();
      return g ? g.getAttribute("transform") : null;
    })()`,
    returnByValue: true
  });
  await new Promise((r) => setTimeout(r, 400));
  const afterZoomIn = await send("Runtime.evaluate", {
    expression: `document.querySelector("svg.cursor-crosshair > g")?.getAttribute("transform")`,
    returnByValue: true
  });

  const resetZoom = await send("Runtime.evaluate", {
    expression: `(() => {
      const reset = Array.from(document.querySelectorAll("header button")).find(b => b.querySelector("svg.lucide-maximize-2"));
      if (reset) reset.click();
      return true;
    })()`,
    returnByValue: true
  });
  await new Promise((r) => setTimeout(r, 400));
  const afterReset = await send("Runtime.evaluate", {
    expression: `document.querySelector("svg.cursor-crosshair > g")?.getAttribute("transform")`,
    returnByValue: true
  });

  console.log("\n5. Zoom Controls Test:");
  console.log(JSON.stringify({
    initial: beforeZoom.result?.value,
    afterZoomIn: afterZoomIn.result?.value,
    afterReset: afterReset.result?.value,
    zoomFunctional: beforeZoom.result?.value !== afterZoomIn.result?.value
  }, null, 2));

  // 6. Test Component Dragging via Real CDP Input Dispatch
  const beforeDrag = await send("Runtime.evaluate", {
    expression: `document.querySelectorAll("svg.cursor-crosshair g.cursor-move")[1]?.getAttribute("transform")`,
    returnByValue: true
  });

  // Calculate screen coordinates of Resistor
  const resistorPos = await send("Runtime.evaluate", {
    expression: `(() => {
      const res = document.querySelectorAll("svg.cursor-crosshair g.cursor-move")[1];
      if (!res) return null;
      const rect = res.getBoundingClientRect();
      return { startX: rect.x + rect.width / 2, startY: rect.y + rect.height / 2 };
    })()`,
    returnByValue: true
  });

  if (resistorPos.result?.value) {
    const { startX, startY } = resistorPos.result.value;
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: startX, y: startY, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: startX + 80, y: startY + 60 });
    await new Promise((r) => setTimeout(r, 100));
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: startX + 80, y: startY + 60, button: "left", clickCount: 1 });
    await new Promise((r) => setTimeout(r, 300));
  }

  const afterDrag = await send("Runtime.evaluate", {
    expression: `document.querySelectorAll("svg.cursor-crosshair g.cursor-move")[1]?.getAttribute("transform")`,
    returnByValue: true
  });
  console.log("\n6. Drag & Reposition Test:");
  console.log(JSON.stringify({
    before: beforeDrag.result?.value,
    after: afterDrag.result?.value,
    moved: beforeDrag.result?.value !== afterDrag.result?.value
  }, null, 2));

  // 7. Test Adding Components from Library (HC-SR04, Capacitor)
  const countBeforeAdd = await send("Runtime.evaluate", {
    expression: `document.querySelectorAll("svg.cursor-crosshair g.cursor-move").length`,
    returnByValue: true
  });
  await send("Runtime.evaluate", {
    expression: `(() => {
      const btns = Array.from(document.querySelectorAll("aside button"));
      const sensorBtn = btns.find(b => b.textContent.includes("HC-SR04"));
      if (sensorBtn) sensorBtn.click();
    })()`
  });
  await new Promise((r) => setTimeout(r, 500));
  const countAfterAdd = await send("Runtime.evaluate", {
    expression: `document.querySelectorAll("svg.cursor-crosshair g.cursor-move").length`,
    returnByValue: true
  });
  console.log("\n7. Component Library Insertion Test:");
  console.log(JSON.stringify({
    countBefore: countBeforeAdd.result?.value,
    countAfter: countAfterAdd.result?.value,
    addedSuccessfully: countAfterAdd.result?.value > countBeforeAdd.result?.value
  }, null, 2));

  // 8. Test Electrical Diagnostics Drawer
  await send("Runtime.evaluate", {
    expression: `(() => {
      const badge = Array.from(document.querySelectorAll("button")).find(b => b.textContent.includes("Warning") || b.textContent.includes("Error") || b.textContent.includes("Circuit"));
      if (badge) badge.click();
    })()`
  });
  await new Promise((r) => setTimeout(r, 400));
  const diagDrawer = await send("Runtime.evaluate", {
    expression: `(() => {
      const drawer = document.querySelector("aside.slide-in-from-right");
      return {
        drawerOpen: !!drawer,
        title: drawer ? drawer.querySelector("h3")?.textContent.trim() : null
      };
    })()`,
    returnByValue: true
  });
  console.log("\n8. Electrical Diagnostics Drawer Test:");
  console.log(JSON.stringify(diagDrawer.result?.value, null, 2));

  // 9. Page Reload Stability Test
  await send("Page.reload");
  await new Promise((r) => setTimeout(r, 2500));
  const reloadAudit = await send("Runtime.evaluate", {
    expression: `(() => {
      const comps = document.querySelectorAll("svg.cursor-crosshair g.cursor-move");
      const wires = document.querySelectorAll("svg.cursor-crosshair g.group.cursor-pointer");
      return {
        initializedComps: comps.length,
        initializedWires: wires.length,
        clean: comps.length === 3 && wires.length === 3
      };
    })()`,
    returnByValue: true
  });
  console.log("\n9. Page Reload Stability Test:");
  console.log(JSON.stringify(reloadAudit.result?.value, null, 2));

  ws.close();
  chromeProc.kill();
  console.log("\nALL TESTS COMPLETE.");
  process.exit(0);
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
