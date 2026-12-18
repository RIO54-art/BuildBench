/**
 * BUILDBENCH — STAGE 3C.2 3D ADAPTER AUTOMATED TEST SUITE
 * 
 * Verifies:
 * 1. Canonical Project Circuit Conversion (Water Level, Smart Irrigation, Line Follower)
 * 2. Component ID, Designator, Name, Hardware Model & Category Preservation (100% parity)
 * 3. Pin Identity Preservation (all canonical pins exist on adapted 3D components)
 * 4. Pin Alias Mapping Correctness (Arduino, Resistor, LED, Servo, Ultrasonic, Button, Potentiometer, Battery)
 * 5. Pushbutton Terminal Mapping & Potentiometer Pin Mapping Verification
 * 6. Wire Endpoint Resolution (zero dangling or invalid endpoints across all circuits)
 * 7. Wire Connectivity Graph Preservation (100% electrical adjacency preservation)
 * 8. Unsupported Component Fallback (Generic 3D Breakout structure, dimensions, headers, pin pitch)
 * 9. Deterministic 3D Spatial Layout (stability, non-overlapping bounding boxes, role-based zoning)
 * 10. Robust Error Handling (Duplicate IDs, Invalid Pins, Missing Components, Empty/Malformed Inputs)
 * 11. Explicit Regression Suites for Water Level, Smart Irrigation, and Line Follower
 */

import assert from "node:assert";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

const require = createRequire(import.meta.url);
const jiti = require("jiti")(rootDir);

const {
  adaptCanonicalTo3D,
  getAdapted3DProject,
  resolvePinId,
  mapCanonicalPinTypeTo3D,
  computeWorldPosition,
  computeCatenarySag,
  createGenericBreakout,
  computeDeterministic3DLayout,
} = jiti("./lib/adapters/circuit3dAdapter.ts");

const {
  ALL_CANONICAL_CIRCUITS,
  getCanonicalCircuit,
} = jiti("./lib/projectCircuits.ts");

console.log("=================================================");
console.log("  BUILDBENCH STAGE 3C.2 — 3D ADAPTER TESTS       ");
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
// SECTION 1: CANONICAL PROJECT CIRCUIT CONVERSION
// ─────────────────────────────────────────────────────────────

runTest("Section 1.1: Every canonical project adapts successfully without throwing", () => {
  const projectIds = Object.keys(ALL_CANONICAL_CIRCUITS);
  assert.ok(projectIds.length >= 3, "At least 3 canonical projects must exist");

  for (const id of projectIds) {
    const canonical = ALL_CANONICAL_CIRCUITS[id];
    const adapted = adaptCanonicalTo3D(canonical);
    assert.strictEqual(adapted.id, canonical.id);
    assert.strictEqual(adapted.title, canonical.title);
    assert.strictEqual(adapted.components.length, canonical.components.length);
    assert.strictEqual(adapted.metadata.resolvedWireCount, canonical.wires.length);
    assert.strictEqual(adapted.metadata.unresolvedWireCount, 0);
    assert.strictEqual(adapted.diagnostics.length, 0);
  }
});

runTest("Section 1.2: getAdapted3DProject retrieves valid projects and returns null for unknown", () => {
  const waterLevel = getAdapted3DProject("water-level-controller");
  assert.ok(waterLevel !== null, "water-level-controller must be found");
  assert.strictEqual(waterLevel.id, "water-level-controller");

  const irrigation = getAdapted3DProject("smart-irrigation");
  assert.ok(irrigation !== null, "smart-irrigation must be found");
  assert.strictEqual(irrigation.id, "smart-irrigation");

  const lineFollower = getAdapted3DProject("line-follower");
  assert.ok(lineFollower !== null, "line-follower must be found");
  assert.strictEqual(lineFollower.id, "line-follower");

  const unknown = getAdapted3DProject("non-existent-project-id");
  assert.strictEqual(unknown, null, "Unknown project ID must return null");
});

// ─────────────────────────────────────────────────────────────
// SECTION 2: COMPONENT METADATA & ID PRESERVATION
// ─────────────────────────────────────────────────────────────

runTest("Section 2.1: 100% preservation of canonical component instanceId, name, designator, and model", () => {
  for (const [id, canonical] of Object.entries(ALL_CANONICAL_CIRCUITS)) {
    const adapted = adaptCanonicalTo3D(canonical);
    const compMap = new Map(adapted.components.map((c) => [c.id, c]));

    for (const canComp of canonical.components) {
      const adComp = compMap.get(canComp.instanceId);
      assert.ok(adComp, `Component ${canComp.instanceId} must exist in adapted output`);
      assert.strictEqual(adComp.id, canComp.instanceId, "instanceId must match exactly");
      assert.strictEqual(adComp.name, canComp.name, "name must match exactly");
      assert.strictEqual(adComp.designator, canComp.designator, "designator must match exactly");
      assert.strictEqual(adComp.hardwareModel, canComp.hardwareModel, "hardwareModel must match exactly");
      assert.strictEqual(adComp.canonicalCategory, canComp.category, "category must match exactly");
    }
  }
});

runTest("Section 2.2: 100% preservation of canonical pin identities", () => {
  for (const [id, canonical] of Object.entries(ALL_CANONICAL_CIRCUITS)) {
    const adapted = adaptCanonicalTo3D(canonical);
    const compMap = new Map(adapted.components.map((c) => [c.id, c]));

    for (const canComp of canonical.components) {
      const adComp = compMap.get(canComp.instanceId);
      assert.ok(adComp);

      for (const canPin of canComp.pins) {
        // The pin must either be directly present or resolved via verified alias
        const resolvedId = resolvePinId(adComp.type, canPin.id);
        const pinExists = adComp.pins.some((p) => p.id === canPin.id || p.id === resolvedId);
        assert.ok(
          pinExists,
          `Pin "${canPin.id}" on ${canComp.instanceId} (${adComp.type}) must exist or be mapped to "${resolvedId}"`
        );
      }
    }
  }
});

// ─────────────────────────────────────────────────────────────
// SECTION 3: PIN ALIAS MAPPINGS & VERIFICATION
// ─────────────────────────────────────────────────────────────

runTest("Section 3.1: Arduino pin alias correctness", () => {
  assert.strictEqual(resolvePinId("arduino", "gnd"), "gnd1");
  assert.strictEqual(resolvePinId("arduino", "gnd_1"), "gnd1");
  assert.strictEqual(resolvePinId("arduino", "gnd_2"), "gnd2");
  assert.strictEqual(resolvePinId("arduino", "d9"), "d9_pwm");
  assert.strictEqual(resolvePinId("arduino", "d5"), "d5_pwm");
  assert.strictEqual(resolvePinId("arduino", "d6"), "d6_pwm");
  assert.strictEqual(resolvePinId("arduino", "5v"), "5v"); // Direct match unmodified
  assert.strictEqual(resolvePinId("arduino", "3v3"), "3v3");
  assert.strictEqual(resolvePinId("arduino", "vin"), "vin");
});

runTest("Section 3.2: Resistor & LED pin alias correctness", () => {
  assert.strictEqual(resolvePinId("resistor", "pin_1"), "p1");
  assert.strictEqual(resolvePinId("resistor", "pin_2"), "p2");
  assert.strictEqual(resolvePinId("resistor", "1"), "p1");
  assert.strictEqual(resolvePinId("resistor", "2"), "p2");

  assert.strictEqual(resolvePinId("led", "pos"), "anode");
  assert.strictEqual(resolvePinId("led", "neg"), "cathode");
  assert.strictEqual(resolvePinId("+", "+"), "+");
  assert.strictEqual(resolvePinId("led", "+"), "anode");
  assert.strictEqual(resolvePinId("led", "-"), "cathode");
});

runTest("Section 3.3: Pushbutton terminal mapping verification", () => {
  // Pushbutton 4 terminals: 1A(t1), 2A(t2), 1B(t3), 2B(t4)
  assert.strictEqual(resolvePinId("button", "term_1"), "t1");
  assert.strictEqual(resolvePinId("button", "term_2"), "t2");
  assert.strictEqual(resolvePinId("button", "term_3"), "t3");
  assert.strictEqual(resolvePinId("button", "term_4"), "t4");
  assert.strictEqual(resolvePinId("button", "1"), "t1");
  assert.strictEqual(resolvePinId("button", "2"), "t2");
  assert.strictEqual(resolvePinId("button", "pin_1"), "t1");
  assert.strictEqual(resolvePinId("button", "pin_2"), "t2");
  // Ensure invalid pin names are not aliased to random terminals
  assert.strictEqual(resolvePinId("button", "arbitrary_pin"), "arbitrary_pin");
});

runTest("Section 3.4: Potentiometer pin mapping verification", () => {
  // Potentiometer 3 pins: Pin 1 = VCC (+), Pin 2 = Wiper (Center), Pin 3 = GND (-)
  assert.strictEqual(resolvePinId("potentiometer", "1"), "vcc");
  assert.strictEqual(resolvePinId("potentiometer", "2"), "wiper");
  assert.strictEqual(resolvePinId("potentiometer", "3"), "gnd");
  assert.strictEqual(resolvePinId("potentiometer", "pin_1"), "vcc");
  assert.strictEqual(resolvePinId("potentiometer", "pin_2"), "wiper");
  assert.strictEqual(resolvePinId("potentiometer", "pin_3"), "gnd");
  assert.strictEqual(resolvePinId("potentiometer", "out"), "wiper");
  assert.strictEqual(resolvePinId("potentiometer", "sig"), "wiper");
  assert.strictEqual(resolvePinId("potentiometer", "analog_out"), "wiper");
  assert.strictEqual(resolvePinId("potentiometer", "term_1"), "vcc");
  assert.strictEqual(resolvePinId("potentiometer", "term_2"), "gnd");
});

runTest("Section 3.5: Servo, Ultrasonic, and Battery pin aliases", () => {
  assert.strictEqual(resolvePinId("servo", "pwm"), "sig");
  assert.strictEqual(resolvePinId("servo", "signal"), "sig");
  assert.strictEqual(resolvePinId("servo", "control"), "sig");
  assert.strictEqual(resolvePinId("servo", "5v"), "vcc");
  assert.strictEqual(resolvePinId("servo", "ground"), "gnd");

  assert.strictEqual(resolvePinId("ultrasonic", "5v"), "vcc");
  assert.strictEqual(resolvePinId("ultrasonic", "trigger"), "trig");
  assert.strictEqual(resolvePinId("ultrasonic", "ground"), "gnd");

  assert.strictEqual(resolvePinId("battery", "+"), "pos");
  assert.strictEqual(resolvePinId("battery", "-"), "neg");
  assert.strictEqual(resolvePinId("battery", "vplus"), "pos");
  assert.strictEqual(resolvePinId("battery", "vbat"), "pos");
  assert.strictEqual(resolvePinId("battery", "gnd"), "neg");
});

// ─────────────────────────────────────────────────────────────
// SECTION 4: WIRE CONVERSION & ENDPOINT RESOLUTION
// ─────────────────────────────────────────────────────────────

runTest("Section 4.1: Wire endpoint resolution across all canonical projects", () => {
  for (const [id, canonical] of Object.entries(ALL_CANONICAL_CIRCUITS)) {
    const adapted = adaptCanonicalTo3D(canonical);
    assert.strictEqual(
      adapted.wires.length,
      canonical.wires.length,
      `All ${canonical.wires.length} wires must be converted for project ${id}`
    );

    for (const wire of adapted.wires) {
      assert.ok(wire.id, "Wire must have id");
      assert.ok(wire.circuitNetId, "Wire must have circuitNetId");
      assert.ok(wire.color, "Wire must have color");
      assert.ok(wire.color.startsWith("#"), "Wire color must be valid hex");

      // Check endpoints
      assert.ok(wire.from.componentId, "Wire from.componentId required");
      assert.ok(wire.from.pinId, "Wire from.pinId required");
      assert.ok(wire.to.componentId, "Wire to.componentId required");
      assert.ok(wire.to.pinId, "Wire to.pinId required");

      // Check 3D coordinates
      assert.strictEqual(wire.from.worldPosition.length, 3);
      assert.strictEqual(wire.to.worldPosition.length, 3);
      assert.ok(wire.sagHeight >= 0.4 && wire.sagHeight <= 2.5, "Sag height must be in physical range");

      // Check 3D Workshop compatibility fields
      assert.strictEqual(wire.fromComponentId, wire.from.componentId);
      assert.strictEqual(wire.fromPinId, wire.from.pinId);
      assert.strictEqual(wire.toComponentId, wire.to.componentId);
      assert.strictEqual(wire.toPinId, wire.to.pinId);
      assert.deepStrictEqual(wire.fromPos, wire.from.worldPosition);
      assert.deepStrictEqual(wire.toPos, wire.to.worldPosition);
    }
  }
});

runTest("Section 4.2: Wire electrical connectivity graph preservation", () => {
  for (const [id, canonical] of Object.entries(ALL_CANONICAL_CIRCUITS)) {
    const adapted = adaptCanonicalTo3D(canonical);

    // Canonical wire set
    const canonicalSet = new Set(
      canonical.wires.map((w) => `${w.fromComponentId}:${w.fromPinId} -> ${w.toComponentId}:${w.toPinId}`)
    );

    // Adapted wire set
    const adaptedSet = new Set(
      adapted.wires.map((w) => `${w.from.componentId}:${w.from.canonicalPinId} -> ${w.to.componentId}:${w.to.canonicalPinId}`)
    );

    assert.strictEqual(
      adaptedSet.size,
      canonicalSet.size,
      `Connectivity edge count must match for ${id}`
    );

    for (const edge of canonicalSet) {
      assert.ok(adaptedSet.has(edge), `Canonical connection "${edge}" must be preserved in adapted 3D wires`);
    }
  }
});

// ─────────────────────────────────────────────────────────────
// SECTION 5: UNSUPPORTED COMPONENT FALLBACK (GENERIC BREAKOUT)
// ─────────────────────────────────────────────────────────────

runTest("Section 5.1: Generic breakout descriptor generated for unmodeled parts", () => {
  const dummyComp = {
    instanceId: "mod1_custom",
    designator: "MOD1",
    name: "Custom Sensor Module",
    category: "Sensors",
    hardwareModel: "XYZ-9000",
    verificationStatus: "UNVERIFIED",
    pins: [
      { id: "vcc", label: "Power VCC", electricalType: "power_sink", voltageNominal: 5 },
      { id: "in_sig", label: "Input Signal", electricalType: "digital_input" },
      { id: "out_analog", label: "Analog Output", electricalType: "analog_output" },
      { id: "gnd", label: "Ground", electricalType: "ground" },
    ],
  };

  const { descriptor, pins } = createGenericBreakout(dummyComp);
  assert.ok(descriptor.isGenericBreakout, "Must be marked as generic breakout");
  assert.ok(descriptor.width >= 2.0, "Width must be at least 2.0 units");
  assert.ok(descriptor.depth >= 2.0, "Depth must be at least 2.0 units");
  assert.strictEqual(descriptor.headers.length, 2, "Must generate dual pin headers");
  assert.strictEqual(pins.length, 4, "Must preserve all 4 pins");

  // Verify pin positions do not overlap
  const seenPos = new Set();
  for (const pin of pins) {
    const key = pin.relPos.join(",");
    assert.ok(!seenPos.has(key), `Pin position ${key} must not collide`);
    seenPos.add(key);
  }
});

runTest("Section 5.2: Canonical circuits with unmodeled parts are fully adapted via generic breakouts", () => {
  // Smart Irrigation contains 7 components, all unmodeled in Workshop 3D
  const irrigation = getAdapted3DProject("smart-irrigation");
  assert.strictEqual(irrigation.metadata.genericBreakoutCount, 7);
  assert.strictEqual(irrigation.metadata.dedicatedModelCount, 0);

  for (const comp of irrigation.components) {
    assert.strictEqual(comp.isDedicatedModel, false);
    assert.ok(comp.genericBreakout, `Component ${comp.id} must have genericBreakout defined`);
    assert.strictEqual(comp.genericBreakout.isGenericBreakout, true);
    assert.ok(comp.genericBreakout.headers.length > 0);
  }
});

// ─────────────────────────────────────────────────────────────
// SECTION 6: DETERMINISTIC 3D SPATIAL LAYOUT
// ─────────────────────────────────────────────────────────────

runTest("Section 6.1: Layout stability across multiple runs (deterministic)", () => {
  const p1 = getAdapted3DProject("water-level-controller");
  const p2 = getAdapted3DProject("water-level-controller");

  assert.deepStrictEqual(
    p1.components.map((c) => ({ id: c.id, pos: c.position, rot: c.rotation })),
    p2.components.map((c) => ({ id: c.id, pos: c.position, rot: c.rotation })),
    "Component positions must be strictly deterministic across calls"
  );

  assert.deepStrictEqual(
    p1.wires.map((w) => ({ id: w.id, fromPos: w.fromPos, toPos: w.toPos, sag: w.sagHeight })),
    p2.wires.map((w) => ({ id: w.id, fromPos: w.fromPos, toPos: w.toPos, sag: w.sagHeight })),
    "Wire coordinates must be strictly deterministic across calls"
  );
});

runTest("Section 6.2: Non-overlapping 3D component bounding boxes", () => {
  for (const [id, canonical] of Object.entries(ALL_CANONICAL_CIRCUITS)) {
    const adapted = adaptCanonicalTo3D(canonical);
    const components = adapted.components;

    // Estimate bounding footprints on XZ plane
    const boxes = components.map((c) => {
      let w = 2.5;
      let d = 2.5;
      if (c.type === "arduino") {
        w = 4.5;
        d = 5.5;
      } else if (c.genericBreakout) {
        w = c.genericBreakout.width;
        d = c.genericBreakout.depth;
      }
      return {
        id: c.id,
        minX: c.position[0] - w / 2,
        maxX: c.position[0] + w / 2,
        minZ: c.position[2] - d / 2,
        maxZ: c.position[2] + d / 2,
      };
    });

    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const b1 = boxes[i];
        const b2 = boxes[j];
        const overlapX = b1.minX < b2.maxX && b1.maxX > b2.minX;
        const overlapZ = b1.minZ < b2.maxZ && b1.maxZ > b2.minZ;
        assert.ok(
          !(overlapX && overlapZ),
          `Component "${b1.id}" overlaps with "${b2.id}" in project "${id}"`
        );
      }
    }
  }
});

runTest("Section 6.3: Functional zoning in deterministic layout", () => {
  const wl = getAdapted3DProject("water-level-controller");
  const compMap = new Map(wl.components.map((c) => [c.id, c]));

  // Controller centrally located
  const uno = compMap.get("u1_uno");
  assert.ok(Math.abs(uno.position[0]) <= 1.0, "Controller must be centrally located on X axis");

  // Sensors / inputs placed on negative X
  const sonar = compMap.get("sen1_ultrasonic");
  assert.ok(sonar.position[0] <= -4.0, "Sensor must be placed on negative X side");

  // Actuators / loads placed on positive X
  const pump = compMap.get("m1_pump");
  assert.ok(pump.position[0] >= 4.0, "Actuator must be placed on positive X side");
});

// ─────────────────────────────────────────────────────────────
// SECTION 7: ROBUST ERROR HANDLING & EDGE CASES
// ─────────────────────────────────────────────────────────────

runTest("Section 7.1: Duplicate component ID detection", () => {
  const malformedCircuit = {
    id: "test-duplicate-ids",
    title: "Duplicate IDs Test",
    description: "Testing error detection",
    verificationStatus: "UNVERIFIED",
    unverifiedAssumptions: [],
    safetyGuidelines: [],
    components: [
      {
        instanceId: "u1_uno",
        designator: "U1",
        name: "Arduino Uno",
        category: "Microcontrollers",
        hardwareModel: "ATmega328P",
        pins: [{ id: "5v", label: "5V", electricalType: "power_source" }],
      },
      {
        instanceId: "u1_uno", // Duplicate!
        designator: "U1_DUP",
        name: "Second Uno",
        category: "Microcontrollers",
        hardwareModel: "ATmega328P",
        pins: [{ id: "5v", label: "5V", electricalType: "power_source" }],
      },
    ],
    nets: [],
    wires: [],
  };

  const adapted = adaptCanonicalTo3D(malformedCircuit);
  assert.strictEqual(adapted.components.length, 1, "Only first unique component should be accepted");
  const dupDiag = adapted.diagnostics.find((d) => d.code === "DUPLICATE_COMPONENT_ID");
  assert.ok(dupDiag, "Must report DUPLICATE_COMPONENT_ID diagnostic");
  assert.strictEqual(dupDiag.severity, "error");
});

runTest("Section 7.2: Unresolved wire source component detection", () => {
  const badWireCircuit = {
    id: "test-bad-wire-comp",
    title: "Bad Wire Component Test",
    description: "",
    verificationStatus: "UNVERIFIED",
    unverifiedAssumptions: [],
    safetyGuidelines: [],
    components: [
      {
        instanceId: "r1",
        designator: "R1",
        name: "Resistor",
        category: "Passives",
        hardwareModel: "220R",
        pins: [{ id: "p1", label: "1", electricalType: "passive" }],
      },
    ],
    nets: [],
    wires: [
      {
        id: "w1",
        fromComponentId: "non_existent_comp", // Missing!
        fromPinId: "p1",
        toComponentId: "r1",
        toPinId: "p1",
        colorHex: "#ff0000",
        circuitNetId: "NET1",
      },
    ],
  };

  const adapted = adaptCanonicalTo3D(badWireCircuit);
  assert.strictEqual(adapted.wires.length, 0, "Invalid wire must not be silently emitted");
  assert.strictEqual(adapted.metadata.unresolvedWireCount, 1);
  const diag = adapted.diagnostics.find((d) => d.code === "UNRESOLVED_WIRE_SOURCE_COMPONENT");
  assert.ok(diag, "Must report UNRESOLVED_WIRE_SOURCE_COMPONENT diagnostic");
  assert.strictEqual(diag.severity, "error");
});

runTest("Section 7.3: Unresolved wire pin detection", () => {
  const badPinCircuit = {
    id: "test-bad-wire-pin",
    title: "Bad Wire Pin Test",
    description: "",
    verificationStatus: "UNVERIFIED",
    unverifiedAssumptions: [],
    safetyGuidelines: [],
    components: [
      {
        instanceId: "r1",
        designator: "R1",
        name: "Resistor",
        category: "Passives",
        hardwareModel: "220R",
        pins: [{ id: "p1", label: "1", electricalType: "passive" }],
      },
      {
        instanceId: "led1",
        designator: "D1",
        name: "LED",
        category: "Outputs",
        hardwareModel: "5mm Red",
        pins: [{ id: "anode", label: "A", electricalType: "power_sink" }],
      },
    ],
    nets: [],
    wires: [
      {
        id: "w1",
        fromComponentId: "r1",
        fromPinId: "non_existent_pin", // Bad pin!
        toComponentId: "led1",
        toPinId: "anode",
        colorHex: "#ff0000",
        circuitNetId: "NET1",
      },
    ],
  };

  const adapted = adaptCanonicalTo3D(badPinCircuit);
  assert.strictEqual(adapted.wires.length, 0, "Wire with invalid pin must not be resolved");
  assert.strictEqual(adapted.metadata.unresolvedWireCount, 1);
  const diag = adapted.diagnostics.find((d) => d.code === "UNRESOLVED_WIRE_SOURCE_PIN");
  assert.ok(diag, "Must report UNRESOLVED_WIRE_SOURCE_PIN diagnostic");
  assert.strictEqual(diag.severity, "error");
});

runTest("Section 7.4: Empty and malformed input handling", () => {
  const emptyCircuit = {
    id: "empty-circuit",
    title: "Empty Circuit",
    description: "",
    verificationStatus: "UNVERIFIED",
    unverifiedAssumptions: [],
    safetyGuidelines: [],
    components: [],
    nets: [],
    wires: [],
  };

  const adaptedEmpty = adaptCanonicalTo3D(emptyCircuit);
  assert.strictEqual(adaptedEmpty.components.length, 0);
  assert.strictEqual(adaptedEmpty.wires.length, 0);
  assert.strictEqual(adaptedEmpty.diagnostics.length, 0);

  const nullCircuit = null;
  const adaptedNull = adaptCanonicalTo3D(nullCircuit);
  assert.ok(adaptedNull !== null, "Must handle null gracefully");
  assert.strictEqual(adaptedNull.diagnostics.length, 1);
  assert.strictEqual(adaptedNull.diagnostics[0].code, "INVALID_CANONICAL_INPUT");
});

// ─────────────────────────────────────────────────────────────
// SECTION 8: EXPLICIT CANONICAL REGRESSION TESTS
// ─────────────────────────────────────────────────────────────

runTest("Section 8.1: Water Level Controller Canonical Regression", () => {
  const p = getAdapted3DProject("water-level-controller");
  assert.ok(p);
  assert.strictEqual(p.components.length, 6);
  assert.strictEqual(p.wires.length, 14);
  assert.strictEqual(p.metadata.resolvedWireCount, 14);
  assert.strictEqual(p.metadata.unresolvedWireCount, 0);

  // Components: u1_uno, sen1_ultrasonic, k1_relay, disp1_lcd, m1_pump, psu_pump
  const compIds = p.components.map((c) => c.id).sort();
  assert.deepStrictEqual(compIds, [
    "disp1_lcd",
    "k1_relay",
    "m1_pump",
    "psu_pump",
    "sen1_ultrasonic",
    "u1_uno",
  ]);

  // u1_uno and sen1_ultrasonic are dedicated; others are generic breakout
  const u1 = p.components.find((c) => c.id === "u1_uno");
  assert.strictEqual(u1.isDedicatedModel, true);
  assert.strictEqual(u1.type, "arduino");

  const sen1 = p.components.find((c) => c.id === "sen1_ultrasonic");
  assert.strictEqual(sen1.isDedicatedModel, true);
  assert.strictEqual(sen1.type, "ultrasonic");

  const k1 = p.components.find((c) => c.id === "k1_relay");
  assert.strictEqual(k1.isDedicatedModel, false);
  assert.strictEqual(k1.type, "generic_breakout");
});

runTest("Section 8.2: Smart Irrigation Canonical Regression", () => {
  const p = getAdapted3DProject("smart-irrigation");
  assert.ok(p);
  assert.strictEqual(p.components.length, 7);
  assert.strictEqual(p.wires.length, 15);
  assert.strictEqual(p.metadata.resolvedWireCount, 15);
  assert.strictEqual(p.metadata.unresolvedWireCount, 0);

  // Components: u1_esp32, sen1_soil, disp1_oled, k1_relay, psu_valve, v1_valve, d1_flyback
  const compIds = p.components.map((c) => c.id).sort();
  assert.deepStrictEqual(compIds, [
    "d1_flyback",
    "disp1_oled",
    "k1_relay",
    "psu_valve",
    "sen1_soil",
    "u1_esp32",
    "v1_valve",
  ]);

  // Flyback diode check
  const d1 = p.components.find((c) => c.id === "d1_flyback");
  assert.strictEqual(d1.isDedicatedModel, false);
  assert.strictEqual(d1.pins.length, 2);
  const pinIds = d1.pins.map((p) => p.id).sort();
  assert.deepStrictEqual(pinIds, ["anode", "cathode"]);
});

runTest("Section 8.3: Line Follower Canonical Regression", () => {
  const p = getAdapted3DProject("line-follower");
  assert.ok(p);
  assert.strictEqual(p.components.length, 6);
  assert.strictEqual(p.wires.length, 22);
  assert.strictEqual(p.metadata.resolvedWireCount, 22);
  assert.strictEqual(p.metadata.unresolvedWireCount, 0);

  // Components: u1_uno, drv1_l298n, sen1_tcrt5000, m1_left, m2_right, bat1_2s
  const compIds = p.components.map((c) => c.id).sort();
  assert.deepStrictEqual(compIds, [
    "bat1_2s",
    "drv1_l298n",
    "m1_left",
    "m2_right",
    "sen1_tcrt5000",
    "u1_uno",
  ]);

  const drv1 = p.components.find((c) => c.id === "drv1_l298n");
  assert.strictEqual(drv1.isDedicatedModel, false);
  assert.strictEqual(drv1.pins.length, 13);
});

// ─────────────────────────────────────────────────────────────
// SUMMARY REPORT
// ─────────────────────────────────────────────────────────────

console.log("\n=================================================");
console.log(`  3D ADAPTER TESTS COMPLETE: ${passed} PASSED, ${failed} FAILED`);
console.log("=================================================\n");

if (failed > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
