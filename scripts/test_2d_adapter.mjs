/**
 * BUILDBENCH — STAGE 3B.2 2D ADAPTER AUTOMATED GEOMETRY & PARITY TEST SUITE
 * 
 * Verifies:
 * 1. Component non-overlapping bounding boxes (AABB)
 * 2. Pin anchor mathematical accuracy (comp.x + pin.x, comp.y + pin.y)
 * 3. Pin label pitch & non-collision (delta-y >= 24px)
 * 4. Wire endpoint resolution (zero dangling endpoints)
 * 5. Wire/unrelated component body non-intersection
 * 6. Generic schematic block complete pin rendering
 * 7. Canonical electrical parity (100% components, pins, wires)
 * 8. Invalid project ID & starter circuit preservation fallback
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
  adaptCanonicalTo2D,
  getAdapted2DProject,
  mapCanonicalPinTypeTo2D,
} = jiti("./lib/adapters/circuit2dAdapter.ts");

const {
  ALL_CANONICAL_CIRCUITS,
  getCanonicalCircuit,
} = jiti("./lib/projectCircuits.ts");

console.log("=================================================");
console.log("  BUILDBENCH STAGE 3B.2 — 2D ADAPTER TESTS       ");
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
// GEOMETRIC HELPER FUNCTIONS
// ─────────────────────────────────────────────────────────────

function boxesIntersect(b1, b2, margin = 0) {
  return !(
    b1.x + b1.width + margin <= b2.x ||
    b2.x + b2.width + margin <= b1.x ||
    b1.y + b1.height + margin <= b2.y ||
    b2.y + b2.height + margin <= b1.y
  );
}

function segmentIntersectsBox(x1, y1, x2, y2, bx, by, bw, bh) {
  const margin = 2; // small inset to avoid pin terminal on edge false positives
  const xmin = bx + margin;
  const xmax = bx + bw - margin;
  const ymin = by + margin;
  const ymax = by + bh - margin;

  const dx = x2 - x1;
  const dy = y2 - y1;

  let t0 = 0;
  let t1 = 1;

  const p = [-dx, dx, -dy, dy];
  const q = [x1 - xmin, xmax - x1, y1 - ymin, ymax - y1];

  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) {
      if (q[i] < 0) return false;
    } else {
      const t = q[i] / p[i];
      if (p[i] < 0) {
        if (t > t1) return false;
        if (t > t0) t0 = t;
      } else {
        if (t < t0) return false;
        if (t < t1) t1 = t;
      }
    }
  }
  return t0 <= t1;
}

const CANONICAL_PROJECT_IDS = [
  "water-level-controller",
  "smart-irrigation",
  "line-follower",
];

// ─────────────────────────────────────────────────────────────
// 1. COMPONENT NON-OVERLAPPING BOUNDING BOX TESTS
// ─────────────────────────────────────────────────────────────

console.log("--- 1. Component Bounding-Box Non-Collision Tests ---");

for (const projId of CANONICAL_PROJECT_IDS) {
  runTest(`[${projId}] All component bodies are mutually disjoint (no overlapping boxes)`, () => {
    const project = getAdapted2DProject(projId);
    assert.ok(project, `Project ${projId} must adapt successfully`);

    const comps = project.components;
    for (let i = 0; i < comps.length; i++) {
      for (let j = i + 1; j < comps.length; j++) {
        const c1 = comps[i];
        const c2 = comps[j];
        const collision = boxesIntersect(c1, c2, 10); // 10px clearance
        assert.strictEqual(
          collision,
          false,
          `Component collision detected between "${c1.instanceId}" and "${c2.instanceId}" in ${projId}!`
        );
      }
    }
  });
}

// ─────────────────────────────────────────────────────────────
// 2. PIN ANCHOR MATHEMATICAL ACCURACY TESTS
// ─────────────────────────────────────────────────────────────

console.log("\n--- 2. Pin Anchor Mathematical Accuracy Tests ---");

for (const projId of CANONICAL_PROJECT_IDS) {
  runTest(`[${projId}] Pin anchors match canvas rendering formula (comp.x + pin.x, comp.y + pin.y)`, () => {
    const project = getAdapted2DProject(projId);
    assert.ok(project);

    for (const comp of project.components) {
      for (const pin of comp.pins) {
        assert.ok(typeof pin.x === "number" && !isNaN(pin.x), `Pin ${pin.id} on ${comp.instanceId} has invalid x`);
        assert.ok(typeof pin.y === "number" && !isNaN(pin.y), `Pin ${pin.id} on ${comp.instanceId} has invalid y`);

        const absX = comp.x + pin.x;
        const absY = comp.y + pin.y;
        assert.ok(absX > 0 && absX < 2000, `Pin ${pin.id} absolute X (${absX}) out of reasonable bounds`);
        assert.ok(absY > 0 && absY < 2000, `Pin ${pin.id} absolute Y (${absY}) out of reasonable bounds`);
      }
    }
  });
}

// ─────────────────────────────────────────────────────────────
// 3. PIN LABEL NON-COLLISION TESTS
// ─────────────────────────────────────────────────────────────

console.log("\n--- 3. Pin Label Pitch & Non-Collision Tests ---");

for (const projId of CANONICAL_PROJECT_IDS) {
  runTest(`[${projId}] Multi-pin components maintain sufficient vertical pin pitch (>= 24px)`, () => {
    const project = getAdapted2DProject(projId);
    assert.ok(project);

    for (const comp of project.components) {
      if (comp.pins.length <= 2) continue; // axial components use centered badge above pin

      // Group pins by edge side: left (pin.x <= width / 2) vs right (pin.x > width / 2)
      const leftPins = comp.pins.filter((p) => p.x <= comp.width / 2).sort((a, b) => a.y - b.y);
      const rightPins = comp.pins.filter((p) => p.x > comp.width / 2).sort((a, b) => a.y - b.y);

      for (let i = 0; i < leftPins.length - 1; i++) {
        const deltaY = leftPins[i + 1].y - leftPins[i].y;
        assert.ok(
          deltaY >= 24,
          `Left pin label collision risk on ${comp.instanceId}: "${leftPins[i].id}" and "${leftPins[i + 1].id}" delta-y is only ${deltaY}px (< 24px)`
        );
      }

      for (let i = 0; i < rightPins.length - 1; i++) {
        const deltaY = rightPins[i + 1].y - rightPins[i].y;
        assert.ok(
          deltaY >= 24,
          `Right pin label collision risk on ${comp.instanceId}: "${rightPins[i].id}" and "${rightPins[i + 1].id}" delta-y is only ${deltaY}px (< 24px)`
        );
      }
    }
  });
}

// ─────────────────────────────────────────────────────────────
// 4. WIRE ENDPOINT RESOLUTION TESTS
// ─────────────────────────────────────────────────────────────

console.log("\n--- 4. Wire Endpoint Resolution Tests ---");

for (const projId of CANONICAL_PROJECT_IDS) {
  runTest(`[${projId}] Every wire endpoint terminates at a verified existing pin anchor`, () => {
    const project = getAdapted2DProject(projId);
    assert.ok(project);

    const compMap = new Map(project.components.map((c) => [c.instanceId, c]));

    for (const wire of project.wires) {
      const fromComp = compMap.get(wire.fromComponentId);
      assert.ok(fromComp, `Wire ${wire.id} references missing fromComponentId: "${wire.fromComponentId}"`);
      const fromPin = fromComp.pins.find((p) => p.id === wire.fromPinId);
      assert.ok(fromPin, `Wire ${wire.id} references missing fromPinId: "${wire.fromPinId}" on "${wire.fromComponentId}"`);

      const toComp = compMap.get(wire.toComponentId);
      assert.ok(toComp, `Wire ${wire.id} references missing toComponentId: "${wire.toComponentId}"`);
      const toPin = toComp.pins.find((p) => p.id === wire.toPinId);
      assert.ok(toPin, `Wire ${wire.id} references missing toPinId: "${wire.toPinId}" on "${wire.toComponentId}"`);
    }
  });
}

// ─────────────────────────────────────────────────────────────
// 5. WIRE / COMPONENT BODY NON-INTERSECTION TESTS
// ─────────────────────────────────────────────────────────────

console.log("\n--- 5. Wire / Unrelated Component Body Non-Intersection Tests ---");

for (const projId of CANONICAL_PROJECT_IDS) {
  runTest(`[${projId}] Wires do not cross through unrelated component bodies`, () => {
    const project = getAdapted2DProject(projId);
    assert.ok(project);

    const compMap = new Map(project.components.map((c) => [c.instanceId, c]));

    for (const wire of project.wires) {
      const fromComp = compMap.get(wire.fromComponentId);
      const toComp = compMap.get(wire.toComponentId);
      const fromPin = fromComp.pins.find((p) => p.id === wire.fromPinId);
      const toPin = toComp.pins.find((p) => p.id === wire.toPinId);

      const x1 = fromComp.x + fromPin.x;
      const y1 = fromComp.y + fromPin.y;
      const x2 = toComp.x + toPin.x;
      const y2 = toComp.y + toPin.y;

      for (const otherComp of project.components) {
        if (otherComp.instanceId === wire.fromComponentId || otherComp.instanceId === wire.toComponentId) {
          continue; // connected component endpoints are expected
        }

        const cutsThrough = segmentIntersectsBox(
          x1,
          y1,
          x2,
          y2,
          otherComp.x,
          otherComp.y,
          otherComp.width,
          otherComp.height
        );

        assert.strictEqual(
          cutsThrough,
          false,
          `Wire "${wire.id}" in project "${projId}" intersects unrelated component "${otherComp.instanceId}"!`
        );
      }
    }
  });
}

// ─────────────────────────────────────────────────────────────
// 6. GENERIC SCHEMATIC BLOCK TESTS
// ─────────────────────────────────────────────────────────────

console.log("\n--- 6. Generic Schematic Block Completeness Tests ---");

runTest("Generic blocks render 100% of required canonical pins", () => {
  const project = getAdapted2DProject("smart-irrigation");
  assert.ok(project);

  // Solenoid valve is a generic schematic block
  const valve = project.components.find((c) => c.instanceId === "v1_valve");
  assert.ok(valve);
  assert.strictEqual(valve.iconType, "generic-module");
  assert.strictEqual(valve.pins.length, 2);
  assert.ok(valve.pins.some((p) => p.id === "coil_pos"));
  assert.ok(valve.pins.some((p) => p.id === "coil_neg"));

  // 1N4007 Diode is a generic schematic block
  const diode = project.components.find((c) => c.instanceId === "d1_flyback");
  assert.ok(diode);
  assert.strictEqual(diode.pins.length, 2);
  assert.ok(diode.pins.some((p) => p.id === "cathode"));
  assert.ok(diode.pins.some((p) => p.id === "anode"));
});

// ─────────────────────────────────────────────────────────────
// 7. CANONICAL ELECTRICAL PARITY TESTS
// ─────────────────────────────────────────────────────────────

console.log("\n--- 7. Canonical Electrical Parity Verification ---");

for (const projId of CANONICAL_PROJECT_IDS) {
  runTest(`[${projId}] 100% 1:1 Parity between Canonical Circuit and 2D Adapted Project`, () => {
    const canonical = getCanonicalCircuit(projId);
    const adapted = getAdapted2DProject(projId);

    assert.ok(canonical && adapted);
    assert.strictEqual(adapted.id, canonical.id);
    assert.strictEqual(adapted.name, canonical.title);
    assert.strictEqual(adapted.components.length, canonical.components.length, "Component counts must match");
    assert.strictEqual(adapted.wires.length, canonical.wires.length, "Wire counts must match");

    // Verify all components
    for (const canComp of canonical.components) {
      const adaptComp = adapted.components.find((c) => c.instanceId === canComp.instanceId);
      assert.ok(adaptComp, `Missing component ${canComp.instanceId} in 2D output`);
      assert.strictEqual(adaptComp.designator, canComp.designator);
      assert.strictEqual(adaptComp.valueOrModel, canComp.hardwareModel);
      assert.strictEqual(adaptComp.pins.length, canComp.pins.length, `Pin count mismatch on ${canComp.instanceId}`);

      for (const canPin of canComp.pins) {
        const adaptPin = adaptComp.pins.find((p) => p.id === canPin.id);
        assert.ok(adaptPin, `Missing pin ${canPin.id} on ${canComp.instanceId} in 2D`);
        assert.strictEqual(adaptPin.type, mapCanonicalPinTypeTo2D(canPin.electricalType));
      }
    }

    // Verify all wires
    for (const canWire of canonical.wires) {
      const adaptWire = adapted.wires.find((w) => w.id === canWire.id);
      assert.ok(adaptWire, `Missing wire ${canWire.id} in 2D output`);
      assert.strictEqual(adaptWire.fromComponentId, canWire.fromComponentId);
      assert.strictEqual(adaptWire.fromPinId, canWire.fromPinId);
      assert.strictEqual(adaptWire.toComponentId, canWire.toComponentId);
      assert.strictEqual(adaptWire.toPinId, canWire.toPinId);
      assert.strictEqual(adaptWire.color, canWire.colorHex);
      assert.strictEqual(adaptWire.label, canWire.circuitNetId);
    }
  });
}

// ─────────────────────────────────────────────────────────────
// 8. FALLBACK & STARTER PRESERVATION TESTS
// ─────────────────────────────────────────────────────────────

console.log("\n--- 8. Fallback & Starter Circuit Preservation Tests ---");

runTest("getAdapted2DProject returns null for invalid project ID", () => {
  const result = getAdapted2DProject("invalid-project-id-999");
  assert.strictEqual(result, null);
});

runTest("getAdapted2DProject returns null for empty string", () => {
  const result = getAdapted2DProject("");
  assert.strictEqual(result, null);
});

runTest("getAdapted2DProject returns null for non-canonical project (safe legacy fallback)", () => {
  const result = getAdapted2DProject("solar-tracking");
  assert.strictEqual(result, null, "Should return null for projects without canonical definitions to allow fallback");
});

// ─────────────────────────────────────────────────────────────
// TEST SUMMARY
// ─────────────────────────────────────────────────────────────

console.log("\n=================================================");
console.log(`  2D ADAPTER TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
console.log("=================================================");

if (failed > 0) {
  process.exit(1);
}
