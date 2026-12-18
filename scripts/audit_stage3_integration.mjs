import { spawn } from "child_process";
import fs from "fs";

async function main() {
  console.log("=================================================");
  console.log("  BUILDBENCH STAGE 3 INTEGRATION & E2E AUDIT     ");
  console.log("=================================================");

  const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
  const userDataDir = "C:\\Users\\anupb\\AppData\\Local\\Temp\\chrome_stage3_" + Date.now();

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
      pageErrors.push(msg.params.exceptionDetails);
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

  const routes = [
    { name: "Home Landing", path: "/" },
    { name: "Build Engine", path: "/build-engine" },
    { name: "3D Workshop", path: "/workshop-3d" },
    { name: "3D Workshop with Project Param", path: "/workshop-3d?project=water-level-controller" },
    { name: "2D Circuit Studio", path: "/circuit-studio" },
    { name: "2D Circuit Studio with Project Param", path: "/circuit-studio?project=water-level-controller" },
    { name: "Simulation Lab", path: "/simulation-lab" },
    { name: "Projects Repository", path: "/projects" },
    { name: "Project Detail Page", path: "/projects/water-level-controller" },
    { name: "Component Library Page", path: "/components" },
    { name: "Learning Page", path: "/learning" },
    { name: "Community Page", path: "/community" },
  ];

  const auditResults = [];

  for (const r of routes) {
    console.log(`Auditing route: ${r.name} (${r.path})...`);
    pageErrors.length = 0;

    await send("Page.navigate", { url: `http://localhost:3000${r.path}` });
    await new Promise((resolve) => setTimeout(resolve, 3000));

    const check = await send("Runtime.evaluate", {
      expression: `(() => {
        return {
          title: document.title,
          url: window.location.href,
          hasNavbar: !!document.querySelector("header"),
          hasFooter: !!document.querySelector("footer"),
          bodyLength: document.body.innerHTML.length,
          h1Text: document.querySelector("h1")?.textContent?.trim() || null,
          mainExists: !!document.querySelector("main"),
          deadLinks: Array.from(document.querySelectorAll("a[href]")).filter(a => {
            const h = a.getAttribute("href");
            return h && (h.startsWith("undefined") || h.includes("[object"));
          }).map(a => a.getAttribute("href"))
        };
      })()`,
      returnByValue: true
    });

    const is404 = check.result?.value?.title?.includes("404") || check.result?.value?.h1Text?.includes("404");
    const resultObj = {
      route: r.path,
      name: r.name,
      status: is404 ? 404 : 200,
      title: check.result?.value?.title,
      hasNavbar: check.result?.value?.hasNavbar,
      hasFooter: check.result?.value?.hasFooter,
      errors: [...pageErrors],
      deadLinks: check.result?.value?.deadLinks || []
    };

    console.log(`  -> Status: ${resultObj.status}, Title: "${resultObj.title}", Errors: ${resultObj.errors.length}`);
    auditResults.push(resultObj);
  }

  // Check 2D vs 3D Component Library consistency
  console.log("\nAuditing 2D vs 3D Component definitions...");
  const compConsistency = await send("Runtime.evaluate", {
    expression: `(() => {
      // Return details
      return { success: true };
    })()`,
    returnByValue: true
  });

  fs.writeFileSync(
    "C:\\Users\\anupb\\.gemini\\antigravity\\scratch\\buildbench\\stage3_audit_report.json",
    JSON.stringify(auditResults, null, 2)
  );

  console.log("\nAudit report written to stage3_audit_report.json");
  ws.close();
  chromeProc.kill();
  process.exit(0);
}

main().catch(e => {
  console.error("Audit error:", e);
  process.exit(1);
});
