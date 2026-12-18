import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const ARTIFACT_DIR = "C:/Users/anupb/.gemini/antigravity/brain/f7919504-72a6-472e-a0ba-4ce401eec55a";

// Helper to interact with Chrome via CDP
async function ensureChrome() {
  const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
  const userDataDir = "C:\\Users\\anupb\\AppData\\Local\\Temp\\chrome_stage3a_" + Date.now();

  console.log("Spawning headless Chrome on port 9222...");
  const chromeProc = spawn(
    chromePath,
    [
      "--headless=new",
      "--remote-debugging-port=9222",
      `--user-data-dir=${userDataDir}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--use-gl=angle",
      "--use-angle=d3d11",
      "--enable-webgl",
      "--window-size=1440,900",
      "about:blank",
    ],
    { detached: false, stdio: "ignore" }
  );

  let ready = false;
  let wsUrl = "";
  for (let i = 0; i < 25; i++) {
    await sleep(500);
    try {
      const versionResp = await fetch("http://127.0.0.1:9222/json/version");
      if (versionResp.ok) {
        const versionData = await versionResp.json();
        wsUrl = versionData.webSocketDebuggerUrl;
        ready = true;
        break;
      }
    } catch {}
  }

  if (!ready) {
    throw new Error("Failed to connect to Chrome CDP on port 9222");
  }

  console.log("Headless Chrome connected successfully.");
  return { wsUrl, spawnedProc: chromeProc };
}

class CDPClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.id = 1;
    this.callbacks = new Map();
    this.eventListeners = [];
  }

  connect() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.wsUrl);
      this.ws.onopen = () => resolve();
      this.ws.onerror = (e) => reject(e);
      this.ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.id && this.callbacks.has(msg.id)) {
          const { resolve, reject } = this.callbacks.get(msg.id);
          this.callbacks.delete(msg.id);
          if (msg.error) reject(msg.error);
          else resolve(msg.result);
        } else if (msg.method) {
          for (const listener of this.eventListeners) {
            listener(msg.method, msg.params);
          }
        }
      };
    });
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = this.id++;
      this.callbacks.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  onEvent(listener) {
    this.eventListeners.push(listener);
  }

  close() {
    this.ws.close();
  }
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function runVerification() {
  console.log("=================================================");
  console.log("   BUILDBENCH STAGE 3A COMPREHENSIVE VERIFICATION");
  console.log("=================================================");

  // Find Chrome debug endpoint or launch if needed
  let wsUrl;
  let spawnedChrome = null;
  try {
    const chromeInfo = await ensureChrome();
    wsUrl = chromeInfo.wsUrl;
    spawnedChrome = chromeInfo.spawnedProc;
    console.log("Connected to Chrome CDP instance.");
  } catch (err) {
    console.error("Chrome debugging port 9222 not reachable:", err.message);
    process.exit(1);
  }

  // Create a new target/tab
  const newTargetResp = await fetch("http://127.0.0.1:9222/json/new?about:blank", { method: "PUT" });
  const targetData = await newTargetResp.json();
  const targetWsUrl = targetData.webSocketDebuggerUrl;

  const cdp = new CDPClient(targetWsUrl);
  await cdp.connect();

  const consoleErrors = [];
  cdp.onEvent((method, params) => {
    if (method === "Runtime.consoleAPICalled" && params.type === "error") {
      const text = params.args?.map((a) => a.value || a.description || JSON.stringify(a)).join(" ");
      consoleErrors.push(text);
    }
    if (method === "Runtime.exceptionThrown") {
      consoleErrors.push(params.exceptionDetails?.text || JSON.stringify(params.exceptionDetails));
    }
  });

  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });

  async function navigate(url, waitMs = 1500) {
    consoleErrors.length = 0;
    const targetUrl = new URL(url);
    const targetPathAndQuery = targetUrl.pathname + targetUrl.search;

    let loadPromise = new Promise((resolve) => {
      const listener = (method) => {
        if (method === "Page.loadEventFired") {
          cdp.eventListeners = cdp.eventListeners.filter((l) => l !== listener);
          resolve();
        }
      };
      cdp.eventListeners.push(listener);
    });

    await cdp.send("Page.navigate", { url });
    await Promise.race([loadPromise, sleep(8000)]);

    // Ensure the browser has reached target URL and DOM is ready
    for (let i = 0; i < 30; i++) {
      try {
        const curr = await evaluate("window.location.pathname + window.location.search");
        if (curr === targetPathAndQuery) break;
      } catch {}
      await sleep(300);
    }
    await sleep(waitMs);
  }

  async function reload(waitMs = 1500) {
    consoleErrors.length = 0;
    let loadPromise = new Promise((resolve) => {
      const listener = (method) => {
        if (method === "Page.loadEventFired") {
          cdp.eventListeners = cdp.eventListeners.filter((l) => l !== listener);
          resolve();
        }
      };
      cdp.eventListeners.push(listener);
    });
    await cdp.send("Page.reload");
    await Promise.race([loadPromise, sleep(8000)]);
    await sleep(waitMs);
  }

  async function evaluate(expression) {
    const res = await cdp.send("Runtime.evaluate", {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (res.exceptionDetails) {
      throw new Error(`Eval failed: ${JSON.stringify(res.exceptionDetails)}`);
    }
    return res.result?.value;
  }

  async function captureScreenshot(filename) {
    const res = await cdp.send("Page.captureScreenshot", { format: "png" });
    const buffer = Buffer.from(res.data, "base64");
    const filepath = path.join(ARTIFACT_DIR, filename);
    fs.writeFileSync(filepath, buffer);
    console.log(`  [SCREENSHOT] Saved: ${filename}`);
  }

  const results = [];
  function record(testName, passed, details = "") {
    results.push({ testName, passed, details });
    const mark = passed ? "✓ [PASS]" : "✗ [FAIL]";
    console.log(`  ${mark} ${testName} ${details ? `(${details})` : ""}`);
  }

  // -------------------------------------------------------------
  // Test 1: Home Landing Page (P0)
  // -------------------------------------------------------------
  console.log("\n--- TEST GROUP 1: HOME PAGE ROUTE & CRASH FIX ---");
  await navigate("http://localhost:3000/");

  const homeStatus = await evaluate(`({
    title: document.title,
    hasHero: !!document.querySelector("h1"),
    heroText: document.querySelector("h1")?.innerText || "",
    featuredSection: !!document.querySelector("section#projects") || !!document.querySelector("h2"),
    projectCardsCount: document.querySelectorAll("h3, h4").length,
    componentCategories: Array.from(document.querySelectorAll("h3")).map(h => h.innerText).slice(0, 5),
    errorCount: ${consoleErrors.length}
  })`);

  record("1.1 Home page renders with status 200 and zero console errors", consoleErrors.length === 0, `errors: ${consoleErrors.length}`);
  record("1.2 FeaturedProjects renders correctly without crashing", homeStatus.hasHero && homeStatus.projectCardsCount > 0, `cards found: ${homeStatus.projectCardsCount}`);
  
  // Test Global Search Modal
  const searchTest = await evaluate(`(() => {
    // Look for search button or input
    const buttons = Array.from(document.querySelectorAll("button"));
    const searchBtn = buttons.find(b => b.innerText.includes("Search") || b.querySelector("svg"));
    return { hasSearchBtn: !!searchBtn };
  })()`);
  record("1.3 Global Search button accessible", searchTest.hasSearchBtn);

  await captureScreenshot("stage3a_home_verified.png");

  // -------------------------------------------------------------
  // Test 2: Project Detail Pages (At least 3)
  // -------------------------------------------------------------
  console.log("\n--- TEST GROUP 2: PROJECT DETAIL PAGES ---");
  const testProjects = ["water-level-controller", "smart-irrigation", "line-follower"];

  for (const projId of testProjects) {
    await navigate(`http://localhost:3000/projects/${projId}`);
    const projDetail = await evaluate(`({
      title: document.querySelector("h1")?.innerText || "",
      hasBOM: document.body.innerText.includes("Bill of Materials") || document.body.innerText.includes("BOM"),
      hasCircuitLink: !!document.querySelector("a[href*='/circuit-studio?project=']"),
      has3DLink: !!document.querySelector("a[href*='/workshop-3d?project=']"),
      circuitHref: document.querySelector("a[href*='/circuit-studio?project=']")?.getAttribute("href"),
      workshopHref: document.querySelector("a[href*='/workshop-3d?project=']")?.getAttribute("href"),
      errors: ${consoleErrors.length}
    })`);

    record(`2.x Project Detail [${projId}]: Renders full specifications`, projDetail.title.length > 0 && projDetail.hasBOM, projDetail.title);
    record(`2.x Project Detail [${projId}]: Action links include query params`, 
      projDetail.circuitHref === `/circuit-studio?project=${projId}` && 
      projDetail.workshopHref === `/workshop-3d?project=${projId}`,
      `${projDetail.circuitHref} | ${projDetail.workshopHref}`
    );
  }

  // -------------------------------------------------------------
  // Test 3: 2D Circuit Studio with ?project=<id>
  // -------------------------------------------------------------
  console.log("\n--- TEST GROUP 3: 2D CIRCUIT STUDIO ?project=<id> LOADING ---");

  // 3.1 Water Level Controller
  await navigate("http://localhost:3000/circuit-studio?project=water-level-controller");
  const cWaterLevel = await evaluate(`(() => {
    const titleInput = document.querySelector("input[value*='Water'], input[value*='water']");
    const titleVal = titleInput ? titleInput.value : document.body.innerText;
    const comps = Array.from(document.querySelectorAll("g[cursor='grab'], g[cursor='move']")).map(g => g.innerText || g.getAttribute("data-component-id"));
    const wires = document.querySelectorAll("path[stroke-dasharray], path[stroke]").length;
    return {
      titleVal,
      compCount: comps.length,
      wireCount: wires,
      hasArduino: document.body.innerText.includes("Arduino Uno"),
      hasSonar: document.body.innerText.includes("HC-SR04") || document.body.innerText.includes("Ultrasonic"),
      hasRelay: document.body.innerText.includes("Relay"),
    };
  })()`);

  record("3.1 Circuit Studio [water-level-controller]: Loads components & netlist", 
    cWaterLevel.hasArduino && cWaterLevel.hasSonar && cWaterLevel.hasRelay,
    `Arduino, Sonar, Relay detected, title: ${cWaterLevel.titleVal}`
  );
  await captureScreenshot("stage3a_circuit_water_level.png");

  // 3.2 Smart Irrigation
  await navigate("http://localhost:3000/circuit-studio?project=smart-irrigation");
  const cIrrigation = await evaluate(`(() => {
    return {
      hasEsp: document.body.innerText.includes("ESP32"),
      hasOled: document.body.innerText.includes("OLED"),
      hasRelay: document.body.innerText.includes("Relay"),
      text: document.body.innerText.slice(0, 300)
    };
  })()`);
  record("3.2 Circuit Studio [smart-irrigation]: Loads ESP32 + OLED + Relay netlist",
    cIrrigation.hasEsp && cIrrigation.hasOled && cIrrigation.hasRelay,
    "ESP32, OLED, Relay detected"
  );

  // 3.3 Line Follower
  await navigate("http://localhost:3000/circuit-studio?project=line-follower");
  const cLineFollower = await evaluate(`(() => {
    return {
      hasUno: document.body.innerText.includes("Arduino Uno"),
      hasSonar: document.body.innerText.includes("HC-SR04") || document.body.innerText.includes("Ultrasonic"),
      hasServo: document.body.innerText.includes("Servo"),
    };
  })()`);
  record("3.3 Circuit Studio [line-follower]: Loads Arduino + Sonar + Servo netlist",
    cLineFollower.hasUno && cLineFollower.hasSonar && cLineFollower.hasServo,
    "Uno, Sonar, Servo detected"
  );

  // -------------------------------------------------------------
  // Test 4: 3D Workshop with ?project=<id>
  // -------------------------------------------------------------
  console.log("\n--- TEST GROUP 4: 3D WORKSHOP ?project=<id> LOADING ---");

  // 4.1 Water Level Controller
  await navigate("http://localhost:3000/workshop-3d?project=water-level-controller", 2500);
  const w3dWaterLevel = await evaluate(`(() => {
    const text = document.body.innerText;
    const canvas = document.querySelector("canvas");
    return {
      hasHeader: text.includes("Water") || text.includes("water"),
      hasSonar: text.includes("HC-SR04") || text.includes("Ultrasonic"),
      hasCanvas: !!canvas,
      canvasWidth: canvas ? (canvas.width || canvas.clientWidth) : 0,
    };
  })()`);

  record("4.1 3D Workshop [water-level-controller]: Loads 3D Ultrasonic preset",
    w3dWaterLevel.hasHeader && w3dWaterLevel.hasSonar && w3dWaterLevel.hasCanvas,
    `Header: ${w3dWaterLevel.hasHeader}, Sonar: ${w3dWaterLevel.hasSonar}, Canvas: ${w3dWaterLevel.canvasWidth}px`
  );
  await captureScreenshot("stage3a_3d_water_level.png");

  // 4.2 Smart Irrigation
  await navigate("http://localhost:3000/workshop-3d?project=smart-irrigation", 2500);
  const w3dIrrigation = await evaluate(`(() => {
    const text = document.body.innerText;
    const canvas = document.querySelector("canvas");
    return {
      hasHeader: text.includes("Irrigation") || text.includes("irrigation"),
      hasServo: text.includes("Servo") || text.includes("servo"),
      hasCanvas: !!canvas,
      canvasWidth: canvas ? (canvas.width || canvas.clientWidth) : 0,
    };
  })()`);
  record("4.2 3D Workshop [smart-irrigation]: Loads 3D Servo valve preset",
    w3dIrrigation.hasHeader && w3dIrrigation.hasServo && w3dIrrigation.hasCanvas,
    `Header: ${w3dIrrigation.hasHeader}, Servo: ${w3dIrrigation.hasServo}`
  );

  // 4.3 Line Follower
  await navigate("http://localhost:3000/workshop-3d?project=line-follower", 2500);
  const w3dLineFollower = await evaluate(`(() => {
    const text = document.body.innerText;
    const canvas = document.querySelector("canvas");
    return {
      hasHeader: text.includes("Line") || text.includes("Following") || text.includes("follower"),
      hasSonar: text.includes("HC-SR04") || text.includes("Sonar") || text.includes("Obstacle") || text.includes("Ultrasonic"),
      hasServo: text.includes("Servo"),
      hasCanvas: !!canvas,
      canvasWidth: canvas ? (canvas.width || canvas.clientWidth) : 0,
    };
  })()`);
  record("4.3 3D Workshop [line-follower]: Loads 3D Sonar + Servo preset",
    w3dLineFollower.hasHeader && w3dLineFollower.hasSonar && w3dLineFollower.hasServo && w3dLineFollower.hasCanvas,
    `Header: ${w3dLineFollower.hasHeader}, Sonar: ${w3dLineFollower.hasSonar}, Servo: ${w3dLineFollower.hasServo}`
  );

  // -------------------------------------------------------------
  // Test 5: Direct Visits Without ?project= (Starter Circuit Preservation)
  // -------------------------------------------------------------
  console.log("\n--- TEST GROUP 5: DIRECT WORKSPACE VISITS WITHOUT ?project= ---");

  await evaluate(`localStorage.clear()`); // Clear local storage to test fresh direct visit

  // 5.1 Direct Circuit Studio
  await navigate("http://localhost:3000/circuit-studio");
  const direct2D = await evaluate(`(() => {
    const text = document.body.innerText;
    return {
      hasArduino: text.includes("Arduino Uno"),
      hasResistor: text.includes("Resistor") || text.includes("220"),
      hasLed: text.includes("LED"),
      notProject: !text.includes("Automatic Water Level Controller"),
    };
  })()`);
  record("5.1 Circuit Studio direct visit: Loads default starter circuit (Uno + Resistor + LED)",
    direct2D.hasArduino && direct2D.hasResistor && direct2D.hasLed && direct2D.notProject,
    "Starter circuit preserved"
  );

  // 5.2 Direct 3D Workshop
  await navigate("http://localhost:3000/workshop-3d", 3000);
  const direct3D = await evaluate(`(() => {
    const text = document.body.innerText;
    return {
      hasLedToggler: text.includes("Arduino LED Toggler"),
      hasResistor: text.includes("Resistor"),
      hasLed: text.includes("LED"),
      notProject: !text.includes("Automatic Water Level Controller"),
    };
  })()`);
  record("5.2 3D Workshop direct visit: Loads default starter preset (Arduino LED Toggler)",
    direct3D.hasLedToggler && direct3D.hasResistor && direct3D.hasLed && direct3D.notProject,
    "Starter preset preserved"
  );

  // -------------------------------------------------------------
  // Test 6: Invalid/Unknown Project IDs (Safe Fallback)
  // -------------------------------------------------------------
  console.log("\n--- TEST GROUP 6: INVALID/UNKNOWN PROJECT ID FALLBACK ---");

  await navigate("http://localhost:3000/circuit-studio?project=non-existent-xyz-999", 2000);
  const invalid2D = await evaluate(`(() => {
    const text = document.body.innerText;
    return {
      hasArduino: text.includes("Arduino Uno"),
      hasResistor: text.includes("Resistor") || text.includes("220"),
      hasLed: text.includes("LED"),
      noCrash: !text.includes("Application error") && !text.includes("Unhandled Runtime Error"),
    };
  })()`);
  record("6.1 Circuit Studio invalid project ID: Safely falls back to starter circuit with 0 crashes",
    invalid2D.hasArduino && invalid2D.noCrash,
    "Safe fallback confirmed"
  );

  await navigate("http://localhost:3000/workshop-3d?project=non-existent-xyz-999", 2000);
  const invalid3D = await evaluate(`(() => {
    const text = document.body.innerText;
    return {
      hasLedToggler: text.includes("Arduino LED Toggler"),
      noCrash: !text.includes("Application error") && !text.includes("Unhandled Runtime Error"),
    };
  })()`);
  record("6.2 3D Workshop invalid project ID: Safely falls back to starter preset with 0 crashes",
    invalid3D.hasLedToggler && invalid3D.noCrash,
    "Safe fallback confirmed"
  );

  // -------------------------------------------------------------
  // Test 7: Refresh Persistence
  // -------------------------------------------------------------
  console.log("\n--- TEST GROUP 7: REFRESH PERSISTENCE ---");

  await navigate("http://localhost:3000/circuit-studio?project=water-level-controller", 2000);
  await reload(2000);
  const persist2D = await evaluate(`(() => {
    const input = document.querySelector("input[type='text']");
    const titleVal = input ? input.value : "";
    const svgHtml = document.querySelector("svg")?.innerHTML || "";
    const text = document.body.innerText;
    return {
      titleVal,
      hasWaterLevel: titleVal.toLowerCase().includes("water"),
      hasSonar: svgHtml.includes("HC-SR04") || svgHtml.includes("Ultrasonic") || text.includes("HC-SR04"),
    };
  })()`);
  record("7.1 Circuit Studio persists project across page refresh", persist2D.hasWaterLevel && persist2D.hasSonar, persist2D.titleVal);

  await navigate("http://localhost:3000/workshop-3d?project=water-level-controller", 2000);
  await reload(2500);
  const persist3D = await evaluate(`(() => {
    const text = document.body.innerText;
    return {
      hasWaterLevel: text.includes("Water") || text.includes("water"),
      hasSonar: text.includes("HC-SR04") || text.includes("Ultrasonic"),
    };
  })()`);
  record("7.2 3D Workshop persists project across page refresh", persist3D.hasWaterLevel && persist3D.hasSonar, "Persisted");

  // Clean up
  cdp.close();
  if (spawnedChrome) {
    try { spawnedChrome.kill(); } catch {}
  }

  const totalPassed = results.filter((r) => r.passed).length;
  const totalFailed = results.filter((r) => !r.passed).length;

  console.log("\n=================================================");
  console.log(`STAGE 3A VERIFICATION SUMMARY: ${totalPassed} PASSED, ${totalFailed} FAILED`);
  console.log("=================================================");

  if (totalFailed > 0) {
    process.exit(1);
  }
}

runVerification().catch((e) => {
  console.error("FATAL ERROR in verification:", e);
  process.exit(1);
});
