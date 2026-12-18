import { spawn } from "child_process";
import fs from "fs";

async function main() {
  console.log("=================================================");
  console.log("  BUILDBENCH COMPREHENSIVE LIVE SYSTEM CHECK     ");
  console.log("=================================================");

  const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
  const userDataDir = "C:\\Users\\anupb\\AppData\\Local\\Temp\\chrome_live_chk_" + Date.now();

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

  const targetRes = await fetch("http://127.0.0.1:9222/json/new?http://localhost:3000/", { method: "PUT" });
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

  const pageErrors = [];
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.method === "Runtime.exceptionThrown") {
      pageErrors.push(msg.params.exceptionDetails?.exception?.description || msg.params.exceptionDetails?.text);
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

  const tests = [
    {
      name: "1. Home Page (/)",
      url: "http://localhost:3000/",
      evaluate: `(() => {
        const header = document.querySelector("header");
        const hero = document.querySelector("h1");
        return {
          rendered: !!header && !!hero,
          heroText: hero ? hero.textContent.trim().slice(0, 40) : null
        };
      })()`
    },
    {
      name: "2. 2D Circuit Studio (/circuit-studio)",
      url: "http://localhost:3000/circuit-studio",
      evaluate: `(() => {
        const svg = document.querySelector("svg.cursor-crosshair");
        const comps = document.querySelectorAll("svg.cursor-crosshair g.cursor-move");
        const wires = document.querySelectorAll("svg.cursor-crosshair g.group.cursor-pointer");
        const badge = Array.from(document.querySelectorAll("button")).find(b => b.textContent.includes("Circuit") || b.textContent.includes("Warning"));
        return {
          rendered: !!svg && comps.length === 3 && wires.length === 3,
          components: comps.length,
          wires: wires.length,
          ercBadge: badge ? badge.textContent.trim() : null
        };
      })()`
    },
    {
      name: "3. 3D Workshop (/workshop-3d)",
      url: "http://localhost:3000/workshop-3d",
      evaluate: `(() => {
        const canvas = document.querySelector("canvas");
        const scene = window.__scene;
        const simBtn = Array.from(document.querySelectorAll("button")).find(b => b.textContent.includes("Simulation"));
        return {
          canvasFound: !!canvas,
          canvasDimensions: canvas ? canvas.clientWidth + "x" + canvas.clientHeight : null,
          threeJsSceneReady: !!scene,
          objectsInScene: scene ? scene.children.length : 0,
          simBtnPresent: !!simBtn
        };
      })()`
    },
    {
      name: "4. Build Engine (/build-engine)",
      url: "http://localhost:3000/build-engine",
      evaluate: `(() => {
        const title = document.querySelector("h1")?.textContent?.trim();
        const tabs = Array.from(document.querySelectorAll("button")).filter(b => b.textContent.includes("Inventory") || b.textContent.includes("Projects"));
        return {
          title,
          tabsCount: tabs.length,
          rendered: !!title
        };
      })()`
    },
    {
      name: "5. Simulation Lab (/simulation-lab)",
      url: "http://localhost:3000/simulation-lab",
      evaluate: `(() => {
        const title = document.querySelector("h1")?.textContent?.trim();
        const calcs = Array.from(document.querySelectorAll("input[type='range']"));
        return {
          title,
          interactiveSliders: calcs.length,
          rendered: calcs.length >= 3
        };
      })()`
    },
    {
      name: "6. Projects Repository (/projects)",
      url: "http://localhost:3000/projects",
      evaluate: `(() => {
        const projectCards = document.querySelectorAll("a[href^='/projects/']");
        return {
          projectCardsCount: projectCards.length,
          rendered: projectCards.length > 0
        };
      })()`
    },
    {
      name: "7. Project Detail (/projects/water-level-controller)",
      url: "http://localhost:3000/projects/water-level-controller",
      evaluate: `(() => {
        const h1 = document.querySelector("h1")?.textContent?.trim();
        const circuitStudioBtn = document.querySelector("a[href*='/circuit-studio']");
        const workshop3dBtn = document.querySelector("a[href*='/workshop-3d']");
        return {
          h1,
          hasCircuitStudioLink: !!circuitStudioBtn,
          has3DWorkshopLink: !!workshop3dBtn
        };
      })()`
    },
    {
      name: "8. Components Library (/components)",
      url: "http://localhost:3000/components",
      evaluate: `(() => {
        const cards = document.querySelectorAll("div.cursor-pointer");
        return {
          componentCards: cards.length,
          rendered: cards.length > 5
        };
      })()`
    }
  ];

  const results = [];
  for (const t of tests) {
    console.log(`Checking ${t.name}...`);
    pageErrors.length = 0;
    await send("Page.navigate", { url: t.url });
    await new Promise((r) => setTimeout(r, 3200));

    const evalRes = await send("Runtime.evaluate", {
      expression: t.evaluate,
      returnByValue: true
    });

    const status = {
      name: t.name,
      url: t.url,
      data: evalRes.result?.value,
      errors: [...pageErrors]
    };
    results.push(status);
    console.log("  Result:", JSON.stringify(status.data));
    if (status.errors.length > 0) {
      console.log("  Errors:", status.errors[0]);
    }
  }

  ws.close();
  chromeProc.kill();

  console.log("\n=================================================");
  console.log("  SYSTEM CHECK COMPLETE");
  console.log("=================================================");
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
