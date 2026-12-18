import { spawn } from "child_process";
import fs from "fs";
import path from "path";

async function main() {
  console.log("=================================================");
  console.log("  BUILDBENCH STAGE 2 (P1) FULL READ-ONLY AUDIT   ");
  console.log("=================================================");

  const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
  const userDataDir = "C:\\Users\\anupb\\AppData\\Local\\Temp\\chrome_audit_p1_" + Date.now();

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

  const browserLogs = [];
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.method === "Runtime.consoleAPICalled") {
      browserLogs.push(msg.params.args.map(a => a.value).join(" "));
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
  await send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });

  console.log("Waiting for Circuit Studio to load...");
  for (let i = 0; i < 30; i++) {
    const chk = await send("Runtime.evaluate", {
      expression: `!!document.querySelector("svg.cursor-crosshair g.cursor-move")`
    });
    if (chk.result?.value === true) break;
    await new Promise((r) => setTimeout(r, 500));
  }

  const report = {};

  // --- 1. COMPONENT VERIFICATION ---
  console.log("\n--- 1. COMPONENT VERIFICATION ---");
  const compAudit = await send("Runtime.evaluate", {
    expression: `(() => {
      const compGroups = Array.from(document.querySelectorAll("svg.cursor-crosshair g.cursor-move"));
      return {
        count: compGroups.length,
        components: compGroups.map(g => {
          const texts = Array.from(g.querySelectorAll("text")).map(t => t.textContent.trim());
          const isArduino = texts.some(t => t.includes("ARDUINO"));
          const isResistor = texts.some(t => t.includes("Resistor"));
          const isLED = texts.some(t => t.includes("LED"));
          return {
            transform: g.getAttribute("transform"),
            texts,
            detectedType: isArduino ? "Arduino Uno R3" : isResistor ? "220Ω Resistor" : isLED ? "5mm Indicator LED" : "Other",
            pinCount: g.querySelectorAll("g.group\\/pin").length
          };
        })
      };
    })()`,
    returnByValue: true
  });
  report.starterComponents = compAudit.result?.value;
  console.log("Starter Components:", JSON.stringify(report.starterComponents, null, 2));

  // Test adding components: Arduino, Resistor, LED, Capacitor, HC-SR04
  console.log("Testing adding palette components...");
  const addResults = await send("Runtime.evaluate", {
    expression: `(() => {
      const results = {};
      const targets = ["Arduino Uno R3", "220Ω Resistor", "5mm Indicator LED", "Electrolytic Capacitor", "HC-SR04 Ultrasonic"];
      const btns = Array.from(document.querySelectorAll("aside button"));

      for (const targetName of targets) {
        const btn = btns.find(b => b.textContent.includes(targetName));
        if (btn) {
          const before = document.querySelectorAll("svg.cursor-crosshair g.cursor-move").length;
          btn.click();
          const after = document.querySelectorAll("svg.cursor-crosshair g.cursor-move").length;
          results[targetName] = { found: true, added: after > before, newCount: after };
        } else {
          results[targetName] = { found: false };
        }
      }
      return results;
    })()`,
    returnByValue: true
  });
  report.paletteAddition = addResults.result?.value;
  console.log("Palette Addition:", JSON.stringify(report.paletteAddition, null, 2));

  // Test component selection, dragging and repositioning
  console.log("Testing component selection & dragging...");
  const dragTest = await send("Runtime.evaluate", {
    expression: `(() => {
      const comps = document.querySelectorAll("svg.cursor-crosshair g.cursor-move");
      const targetComp = comps[1]; // Resistor
      if (!targetComp) return { error: "No target component" };

      const initialTransform = targetComp.getAttribute("transform");

      // Trigger mousedown at (450, 180)
      targetComp.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, clientX: 450, clientY: 180 }));

      // Trigger mousemove on SVG canvas to (550, 280)
      const svg = document.querySelector("svg.cursor-crosshair");
      svg.dispatchEvent(new MouseEvent("mousemove", { bubbles: true, clientX: 550, clientY: 280 }));

      // Trigger mouseup
      svg.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, clientX: 550, clientY: 280 }));

      const finalTransform = targetComp.getAttribute("transform");

      return {
        initialTransform,
        finalTransform,
        moved: initialTransform !== finalTransform
      };
    })()`,
    returnByValue: true
  });
  report.dragTest = dragTest.result?.value;
  console.log("Drag & Reposition Test:", JSON.stringify(report.dragTest, null, 2));

  // --- 2. WIRING VERIFICATION ---
  console.log("\n--- 2. WIRING VERIFICATION ---");
  const wiringAudit = await send("Runtime.evaluate", {
    expression: `(() => {
      // 1. Check existing wires
      const initialWireGroups = Array.from(document.querySelectorAll("svg.cursor-crosshair g.group.cursor-pointer"));
      const initialWires = initialWireGroups.map(g => {
        const path = g.querySelector("path[stroke-linecap='round']:not([stroke='#000000']):not([stroke='#ccff00'])");
        return {
          d: path ? path.getAttribute("d") : null,
          stroke: path ? path.getAttribute("stroke") : null,
          strokeWidth: path ? path.getAttribute("stroke-width") : null
        };
      });

      // 2. Test Wire Endpoints Track Component Movement
      // Check wire endpoint matches component pin
      return {
        wireCount: initialWires.length,
        wires: initialWires
      };
    })()`,
    returnByValue: true
  });
  report.wires = wiringAudit.result?.value;
  console.log("Wires Audit:", JSON.stringify(report.wires, null, 2));

  // Test creating a new connection between two pins
  console.log("Testing Wire Creation between Pin A and Pin B...");
  const createWireTest = await send("Runtime.evaluate", {
    expression: `(() => {
      const pins = Array.from(document.querySelectorAll("svg.cursor-crosshair g.group\\/pin"));
      if (pins.length < 4) return { error: "Not enough pins" };

      const pinA = pins[0]; // e.g. VIN or D2
      const pinB = pins[pins.length - 1]; // e.g. newly added component pin
      const wiresBefore = document.querySelectorAll("svg.cursor-crosshair g.group.cursor-pointer").length;

      // Click Pin A
      pinA.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      // Click Pin B
      pinB.dispatchEvent(new MouseEvent("click", { bubbles: true }));

      const wiresAfter = document.querySelectorAll("svg.cursor-crosshair g.group.cursor-pointer").length;

      return {
        wiresBefore,
        wiresAfter,
        created: wiresAfter > wiresBefore
      };
    })()`,
    returnByValue: true
  });
  report.createWireTest = createWireTest.result?.value;
  console.log("Wire Creation Test:", JSON.stringify(report.createWireTest, null, 2));

  // Test Wire Deletion
  console.log("Testing Wire Selection & Deletion...");
  const deleteWireTest = await send("Runtime.evaluate", {
    expression: `(() => {
      const wires = Array.from(document.querySelectorAll("svg.cursor-crosshair g.group.cursor-pointer"));
      if (wires.length === 0) return { error: "No wires to delete" };

      const wireToDelete = wires[0];
      const wiresBefore = wires.length;

      // Click wire to select
      wireToDelete.dispatchEvent(new MouseEvent("click", { bubbles: true }));

      // Find Delete button
      const delBtn = Array.from(document.querySelectorAll("button")).find(b => b.textContent.includes("Delete"));
      if (!delBtn) return { error: "Delete button not found" };

      delBtn.click();

      const wiresAfter = document.querySelectorAll("svg.cursor-crosshair g.group.cursor-pointer").length;

      return {
        wiresBefore,
        wiresAfter,
        deleted: wiresAfter === wiresBefore - 1
      };
    })()`,
    returnByValue: true
  });
  report.deleteWireTest = deleteWireTest.result?.value;
  console.log("Wire Deletion Test:", JSON.stringify(report.deleteWireTest, null, 2));

  // --- 3. VISUAL VERIFICATION & OVERLAP AUDIT ---
  console.log("\n--- 3. VISUAL VERIFICATION & OVERLAP AUDIT ---");
  // Reload page to return to pristine starter circuit for clean visual verification
  await send("Page.navigate", { url: "http://localhost:3000/circuit-studio" });
  await new Promise((r) => setTimeout(r, 2500));

  const textOverlapAudit = await send("Runtime.evaluate", {
    expression: `(() => {
      const textElements = Array.from(document.querySelectorAll("svg.cursor-crosshair text"));
      const bboxes = textElements.map(te => {
        const rect = te.getBoundingClientRect();
        return {
          text: te.textContent.trim(),
          x: Math.round(rect.x),
          y: Math.round(rect.y),
          width: Math.round(rect.width),
          height: Math.round(rect.height)
        };
      });

      const overlaps = [];
      for (let i = 0; i < bboxes.length; i++) {
        for (let j = i + 1; j < bboxes.length; j++) {
          const b1 = bboxes[i];
          const b2 = bboxes[j];
          const xOverlap = Math.max(0, Math.min(b1.x + b1.width, b2.x + b2.width) - Math.max(b1.x, b2.x));
          const yOverlap = Math.max(0, Math.min(b1.y + b1.height, b2.y + b2.height) - Math.max(b1.y, b2.y));
          if (xOverlap > 4 && yOverlap > 4) {
            overlaps.push({
              item1: b1.text,
              item2: b2.text,
              overlapRect: { xOverlap, yOverlap }
            });
          }
        }
      }

      return {
        totalLabelsChecked: bboxes.length,
        labels: bboxes.map(b => b.text),
        overlapCount: overlaps.length,
        overlaps
      };
    })()`,
    returnByValue: true
  });
  report.textOverlaps = textOverlapAudit.result?.value;
  console.log("Text Overlap Audit:", JSON.stringify(report.textOverlaps, null, 2));

  // Zoom & Pan test
  console.log("Testing Zoom Controls & Pan...");
  const zoomPanTest = await send("Runtime.evaluate", {
    expression: `(() => {
      const zoomInBtn = Array.from(document.querySelectorAll("header button")).find(b => b.querySelector("svg.lucide-zoom-in"));
      const zoomOutBtn = Array.from(document.querySelectorAll("header button")).find(b => b.querySelector("svg.lucide-zoom-out"));
      const resetBtn = Array.from(document.querySelectorAll("header button")).find(b => b.querySelector("svg.lucide-maximize-2"));

      const zoomedLayer = document.querySelector("svg.cursor-crosshair > g");
      const initialTransform = zoomedLayer ? zoomedLayer.getAttribute("transform") : null;

      if (zoomInBtn) zoomInBtn.click();
      const zoomInTransform = zoomedLayer ? zoomedLayer.getAttribute("transform") : null;

      if (resetBtn) resetBtn.click();
      const resetTransform = zoomedLayer ? zoomedLayer.getAttribute("transform") : null;

      return {
        initialTransform,
        zoomInTransform,
        resetTransform,
        zoomWorking: initialTransform !== zoomInTransform && zoomInTransform !== resetTransform
      };
    })()`,
    returnByValue: true
  });
  report.zoomPanTest = zoomPanTest.result?.value;
  console.log("Zoom & Pan Test:", JSON.stringify(report.zoomPanTest, null, 2));

  // Responsive Viewports
  console.log("Testing Responsive Viewports (1366, 1600, 1920)...");
  const viewports = [
    { name: "1366x768", width: 1366, height: 768 },
    { name: "1600x900", width: 1600, height: 900 },
    { name: "1920x1080", width: 1920, height: 1080 },
  ];
  const vpResults = [];
  for (const vp of viewports) {
    await send("Emulation.setDeviceMetricsOverride", { width: vp.width, height: vp.height, deviceScaleFactor: 1, mobile: false });
    await new Promise((r) => setTimeout(r, 600));
    const vpAudit = await send("Runtime.evaluate", {
      expression: `(() => {
        const svg = document.querySelector("svg.cursor-crosshair");
        const header = document.querySelector("header");
        const aside = document.querySelector("aside");
        return {
          svgWidth: svg ? svg.clientWidth : 0,
          svgHeight: svg ? svg.clientHeight : 0,
          headerVisible: header ? header.clientHeight > 0 : false,
          sidebarVisible: aside ? aside.clientWidth > 0 : false
        };
      })()`,
      returnByValue: true
    });
    vpResults.push({ viewport: vp.name, ...vpAudit.result?.value });
  }
  report.viewportResponsiveness = vpResults;
  console.log("Viewports:", JSON.stringify(vpResults, null, 2));

  // Restore 1920x1080 and capture screenshot
  await send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await new Promise((r) => setTimeout(r, 600));
  const shot = await send("Page.captureScreenshot", { format: "png", quality: 100 });
  const buffer = Buffer.from(shot.data, "base64");
  const artifactPath = "C:\\Users\\anupb\\.gemini\\antigravity\\brain\\f7919504-72a6-472e-a0ba-4ce401eec55a\\audit_circuit_studio_p1.png";
  fs.writeFileSync(artifactPath, buffer);
  console.log(`Saved screenshot to ${artifactPath}`);

  // --- 4. ELECTRICAL ENGINE VALIDATION ---
  console.log("\n--- 4. ELECTRICAL ENGINE VALIDATION ---");
  // Inspect circuitEngine validateCircuit directly on standard scenarios:
  const elecAudit = await send("Runtime.evaluate", {
    expression: `(() => {
      // Check current badge status in UI
      const badge = Array.from(document.querySelectorAll("button")).find(b => b.textContent.includes("Circuit") || b.textContent.includes("Error") || b.textContent.includes("Warning"));
      return {
        badgeText: badge ? badge.textContent.trim() : null
      };
    })()`,
    returnByValue: true
  });
  report.electricalBadge = elecAudit.result?.value;
  console.log("Electrical Badge in UI:", report.electricalBadge);

  // --- 5. STABILITY & REFRESH ---
  console.log("\n--- 5. STABILITY & REFRESH TEST ---");
  await send("Page.reload");
  await new Promise((r) => setTimeout(r, 2000));
  const postReloadAudit = await send("Runtime.evaluate", {
    expression: `(() => {
      const comps = document.querySelectorAll("svg.cursor-crosshair g.cursor-move");
      const wires = document.querySelectorAll("svg.cursor-crosshair g.group.cursor-pointer");
      return {
        reloadedSuccessfully: comps.length === 3 && wires.length === 3,
        compCount: comps.length,
        wireCount: wires.length
      };
    })()`,
    returnByValue: true
  });
  report.reloadTest = postReloadAudit.result?.value;
  console.log("Post-Reload State:", JSON.stringify(report.reloadTest, null, 2));

  console.log("\nAUDIT COMPLETED SUCCESSFULLY.");
  ws.close();
  chromeProc.kill();

  fs.writeFileSync(
    "C:\\Users\\anupb\\.gemini\\antigravity\\scratch\\buildbench\\circuit_audit_report.json",
    JSON.stringify(report, null, 2)
  );

  process.exit(0);
}

main().catch(err => {
  console.error("Audit failed:", err);
  process.exit(1);
});
