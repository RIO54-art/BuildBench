import { spawn } from "child_process";
import fs from "fs";
import path from "path";

async function main() {
  const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
  const userDataDir = "C:\\Users\\anupb\\AppData\\Local\\Temp\\chrome_cs_" + Date.now();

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
    console.error("Could not connect to headless Chrome CDP");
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

  console.log("Waiting for Next.js to compile /circuit-studio...");
  await new Promise((r) => setTimeout(r, 4500));

  // Inspect the rendered circuit studio components and wires
  const auditResult = await send("Runtime.evaluate", {
    expression: `(() => {
      const svg = document.querySelector("svg.cursor-crosshair");
      if (!svg) return { error: "SVG canvas not found" };

      // Find all components rendered
      const compGroups = Array.from(svg.querySelectorAll("g.cursor-move"));
      const comps = compGroups.map(g => {
        const texts = Array.from(g.querySelectorAll("text")).map(t => t.textContent.trim());
        const pins = Array.from(g.querySelectorAll("g.cursor-pointer")).map(pg => {
          const pinText = pg.querySelector("text") ? pg.querySelector("text").textContent.trim() : "";
          const circle = pg.querySelector("circle");
          return {
            name: pinText,
            cx: circle ? circle.getAttribute("cx") : null,
            cy: circle ? circle.getAttribute("cy") : null,
            fill: circle ? circle.getAttribute("fill") : null
          };
        });

        // Check if there are overlapping text elements in this component
        const textElements = Array.from(g.querySelectorAll("text"));
        const bboxes = textElements.map(te => {
          const rect = te.getBoundingClientRect();
          return { text: te.textContent.trim(), x: rect.x, y: rect.y, width: rect.width, height: rect.height };
        });

        let overlapCount = 0;
        const overlaps = [];
        for (let i = 0; i < bboxes.length; i++) {
          for (let j = i + 1; j < bboxes.length; j++) {
            const b1 = bboxes[i];
            const b2 = bboxes[j];
            // If they intersect horizontally and vertically
            const xOverlap = Math.max(0, Math.min(b1.x + b1.width, b2.x + b2.width) - Math.max(b1.x, b2.x));
            const yOverlap = Math.max(0, Math.min(b1.y + b1.height, b2.y + b2.height) - Math.max(b1.y, b2.y));
            if (xOverlap > 3 && yOverlap > 3) {
              overlapCount++;
              overlaps.push({ t1: b1.text, t2: b2.text, xOverlap, yOverlap });
            }
          }
        }

        return {
          texts,
          pinCount: pins.length,
          pins,
          overlapCount,
          overlaps
        };
      });

      // Find all wires rendered
      const wireGroups = Array.from(svg.querySelectorAll("g.group.cursor-pointer"));
      const wires = wireGroups.map(wg => {
        const paths = Array.from(wg.querySelectorAll("path")).map(p => p.getAttribute("d"));
        const circles = Array.from(wg.querySelectorAll("circle")).map(c => ({
          cx: c.getAttribute("cx"),
          cy: c.getAttribute("cy"),
          fill: c.getAttribute("fill")
        }));
        return { pathD: paths[paths.length - 1] || paths[0], dots: circles.length };
      });

      return {
        svgWidth: svg.clientWidth,
        svgHeight: svg.clientHeight,
        componentCount: comps.length,
        components: comps,
        wireCount: wires.length,
        wires
      };
    })()`,
    returnByValue: true
  });

  console.log("=== 2D CIRCUIT STUDIO AUDIT RESULT ===");
  console.log(JSON.stringify(auditResult.result?.value, null, 2));

  // Take full screenshot
  const shot = await send("Page.captureScreenshot", { format: "png", quality: 100 });
  const buffer = Buffer.from(shot.data, "base64");

  const localPath = "C:\\Users\\anupb\\.gemini\\antigravity\\scratch\\buildbench\\circuit_studio_verified.png";
  const artifactPath = "C:\\Users\\anupb\\.gemini\\antigravity\\brain\\f7919504-72a6-472e-a0ba-4ce401eec55a\\circuit_studio_verified.png";

  fs.writeFileSync(localPath, buffer);
  fs.writeFileSync(artifactPath, buffer);

  console.log(`Saved screenshot to ${localPath} and ${artifactPath} (${buffer.length} bytes)`);

  ws.close();
  chromeProc.kill();
  process.exit(0);
}

main().catch(err => {
  console.error("Audit error:", err);
  process.exit(1);
});
