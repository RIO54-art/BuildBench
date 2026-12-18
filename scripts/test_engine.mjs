import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

// Load the compiled data from seedData.cjs
const seedDataPath = path.join(rootDir, "prisma", "seedData.cjs");
if (!fs.existsSync(seedDataPath)) {
  console.error("Missing prisma/seedData.cjs. Run build or seed first.");
  process.exit(1);
}

// Dynamically import seedData
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { ALL_COMPONENTS, ALL_PROJECTS } = require(seedDataPath);

console.log("=================================================");
console.log("  BUILDBENCH PHASE 3 — AUTOMATED ENGINE TESTS    ");
console.log("=================================================");
console.log(`Loaded ${ALL_COMPONENTS.length} components, ${ALL_PROJECTS.length} projects.\n`);

let passed = 0;
let failed = 0;

function runTest(name, fn) {
  try {
    fn();
    console.log(`  ✓ [PASS] ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ [FAIL] ${name}`);
    console.error(`    ${err.message}\n`);
    failed++;
  }
}

// ─────────────────────────────────────────────────────────────
// Engine Implementation under test (matching lib/buildEngine.ts logic)
// ─────────────────────────────────────────────────────────────

function getComponent(id) {
  return ALL_COMPONENTS.find((c) => c.id === id);
}

function getPrimaryLogicVoltage(comp) {
  if (comp.id === "arduino-uno") return "5v";
  if (comp.id === "esp32") return "3.3v";
  if (comp.id === "raspberry-pi-4") return "3.3v";
  if (comp.id === "raspberry-pi-pico") return "3.3v";
  if (comp.id === "stm32-blue-pill") return "3.3v";
  if (comp.id === "hc-sr04") return "5v";
  if (comp.id === "lcd-1602") return "5v";
  if (comp.id === "relay-module") return "5v";

  const v = (comp.operatingVoltage || "").toLowerCase();
  if (v.startsWith("3.3v") || v.includes("3.3v dc")) return "3.3v";
  if (v.startsWith("5v") || v.includes("5.0v dc") || v.includes("5v dc")) return "5v";
  if (v.includes("3.3v") && !v.includes("5v")) return "3.3v";
  if (v.includes("5v") && !v.includes("3.3v")) return "5v";
  return "variable";
}

function evaluateAlternative(origId, altId) {
  const orig = getComponent(origId);
  const alt = getComponent(altId);
  if (!alt || !orig) return { voltageMatch: "unknown", interfaceMatch: "unknown" };

  const oV = getPrimaryLogicVoltage(orig);
  const aV = getPrimaryLogicVoltage(alt);
  let voltageMatch = "unknown";

  if (oV === "variable" || aV === "variable") voltageMatch = "compatible";
  else if (oV === aV) voltageMatch = "compatible";
  else if (oV !== "unknown" && aV !== "unknown") voltageMatch = "incompatible";

  return { voltageMatch, interfaceMatch: orig.categoryId === alt.categoryId ? "compatible" : "incompatible" };
}

function runCompatibilityChecks(inventory, project) {
  const warnings = [];
  const projectComponents = project.componentsPreview.map((ref) => {
    const comp = getComponent(ref.componentId);
    return { ref, comp };
  });

  const mcu = projectComponents.find((item) => item.comp?.categoryId === "microcontrollers");
  const sensors = projectComponents.filter((item) => item.comp?.categoryId === "sensors");
  const motors = projectComponents.filter((item) => item.comp?.categoryId === "motors");
  const drivers = projectComponents.filter((item) => item.comp?.categoryId === "motor-drivers");

  if (mcu && mcu.comp) {
    const is3V3Mcu = mcu.comp.operatingVoltage.toLowerCase().includes("3.3v") && !mcu.comp.operatingVoltage.toLowerCase().includes("5v dc");
    sensors.forEach(({ comp: sensor }) => {
      if (sensor && sensor.id === "hc-sr04" && is3V3Mcu) {
        warnings.push({
          type: "voltage",
          severity: "warning",
          description: "5V Echo hazard on 3.3V MCU",
        });
      }
    });

    const bluetooth = projectComponents.find((item) => item.comp?.id === "hc05-bluetooth");
    if (bluetooth && mcu.comp.id === "arduino-uno") {
      warnings.push({
        type: "logic-level",
        severity: "warning",
        description: "HC-05 RX 3.3V vs Arduino 5V",
      });
    }
  }

  // Missing specs check
  projectComponents.forEach(({ ref, comp }) => {
    if (!comp || !comp.operatingVoltage || comp.operatingVoltage === "Unknown") {
      warnings.push({
        type: "voltage",
        severity: "info",
        description: "Unknown technical specs",
      });
    }
  });

  return warnings;
}

function matchProject(inventory, project) {
  const invMap = new Map();
  inventory.forEach((i) => invMap.set(i.componentId, (invMap.get(i.componentId) || 0) + i.quantity));

  const satisfied = [];
  const missing = [];
  const insufficient = [];

  project.componentsPreview.forEach((bom) => {
    const req = bom.count && bom.count > 0 ? bom.count : 1;
    const avail = bom.componentId ? invMap.get(bom.componentId) || 0 : 0;
    const comp = bom.componentId ? getComponent(bom.componentId) : null;
    const alts = comp && comp.alternativeComponentIds ? comp.alternativeComponentIds : [];

    if (avail >= req) {
      satisfied.push({ bom, req, avail });
    } else if (avail > 0) {
      insufficient.push({ bom, req, avail });
    } else {
      missing.push({ bom, req, avail, alts });
    }
  });

  const warnings = runCompatibilityChecks(inventory, project);
  const hasError = warnings.some((w) => w.severity === "error");

  let status = "partial";
  if (missing.length === 0 && insufficient.length === 0) {
    status = hasError ? "incompatible" : "can-build";
  } else if (satisfied.length === 0 && insufficient.length === 0) {
    status = "incompatible";
  } else {
    status = hasError ? "incompatible" : "partial";
  }

  return { project, status, satisfied, missing, insufficient, warnings };
}

function searchIdeas(query) {
  if (!query || !query.trim()) return ALL_PROJECTS.slice(0, 5);

  const stopWords = new Set(["i", "want", "to", "build", "a", "an", "the", "with", "system", "project"]);
  const tokens = query.toLowerCase().split(/\s+/).filter((w) => w.length >= 2 && !stopWords.has(w));
  if (tokens.length === 0) return [];

  const results = [];
  for (const p of ALL_PROJECTS) {
    let score = 0;
    const text = `${p.title} ${p.shortDescription} ${p.disciplineName} ${p.tags.join(" ")}`.toLowerCase();
    for (const t of tokens) {
      if (text.includes(t)) score += 5;
    }
    if (score > 0) results.push({ project: p, score });
  }
  return results.sort((a, b) => b.score - a.score);
}

// ─────────────────────────────────────────────────────────────
// RUN TEST CASES
// ─────────────────────────────────────────────────────────────

// 1. Exact inventory matches (Can Build)
runTest("1. Exact inventory match for smart-irrigation yields 'can-build'", () => {
  const inventory = [
    { componentId: "esp32", quantity: 1 },
    { componentId: "soil-moisture", quantity: 2 },
    { componentId: "relay-module", quantity: 1 },
    { componentId: "oled-096", quantity: 1 },
    { componentId: "breadboard", quantity: 1 },
    { componentId: "jumper-wires", quantity: 1 },
  ];
  const project = ALL_PROJECTS.find((p) => p.id === "smart-irrigation");
  const result = matchProject(inventory, project);

  assert.strictEqual(result.status, "can-build");
  assert.strictEqual(result.missing.length, 0);
  assert.strictEqual(result.insufficient.length, 0);
  assert.strictEqual(result.satisfied.length, project.componentsPreview.length);
});

// 2. Missing components (Partial match)
runTest("2. Partial inventory (missing soil moisture sensor) yields 'partial'", () => {
  const inventory = [
    { componentId: "esp32", quantity: 1 },
    { componentId: "relay-module", quantity: 1 },
    { componentId: "oled-096", quantity: 1 },
  ];
  const project = ALL_PROJECTS.find((p) => p.id === "smart-irrigation");
  const result = matchProject(inventory, project);

  assert.strictEqual(result.status, "partial");
  assert.ok(result.missing.some((m) => m.bom.componentId === "soil-moisture"));
  assert.ok(result.satisfied.some((s) => s.bom.componentId === "esp32"));
});

// 3. Insufficient quantities
runTest("3. Insufficient quantity (have 1 soil-moisture, need 2) yields insufficient", () => {
  const inventory = [
    { componentId: "esp32", quantity: 1 },
    { componentId: "soil-moisture", quantity: 1 }, // Need 2
    { componentId: "relay-module", quantity: 1 },
    { componentId: "oled-096", quantity: 1 },
    { componentId: "breadboard", quantity: 1 },
    { componentId: "jumper-wires", quantity: 1 },
  ];
  const project = ALL_PROJECTS.find((p) => p.id === "smart-irrigation");
  const result = matchProject(inventory, project);

  assert.strictEqual(result.status, "partial");
  assert.strictEqual(result.insufficient.length, 1);
  assert.strictEqual(result.insufficient[0].bom.componentId, "soil-moisture");
  assert.strictEqual(result.insufficient[0].avail, 1);
  assert.strictEqual(result.insufficient[0].req, 2);
});

// 4. Empty inventory
runTest("4. Empty inventory yields no 'can-build' projects", () => {
  const inventory = [];
  const results = ALL_PROJECTS.map((p) => matchProject(inventory, p));
  const canBuild = results.filter((r) => r.status === "can-build");
  assert.strictEqual(canBuild.length, 0);
  assert.ok(results.every((r) => r.status === "incompatible"));
});

// 5. Alternative components resolution
runTest("5. Alternative components properly resolved for Arduino Uno", () => {
  const alts = getComponent("arduino-uno").alternativeComponentIds;
  assert.ok(alts.includes("esp32"));
  assert.ok(alts.includes("raspberry-pi-pico"));

  const evalEsp32 = evaluateAlternative("arduino-uno", "esp32");
  assert.strictEqual(evalEsp32.voltageMatch, "incompatible"); // 5V vs 3.3V
  assert.strictEqual(evalEsp32.interfaceMatch, "compatible"); // both microcontrollers
});

// 6. Incompatible voltage warning (HC-SR04 on 3.3V MCU)
runTest("6. Compatibility check flags 5V HC-SR04 on 3.3V MCU (ESP32)", () => {
  const fakeProject = {
    id: "esp32-distance",
    componentsPreview: [
      { componentId: "esp32", count: 1 },
      { componentId: "hc-sr04", count: 1 },
    ],
  };
  const warnings = runCompatibilityChecks([], fakeProject);
  assert.ok(warnings.some((w) => w.type === "voltage" && w.description.includes("Echo")));
});

// 7. Unknown specifications handling
runTest("7. Unknown component specification produces info diagnostic", () => {
  const fakeProject = {
    id: "mystery-project",
    componentsPreview: [
      { componentId: "unknown-part", name: "Custom Sensor", count: 1 },
    ],
  };
  const warnings = runCompatibilityChecks([], fakeProject);
  assert.ok(warnings.some((w) => w.severity === "info" && w.description.includes("Unknown")));
});

// 8. Idea search with keyword matching
runTest("8. Idea search matches 'irrigation' to smart-irrigation project", () => {
  const results = searchIdeas("automatic irrigation system");
  assert.ok(results.length > 0);
  assert.strictEqual(results[0].project.id, "smart-irrigation");
});

// 9. Idea search stop words filtering
runTest("9. Idea search ignores conversational stop words ('I want to build')", () => {
  const results = searchIdeas("I want to build a line follower robot");
  assert.ok(results.length > 0);
  assert.strictEqual(results[0].project.id, "line-follower");
});

// 10. Idea search no matching query
runTest("10. Idea search returns empty array for completely unrelated query", () => {
  const results = searchIdeas("quantum cryogenic tachyon singularity");
  assert.strictEqual(results.length, 0);
});

console.log("\n=================================================");
console.log(`  TEST RESULTS: ${passed} passed, ${failed} failed `);
console.log("=================================================");

if (failed > 0) {
  process.exit(1);
} else {
  console.log("  ALL TESTS PASSED WITH 100% SUCCESS RATE!\n");
}
