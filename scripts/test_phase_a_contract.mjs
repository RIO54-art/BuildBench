/**
 * BuildBench — Phase A Step 1 Contract & Migration Sanity Tests
 * Runs offline without requiring a live Supabase connection.
 */
import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import {
  isValidStableId,
  isUuid,
  validateCommandEnvelope,
} from "../lib/supabase/phaseAContract.ts";

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  ✓ [PASS] ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ [FAIL] ${name}: ${err.message}`);
    failed++;
  }
}

console.log("=================================================");
console.log("  BUILDBENCH PHASE A (STEP 1) CONTRACT TESTS     ");
console.log("=================================================");

const VALID_UUID_1 = "11111111-1111-4111-8111-111111111111";
const VALID_UUID_2 = "22222222-2222-4222-8222-222222222222";
const VALID_UUID_3 = "33333333-3333-4333-8333-333333333333";

test("1. Preserves canonical/legacy string IDs and rejects prototype-polluting IDs", () => {
  assert.strictEqual(isValidStableId("u1_uno"), true);
  assert.strictEqual(isValidStableId("w_pwr_5v_sen"), true);
  assert.strictEqual(isValidStableId("water-level-controller"), true);
  assert.strictEqual(isValidStableId("__proto__"), false);
  assert.strictEqual(isValidStableId("constructor"), false);
  assert.strictEqual(isValidStableId("prototype"), false);
  assert.strictEqual(isValidStableId(""), false);
  assert.strictEqual(isValidStableId("bad id"), false);
});

test("2. Validates UUID format for project/document/mutation IDs", () => {
  assert.strictEqual(isUuid(VALID_UUID_1), true);
  assert.strictEqual(isUuid("water-level-controller"), false);
});

test("3. Validates component.add command with instance-level pins", () => {
  const res = validateCommandEnvelope({
    project_id: VALID_UUID_1,
    document_id: VALID_UUID_2,
    expected_seq: 0,
    mutation_id: VALID_UUID_3,
    command: "component.add",
    payload: {
      id: "u1_uno",
      catalogue_id: "arduino-uno",
      designator: "U1",
      name: "Arduino Uno R3",
      pins: [{ id: "5v" }, { id: "gnd" }],
      origin: "canonical",
    },
  });
  assert.strictEqual(res.valid, true);
});

test("4. Rejects duplicate pin IDs in component.add", () => {
  const res = validateCommandEnvelope({
    project_id: VALID_UUID_1,
    document_id: VALID_UUID_2,
    expected_seq: 0,
    mutation_id: VALID_UUID_3,
    command: "component.add",
    payload: {
      id: "u1_uno",
      designator: "U1",
      name: "Arduino Uno R3",
      pins: [{ id: "5v" }, { id: "5v" }],
    },
  });
  assert.strictEqual(res.valid, false);
});

test("5. Rejects self-loop wires in wire.create", () => {
  const res = validateCommandEnvelope({
    project_id: VALID_UUID_1,
    document_id: VALID_UUID_2,
    expected_seq: 1,
    mutation_id: VALID_UUID_3,
    command: "wire.create",
    payload: {
      id: "w_self",
      from_instance_id: "u1_uno",
      from_pin_id: "5v",
      to_instance_id: "u1_uno",
      to_pin_id: "5v",
    },
  });
  assert.strictEqual(res.valid, false);
});

test("6. Validates wire.create and wire.remove envelopes", () => {
  const createRes = validateCommandEnvelope({
    project_id: VALID_UUID_1,
    document_id: VALID_UUID_2,
    expected_seq: 1,
    mutation_id: VALID_UUID_3,
    command: "wire.create",
    payload: {
      id: "w_pwr_5v_sen",
      from_instance_id: "u1_uno",
      from_pin_id: "5v",
      to_instance_id: "sen1_ultrasonic",
      to_pin_id: "vcc",
    },
  });
  assert.strictEqual(createRes.valid, true);

  const removeRes = validateCommandEnvelope({
    project_id: VALID_UUID_1,
    document_id: VALID_UUID_2,
    expected_seq: 2,
    mutation_id: VALID_UUID_3,
    command: "wire.remove",
    payload: { id: "w_pwr_5v_sen" },
  });
  assert.strictEqual(removeRes.valid, true);
});

test("7. Migration SQL files exist and exclude deferred Storage/asset_metadata", () => {
  const root = process.cwd();
  const m1 = fs.readFileSync(path.join(root, "supabase/migrations/0001_phase_a_foundation.sql"), "utf8");
  const m2 = fs.readFileSync(path.join(root, "supabase/migrations/0002_phase_a_rls.sql"), "utf8");
  const m3 = fs.readFileSync(path.join(root, "supabase/migrations/0003_phase_a_commands.sql"), "utf8");

  assert.ok(m1.includes("CREATE TABLE IF NOT EXISTS public.engineering_projects"));
  assert.ok(m1.includes("CREATE TABLE IF NOT EXISTS public.project_wires"));
  assert.ok(!m1.includes("CREATE TABLE IF NOT EXISTS public.asset_metadata"));
  assert.ok(m2.includes("ENABLE ROW LEVEL SECURITY"));
  assert.ok(!m2.includes("storage.objects"));
  assert.ok(m3.includes("bb_init_project"));
  assert.ok(m3.includes("bb_mutate_project"));
  assert.ok(m3.includes("component.add"));
  assert.ok(m3.includes("wire.create"));
});

console.log(`\n=================================================`);
console.log(`  PHASE A CONTRACT TESTS: ${passed} PASSED, ${failed} FAILED`);
console.log(`=================================================`);
if (failed > 0) process.exit(1);
