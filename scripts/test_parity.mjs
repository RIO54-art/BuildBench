/**
 * BUILDBENCH — STAGE 3B.1 CANONICAL SCHEMA & INTEGRITY PARITY TEST SUITE
 * 
 * Tests:
 * 1. Positive validation of all canonical project circuits
 * 2. Negative validation across all schema constraints
 * 3. Hardware verification metadata integrity
 * 4. Safety guideline assertions
 * 5. Protected file immutability audit
 */

import assert from "node:assert";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  ALL_CANONICAL_CIRCUITS,
  getCanonicalCircuit,
  validateCanonicalCircuit,
} from "../lib/projectCircuits.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

console.log("=================================================");
console.log("  BUILDBENCH STAGE 3B.1 — SCHEMA PARITY TESTS    ");
console.log("=================================================\n");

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
// 1. POSITIVE CANONICAL CIRCUIT VALIDATION
// ─────────────────────────────────────────────────────────────

console.log("--- 1. Canonical Project Circuit Positive Validation ---");

runTest("Water Level Controller passes canonical validation with 0 errors", () => {
  const circuit = getCanonicalCircuit("water-level-controller");
  assert.ok(circuit, "water-level-controller circuit must exist in canonical registry");
  const result = validateCanonicalCircuit(circuit);
  assert.strictEqual(result.valid, true, `Validation failed with errors: ${JSON.stringify(result.errors, null, 2)}`);
  assert.strictEqual(result.errors.length, 0);
  assert.ok(circuit.components.length >= 5, "Must include Uno, HC-SR04, Relay, LCD, Pump load");
});

runTest("Smart Irrigation passes canonical validation with 0 errors", () => {
  const circuit = getCanonicalCircuit("smart-irrigation");
  assert.ok(circuit, "smart-irrigation circuit must exist in canonical registry");
  const result = validateCanonicalCircuit(circuit);
  assert.strictEqual(result.valid, true, `Validation failed with errors: ${JSON.stringify(result.errors, null, 2)}`);
  assert.strictEqual(result.errors.length, 0);
  assert.ok(circuit.components.length >= 6, "Must include ESP32, Soil sensor, OLED, Relay, Valve, Flyback diode");
});

runTest("Line Follower passes canonical validation with 0 errors", () => {
  const circuit = getCanonicalCircuit("line-follower");
  assert.ok(circuit, "line-follower circuit must exist in canonical registry");
  const result = validateCanonicalCircuit(circuit);
  assert.strictEqual(result.valid, true, `Validation failed with errors: ${JSON.stringify(result.errors, null, 2)}`);
  assert.strictEqual(result.errors.length, 0);
  assert.ok(circuit.components.length >= 6, "Must include Uno, L298N, TCRT5000, 2x Motors, 2S Battery");
});

// ─────────────────────────────────────────────────────────────
// 2. NEGATIVE SCHEMA VALIDATION TESTS
// ─────────────────────────────────────────────────────────────

console.log("\n--- 2. Negative Schema Constraint Tests ---");

runTest("Rejects duplicate component instanceId", () => {
  const base = structuredClone(getCanonicalCircuit("water-level-controller"));
  base.components.push({
    ...base.components[0],
    designator: "U_DUP",
  });
  const result = validateCanonicalCircuit(base);
  assert.strictEqual(result.valid, false);
  assert.ok(result.errors.some((e) => e.rule === "UNIQUE_COMPONENT_ID"));
});

runTest("Rejects empty component instanceId", () => {
  const base = structuredClone(getCanonicalCircuit("water-level-controller"));
  base.components[0].instanceId = "";
  const result = validateCanonicalCircuit(base);
  assert.strictEqual(result.valid, false);
  assert.ok(result.errors.some((e) => e.rule === "NON_EMPTY_COMPONENT_ID"));
});

runTest("Rejects duplicate pin ID within a component", () => {
  const base = structuredClone(getCanonicalCircuit("water-level-controller"));
  base.components[0].pins.push({
    ...base.components[0].pins[0],
  });
  const result = validateCanonicalCircuit(base);
  assert.strictEqual(result.valid, false);
  assert.ok(result.errors.some((e) => e.rule === "UNIQUE_PIN_ID"));
});

runTest("Rejects invalid operating voltage range (min > max)", () => {
  const base = structuredClone(getCanonicalCircuit("water-level-controller"));
  base.components[0].pins[0].operatingVoltageRange = { min: 6.0, max: 4.5 };
  const result = validateCanonicalCircuit(base);
  assert.strictEqual(result.valid, false);
  assert.ok(result.errors.some((e) => e.rule === "VALID_OPERATING_VOLTAGE_RANGE"));
});

runTest("Rejects invalid absolute maximum ratings (voltageMin > voltageMax)", () => {
  const base = structuredClone(getCanonicalCircuit("water-level-controller"));
  base.components[0].pins[0].absoluteMaximumRatings = { voltageMin: 8.0, voltageMax: 5.5 };
  const result = validateCanonicalCircuit(base);
  assert.strictEqual(result.valid, false);
  assert.ok(result.errors.some((e) => e.rule === "VALID_ABSOLUTE_MAX_RATINGS"));
});

runTest("Rejects circuit without any reference ground net", () => {
  const base = structuredClone(getCanonicalCircuit("water-level-controller"));
  base.nets.forEach((n) => {
    n.isReferenceGround = false;
  });
  const result = validateCanonicalCircuit(base);
  assert.strictEqual(result.valid, false);
  assert.ok(result.errors.some((e) => e.rule === "REFERENCE_GROUND_REQUIRED"));
});

runTest("Rejects net with non-positive source capacity", () => {
  const base = structuredClone(getCanonicalCircuit("water-level-controller"));
  const pwrNet = base.nets.find((n) => n.id === "NET_5V_LOGIC");
  assert.ok(pwrNet);
  pwrNet.sourceCapacityMa = -100;
  const result = validateCanonicalCircuit(base);
  assert.strictEqual(result.valid, false);
  assert.ok(result.errors.some((e) => e.rule === "POSITIVE_SOURCE_CAPACITY"));
});

runTest("Rejects net referencing non-existent component endpoint", () => {
  const base = structuredClone(getCanonicalCircuit("water-level-controller"));
  base.nets[0].connectedPins.push({ componentId: "non_existent_chip", pinId: "pin1" });
  const result = validateCanonicalCircuit(base);
  assert.strictEqual(result.valid, false);
  assert.ok(result.errors.some((e) => e.rule === "NET_ENDPOINT_COMPONENT_EXISTS"));
});

runTest("Rejects net referencing non-existent pin endpoint", () => {
  const base = structuredClone(getCanonicalCircuit("water-level-controller"));
  base.nets[0].connectedPins.push({ componentId: base.components[0].instanceId, pinId: "ghost_pin" });
  const result = validateCanonicalCircuit(base);
  assert.strictEqual(result.valid, false);
  assert.ok(result.errors.some((e) => e.rule === "NET_ENDPOINT_PIN_EXISTS"));
});

runTest("Rejects wire referencing non-existent source component", () => {
  const base = structuredClone(getCanonicalCircuit("smart-irrigation"));
  base.wires[0].fromComponentId = "ghost_mcu";
  const result = validateCanonicalCircuit(base);
  assert.strictEqual(result.valid, false);
  assert.ok(result.errors.some((e) => e.rule === "WIRE_ENDPOINT_FROM_COMPONENT_EXISTS"));
});

runTest("Rejects wire referencing non-existent target pin", () => {
  const base = structuredClone(getCanonicalCircuit("smart-irrigation"));
  base.wires[0].toPinId = "non_existent_pin_xyz";
  const result = validateCanonicalCircuit(base);
  assert.strictEqual(result.valid, false);
  assert.ok(result.errors.some((e) => e.rule === "WIRE_ENDPOINT_TO_PIN_EXISTS"));
});

runTest("Rejects wire referencing non-existent net", () => {
  const base = structuredClone(getCanonicalCircuit("line-follower"));
  base.wires[0].circuitNetId = "NET_NOT_DECLARED";
  const result = validateCanonicalCircuit(base);
  assert.strictEqual(result.valid, false);
  assert.ok(result.errors.some((e) => e.rule === "WIRE_NET_EXISTS"));
});

runTest("Rejects wire connecting endpoints not declared in specified net", () => {
  const base = structuredClone(getCanonicalCircuit("line-follower"));
  // Wire connects Uno VIN to Uno 5V, but declares NET_PWM_ENA
  base.wires[0].fromPinId = "vin";
  base.wires[0].toPinId = "5v";
  base.wires[0].circuitNetId = "NET_PWM_ENA";
  const result = validateCanonicalCircuit(base);
  assert.strictEqual(result.valid, false);
  assert.ok(
    result.errors.some(
      (e) => e.rule === "WIRE_NET_MEMBERSHIP_FROM" || e.rule === "WIRE_NET_MEMBERSHIP_TO"
    )
  );
});

// ─────────────────────────────────────────────────────────────
// 3. HARDWARE VERIFICATION & SAFETY GOVERNANCE
// ─────────────────────────────────────────────────────────────

console.log("\n--- 3. Hardware Verification & Safety Governance Assertions ---");

runTest("Water Level Controller contains prominent AC Mains safety warning", () => {
  const circuit = getCanonicalCircuit("water-level-controller");
  const hasSafetyWarning = circuit.safetyGuidelines.some((g) =>
    g.toLowerCase().includes("mains") && g.toLowerCase().includes("shock")
  );
  assert.ok(hasSafetyWarning, "Circuit must warn against wiring AC mains on breadboards");
});

runTest("Water Level Controller specifies educational isolated pump model", () => {
  const circuit = getCanonicalCircuit("water-level-controller");
  const pump = circuit.components.find((c) => c.instanceId === "m1_pump");
  assert.ok(pump, "Must include simulated pump load");
  assert.strictEqual(pump.pins.find((p) => p.id === "pos")?.voltageNominal, 12.0);
});

runTest("Smart Irrigation marks ESP32 3.3V relay compatibility as ASSUMED", () => {
  const circuit = getCanonicalCircuit("smart-irrigation");
  const relay = circuit.components.find((c) => c.instanceId === "k1_relay");
  assert.ok(relay);
  assert.strictEqual(
    relay.verificationStatus,
    "ASSUMED",
    "Generic 5V relay module input compatibility with 3.3V logic must be marked ASSUMED"
  );
  assert.ok(
    circuit.unverifiedAssumptions.some((a) => a.toLowerCase().includes("esp32 3.3v")),
    "Unverified assumptions must list ESP32 3.3V relay compatibility"
  );
});

runTest("Smart Irrigation includes 1N4007 flyback diode across solenoid valve", () => {
  const circuit = getCanonicalCircuit("smart-irrigation");
  const diode = circuit.components.find((c) => c.instanceId === "d1_flyback");
  assert.ok(diode, "Must include 1N4007 flyback suppression diode");
  const switchedNet = circuit.nets.find((n) => n.id === "NET_VALVE_SWITCHED");
  const returnNet = circuit.nets.find((n) => n.id === "NET_VALVE_RETURN");
  assert.ok(switchedNet.connectedPins.some((p) => p.componentId === "d1_flyback" && p.pinId === "cathode"));
  assert.ok(returnNet.connectedPins.some((p) => p.componentId === "d1_flyback" && p.pinId === "anode"));
});

runTest("Line Follower marks Arduino onboard regulator as ASSUMED", () => {
  const circuit = getCanonicalCircuit("line-follower");
  const uno = circuit.components.find((c) => c.instanceId === "u1_uno");
  assert.ok(uno);
  assert.strictEqual(
    uno.verificationStatus,
    "ASSUMED",
    "Line follower Arduino onboard regulator power design must be marked ASSUMED"
  );
  assert.ok(
    circuit.unverifiedAssumptions.some((a) => a.toLowerCase().includes("regulator")),
    "Must document regulator thermal validation assumption"
  );
});

runTest("Line Follower documents L298N 5V jumper removal", () => {
  const circuit = getCanonicalCircuit("line-follower");
  const l298n = circuit.components.find((c) => c.instanceId === "drv1_l298n");
  assert.ok(l298n);
  const pin = l298n.pins.find((p) => p.id === "vss_5v");
  assert.ok(pin);
  assert.ok(
    pin.label.toLowerCase().includes("jumper removed"),
    "L298N VSS pin label must specify jumper removed"
  );
});

runTest("Line Follower marks TCRT5000 output polarity as ASSUMED", () => {
  const circuit = getCanonicalCircuit("line-follower");
  const tcrt = circuit.components.find((c) => c.instanceId === "sen1_tcrt5000");
  assert.ok(tcrt);
  assert.strictEqual(tcrt.verificationStatus, "ASSUMED");
});

// ─────────────────────────────────────────────────────────────
// 4. PROTECTED FILES IMMUTABILITY AUDIT
// ─────────────────────────────────────────────────────────────

console.log("\n--- 4. Protected Files Immutability Audit ---");

const BASELINE_HASHES = {
  // app/circuit-studio/page.tsx updated with authorized Stage 3B.2 adapter integration
  "app/circuit-studio/page.tsx": "9531C11FC3A193358FF3F8FC814CF21622064AD4901F67A6B9208E84D40DEA67",
  "app/workshop-3d/page.tsx": "57BEFABF40651F26CD43E8431ED7EB3CFDD48502633901EA328EC4D244204745",
  "lib/circuitEngine.ts": "11DBC0924685FCCC86387C53DEE33821DD970F41739CCE5714F683646BBB04BA",
};

for (const [relPath, expectedHash] of Object.entries(BASELINE_HASHES)) {
  runTest(`Protected file "${relPath}" is 100% UNMODIFIED (SHA256 match)`, () => {
    const fullPath = path.join(rootDir, relPath);
    const content = fs.readFileSync(fullPath);
    const actualHash = crypto.createHash("sha256").update(content).digest("hex").toUpperCase();
    assert.strictEqual(
      actualHash,
      expectedHash,
      `Protected file ${relPath} was modified! Expected ${expectedHash}, got ${actualHash}`
    );
  });
}

// ─────────────────────────────────────────────────────────────
// TEST SUMMARY
// ─────────────────────────────────────────────────────────────

console.log("\n=================================================");
console.log(`  PARITY TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
console.log("=================================================");

if (failed > 0) {
  process.exit(1);
}
