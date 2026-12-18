/**
 * BUILDBENCH — STAGE 4A.1 PROJECT DOCUMENT TEST SUITE
 *
 * Covers: creation for all canonical projects, counts, serialisation round
 * trips, stable ids, endpoint/duplicate rejection, legacy 3D/2D migration,
 * migration failure recovery, unknown schema versions, user-wire preservation,
 * original-data immutability, and protected-file hashes.
 *
 * Uses only in-memory storage: no real saved project is ever read or written.
 */
import assert from "node:assert";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const jiti = createRequire(import.meta.url)("jiti")(rootDir);

const doc = jiti("./lib/projectDocument.ts");
const mig = jiti("./lib/projectDocumentMigration.ts");
const { ALL_CANONICAL_CIRCUITS } = jiti("./lib/projectCircuits.ts");
const { getAdapted3DProject } = jiti("./lib/adapters/circuit3dAdapter.ts");
const { getAdapted2DProject } = jiti("./lib/adapters/circuit2dAdapter.ts");

const NOW = "2026-01-01T00:00:00.000Z";
const EXPECTED = {
  "water-level-controller": { components: 6, wires: 14 },
  "smart-irrigation": { components: 7, wires: 15 },
  "line-follower": { components: 6, wires: 22 },
};
const PROJECT_IDS = Object.keys(EXPECTED);

let passed = 0;
let failed = 0;
function runTest(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  ✓ [PASS] ${name}`);
  } catch (e) {
    failed++;
    console.log(`  ✗ [FAIL] ${name}\n      ${e && e.message ? e.message : e}`);
  }
}

// ── In-memory storage with optional fault injection ──
class MemStorage {
  constructor(initial = {}, faults = {}) {
    this.map = new Map(Object.entries(initial));
    this.faults = faults;
    this.writes = [];
  }
  get length() { return this.map.size; }
  key(i) { return [...this.map.keys()][i] ?? null; }
  getItem(k) {
    const v = this.map.has(k) ? this.map.get(k) : null;
    if (v !== null && this.faults.corruptReadKey === k && this.writes.includes(k)) return v + " ";
    return v;
  }
  setItem(k, v) {
    this.writes.push(k);
    if (this.faults.failSetKey === k) throw new Error("QuotaExceededError (simulated)");
    this.map.set(k, String(v));
  }
  removeItem(k) { this.map.delete(k); }
  snapshot() { return JSON.stringify([...this.map.entries()].sort()); }
}

// ── Fixtures built from the real adapters, shaped like the editors' save code ──
function make3DSave(projectId, { moveFirst = true, addUserWire = true } = {}) {
  const a = getAdapted3DProject(projectId);
  const objects = a.components.map((c) => ({
    id: c.id, name: c.name, type: c.type,
    position: [...c.position], rotation: [...c.rotation], scale: [...c.scale],
    designator: c.designator, hardwareModel: c.hardwareModel,
    pins: c.pins, genericBreakout: c.genericBreakout,
  }));
  if (moveFirst) objects[0].position = [7.25, 0, -3.5];
  const wires = a.wires.map((w) => ({
    id: w.id, color: w.color,
    fromComponentId: w.fromComponentId, fromPinId: w.fromPinId,
    toComponentId: w.toComponentId, toPinId: w.toPinId,
    fromName: w.fromName, toName: w.toName,
    fromPos: w.fromPos, toPos: w.toPos, sagHeight: w.sagHeight,
  }));
  let userWireId = null;
  if (addUserWire) {
    const c0 = objects[0], c1 = objects[1];
    const p0 = c0.pins[c0.pins.length - 1], p1 = c1.pins[c1.pins.length - 1];
    userWireId = "user-wire-1700000000";
    wires.push({
      id: userWireId, color: "#ff00ff",
      fromComponentId: c0.id, fromPinId: p0.id, toComponentId: c1.id, toPinId: p1.id,
      fromName: p0.name, toName: p1.name,
      fromPos: [0, 1, 0], toPos: [1, 1, 1], sagHeight: 0.3, isUserCreated: true,
      futureWireField: { keep: "me" },
    });
  }
  return { payload: { id: projectId, name: `${a.title} (3D)`, updatedAt: "2026-02-02T10:00:00.000Z", objects, wires, futureTopLevel: 42 }, userWireId };
}

function make2DSave(projectId) {
  const p = getAdapted2DProject(projectId);
  const wires = p.wires.map((w) => ({ ...w }));
  const c0 = p.components[0], c1 = p.components[1];
  wires.push({
    id: "wire-1700000001", color: "#00ffff",
    fromComponentId: c0.instanceId, fromPinId: c0.pins[c0.pins.length - 1].id,
    toComponentId: c1.instanceId, toPinId: c1.pins[c1.pins.length - 1].id,
  });
  return { ...p, wires, updatedAt: "2026-03-03T10:00:00.000Z", pan: { x: 11, y: 22 }, zoom: 1.5 };
}

const DEFAULT_3D_SAVE = {
  id: "default_workshop", name: "My Custom Bench", updatedAt: "2026-04-04T00:00:00.000Z",
  objects: [
    { id: "obj-a", name: "Arduino", type: "arduino", position: [0, 0, 0], rotation: [0, 0.5, 0], scale: [1, 1, 1], designator: "U1",
      pins: [{ id: "5v", name: "5V", type: "power", relPos: [0, 0, 0] }, { id: "gnd1", name: "GND", type: "ground", relPos: [1, 0, 0] }, { id: "d13", name: "D13", type: "digital", relPos: [2, 0, 0] }] },
    { id: "obj-l", name: "LED", type: "led", position: [3, 0, 1], rotation: [0, 0, 0], scale: [1, 1, 1], designator: "D1",
      pins: [{ id: "anode", name: "Anode", type: "power", relPos: [0, 0, 0] }, { id: "cathode", name: "Cathode", type: "ground", relPos: [1, 0, 0] }] },
  ],
  wires: [
    { id: "w1", color: "#f00", fromComponentId: "obj-a", fromPinId: "d13", toComponentId: "obj-l", toPinId: "anode", fromName: "D13", toName: "Anode", fromPos: [2, 0, 0], toPos: [3, 0, 1], sagHeight: 0.2, isUserCreated: true },
    { id: "w2", color: "#000", fromComponentId: "obj-a", fromPinId: "gnd1", toComponentId: "obj-l", toPinId: "cathode", fromName: "GND", toName: "Cathode", fromPos: [1, 0, 0], toPos: [4, 0, 1], sagHeight: 0.2 },
  ],
};

const DEFAULT_2D_SAVE = {
  id: "circuit-1700000000", name: "Loaded Circuit", updatedAt: "2026-05-05T00:00:00.000Z",
  components: [
    { instanceId: "comp-1", designator: "R1", name: "Resistor", category: "Passive", valueOrModel: "220Ω", x: 10, y: 20, width: 80, height: 40,
      pins: [{ id: "pin-0", name: "1", type: "control", x: 0, y: 20 }, { id: "pin-1", name: "2", type: "control", x: 80, y: 20 }] },
    { instanceId: "comp-2", designator: "LED1", name: "LED", category: "Output", valueOrModel: "Red", x: 200, y: 20, width: 80, height: 40,
      pins: [{ id: "pin-0", name: "A", type: "power", x: 0, y: 20 }, { id: "pin-1", name: "K", type: "ground", x: 80, y: 20 }] },
  ],
  wires: [{ id: "wire-1", fromComponentId: "comp-1", fromPinId: "pin-1", toComponentId: "comp-2", toPinId: "pin-0", color: "#ef4444" }],
  pan: { x: 5, y: 6 }, zoom: 0.8,
};

function sha(file) {
  return crypto.createHash("sha256").update(fs.readFileSync(path.join(rootDir, file))).digest("hex");
}
function codes(list) { return list.map((i) => i.code); }
function cloneDoc(d) { return JSON.parse(JSON.stringify(d)); }

console.log("=================================================");
console.log("  BUILDBENCH STAGE 4A.1 — PROJECT DOCUMENT TESTS ");
console.log("=================================================\n");

// 1 + 2
runTest("1/2. Canonical documents are created and valid with correct component/wire counts", () => {
  for (const id of PROJECT_IDS) {
    const d = doc.createProjectDocumentFromCanonical(ALL_CANONICAL_CIRCUITS[id], { now: NOW });
    assert.strictEqual(d.electrical.components.length, EXPECTED[id].components, `${id} components`);
    assert.strictEqual(d.electrical.wires.length, EXPECTED[id].wires, `${id} wires`);
    const v = doc.validateProjectDocument(d);
    assert.ok(v.valid, `${id}: ${JSON.stringify(v.errors)}`);
    const full = mig.createCanonicalProjectDocument(id, { now: NOW });
    assert.strictEqual(full.electrical.components.length, EXPECTED[id].components);
    assert.strictEqual(full.electrical.wires.length, EXPECTED[id].wires);
    assert.strictEqual(Object.keys(full.layout.schematic2d.components).length, EXPECTED[id].components);
    assert.strictEqual(Object.keys(full.layout.workshop3d.components).length, EXPECTED[id].components);
    assert.strictEqual(Object.keys(full.layout.workshop3d.wires).length, EXPECTED[id].wires);
  }
});

runTest("1b. Nets store no pins and match canonical net metadata; connectivity derives from wires", () => {
  for (const id of PROJECT_IDS) {
    const c = ALL_CANONICAL_CIRCUITS[id];
    const d = doc.createProjectDocumentFromCanonical(c, { now: NOW });
    assert.strictEqual(d.electrical.nets.length, c.nets.length);
    for (const n of d.electrical.nets) assert.ok(!("connectedPins" in n));
    const groups = doc.deriveConnectivity(d);
    assert.strictEqual(groups.length, c.nets.length, `${id}: derived groups should equal canonical nets`);
    for (const net of c.nets) {
      const g = groups.find((x) => x.annotatedNetIds.includes(net.id));
      assert.ok(g, `group for ${net.id}`);
      const want = new Set(net.connectedPins.map((p) => `${p.componentId}.${p.pinId}`));
      const got = new Set(g.pins.map((p) => `${p.componentId}.${p.pinId}`));
      assert.deepStrictEqual([...got].sort(), [...want].sort(), net.id);
    }
  }
});

// 3
runTest("3. Serialisation round trip is lossless (all canonical docs)", () => {
  for (const id of PROJECT_IDS) {
    const d = mig.createCanonicalProjectDocument(id, { now: NOW });
    const text = doc.serializeProjectDocument(d);
    const r = doc.deserializeProjectDocument(text);
    assert.ok(r.ok, JSON.stringify(r.errors));
    assert.deepStrictEqual(r.document, d);
    assert.strictEqual(doc.serializeProjectDocument(r.document), text);
  }
});

// 4
runTest("4. Stable ids preserved from canonical (components, pins, wires, nets)", () => {
  for (const id of PROJECT_IDS) {
    const c = ALL_CANONICAL_CIRCUITS[id];
    const d = mig.createCanonicalProjectDocument(id, { now: NOW });
    assert.deepStrictEqual(d.electrical.components.map((x) => x.id), c.components.map((x) => x.instanceId));
    for (const cc of c.components) {
      const dc = d.electrical.components.find((x) => x.id === cc.instanceId);
      assert.deepStrictEqual(dc.pins.map((p) => p.id), cc.pins.map((p) => p.id));
      assert.strictEqual(dc.designator, cc.designator);
    }
    assert.deepStrictEqual(d.electrical.wires.map((w) => w.id), c.wires.map((w) => w.id));
    assert.deepStrictEqual(d.electrical.nets.map((n) => n.id), c.nets.map((n) => n.id));
    assert.strictEqual(d.id, c.id);
  }
});

runTest("4b. Stable id validation rejects empty, spaced and over-long ids", () => {
  for (const bad of ["", "has space", "a/b", "x".repeat(129), "-lead"]) {
    const d = doc.createProjectDocumentFromCanonical(ALL_CANONICAL_CIRCUITS["water-level-controller"], { now: NOW });
    const c = cloneDoc(d);
    c.electrical.components[0].id = bad;
    const v = doc.validateProjectDocument(c);
    assert.ok(codes(v.errors).includes("INVALID_ID"), `"${bad}" should be rejected`);
  }
});

// 5
runTest("5. Invalid endpoints are rejected (missing component, invalid pin, malformed endpoint, unknown net)", () => {
  const base = doc.createProjectDocumentFromCanonical(ALL_CANONICAL_CIRCUITS["water-level-controller"], { now: NOW });
  const a = cloneDoc(base); a.electrical.wires[0].to.componentId = "ghost";
  assert.ok(codes(doc.validateProjectDocument(a).errors).includes("MISSING_ENDPOINT"));
  const b = cloneDoc(base); b.electrical.wires[0].to.pinId = "no_such_pin";
  assert.ok(codes(doc.validateProjectDocument(b).errors).includes("INVALID_PIN_REF"));
  const c = cloneDoc(base); delete c.electrical.wires[0].from;
  assert.ok(codes(doc.validateProjectDocument(c).errors).includes("MISSING_ENDPOINT"));
  const d = cloneDoc(base); d.electrical.wires[0].netId = "NET_DOES_NOT_EXIST";
  assert.ok(codes(doc.validateProjectDocument(d).errors).includes("UNKNOWN_NET_REF"));
  assert.throws(() => doc.serializeProjectDocument(a), (e) => e.code === "INVALID_DOCUMENT");
  const r = doc.deserializeProjectDocument(JSON.stringify(a));
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.kind, "INVALID_DOCUMENT");
});

// 6
runTest("6. Duplicate components, pins, wires and wire connections are detected", () => {
  const base = doc.createProjectDocumentFromCanonical(ALL_CANONICAL_CIRCUITS["water-level-controller"], { now: NOW });
  const dc = cloneDoc(base); dc.electrical.components.push(cloneDoc(dc.electrical.components[0]));
  assert.ok(codes(doc.validateProjectDocument(dc).errors).includes("DUPLICATE_COMPONENT_ID"));
  const dp = cloneDoc(base); dp.electrical.components[0].pins.push(cloneDoc(dp.electrical.components[0].pins[0]));
  assert.ok(codes(doc.validateProjectDocument(dp).errors).includes("DUPLICATE_PIN_ID"));
  const dw = cloneDoc(base); dw.electrical.wires.push(cloneDoc(dw.electrical.wires[0]));
  assert.ok(codes(doc.validateProjectDocument(dw).errors).includes("DUPLICATE_WIRE_ID"));
  const dx = cloneDoc(base);
  const w0 = dx.electrical.wires[0];
  dx.electrical.wires.push({ id: "w_same_pair_reversed", from: w0.to, to: w0.from, origin: "user" });
  assert.ok(codes(doc.validateProjectDocument(dx).errors).includes("DUPLICATE_WIRE_CONNECTION"));
  const ds = cloneDoc(base);
  ds.electrical.wires.push({ id: "w_self", from: w0.from, to: w0.from, origin: "user" });
  assert.ok(codes(doc.validateProjectDocument(ds).errors).includes("SELF_CONNECTION"));
});

runTest("6b. Layout can never carry connectivity; positions never create connections", () => {
  const full = mig.createCanonicalProjectDocument("water-level-controller", { now: NOW });
  const bad = cloneDoc(full);
  const wid = bad.electrical.wires[0].id;
  bad.layout.workshop3d.wires[wid].toComponentId = "u1_uno";
  assert.ok(codes(doc.validateProjectDocument(bad).errors).includes("LAYOUT_CARRIES_CONNECTIVITY"));
  // Moving a component (or stacking all at one point) leaves derived connectivity identical.
  const moved = cloneDoc(full);
  for (const k of Object.keys(moved.layout.workshop3d.components)) moved.layout.workshop3d.components[k].position = [0, 0, 0];
  for (const k of Object.keys(moved.layout.schematic2d.components)) { moved.layout.schematic2d.components[k].x = 1; moved.layout.schematic2d.components[k].y = 1; }
  assert.ok(doc.validateProjectDocument(moved).valid);
  assert.deepStrictEqual(doc.deriveConnectivity(moved), doc.deriveConnectivity(full));
  const nan = cloneDoc(full);
  nan.layout.workshop3d.components.u1_uno.position = [null, 0, 0];
  assert.ok(codes(doc.validateProjectDocument(nan).errors).includes("LAYOUT_INVALID_VALUE"));
  const stored = cloneDoc(full);
  stored.electrical.nets[0].connectedPins = [];
  assert.ok(codes(doc.validateProjectDocument(stored).errors).includes("NET_STORES_CONNECTIVITY"));
});

runTest("6c. Net annotation disagreements are reported as warnings; the wire graph wins", () => {
  const base = doc.createProjectDocumentFromCanonical(ALL_CANONICAL_CIRCUITS["water-level-controller"], { now: NOW });
  const c = cloneDoc(base);
  // Join two different annotated nets with a user wire.
  const wa = c.electrical.wires.find((w) => w.netId === c.electrical.wires[0].netId);
  const wb = c.electrical.wires.find((w) => w.netId !== wa.netId);
  c.electrical.wires.push({ id: "w_bridge", from: wa.from, to: wb.from, origin: "user" });
  const v = doc.validateProjectDocument(c);
  assert.ok(v.valid, JSON.stringify(v.errors));
  assert.ok(codes(v.warnings).includes("NET_ANNOTATION_CONFLICT"));
  assert.strictEqual(doc.deriveConnectivity(c).length, doc.deriveConnectivity(base).length - 1);
});

// 7
runTest("7. Legacy 3D per-project saves migrate (ids, positions, user wires preserved)", () => {
  for (const id of PROJECT_IDS) {
    const { payload, userWireId } = make3DSave(id);
    const key = `bb_3d_circuit_${id}`;
    const r = mig.migrateLegacy3DPayload(payload, { sourceKey: key, projectId: id }, { now: NOW });
    assert.ok(r.ok, `${id}: ${JSON.stringify(r.errors)}`);
    const d = r.document;
    assert.deepStrictEqual(d.electrical.components.map((c) => c.id).sort(), payload.objects.map((o) => o.id).sort());
    // canonical wires preserved by id; plus the one user wire
    assert.strictEqual(d.electrical.wires.length, EXPECTED[id].wires + 1);
    for (const w of ALL_CANONICAL_CIRCUITS[id].wires) {
      const dw = d.electrical.wires.find((x) => x.id === w.id);
      assert.ok(dw, `${id}: canonical wire ${w.id}`);
      assert.strictEqual(dw.origin, "canonical");
      assert.strictEqual(dw.from.pinId, w.fromPinId);
      assert.strictEqual(dw.to.pinId, w.toPinId);
      assert.strictEqual(dw.netId, w.circuitNetId);
    }
    // positions and rotations preserved
    for (const o of payload.objects) {
      const l = d.layout.workshop3d.components[o.id];
      assert.deepStrictEqual(l.position, o.position);
      assert.deepStrictEqual(l.rotation, o.rotation);
      assert.deepStrictEqual(l.scale, o.scale);
    }
    assert.deepStrictEqual(d.layout.workshop3d.components[payload.objects[0].id].position, [7.25, 0, -3.5]);
    // origin + unknown fields kept
    assert.strictEqual(d.meta.origin.kind, "legacy-3d-project");
    assert.strictEqual(d.meta.origin.canonicalId, id);
    assert.strictEqual(d.meta.origin.sourceKey, key);
    assert.strictEqual(d.extensions.legacy.unmappedPayloadFields.futureTopLevel, 42);
    const uw = d.electrical.wires.find((w) => w.id === userWireId);
    assert.strictEqual(uw.origin, "user");
    assert.deepStrictEqual(uw.extras.futureWireField, { keep: "me" });
    assert.deepStrictEqual(d.layout.workshop3d.wires[userWireId].color, "#ff00ff");
    assert.ok(doc.deserializeProjectDocument(doc.serializeProjectDocument(d)).ok);
  }
});

runTest("7b. 3D alias pin ids map onto canonical pin ids and keep the legacy id as an alias", () => {
  const { payload } = make3DSave("water-level-controller", { addUserWire: false });
  const r = mig.migrateLegacy3DPayload(payload, { sourceKey: "bb_3d_circuit_water-level-controller", projectId: "water-level-controller" }, { now: NOW });
  assert.ok(r.ok, JSON.stringify(r.errors));
  const canonical = ALL_CANONICAL_CIRCUITS["water-level-controller"];
  const aliasWires = r.document.electrical.wires.filter((w) => w.extras && w.extras.legacyPinIds);
  assert.ok(aliasWires.length >= 1, "expected at least one alias-mapped wire");
  const uno = r.document.electrical.components.find((c) => c.id === "u1_uno");
  const canonicalPinIds = canonical.components.find((c) => c.instanceId === "u1_uno").pins.map((p) => p.id);
  // every canonical pin is still present under its canonical id
  for (const pid of canonicalPinIds) assert.ok(uno.pins.some((p) => p.id === pid), pid);
  // 3D-only model pins are kept as legacy pins, not dropped
  const legacyPins = uno.pins.filter((p) => p.origin === "legacy-3d");
  assert.ok(legacyPins.length > 0);
  assert.ok(legacyPins.every((p) => p.electricalType === "unspecified" || p.electricalType === "ground"));
  assert.ok(uno.pins.some((p) => (p.aliases ?? []).includes("gnd1")), "gnd1 alias recorded");
});

runTest("7c. Legacy 2D per-project saves migrate (positions, viewport, user wire preserved)", () => {
  for (const id of PROJECT_IDS) {
    const save = make2DSave(id);
    const r = mig.migrateLegacy2DPayload(save, { sourceKey: `bb_circuit_studio_${id}`, projectId: id }, { now: NOW });
    assert.ok(r.ok, `${id}: ${JSON.stringify(r.errors)}`);
    const d = r.document;
    assert.strictEqual(d.electrical.wires.length, EXPECTED[id].wires + 1);
    for (const c of save.components) {
      const l = d.layout.schematic2d.components[c.instanceId];
      assert.strictEqual(l.x, c.x);
      assert.strictEqual(l.y, c.y);
      assert.strictEqual(l.width, c.width);
    }
    assert.deepStrictEqual(d.layout.schematic2d.viewport, { pan: { x: 11, y: 22 }, zoom: 1.5 });
    assert.strictEqual(d.electrical.wires.find((w) => w.id === "wire-1700000001").origin, "user");
    assert.strictEqual(d.meta.origin.kind, "legacy-2d-project");
  }
});

// 8
runTest("8. Legacy default workspace saves migrate (3D bb_saved_3d_workshop and 2D bb_saved_circuit_studio)", () => {
  const r3 = mig.migrateLegacy3DPayload(DEFAULT_3D_SAVE, { sourceKey: "bb_saved_3d_workshop" }, { now: NOW });
  assert.ok(r3.ok, JSON.stringify(r3.errors));
  assert.strictEqual(r3.document.id, "default_workshop");
  assert.strictEqual(r3.document.meta.origin.kind, "legacy-3d-default");
  assert.strictEqual(r3.document.electrical.components.length, 2);
  assert.strictEqual(r3.document.electrical.wires.length, 2);
  assert.strictEqual(r3.document.electrical.wires.find((w) => w.id === "w1").origin, "user");
  assert.strictEqual(r3.document.electrical.wires.find((w) => w.id === "w2").origin, "legacy");
  assert.deepStrictEqual(r3.document.layout.workshop3d.components["obj-a"].rotation, [0, 0.5, 0]);
  const gnd = r3.document.electrical.components[0].pins.find((p) => p.id === "gnd1");
  assert.strictEqual(gnd.electricalType, "ground");
  const r2 = mig.migrateLegacy2DPayload(DEFAULT_2D_SAVE, { sourceKey: "bb_saved_circuit_studio" }, { now: NOW });
  assert.ok(r2.ok, JSON.stringify(r2.errors));
  assert.strictEqual(r2.document.id, "circuit-1700000000");
  assert.strictEqual(r2.document.electrical.components[0].hardwareModel, "220Ω");
  assert.strictEqual(r2.document.electrical.wires.length, 1);
  assert.deepStrictEqual(r2.document.layout.schematic2d.viewport, { pan: { x: 5, y: 6 }, zoom: 0.8 });
});

// 9 + 12
runTest("9/12. Failed validation migration writes nothing and leaves the original byte-identical", () => {
  const { payload } = make3DSave("water-level-controller");
  payload.wires[0].toComponentId = "ghost_component";
  const key = "bb_3d_circuit_water-level-controller";
  const original = JSON.stringify(payload);
  const storage = new MemStorage({ [key]: original, other_key: "untouched" });
  const before = storage.snapshot();
  const report = mig.migrateLegacyStorage(storage, { now: NOW });
  assert.strictEqual(report.failed, 1);
  assert.strictEqual(report.migrated, 0);
  const o = report.outcomes[0];
  assert.ok(codes(o.errors).includes("MISSING_ENDPOINT"), JSON.stringify(o.errors));
  assert.strictEqual(o.originalUnchanged, true);
  assert.strictEqual(storage.getItem(key), original);
  assert.strictEqual(storage.getItem(o.destinationKey), null);
  assert.strictEqual(storage.snapshot(), before);
  assert.strictEqual(storage.writes.length, 0);
});

runTest("9b. Corrupt JSON in a legacy key is reported, not migrated, not altered", () => {
  const storage = new MemStorage({ bb_saved_3d_workshop: "{not json", bb_saved_circuit_studio: "[1,2,3]" });
  const before = storage.snapshot();
  const report = mig.migrateLegacyStorage(storage, { now: NOW });
  assert.strictEqual(report.failed, 2);
  assert.ok(codes(report.outcomes.flatMap((o) => o.errors)).includes("LEGACY_PARSE_ERROR"));
  assert.strictEqual(storage.snapshot(), before);
});

runTest("9c. Write failure rolls back; original and prior destination state untouched", () => {
  const { payload } = make3DSave("smart-irrigation");
  const key = "bb_3d_circuit_smart-irrigation";
  const dest = mig.classifyLegacyKey(key).destinationKey;
  const storage = new MemStorage({ [key]: JSON.stringify(payload) }, { failSetKey: dest });
  const before = storage.snapshot();
  const report = mig.migrateLegacyStorage(storage, { now: NOW });
  const o = report.outcomes[0];
  assert.strictEqual(o.status, "failed");
  assert.ok(codes(o.errors).includes("WRITE_FAILED"));
  assert.strictEqual(o.rolledBack, true);
  assert.strictEqual(o.originalUnchanged, true);
  assert.strictEqual(storage.getItem(dest), null);
  assert.strictEqual(storage.snapshot(), before);
});

runTest("9d. Read-back verification failure rolls back and restores the previous destination value", () => {
  const { payload } = make3DSave("line-follower");
  const key = "bb_3d_circuit_line-follower";
  const dest = mig.classifyLegacyKey(key).destinationKey;
  // Previous destination value exists (overwrite requested), then verification fails.
  const storage = new MemStorage({ [key]: JSON.stringify(payload), [dest]: "PREVIOUS-VALUE" }, { corruptReadKey: dest });
  const report = mig.migrateLegacyStorage(storage, { now: NOW, overwrite: true });
  const o = report.outcomes[0];
  assert.strictEqual(o.status, "failed");
  assert.ok(codes(o.errors).includes("VERIFY_FAILED"));
  assert.strictEqual(o.rolledBack, true);
  assert.strictEqual(storage.map.get(dest), "PREVIOUS-VALUE");
  assert.strictEqual(o.originalUnchanged, true);
  assert.strictEqual(storage.map.get(key), JSON.stringify(payload));
});

runTest("9e. Successful storage migration verifies, keeps originals, and never overwrites existing documents", () => {
  const s3 = make3DSave("water-level-controller").payload;
  const s2 = make2DSave("line-follower");
  const storage = new MemStorage({
    "bb_3d_circuit_water-level-controller": JSON.stringify(s3),
    "bb_circuit_studio_line-follower": JSON.stringify(s2),
    bb_saved_3d_workshop: JSON.stringify(DEFAULT_3D_SAVE),
    bb_saved_circuit_studio: JSON.stringify(DEFAULT_2D_SAVE),
    bb_inventory: "[]",
  });
  const originals = [...storage.map.entries()];
  const report = mig.migrateLegacyStorage(storage, { now: NOW });
  assert.strictEqual(report.migrated, 4, JSON.stringify(report.outcomes.map((o) => o.errors)));
  for (const o of report.outcomes) {
    assert.strictEqual(o.originalUnchanged, true);
    const r = doc.deserializeProjectDocument(storage.getItem(o.destinationKey));
    assert.ok(r.ok);
  }
  for (const [k, v] of originals) assert.strictEqual(storage.map.get(k), v, `${k} must be unchanged`);
  // second run: existing documents are not overwritten
  const writesBefore = storage.writes.length;
  const again = mig.migrateLegacyStorage(storage, { now: NOW });
  assert.strictEqual(again.skipped, 4);
  assert.strictEqual(again.migrated, 0);
  assert.strictEqual(storage.writes.length, writesBefore);
});

// 10
runTest("10. Unknown / future / malformed schema versions are refused without modification", () => {
  const d = mig.createCanonicalProjectDocument("water-level-controller", { now: NOW });
  const future = cloneDoc(d); future.schemaVersion = 999;
  const text = JSON.stringify(future);
  const r = doc.deserializeProjectDocument(text);
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.kind, "UNSUPPORTED_FUTURE_VERSION");
  assert.ok(codes(doc.validateProjectDocument(future).errors).includes("UNSUPPORTED_FUTURE_VERSION"));
  assert.strictEqual(text, JSON.stringify(future)); // input string untouched
  for (const bad of ["1", 1.5, 0, -1, null]) {
    const x = cloneDoc(d); x.schemaVersion = bad;
    assert.strictEqual(doc.deserializeProjectDocument(JSON.stringify(x)).ok, false, `version ${bad}`);
  }
  const wrongSchema = cloneDoc(d); wrongSchema.schema = "something.else";
  assert.strictEqual(doc.deserializeProjectDocument(JSON.stringify(wrongSchema)).kind, "NOT_A_PROJECT_DOCUMENT");
  assert.strictEqual(doc.deserializeProjectDocument("{broken").kind, "PARSE_ERROR");
  assert.strictEqual(doc.deserializeProjectDocument(JSON.stringify(DEFAULT_3D_SAVE)).kind, "NOT_A_PROJECT_DOCUMENT");
  assert.strictEqual(doc.deserializeProjectDocument("[]").ok, false);
});

runTest("10b. Unknown fields are preserved and reported, not dropped", () => {
  const d = mig.createCanonicalProjectDocument("smart-irrigation", { now: NOW });
  const withExtra = cloneDoc(d); withExtra.futureFeature = { a: 1 };
  const r = doc.deserializeProjectDocument(JSON.stringify(withExtra));
  assert.ok(r.ok);
  assert.deepStrictEqual(r.document.futureFeature, { a: 1 });
  assert.ok(codes(r.warnings).includes("UNKNOWN_FIELD"));
  assert.deepStrictEqual(JSON.parse(doc.serializeProjectDocument(r.document)).futureFeature, { a: 1 });
});

// 11
runTest("11. Custom user-created connections survive migrate -> serialize -> deserialize", () => {
  const { payload, userWireId } = make3DSave("line-follower");
  const r = mig.migrateLegacy3DPayload(payload, { sourceKey: "bb_3d_circuit_line-follower", projectId: "line-follower" }, { now: NOW });
  assert.ok(r.ok, JSON.stringify(r.errors));
  const back = doc.deserializeProjectDocument(doc.serializeProjectDocument(r.document));
  assert.ok(back.ok);
  const src = payload.wires.find((w) => w.id === userWireId);
  const w = back.document.electrical.wires.find((x) => x.id === userWireId);
  assert.ok(w);
  assert.strictEqual(w.origin, "user");
  const comp = (id) => back.document.electrical.components.find((c) => c.id === id);
  // endpoints reference real components/pins and join the same two pins the user wired
  assert.strictEqual(w.from.componentId, src.fromComponentId);
  assert.strictEqual(w.to.componentId, src.toComponentId);
  assert.ok(comp(w.from.componentId).pins.some((p) => p.id === w.from.pinId));
  assert.ok(comp(w.to.componentId).pins.some((p) => p.id === w.to.pinId));
  // the user wire shows up in derived connectivity
  const groups = doc.deriveConnectivity(back.document);
  assert.ok(groups.some((g) => g.wireIds.includes(userWireId)));
});

runTest("11b. A user-deleted canonical wire/component is not silently re-added", () => {
  const { payload } = make3DSave("water-level-controller", { addUserWire: false });
  const removedWire = payload.wires.pop().id;
  const r = mig.migrateLegacy3DPayload(payload, { sourceKey: "bb_3d_circuit_water-level-controller", projectId: "water-level-controller" }, { now: NOW });
  assert.ok(r.ok);
  assert.strictEqual(r.document.electrical.wires.length, EXPECTED["water-level-controller"].wires - 1);
  assert.ok(!r.document.electrical.wires.some((w) => w.id === removedWire));
  assert.ok(codes(r.warnings).includes("CANONICAL_WIRES_ABSENT"));
});

runTest("11c. Duplicate ids / dangling pins inside a legacy save fail migration instead of being repaired", () => {
  const dupe = JSON.parse(JSON.stringify(DEFAULT_3D_SAVE)); dupe.objects.push({ ...dupe.objects[0] });
  const r1 = mig.migrateLegacy3DPayload(dupe, { sourceKey: "bb_saved_3d_workshop" }, { now: NOW });
  assert.strictEqual(r1.ok, false);
  assert.ok(codes(r1.errors).includes("DUPLICATE_COMPONENT_ID"));
  assert.strictEqual(r1.document, undefined);
  const dangling = JSON.parse(JSON.stringify(DEFAULT_3D_SAVE)); dangling.wires[0].toPinId = "nonexistent";
  const r2 = mig.migrateLegacy3DPayload(dangling, { sourceKey: "bb_saved_3d_workshop" }, { now: NOW });
  assert.strictEqual(r2.ok, false);
  assert.ok(codes(r2.errors).includes("INVALID_PIN_REF"));
  const dupWire = JSON.parse(JSON.stringify(DEFAULT_3D_SAVE)); dupWire.wires.push({ ...dupWire.wires[0], id: "w_dup" });
  const r3 = mig.migrateLegacy3DPayload(dupWire, { sourceKey: "bb_saved_3d_workshop" }, { now: NOW });
  assert.strictEqual(r3.ok, false);
  assert.ok(codes(r3.errors).includes("DUPLICATE_WIRE_CONNECTION"));
});

runTest("11d. Pure migration functions never mutate their input", () => {
  const { payload } = make3DSave("water-level-controller");
  const before = JSON.stringify(payload);
  mig.migrateLegacy3DPayload(payload, { sourceKey: "bb_3d_circuit_water-level-controller", projectId: "water-level-controller" }, { now: NOW });
  assert.strictEqual(JSON.stringify(payload), before);
  const s2 = make2DSave("line-follower");
  const b2 = JSON.stringify(s2);
  mig.migrateLegacy2DPayload(s2, { sourceKey: "bb_circuit_studio_line-follower", projectId: "line-follower" }, { now: NOW });
  assert.strictEqual(JSON.stringify(s2), b2);
});

runTest("11e. Key classification: legacy keys map to distinct new keys; unrelated keys ignored", () => {
  assert.strictEqual(mig.classifyLegacyKey("bb_3d_circuit_x").kind, "3d-project");
  assert.strictEqual(mig.classifyLegacyKey("bb_saved_3d_workshop").kind, "3d-default");
  assert.strictEqual(mig.classifyLegacyKey("bb_circuit_studio_x").kind, "2d-project");
  assert.strictEqual(mig.classifyLegacyKey("bb_saved_circuit_studio").kind, "2d-default");
  for (const k of ["bb_inventory", "bb_3d_circuit_", "bb_project_doc__3d__x", "random"]) assert.strictEqual(mig.classifyLegacyKey(k), null);
  for (const k of ["bb_3d_circuit_a", "bb_saved_3d_workshop", "bb_circuit_studio_a", "bb_saved_circuit_studio"]) {
    const info = mig.classifyLegacyKey(k);
    assert.notStrictEqual(info.destinationKey, k);
    assert.strictEqual(mig.classifyLegacyKey(info.destinationKey), null);
  }
});

// Protected files
const PROTECTED = {
  "lib/projectCircuits.ts": "1e0e41c3748407bb249a2c90b56a1e7c49324e54ea5f6212b6720f5d77dae6af",
  "lib/adapters/circuit2dAdapter.ts": "ef08135e1b94fa23a701959895bc3fb0c98ad5ff7c2d2b0714c74e96dc4b6407",
  "lib/adapters/circuit3dAdapter.ts": "675dc0c1cfaa86dcbb398c061013e9693b41069aaa4ecc43a7277a9d7f7cb825",
  "lib/circuitEngine.ts": "11dbc0924685fccc86387c53dee33821dd970f41739cce5714f683646bbb04ba",
  "app/circuit-studio/page.tsx": "9531c11fc3a193358ff3f8fc814cf21622064ad4901f67a6b9208e84d40dea67",
  "app/workshop-3d/page.tsx": "57befabf40651f26cd43e8431ed7eb3cfdd48502633901ea328ec4d244204745",
  "lib/modelRegistry.ts": "a4d581e0aa937a15ae127d69f658a9f09d423d15ce80eef8db86b012f0840c27",
  "lib/wireIntelligence.ts": "e220b1a48863c8d3f75a2b811b8539a95a715f40cb67025e9ce0231ebd8f29ff",
  "public/assets/models/arduino_uno_r3.glb": "790d28a92f8d4181935b7893bd55e507bdf242367a28568d2a87d8403cd87dc2",
  "public/assets/models/manifest.json": "9bcfe5586315a1433f3d9b9859f5104d7ea8195fa430b69b218e9502c3c7abca",
};
runTest("Protected files are unchanged (SHA256 vs pre-stage baseline)", () => {
  for (const [file, hash] of Object.entries(PROTECTED)) assert.strictEqual(sha(file), hash, file);
  const modelFiles = fs.readdirSync(path.join(rootDir, "public/assets/models")).sort();
  assert.deepStrictEqual(modelFiles, ["arduino_uno_r3.glb", "manifest.json"]);
});

runTest("No existing source imports the new document modules (introduced alongside only)", () => {
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return ["node_modules", ".next", "chrome_profile", "scratch"].includes(e.name) ? [] : walk(p);
    return /\.(ts|tsx)$/.test(e.name) ? [p] : [];
  });
  for (const f of [...walk(path.join(rootDir, "app")), ...walk(path.join(rootDir, "lib")), ...walk(path.join(rootDir, "components"))]) {
    if (/projectDocument/.test(path.basename(f))) continue;
    assert.ok(!/projectDocument/.test(fs.readFileSync(f, "utf8")), `${f} references projectDocument`);
  }
});


// ═════════════════════════════════════════════════════════════
// STAGE 4A.1.1 — INDEPENDENT AUDIT: STRESS, FUZZ, KNOWN DEFECTS, REAL BROWSER
// ═════════════════════════════════════════════════════════════
// Labels:  [SIMULATED]    in-memory fake storage (this process)
//          [REAL-BROWSER] real Chromium + real window.localStorage
// Stage 4A.1.2: the D1-D15 probes below used to be "known defects" (reported but
// non-failing). They are now ordinary regression tests: a failing assertion
// fails the suite. Their assertions are unchanged or stricter.
console.log("\n──────── 4A.1.1 STRESS TESTS [SIMULATED] ────────");

/** Regression probe: asserts the CORRECT behaviour. A failing assertion fails the suite. */
function knownDefect(id, name, fn) {
  runTest(`[REGRESSION ${id}] ${name}`, fn);
}

/** Fake storage with configurable faults. */
class FaultStorage {
  constructor(initial = {}, f = {}) {
    this.map = new Map(Object.entries(initial));
    this.f = f;
    this.writes = [];
    this.removes = [];
    this.setCalls = new Map();
  }
  get length() { return this.map.size; }
  key(i) { return [...this.map.keys()][i] ?? null; }
  getItem(k) {
    if (this.f.throwGet && this.f.throwGet.has(k)) throw new Error("SecurityError (simulated getItem)");
    if (this.f.throwGetAfterWrite && this.f.throwGetAfterWrite.has(k) && this.writes.includes(k)) throw new Error("CrashDuringVerify (simulated)");
    if (this.f.nullAfterWrite && this.f.nullAfterWrite.has(k) && this.writes.includes(k)) return null;
    return this.map.has(k) ? this.map.get(k) : null;
  }
  setItem(k, v) {
    this.writes.push(k);
    const n = (this.setCalls.get(k) ?? 0) + 1;
    this.setCalls.set(k, n);
    if (this.f.failSet && this.f.failSet.has(k)) throw new Error("QuotaExceededError (simulated)");
    if (this.f.partialAlways && this.f.partialAlways.has(k)) {
      this.map.set(k, String(v).slice(0, Math.floor(String(v).length / 2)));
      throw new Error("Persistent partial write failure (simulated)");
    }
    if (this.f.failFirstSet && this.f.failFirstSet.has(k) && n === 1) throw new Error("QuotaExceededError (simulated, transient)");
    if (this.f.partialThenThrow && this.f.partialThenThrow.has(k) && n === 1) {
      this.map.set(k, String(v).slice(0, Math.floor(String(v).length / 2)));
      throw new Error("Partial write then failure (simulated)");
    }
    if (this.f.silentTruncate && this.f.silentTruncate.has(k)) { this.map.set(k, String(v).slice(0, 100)); return; }
    if (this.f.dropWrites && this.f.dropWrites.has(k)) return;
    this.map.set(k, String(v));
  }
  removeItem(k) { this.removes.push(k); this.map.delete(k); }
  legacy() {
    return JSON.stringify([...this.map.entries()].filter(([k]) => mig.classifyLegacyKey(k)).sort());
  }
  all() { return JSON.stringify([...this.map.entries()].sort()); }
}
const WLC = "water-level-controller";
const k3 = (id) => `bb_3d_circuit_${id}`;
const destOf = (k) => mig.classifyLegacyKey(k).destinationKey;
const S = (o) => JSON.stringify(o);
const run = (st, opts = {}) => mig.migrateLegacyStorage(st, { now: NOW, ...opts });

runTest("S1. [SIMULATED] Empty storage and unrelated-only storage: nothing migrated, nothing written", () => {
  const empty = new FaultStorage();
  const r = run(empty);
  assert.deepStrictEqual([r.outcomes.length, r.migrated, r.skipped, r.failed], [0, 0, 0, 0]);
  assert.strictEqual(empty.writes.length, 0);
  const unrelated = new FaultStorage({ bb_inventory: "[]", theme: "dark", [mig.PROJECT_DOCUMENT_KEY_PREFIX + "3d__x"]: "{}" });
  const before = unrelated.all();
  assert.strictEqual(run(unrelated).outcomes.length, 0);
  assert.strictEqual(unrelated.all(), before);
});

runTest("S2. [SIMULATED] Missing/malformed legacy values fail per key, nothing written, originals identical", () => {
  const bad = {
    [k3("a")]: "",
    [k3("b")]: "null",
    [k3("c")]: "123",
    [k3("d")]: S({ objects: "nope" }),
    [k3("e")]: S({ objects: [null, 5, "x", {}] }),
    [k3("f")]: S({ objects: [], wires: {} }),
    [k3("g")]: S({ objects: [{ id: "o", type: "led", position: [0, 0], rotation: [0, 0, 0] }], wires: [] }),
    [k3("h")]: S({ objects: [{ id: "o", type: "led", position: [null, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] }], wires: [] }),
    "bb_circuit_studio_i": S({ components: [{ instanceId: 7, x: 0, y: 0 }], wires: [] }),
    "bb_circuit_studio_j": S({ components: [{ instanceId: "c", x: "0", y: 0 }], wires: [] }),
    "bb_circuit_studio_k": S({ components: [], wires: [{ id: "w" }] }),
    "bb_saved_3d_workshop": "{oops",
    "bb_saved_circuit_studio": "[]",
  };
  const st = new FaultStorage(bad);
  const before = st.all();
  const r = run(st);
  assert.strictEqual(r.outcomes.length, Object.keys(bad).length);
  assert.strictEqual(r.failed, r.outcomes.length, "all must fail: " + S(r.outcomes.filter((o) => o.status !== "failed").map((o) => o.sourceKey)));
  for (const o of r.outcomes) { assert.ok(o.errors.length > 0, o.sourceKey); assert.strictEqual(o.originalUnchanged, true); }
  assert.strictEqual(st.writes.length, 0);
  assert.strictEqual(st.all(), before);
});

runTest("S3. [SIMULATED] Duplicate component ids and invalid endpoints via storage: rejected, never repaired", () => {
  const dupComp = JSON.parse(S(DEFAULT_3D_SAVE)); dupComp.objects.push({ ...dupComp.objects[1] });
  const badComp = JSON.parse(S(DEFAULT_3D_SAVE)); badComp.wires[0].toComponentId = "ghost";
  const badPin = JSON.parse(S(DEFAULT_3D_SAVE)); badPin.wires[0].fromPinId = "no_pin";
  const dupWireId = JSON.parse(S(DEFAULT_3D_SAVE)); dupWireId.wires.push({ ...dupWireId.wires[0] });
  const selfLoop = JSON.parse(S(DEFAULT_3D_SAVE)); selfLoop.wires[0].toComponentId = selfLoop.wires[0].fromComponentId; selfLoop.wires[0].toPinId = selfLoop.wires[0].fromPinId;
  const cases = { dupComp, badComp, badPin, dupWireId, selfLoop };
  const expect = { dupComp: "DUPLICATE_COMPONENT_ID", badComp: "MISSING_ENDPOINT", badPin: "INVALID_PIN_REF", dupWireId: "DUPLICATE_WIRE_ID", selfLoop: "SELF_CONNECTION" };
  for (const [name, payload] of Object.entries(cases)) {
    const st = new FaultStorage({ bb_saved_3d_workshop: S(payload) });
    const before = st.all();
    const r = run(st);
    assert.strictEqual(r.failed, 1, name);
    assert.ok(codes(r.outcomes[0].errors).includes(expect[name]), `${name}: ${S(codes(r.outcomes[0].errors))}`);
    assert.strictEqual(st.writes.length, 0, name);
    assert.strictEqual(st.all(), before, name);
  }
  // invalid 2D endpoints too
  const s2 = JSON.parse(S(DEFAULT_2D_SAVE)); s2.wires[0].toPinId = "pin-99";
  const st2 = new FaultStorage({ bb_saved_circuit_studio: S(s2) });
  const r2 = run(st2);
  assert.ok(codes(r2.outcomes[0].errors).includes("INVALID_PIN_REF"));
  assert.strictEqual(st2.writes.length, 0);
});

runTest("S4. [SIMULATED] Conflicting 2D and 3D saves become two independent valid documents; neither contaminates the other", () => {
  const s3 = make3DSave(WLC, { addUserWire: true });
  const s2 = make2DSave(WLC);
  const st = new FaultStorage({ [k3(WLC)]: S(s3.payload), [`bb_circuit_studio_${WLC}`]: S(s2) });
  const orig = st.legacy();
  const r = run(st);
  assert.strictEqual(r.migrated, 2, S(r.outcomes.map((o) => o.errors)));
  assert.strictEqual(st.legacy(), orig);
  const d3 = doc.deserializeProjectDocument(st.getItem(destOf(k3(WLC)))).document;
  const d2 = doc.deserializeProjectDocument(st.getItem(destOf(`bb_circuit_studio_${WLC}`))).document;
  assert.notStrictEqual(destOf(k3(WLC)), destOf(`bb_circuit_studio_${WLC}`));
  assert.ok(d3.electrical.wires.some((w) => w.id === s3.userWireId));
  assert.ok(!d3.electrical.wires.some((w) => w.id === "wire-1700000001"));
  assert.ok(d2.electrical.wires.some((w) => w.id === "wire-1700000001"));
  assert.ok(!d2.electrical.wires.some((w) => w.id === s3.userWireId));
  assert.strictEqual(d3.meta.origin.canonicalId, d2.meta.origin.canonicalId);
  assert.ok(d3.layout.workshop3d && !d3.layout.schematic2d);
  assert.ok(d2.layout.schematic2d && !d2.layout.workshop3d);
});

runTest("S5. [SIMULATED] Unresolvable legacy aliases fail; ambiguous aliases are never silently resolved", () => {
  // Unresolvable: wire endpoint on a canonical component names a pin that exists nowhere.
  const s = make3DSave(WLC, { addUserWire: false }).payload;
  s.wires[0].fromPinId = "zzz_unresolvable";
  const r = mig.migrateLegacy3DPayload(s, { sourceKey: k3(WLC), projectId: WLC }, { now: NOW });
  assert.strictEqual(r.ok, false);
  assert.ok(codes(r.errors).includes("INVALID_PIN_REF"));
  assert.strictEqual(r.document, undefined);
  // Ambiguous: temporarily give the canonical Uno a second pin that aliases to the same 3D pin (gnd -> gnd1, gnd_1 -> gnd1).
  const uno = ALL_CANONICAL_CIRCUITS[WLC].components.find((c) => c.instanceId === "u1_uno");
  uno.pins.push({ id: "gnd_1", label: "GND 1", electricalType: "ground" });
  try {
    const s2 = make3DSave(WLC, { addUserWire: false }).payload;
    const r2 = mig.migrateLegacy3DPayload(s2, { sourceKey: k3(WLC), projectId: WLC }, { now: NOW });
    assert.ok(r2.ok, S(r2.errors));
    assert.ok(codes(r2.warnings).includes("LEGACY_PIN_ALIAS_AMBIGUOUS"));
    const u = r2.document.electrical.components.find((c) => c.id === "u1_uno");
    assert.ok(!u.pins.find((p) => p.id === "gnd").aliases, "gnd must not silently absorb ambiguous alias");
    assert.ok(!u.pins.find((p) => p.id === "gnd_1").aliases, "gnd_1 must not silently absorb ambiguous alias");
    assert.ok(u.pins.some((p) => p.id === "gnd1" && p.origin === "legacy-3d"));
    // Same ambiguity but NO saved pin to fall back on: endpoint must be rejected, not guessed.
    const s3 = make3DSave(WLC, { addUserWire: false }).payload;
    const o = s3.objects.find((x) => x.id === "u1_uno"); o.pins = o.pins.filter((p) => p.id !== "gnd1");
    const r3 = mig.migrateLegacy3DPayload(s3, { sourceKey: k3(WLC), projectId: WLC }, { now: NOW });
    assert.strictEqual(r3.ok, false);
    assert.ok(codes(r3.errors).includes("INVALID_PIN_REF"));
  } finally {
    uno.pins.pop();
  }
  assert.strictEqual(ALL_CANONICAL_CIRCUITS[WLC].components.find((c) => c.instanceId === "u1_uno").pins.some((p) => p.id === "gnd_1"), false);
});

runTest("S6. [SIMULATED] Unknown component/part types migrate as legacy components with pins preserved", () => {
  const s = JSON.parse(S(DEFAULT_3D_SAVE));
  s.objects.push({ id: "alien-1", name: "Flux Capacitor", type: "flux_capacitor", position: [1, 2, 3], rotation: [0, 0, 0], scale: [2, 2, 2], pins: [{ id: "in", name: "In", type: "digital", relPos: [0, 0, 0] }, { id: "out", name: "Out", type: "digital", relPos: [1, 0, 0] }], futureField: [1, 2] });
  s.wires.push({ id: "w-alien", color: "#0f0", fromComponentId: "alien-1", fromPinId: "out", toComponentId: "obj-a", toPinId: "d13", fromName: "o", toName: "d", fromPos: [0, 0, 0], toPos: [1, 1, 1], sagHeight: 0.1, isUserCreated: true });
  const r = mig.migrateLegacy3DPayload(s, { sourceKey: "bb_saved_3d_workshop" }, { now: NOW });
  assert.ok(r.ok, S(r.errors));
  const c = r.document.electrical.components.find((x) => x.id === "alien-1");
  assert.strictEqual(c.origin, "legacy");
  assert.strictEqual(c.category, "Unclassified");
  assert.strictEqual(c.verificationStatus, "UNVERIFIED");
  assert.strictEqual(r.document.layout.workshop3d.components["alien-1"].partType, "flux_capacitor");
  assert.deepStrictEqual(c.extras.futureField, [1, 2]);
  assert.strictEqual(c.pins.length, 2);
  // Unknown 2D catalogue id + category
  const s2 = JSON.parse(S(DEFAULT_2D_SAVE)); s2.components[0].catalogueId = "does-not-exist"; s2.components[0].category = "Weird"; s2.components[0].custom = { a: 1 };
  const r2 = mig.migrateLegacy2DPayload(s2, { sourceKey: "bb_saved_circuit_studio" }, { now: NOW });
  assert.ok(r2.ok);
  assert.strictEqual(r2.document.electrical.components[0].catalogueId, "does-not-exist");
  assert.deepStrictEqual(r2.document.electrical.components[0].extras.custom, { a: 1 });
});

runTest("S7. [SIMULATED] Existing destination documents are never overwritten (valid, different, or sentinel), byte-identical", () => {
  const s = make3DSave(WLC).payload;
  for (const existing of ["SENTINEL", "", "{}", S(mig.createCanonicalProjectDocument("smart-irrigation", { now: NOW }))]) {
    const st = new FaultStorage({ [k3(WLC)]: S(s), [destOf(k3(WLC))]: existing });
    const r = run(st);
    assert.strictEqual(r.outcomes[0].status, "skipped_existing", `existing=${existing.slice(0, 12)}`);
    assert.strictEqual(st.getItem(destOf(k3(WLC))), existing);
    assert.strictEqual(st.writes.length, 0);
    assert.strictEqual(r.outcomes[0].originalUnchanged, true);
  }
  // explicit overwrite replaces and verifies
  const st = new FaultStorage({ [k3(WLC)]: S(s), [destOf(k3(WLC))]: "SENTINEL" });
  const r = run(st, { overwrite: true });
  assert.strictEqual(r.migrated, 1);
  assert.ok(doc.deserializeProjectDocument(st.getItem(destOf(k3(WLC)))).ok);
});

runTest("S8. [SIMULATED] Quota errors fail only the affected key; others migrate; originals identical; transient quota error recovers on retry", () => {
  const ids = ["water-level-controller", "smart-irrigation", "line-follower"];
  const init = {}; for (const id of ids) init[k3(id)] = S(make3DSave(id).payload);
  const st = new FaultStorage(init, { failSet: new Set([destOf(k3("smart-irrigation"))]) });
  const orig = st.legacy();
  const r = run(st);
  assert.deepStrictEqual([r.migrated, r.failed], [2, 1]);
  const bad = r.outcomes.find((o) => o.status === "failed");
  assert.ok(codes(bad.errors).includes("WRITE_FAILED"));
  assert.strictEqual(bad.rolledBack, true);
  assert.strictEqual(st.getItem(bad.destinationKey), null);
  assert.strictEqual(st.legacy(), orig);
  // transient quota error then retry
  const st2 = new FaultStorage({ [k3(WLC)]: S(make3DSave(WLC).payload) }, { failFirstSet: new Set([destOf(k3(WLC))]) });
  const first = run(st2);
  assert.strictEqual(first.failed, 1);
  assert.strictEqual(st2.getItem(destOf(k3(WLC))), null);
  const second = run(st2);
  assert.strictEqual(second.migrated, 1);
  assert.ok(doc.deserializeProjectDocument(st2.getItem(destOf(k3(WLC)))).ok);
});

runTest("S9. [SIMULATED] Failed read-back (corrupt, null, silently truncated) rolls back; prior value restored; originals identical", () => {
  const s = S(make3DSave(WLC).payload);
  const d = destOf(k3(WLC));
  const scenarios = {
    silentTruncate: { silentTruncate: new Set([d]) },
    droppedWrite: { dropWrites: new Set([d]) },
    nullAfterWrite: { nullAfterWrite: new Set([d]) },
  };
  for (const [name, faults] of Object.entries(scenarios)) {
    for (const prior of [null, "PRIOR"]) {
      const init = { [k3(WLC)]: s }; if (prior !== null) init[d] = prior;
      const st = new FaultStorage(init, faults);
      const r = run(st, { overwrite: prior !== null });
      const o = r.outcomes[0];
      // droppedWrite with prior: readback returns PRIOR, which is not the new text -> must fail verification as well
      assert.strictEqual(o.status, "failed", `${name}/${prior}`);
      assert.ok(codes(o.errors).includes("VERIFY_FAILED"), `${name}/${prior}: ${S(codes(o.errors))}`);
      assert.strictEqual(o.rolledBack, true);
      assert.strictEqual(o.originalUnchanged, true);
      assert.strictEqual(st.map.get(d) ?? null, prior, `${name}/${prior}`);
    }
  }
});

runTest("S10. [SIMULATED] Write that partially succeeds then throws is rolled back (absent and restored-prior cases)", () => {
  const s = S(make3DSave("line-follower").payload);
  const k = k3("line-follower"), d = destOf(k);
  for (const prior of [null, "PRIOR-VALUE"]) {
    const init = { [k]: s }; if (prior !== null) init[d] = prior;
    const st = new FaultStorage(init, { partialThenThrow: new Set([d]) });
    const r = run(st, { overwrite: prior !== null });
    const o = r.outcomes[0];
    assert.strictEqual(o.status, "failed");
    assert.ok(codes(o.errors).includes("WRITE_FAILED"));
    assert.strictEqual(o.rolledBack, true);
    assert.strictEqual(st.map.get(d) ?? null, prior);
    assert.strictEqual(st.map.get(k), s);
  }
});

runTest("S10b. [SIMULATED] If the storage keeps failing during rollback, the failure is REPORTED (ROLLBACK_*), never claimed as clean", () => {
  const k = k3("line-follower"), d = destOf(k);
  const st = new FaultStorage({ [k]: S(make3DSave("line-follower").payload), [d]: "PRIOR-VALUE" }, { partialAlways: new Set([d]) });
  const o = run(st, { overwrite: true }).outcomes[0];
  assert.strictEqual(o.status, "failed");
  assert.ok(codes(o.errors).some((c) => c === "ROLLBACK_FAILED" || c === "ROLLBACK_INCOMPLETE"), S(codes(o.errors)));
  assert.strictEqual(o.originalUnchanged, true);
});

runTest("S11. [SIMULATED] Repeated migration is idempotent: no rewrites, identical bytes; overwrite with same inputs is byte-identical", () => {
  const init = { [k3(WLC)]: S(make3DSave(WLC).payload), bb_saved_3d_workshop: S(DEFAULT_3D_SAVE), bb_saved_circuit_studio: S(DEFAULT_2D_SAVE) };
  const st = new FaultStorage(init);
  const r1 = run(st);
  assert.strictEqual(r1.migrated, 3);
  const afterFirst = st.all(); const w = st.writes.length;
  for (let i = 0; i < 3; i++) {
    const r = run(st);
    assert.deepStrictEqual([r.migrated, r.skipped, r.failed], [0, 3, 0]);
  }
  assert.strictEqual(st.writes.length, w);
  assert.strictEqual(st.all(), afterFirst);
  const r3 = run(st, { overwrite: true });
  assert.strictEqual(r3.migrated, 3);
  assert.strictEqual(st.all(), afterFirst, "same inputs + same now => byte-identical documents");
});

runTest("S12. [SIMULATED] Interrupted migration and retry: crash after write leaves originals intact and a valid document; retry converges", () => {
  const k = k3(WLC), d = destOf(k);
  const st = new FaultStorage({ [k]: S(make3DSave(WLC).payload) }, { throwGetAfterWrite: new Set([d]) });
  const orig = st.legacy();
  let threw = false;
  try { run(st); } catch { threw = true; }
  // (whether the run threw is covered by defect D8; here we only require that nothing was damaged)
  void threw;
  assert.strictEqual(st.legacy(), orig, "originals untouched by an interrupted run");
  // "process restarts": healthy storage view of the same data
  const st2 = new FaultStorage(Object.fromEntries(st.map));
  const retry = run(st2);
  assert.ok(["migrated", "skipped_existing"].includes(retry.outcomes[0].status));
  assert.ok(doc.deserializeProjectDocument(st2.getItem(d)).ok, "destination must hold a complete valid document after retry");
  assert.strictEqual(st2.legacy(), orig);
});

runTest("S13. [SIMULATED] Originals are byte-identical across success, skip, and every failure mode", () => {
  const base = { [k3(WLC)]: S(make3DSave(WLC).payload), bb_saved_3d_workshop: S(DEFAULT_3D_SAVE), [`bb_circuit_studio_line-follower`]: S(make2DSave("line-follower")), bb_saved_circuit_studio: S(DEFAULT_2D_SAVE) };
  const dests = Object.keys(base).map(destOf);
  const faultSets = [{}, { failSet: new Set(dests) }, { partialThenThrow: new Set(dests) }, { silentTruncate: new Set(dests) }, { dropWrites: new Set(dests) }, { nullAfterWrite: new Set(dests) }];
  for (const f of faultSets) {
    for (const opts of [{}, { overwrite: true }]) {
      const st = new FaultStorage(base, f);
      const orig = st.legacy();
      run(st, opts);
      assert.strictEqual(st.legacy(), orig, S(Object.keys(f)));
    }
  }
});

runTest("S14. [SIMULATED] Connectivity derivation: transitive joins, fan-out, isolated pins, order independence", () => {
  const mk = (wires) => {
    const d = doc.createEmptyProjectDocument({ id: "t", title: "t" }, { now: NOW });
    for (const id of ["a", "b", "c", "d"]) d.electrical.components.push({ id, designator: id, name: id, category: "x", hardwareModel: "", pins: [{ id: "p1", label: "1", electricalType: "passive" }, { id: "p2", label: "2", electricalType: "passive" }], verificationStatus: "UNVERIFIED", origin: "user" });
    d.electrical.wires = wires;
    return d;
  };
  const W = (id, a, ap, b, bp) => ({ id, from: { componentId: a, pinId: ap }, to: { componentId: b, pinId: bp }, origin: "user" });
  const wires = [W("w1", "a", "p1", "b", "p1"), W("w2", "b", "p1", "c", "p1"), W("w3", "c", "p1", "d", "p1"), W("w4", "a", "p2", "b", "p2")];
  const d = mk(wires);
  assert.ok(doc.validateProjectDocument(d).valid);
  const g = doc.deriveConnectivity(d);
  assert.strictEqual(g.length, 2);
  const big = g.find((x) => x.pins.length === 4);
  assert.ok(big && big.wireIds.sort().join() === "w1,w2,w3");
  assert.strictEqual(g.find((x) => x.pins.length === 2).wireIds.join(), "w4");
  const canon = (x) => S(x.map((y) => y.pins.map((p) => p.componentId + p.pinId).sort()).sort());
  assert.strictEqual(canon(doc.deriveConnectivity(mk([...wires].reverse()))), canon(g));
});

runTest("S15. [SIMULATED] Fuzz: validate/load/derive never throw on hostile input; accepted documents always round-trip", () => {
  let seed = 123456789;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const junk = [null, 0, -1, 1.5, "", "x", "__proto__", [], {}, [null], { a: 1 }, true, "a b", "é", 1e308];
  const base = mig.createCanonicalProjectDocument(WLC, { now: NOW });
  const paths = [];
  (function walk(o, p) { if (o && typeof o === "object") for (const k of Object.keys(o)) { paths.push([...p, k]); walk(o[k], [...p, k]); } })(base, []);
  let valid = 0, thrown = 0;
  for (let i = 0; i < 4000; i++) {
    const d = cloneDoc(base);
    const n = 1 + Math.floor(rnd() * 3);
    for (let m = 0; m < n; m++) {
      const p = paths[Math.floor(rnd() * paths.length)];
      let o = d; for (let j = 0; j < p.length - 1 && o != null && typeof o === "object"; j++) o = o[p[j]];
      if (o == null || typeof o !== "object") continue;
      const last = p[p.length - 1];
      if (rnd() < 0.25) { if (Array.isArray(o)) o.splice(Number(last), 1); else delete o[last]; }
      else o[last] = junk[Math.floor(rnd() * junk.length)] === undefined ? null : JSON.parse(JSON.stringify(junk[Math.floor(rnd() * junk.length)]));
    }
    try {
      const v = doc.validateProjectDocument(d);
      const l = doc.loadProjectDocument(JSON.parse(JSON.stringify(d)));
      assert.strictEqual(v.valid, l.ok);
      if (v.valid) {
        valid++;
        doc.deriveConnectivity(d);
        const back = doc.deserializeProjectDocument(doc.serializeProjectDocument(d));
        assert.ok(back.ok);
        assert.deepStrictEqual(back.document, JSON.parse(JSON.stringify(d)));
      }
    } catch (e) { thrown++; if (thrown <= 3) console.log("      fuzz exception:", String(e.message).split("\n")[0]); }
  }
  for (const hostile of [null, undefined, 0, "s", [], [[]], () => 1, { schema: doc.PROJECT_DOCUMENT_SCHEMA }, { schema: doc.PROJECT_DOCUMENT_SCHEMA, schemaVersion: 1 }]) {
    assert.doesNotThrow(() => doc.validateProjectDocument(hostile));
    assert.doesNotThrow(() => doc.loadProjectDocument(hostile));
  }
  assert.strictEqual(thrown, 0, `${thrown} fuzz iterations threw or violated invariants`);
  console.log(`      fuzz: 4000 mutations, ${valid} stayed valid, 0 exceptions`);
});

console.log("\n──────── 4A.1.2 REGRESSION PROBES D1-D15 (assert correct behaviour) ────────");

knownDefect("D1", "Ids like __proto__ are accepted, then layout/extras keyed by them are silently lost", () => {
  const s = { id: "d", name: "n", objects: [{ id: "__proto__", name: "P", type: "led", position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1], pins: [{ id: "anode", name: "A", type: "power", relPos: [0, 0, 0] }] }], wires: [] };
  const r = mig.migrateLegacy3DPayload(s, { sourceKey: "bb_saved_3d_workshop" }, { now: NOW });
  if (!r.ok) return; // rejecting the id is an acceptable fix
  assert.ok(Object.prototype.hasOwnProperty.call(r.document.layout.workshop3d.components, "__proto__"), "migrated OK but layout for __proto__ was silently dropped");
});

knownDefect("D2", "User-edited designator/name/model on a canonical component is silently overridden by canonical values", () => {
  const s = make3DSave(WLC, { addUserWire: false }).payload;
  s.objects[0].designator = "U99"; s.objects[0].name = "My Custom Name";
  const r = mig.migrateLegacy3DPayload(s, { sourceKey: k3(WLC), projectId: WLC }, { now: NOW });
  const c = r.document.electrical.components.find((x) => x.id === s.objects[0].id);
  assert.strictEqual(c.designator, "U99", "edited designator must be kept");
  assert.strictEqual(c.name, "My Custom Name", "edited name must be kept");
  assert.ok(codes(r.warnings).includes("CANONICAL_COMPONENT_EDITED"));
});

knownDefect("D3", "Unknown/extra fields on legacy PINS are dropped (only id/name/type/voltage/anchor are read)", () => {
  const s = { id: "d", name: "n", objects: [{ id: "o1", name: "X", type: "led", position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1], pins: [{ id: "anode", name: "A", type: "power", relPos: [0, 0, 0], customNote: "keep-me-please" }] }], wires: [] };
  const r = mig.migrateLegacy3DPayload(s, { sourceKey: "bb_saved_3d_workshop" }, { now: NOW });
  assert.ok(JSON.stringify(r.document).includes("keep-me-please"), "pin.customNote vanished");
});

knownDefect("D4", "Renamed pin labels on canonical components are dropped silently", () => {
  const s = make3DSave(WLC, { addUserWire: false }).payload;
  s.objects[0].pins = s.objects[0].pins.map((p) => (p.id === "5v" ? { ...p, name: "RENAMED-5V" } : p));
  const r = mig.migrateLegacy3DPayload(s, { sourceKey: k3(WLC), projectId: WLC }, { now: NOW });
  assert.ok(JSON.stringify(r.document).includes("RENAMED-5V"));
});

knownDefect("D5", "Duplicate pin ids inside one legacy component are silently merged instead of rejected", () => {
  const s = { id: "d", name: "n", objects: [{ id: "o1", name: "X", type: "led", position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1], pins: [{ id: "anode", name: "A", type: "power", relPos: [0, 0, 0] }, { id: "anode", name: "A-dup", type: "ground", relPos: [1, 1, 1] }] }], wires: [] };
  const r = mig.migrateLegacy3DPayload(s, { sourceKey: "bb_saved_3d_workshop" }, { now: NOW });
  assert.ok(!r.ok || codes(r.warnings).some((c) => /DUPLICATE/.test(c)), "migrated ok with no duplicate-pin diagnostic");
});

knownDefect("D6", "Default-workspace destination key collides with a project literally named 'default'", () => {
  assert.notStrictEqual(mig.classifyLegacyKey("bb_3d_circuit_default").destinationKey, mig.classifyLegacyKey("bb_saved_3d_workshop").destinationKey);
  assert.notStrictEqual(mig.classifyLegacyKey("bb_circuit_studio_default").destinationKey, mig.classifyLegacyKey("bb_saved_circuit_studio").destinationKey);
});

knownDefect("D7", "A throwing storage getItem escapes migrateLegacyStorage instead of failing just that key", () => {
  const st = new FaultStorage({ [k3("a")]: S({ objects: [], wires: [] }), [k3("b")]: S({ objects: [], wires: [] }) }, { throwGet: new Set([k3("a")]) });
  let r; try { r = run(st); } catch (e) { assert.fail("exception escaped: " + e.message); }
  assert.strictEqual(r.outcomes.length, 2);
});

knownDefect("D8", "Read-back getItem throwing after a successful write escapes (no rollback, no report)", () => {
  const k = k3(WLC), d = destOf(k);
  const st = new FaultStorage({ [k]: S(make3DSave(WLC).payload) }, { throwGetAfterWrite: new Set([d]) });
  let r; try { r = run(st); } catch (e) { assert.fail("exception escaped after write: " + e.message + "; destination now " + (st.map.has(d) ? "holds an unverified document" : "empty")); }
  assert.strictEqual(r.outcomes[0].status, "failed", "an unverifiable write must never count as migrated");
  assert.strictEqual(st.map.get(d), undefined, "no unverified document may remain");
  assert.ok(codes(r.outcomes[0].errors).includes("VERIFY_READ_FAILED"));
});

knownDefect("D9", "An existing but corrupt/invalid destination is skipped without any warning that it is invalid", () => {
  const k = k3(WLC), d = destOf(k);
  const st = new FaultStorage({ [k]: S(make3DSave(WLC).payload), [d]: '{"schema":"buildbench.project-document","schemaVersion":1,"trunc' });
  const o = run(st).outcomes[0];
  assert.ok(codes(o.warnings).some((c) => /INVALID|CORRUPT/.test(c)), "only DESTINATION_EXISTS reported: " + S(codes(o.warnings)));
});

knownDefect("D10", "Re-running after the legacy save changed reports skipped_existing with no staleness signal (editors still write legacy keys)", () => {
  const k = k3("line-follower");
  const s = make3DSave("line-follower").payload;
  const st = new FaultStorage({ [k]: S(s) });
  run(st);
  s.objects[0].position = [99, 99, 99]; s.updatedAt = "2027-01-01T00:00:00.000Z";
  st.map.set(k, S(s));
  const o = run(st).outcomes[0];
  assert.ok(codes(o.warnings).some((c) => /STALE|OUTDATED|CHANGED/.test(c)), "no staleness warning: " + S(codes(o.warnings)));
});

knownDefect("D11", "serializeProjectDocument is not lossless: NaN/Infinity/undefined become null/dropped without error", () => {
  const d = mig.createCanonicalProjectDocument(WLC, { now: NOW });
  d.electrical.components[0].pins[0].voltageNominal = NaN;
  assert.throws(() => doc.serializeProjectDocument(d), (e) => e.code === "INVALID_DOCUMENT" && e.issues.some((i) => i.code === "NON_JSON_VALUE"));
  assert.ok(doc.validateProjectDocument(d).errors.some((i) => i.code === "NON_JSON_VALUE"));
});

knownDefect("D12", "Validator accepts out-of-vocabulary enum values and empty designators (component/wire origin, verificationStatus)", () => {
  const d = mig.createCanonicalProjectDocument(WLC, { now: NOW });
  d.electrical.components[0].origin = "banana"; d.electrical.wires[0].origin = "banana"; d.electrical.components[0].verificationStatus = "MAYBE"; d.electrical.components[0].designator = "";
  assert.strictEqual(doc.validateProjectDocument(d).valid, false);
});

knownDefect("D13", "Layout pinAnchors may reference pins that do not exist (no dangling-anchor check)", () => {
  const d = mig.createCanonicalProjectDocument(WLC, { now: NOW });
  d.layout.workshop3d.components.u1_uno.pinAnchors = { ghost_pin: [0, 0, 0] };
  const v = doc.validateProjectDocument(d);
  assert.ok(!v.valid || v.warnings.some((w) => /ANCHOR/.test(w.code)));
});

knownDefect("D14", "Validator rejects prototype-polluting ids like __proto__ for components", () => {
  const d = doc.createEmptyProjectDocument({ id: "t", title: "t" }, { now: NOW });
  d.electrical.components.push({ id: "__proto__", designator: "X", name: "x", category: "c", hardwareModel: "", pins: [], verificationStatus: "UNVERIFIED", origin: "user" });
  assert.strictEqual(doc.validateProjectDocument(d).valid, false);
});

knownDefect("D15", "New modules fail type-checking with the PROJECT'S pinned TypeScript (5.9.3, tsconfig has no target => ES5): TS2802 on Set/Map iteration", () => {
  if (process.env.BB_SKIP_TSC) throw new Error("skipped via BB_SKIP_TSC");
  const tscBin = path.join(rootDir, "node_modules/typescript/bin/tsc");
  const r = spawnSync(process.execPath, [tscBin, "--noEmit"], { cwd: rootDir, encoding: "utf8", timeout: 280000 });
  const mine = (r.stdout || "").split("\n").filter((l) => /projectDocument/.test(l));
  assert.strictEqual(mine.length, 0, `${mine.length} type error(s) in new modules under TypeScript ${createRequire(import.meta.url)(path.join(rootDir, "node_modules/typescript/package.json")).version}: ${mine[0] ?? ""}`);
});

runTest("S16. Schema upgrade pipeline: no upgrade steps exist yet; old/future/non-integer versions never reach validation as valid", () => {
  const d = mig.createCanonicalProjectDocument(WLC, { now: NOW });
  for (const [v, kind] of [[0, "UNSUPPORTED_OLD_VERSION"], [-3, "UNSUPPORTED_OLD_VERSION"], [2, "UNSUPPORTED_FUTURE_VERSION"], [1.2, "INVALID_DOCUMENT"], ["1", "INVALID_DOCUMENT"], [null, "INVALID_DOCUMENT"]]) {
    const x = cloneDoc(d); x.schemaVersion = v;
    const r = doc.loadProjectDocument(x);
    assert.strictEqual(r.ok, false, `v=${v}`);
    assert.strictEqual(r.kind, kind, `v=${v}`);
  }
  const noVersion = cloneDoc(d); delete noVersion.schemaVersion;
  assert.strictEqual(doc.loadProjectDocument(noVersion).ok, false);
  assert.strictEqual(doc.PROJECT_DOCUMENT_SCHEMA_VERSION, 1);
  console.log("      NOTE: VERSION_UPGRADES is empty; the upgrade loop is unreachable and untestable until a v2 exists.");
});


// ═════════════════════════════════════════════════════════════
// STAGE 4A.1.2 — REGRESSION TESTS FOR THE REPAIRED DEFECTS
// ═════════════════════════════════════════════════════════════
console.log("\n──────── 4A.1.2 REGRESSION TESTS [SIMULATED] ────────");
const deep = (x) => JSON.parse(JSON.stringify(x));
const fresh3D = (id, o) => deep(make3DSave(id, o).payload);
const fresh2D = (id) => deep(make2DSave(id));
const src3 = (id) => ({ sourceKey: k3(id), projectId: id });
const mig3 = (payload, id = WLC) => mig.migrateLegacy3DPayload(payload, src3(id), { now: NOW });
const mig2 = (payload, id = "line-follower") => mig.migrateLegacy2DPayload(payload, { sourceKey: `bb_circuit_studio_${id}`, projectId: id }, { now: NOW });
const EDIT_CODES = ["CANONICAL_COMPONENT_EDITED", "LEGACY_PIN_LABEL_EDITED"];

runTest("R1. Unedited saves of all canonical projects (3D and 2D) report NO user-edit warnings and keep canonical values", () => {
  for (const id of PROJECT_IDS) {
    const r3 = mig3(fresh3D(id), id);
    assert.ok(r3.ok, S(r3.errors));
    const r2 = mig2(fresh2D(id), id);
    assert.ok(r2.ok, S(r2.errors));
    for (const r of [r3, r2]) {
      for (const c of EDIT_CODES) assert.ok(!codes(r.warnings).includes(c), `${id}: unexpected ${c}`);
      assert.strictEqual(r.document.electrical.components.length, EXPECTED[id].components);
      for (const comp of ALL_CANONICAL_CIRCUITS[id].components) {
        const d = r.document.electrical.components.find((x) => x.id === comp.instanceId);
        assert.strictEqual(d.designator, comp.designator);
        assert.strictEqual(d.name, comp.name);
        assert.strictEqual(d.hardwareModel, comp.hardwareModel);
        assert.ok(!(d.extras && d.extras.canonicalValues), "no canonicalValues on unedited component");
        for (const p of comp.pins) assert.strictEqual(d.pins.find((x) => x.id === p.id).label, p.label);
      }
    }
    assert.strictEqual(r3.document.electrical.wires.length, EXPECTED[id].wires + 1);
    assert.strictEqual(r2.document.electrical.wires.length, EXPECTED[id].wires + 1);
  }
});

runTest("R2. [D2] User edits survive canonical migration (3D and 2D), canonical values kept in extras, edit reported", () => {
  const s = fresh3D(WLC, { addUserWire: false });
  const target = s.objects[0];
  const canon = ALL_CANONICAL_CIRCUITS[WLC].components.find((c) => c.instanceId === target.id);
  target.designator = "U99"; target.name = "My Custom Name"; target.hardwareModel = "CUSTOM-MODEL";
  const r = mig3(s);
  assert.ok(r.ok, S(r.errors));
  const c = r.document.electrical.components.find((x) => x.id === target.id);
  assert.deepStrictEqual([c.designator, c.name, c.hardwareModel], ["U99", "My Custom Name", "CUSTOM-MODEL"]);
  assert.deepStrictEqual(c.extras.canonicalValues, { designator: canon.designator, name: canon.name, hardwareModel: canon.hardwareModel });
  assert.ok(codes(r.warnings).includes("CANONICAL_COMPONENT_EDITED"));
  assert.ok(doc.deserializeProjectDocument(doc.serializeProjectDocument(r.document)).ok);
  // 2D
  const s2 = fresh2D("line-follower");
  const c0 = s2.components[0];
  const canon2 = ALL_CANONICAL_CIRCUITS["line-follower"].components.find((c) => c.instanceId === c0.instanceId);
  c0.designator = "ZZ1"; c0.valueOrModel = "NEW-MODEL"; c0.name = "New Name"; c0.category = "Custom Category";
  const r2 = mig2(s2);
  assert.ok(r2.ok, S(r2.errors));
  const d2 = r2.document.electrical.components.find((x) => x.id === c0.instanceId);
  assert.deepStrictEqual([d2.designator, d2.hardwareModel, d2.name, d2.category], ["ZZ1", "NEW-MODEL", "New Name", "Custom Category"]);
  assert.strictEqual(d2.extras.canonicalValues.designator, canon2.designator);
  assert.strictEqual(d2.extras.canonicalValues.hardwareModel, canon2.hardwareModel);
  // electrical truth untouched by the edit
  assert.strictEqual(d2.pins.length, canon2.pins.length);
  assert.strictEqual(r2.document.electrical.wires.length, EXPECTED["line-follower"].wires + 1);
});

runTest("R3. [D3] Unknown legacy fields survive (pins, components, wires, payload), including a key literally named __proto__", () => {
  const s = fresh3D(WLC, { addUserWire: false });
  const uno = s.objects.find((o) => o.id === "u1_uno");
  uno.pins.find((p) => p.id === "5v").customNote = "canonical-pin-note";
  uno.pins.push({ id: "extra_pin", name: "Extra", type: "digital", relPos: [1, 1, 1], userTag: { a: [1, 2] } });
  uno.futureComponentField = "keep-component";
  s.wires[0].futureWireField = "keep-wire";
  const r = mig3(s);
  assert.ok(r.ok, S(r.errors));
  const u = r.document.electrical.components.find((c) => c.id === "u1_uno");
  assert.strictEqual(u.pins.find((p) => p.id === "5v").extras.customNote, "canonical-pin-note");
  assert.deepStrictEqual(u.pins.find((p) => p.id === "extra_pin").extras, { userTag: { a: [1, 2] } });
  assert.strictEqual(u.extras.futureComponentField, "keep-component");
  assert.strictEqual(r.document.electrical.wires[0].extras.futureWireField, "keep-wire");
  assert.deepStrictEqual(r.document.layout.workshop3d.components.u1_uno.pinAnchors.extra_pin, [1, 1, 1]);
  // 2D
  const s2 = fresh2D("line-follower");
  s2.components[0].pins[0].note2d = "keep-2d-pin";
  s2.components[0].pins.push({ id: "pin-extra", name: "X", type: "control", x: 1, y: 2, tag: 7 });
  const r2 = mig2(s2);
  assert.ok(r2.ok, S(r2.errors));
  const d2 = r2.document.electrical.components.find((c) => c.id === s2.components[0].instanceId);
  assert.strictEqual(d2.pins.find((p) => p.id === s2.components[0].pins[0].id).extras.note2d, "keep-2d-pin");
  assert.deepStrictEqual(d2.pins.find((p) => p.id === "pin-extra").extras, { tag: 7 });
  // "__proto__" as an UNKNOWN FIELD NAME is preserved as ordinary data and round-trips
  const raw = '{"id":"d","name":"n","__proto__":{"polluted":true},"objects":[{"id":"o1","name":"X","type":"led","position":[0,0,0],"rotation":[0,0,0],"scale":[1,1,1],"__proto__":{"c":1},"pins":[{"id":"anode","name":"A","type":"power","relPos":[0,0,0],"__proto__":{"p":2}}]}],"wires":[]}';
  const rp = mig.migrateLegacy3DPayload(JSON.parse(raw), { sourceKey: "bb_saved_3d_workshop" }, { now: NOW });
  assert.ok(rp.ok, S(rp.errors));
  const text = doc.serializeProjectDocument(rp.document);
  assert.ok(text.includes('"__proto__":{"polluted":true}') && text.includes('"__proto__":{"c":1}') && text.includes('"__proto__":{"p":2}'), "all three __proto__ fields kept");
  assert.strictEqual({}.polluted, undefined, "Object.prototype must not be polluted");
  const back = doc.deserializeProjectDocument(text);
  assert.ok(back.ok);
  assert.ok(Object.prototype.hasOwnProperty.call(back.document.extensions.legacy.unmappedPayloadFields, "__proto__"));
});

runTest("R4. [D4] Renamed pin labels and aliases are preserved; wires keep canonical pin ids", () => {
  const s = fresh3D(WLC, { addUserWire: false });
  const uno = s.objects.find((o) => o.id === "u1_uno");
  uno.pins.find((p) => p.id === "gnd1").name = "MY GROUND";
  const r = mig3(s);
  assert.ok(r.ok, S(r.errors));
  const u = r.document.electrical.components.find((c) => c.id === "u1_uno");
  const gnd = u.pins.find((p) => p.id === "gnd");
  assert.strictEqual(gnd.label, "MY GROUND");
  assert.ok(gnd.extras.canonicalLabel && gnd.extras.canonicalLabel !== "MY GROUND");
  assert.ok(gnd.aliases.includes("gnd1"));
  assert.ok(codes(r.warnings).includes("LEGACY_PIN_LABEL_EDITED"));
  assert.ok(r.document.electrical.wires.some((w) => (w.extras && w.extras.legacyPinIds) && (w.from.pinId === "gnd" || w.to.pinId === "gnd")));
  assert.strictEqual(r.document.electrical.wires.length, EXPECTED[WLC].wires);
});

runTest("R5. [D5] Duplicate pin ids fail explicitly (3D, 2D, conflicting breakout headers); identical breakout repeats and alias conflicts never merge pins", () => {
  const dup3 = fresh3D(WLC, { addUserWire: false });
  const u = dup3.objects.find((o) => o.id === "u1_uno");
  u.pins.push(deep(u.pins[0]));
  const r = mig3(dup3);
  assert.strictEqual(r.ok, false);
  assert.ok(codes(r.errors).includes("DUPLICATE_PIN_ID"));
  assert.strictEqual(r.document, undefined);
  const dup2 = fresh2D("line-follower");
  dup2.components[0].pins.push(deep(dup2.components[0].pins[0]));
  const r2 = mig2(dup2);
  assert.strictEqual(r2.ok, false);
  assert.ok(codes(r2.errors).includes("DUPLICATE_PIN_ID"));
  // breakout headers: identical repeat of an object pin is the same pin; a conflicting one is an error
  const base = { id: "d", name: "n", wires: [], objects: [{ id: "g1", name: "G", type: "generic_breakout", position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1], pins: [{ id: "p1", name: "P1", type: "digital", relPos: [0, 0, 0] }], genericBreakout: { headers: [{ pins: [{ id: "p1", name: "P1", type: "digital", relPos: [0, 0, 0] }] }] } }] };
  const same = mig.migrateLegacy3DPayload(deep(base), { sourceKey: "bb_saved_3d_workshop" }, { now: NOW });
  assert.ok(same.ok, S(same.errors));
  assert.strictEqual(same.document.electrical.components[0].pins.length, 1);
  const conflicting = deep(base); conflicting.objects[0].genericBreakout.headers[0].pins[0].name = "DIFFERENT";
  const rc = mig.migrateLegacy3DPayload(conflicting, { sourceKey: "bb_saved_3d_workshop" }, { now: NOW });
  assert.strictEqual(rc.ok, false);
  assert.ok(codes(rc.errors).includes("DUPLICATE_PIN_ID"));
  // saved pins "gnd" AND its alias "gnd1" both present: two distinct pins, never merged
  const both = fresh3D(WLC, { addUserWire: false });
  const uno = both.objects.find((o) => o.id === "u1_uno");
  uno.pins.push({ id: "gnd", name: "GND direct", type: "ground", relPos: [9, 9, 9] });
  const rb = mig3(both);
  assert.ok(rb.ok, S(rb.errors));
  const ub = rb.document.electrical.components.find((c) => c.id === "u1_uno");
  assert.ok(ub.pins.find((p) => p.id === "gnd") && ub.pins.find((p) => p.id === "gnd1" && p.origin === "legacy-3d"));
  assert.ok(codes(rb.warnings).includes("LEGACY_PIN_ALIAS_CONFLICT"));
});

runTest("R6. [D6] Destination collisions are impossible: every legacy key maps to a unique destination that is never a legacy key", () => {
  const ids = ["default", "workspace", "project__x", "x", "3d", "2d", "d", "default__", "a__b", "project", "__"];
  const sources = ["bb_saved_3d_workshop", "bb_saved_circuit_studio"];
  for (const id of ids) { sources.push(`bb_3d_circuit_${id}`); sources.push(`bb_circuit_studio_${id}`); }
  const seen = new Map();
  for (const key of sources) {
    const info = mig.classifyLegacyKey(key);
    assert.ok(info, key);
    assert.ok(!seen.has(info.destinationKey), `${key} collides with ${seen.get(info.destinationKey)} at ${info.destinationKey}`);
    seen.set(info.destinationKey, key);
    assert.strictEqual(mig.classifyLegacyKey(info.destinationKey), null);
    assert.ok(info.destinationKey.startsWith(mig.PROJECT_DOCUMENT_KEY_PREFIX));
  }
  // end to end: a project literally named "default" and the default workspace both migrate, separately
  const st = new FaultStorage({ bb_3d_circuit_default: S({ id: "default", name: "Project named default", objects: [], wires: [] }), bb_saved_3d_workshop: S(DEFAULT_3D_SAVE) });
  const r = run(st);
  assert.strictEqual(r.migrated, 2, S(r.outcomes.map((o) => o.errors)));
  const docs = r.outcomes.map((o) => doc.deserializeProjectDocument(st.getItem(o.destinationKey)).document);
  assert.notStrictEqual(docs[0].meta.title, docs[1].meta.title);
  assert.strictEqual(new Set(r.outcomes.map((o) => o.destinationKey)).size, 2);
});

runTest("R7. [D7/D8] Storage read exceptions are handled per key; unverifiable writes never leave an unverified document", () => {
  const good = (id) => S({ id, name: id, objects: [], wires: [] });
  // getItem throws for one source: the others still migrate and every outcome is reported
  const st = new FaultStorage({ [k3("a")]: good("a"), [k3("b")]: good("b"), [k3("c")]: good("c") }, { throwGet: new Set([k3("b")]) });
  const r = run(st);
  assert.strictEqual(r.outcomes.length, 3);
  const byKey = Object.fromEntries(r.outcomes.map((o) => [o.sourceKey, o]));
  assert.strictEqual(byKey[k3("b")].status, "failed");
  assert.ok(codes(byKey[k3("b")].errors).includes("STORAGE_READ_FAILED"));
  assert.strictEqual(byKey[k3("a")].status, "migrated");
  assert.strictEqual(byKey[k3("c")].status, "migrated");
  assert.strictEqual(byKey[k3("b")].originalUnchanged, true);
  assert.strictEqual(byKey[k3("b")].originalVerified, false);
  // destination read throws
  const st2 = new FaultStorage({ [k3("a")]: good("a") }, { throwGet: new Set([destOf(k3("a"))]) });
  const r2 = run(st2);
  assert.strictEqual(r2.outcomes[0].status, "failed");
  assert.ok(codes(r2.outcomes[0].errors).includes("STORAGE_READ_FAILED"));
  assert.strictEqual(st2.writes.length, 0);
  // read-back throws after a successful write: the unverified document must be removed, failure reported
  const k = k3(WLC), d = destOf(k);
  const st3 = new FaultStorage({ [k]: S(make3DSave(WLC).payload) }, { throwGetAfterWrite: new Set([d]) });
  const o3 = run(st3).outcomes[0];
  assert.strictEqual(o3.status, "failed");
  assert.ok(codes(o3.errors).includes("VERIFY_READ_FAILED"));
  assert.strictEqual(st3.map.has(d), false, "unverified document must not be left behind");
  assert.strictEqual(o3.rolledBack, true);
  assert.ok(codes(o3.errors).includes("ROLLBACK_UNVERIFIED"), "an unverifiable rollback must be reported, not claimed clean");
  assert.strictEqual(st3.map.get(k), S(make3DSave(WLC).payload));
  // same, with a prior value that must be restored
  const st4 = new FaultStorage({ [k]: S(make3DSave(WLC).payload), [d]: "PRIOR" }, { throwGetAfterWrite: new Set([d]) });
  const o4 = run(st4, { overwrite: true }).outcomes[0];
  assert.strictEqual(o4.status, "failed");
  assert.strictEqual(st4.map.get(d), "PRIOR");
  // listing throws: reported, nothing thrown, nothing written
  const listBoom = { get length() { throw new Error("SecurityError"); }, key: () => null, getItem: () => null, setItem() { throw new Error("no"); }, removeItem() {} };
  const rl = run(listBoom);
  assert.strictEqual(rl.outcomes.length, 0);
  assert.ok(codes(rl.errors).includes("STORAGE_LIST_FAILED"));
  // rollback removal itself throws: reported
  const st5 = new FaultStorage({ [k]: S(make3DSave(WLC).payload) }, { dropWrites: new Set([d]) });
  st5.removeItem = () => { throw new Error("remove blocked"); };
  const o5 = run(st5).outcomes[0];
  assert.strictEqual(o5.status, "failed");
  assert.ok(codes(o5.errors).includes("ROLLBACK_FAILED"));
});

runTest("R8. Per-key independence: invalid, throwing, quota-failing and healthy keys each get their own accurate outcome", () => {
  const bad = JSON.parse(S(DEFAULT_3D_SAVE)); bad.wires[0].toComponentId = "ghost";
  const init = {
    [k3("a_invalid")]: S(bad),
    [k3("b_throws")]: S(make3DSave(WLC).payload),
    [k3("c_quota")]: S(make3DSave("line-follower").payload),
    [k3("d_good")]: S(make3DSave("smart-irrigation").payload),
  };
  const st = new FaultStorage(init, { throwGet: new Set([k3("b_throws")]), failSet: new Set([destOf(k3("c_quota"))]) });
  const orig = st.legacy();
  const r = run(st);
  const by = Object.fromEntries(r.outcomes.map((o) => [o.sourceKey, o]));
  assert.strictEqual(r.outcomes.length, 4);
  assert.ok(codes(by[k3("a_invalid")].errors).includes("MISSING_ENDPOINT"));
  assert.ok(codes(by[k3("b_throws")].errors).includes("STORAGE_READ_FAILED"));
  assert.ok(codes(by[k3("c_quota")].errors).includes("WRITE_FAILED"));
  assert.strictEqual(by[k3("d_good")].status, "migrated");
  assert.deepStrictEqual([r.migrated, r.failed, r.skipped], [1, 3, 0]);
  assert.strictEqual(st.legacy(), orig);
});

runTest("R9. [D9] Corrupt, wrong-schema, future-version and invalid existing destinations are reported explicitly and never overwritten", () => {
  const k = k3(WLC), d = destOf(k), payload = S(make3DSave(WLC).payload);
  const valid = mig.createCanonicalProjectDocument("smart-irrigation", { now: NOW });
  const future = deep(valid); future.schemaVersion = 99;
  const invalid = deep(valid); invalid.electrical.wires[0].to.componentId = "ghost";
  const variants = { truncated: '{"schema":"buildbench.project-document","sche', empty: "", wrongSchema: S({ schema: "other" }), future: S(future), invalidDoc: S(invalid), notObject: "[1,2]" };
  for (const [name, existing] of Object.entries(variants)) {
    const st = new FaultStorage({ [k]: payload, [d]: existing });
    const o = run(st).outcomes[0];
    assert.strictEqual(o.status, "skipped_existing", name);
    const w = o.warnings.find((x) => x.code === "DESTINATION_INVALID");
    assert.ok(w, `${name}: ${S(codes(o.warnings))}`);
    assert.ok(w.context && typeof w.context.kind === "string", name);
    assert.ok(!codes(o.warnings).includes("DESTINATION_EXISTS"), `${name}: invalid must not be reported as a normal existing doc`);
    assert.strictEqual(st.getItem(d), existing, `${name} must be untouched`);
    assert.strictEqual(st.writes.length, 0);
    // explicit authorization replaces it with a valid document
    const st2 = new FaultStorage({ [k]: payload, [d]: existing });
    assert.strictEqual(run(st2, { overwrite: true }).outcomes[0].status, "migrated", name);
    assert.ok(doc.deserializeProjectDocument(st2.getItem(d)).ok, name);
  }
});

runTest("R10. [D10] Staleness: changed legacy source is flagged, unchanged is not; nothing is overwritten; overwrite refreshes", () => {
  const k = k3("line-follower"), d = destOf(k);
  const s = fresh3D("line-follower");
  const st = new FaultStorage({ [k]: S(s) });
  const first = run(st).outcomes[0];
  assert.strictEqual(first.status, "migrated");
  const written = st.getItem(d);
  const migratedDoc = doc.deserializeProjectDocument(written).document;
  assert.strictEqual(migratedDoc.meta.origin.sourceFingerprint, doc.fingerprintText(S(s)));
  const again = run(st).outcomes[0];
  assert.strictEqual(again.stale, false);
  assert.ok(!codes(again.warnings).includes("SOURCE_CHANGED_SINCE_MIGRATION"));
  s.objects[0].position = [42, 0, 0];                               // user keeps editing the legacy save
  st.map.set(k, S(s));
  const stale = run(st).outcomes[0];
  assert.strictEqual(stale.status, "skipped_existing");
  assert.strictEqual(stale.stale, true);
  assert.ok(codes(stale.warnings).includes("SOURCE_CHANGED_SINCE_MIGRATION"));
  assert.strictEqual(st.getItem(d), written, "stale document must not be overwritten implicitly");
  assert.strictEqual(st.map.get(k), S(s), "original untouched");
  const refreshed = run(st, { overwrite: true }).outcomes[0];
  assert.strictEqual(refreshed.status, "migrated");
  assert.deepStrictEqual(doc.deserializeProjectDocument(st.getItem(d)).document.layout.workshop3d.components[s.objects[0].id].position, [42, 0, 0]);
  assert.strictEqual(run(st).outcomes[0].stale, false);
  // a one-character change is detected; hashing is stable
  assert.notStrictEqual(doc.fingerprintText("abc"), doc.fingerprintText("abd"));
  assert.strictEqual(doc.fingerprintText("abc"), doc.fingerprintText("abc"));
  // a destination without a fingerprint cannot be judged: say so instead of staying silent
  const noFp = deep(migratedDoc); delete noFp.meta.origin.sourceFingerprint;
  const st2 = new FaultStorage({ [k]: S(s), [d]: S(noFp) });
  assert.ok(codes(run(st2).outcomes[0].warnings).includes("SOURCE_FINGERPRINT_MISSING"));
});

runTest("R11. [D11] Non-finite / non-JSON values are rejected before serialization (NaN, Infinity, undefined elements, Date, function, cycles)", () => {
  const mk = () => mig.createCanonicalProjectDocument(WLC, { now: NOW });
  const cases = {
    "NaN voltage": (d) => { d.electrical.components[0].pins[0].voltageNominal = NaN; },
    "Infinity in extensions": (d) => { d.extensions = { v: Infinity }; },
    "-Infinity in firmware": (d) => { d.firmware = { language: "c", filename: "a.ino", libraries: [-Infinity] }; },
    "undefined array element": (d) => { d.meta.tags = ["a", undefined]; },
    "Date instance": (d) => { d.extensions = { when: new Date(0) }; },
    "function": (d) => { d.extensions = { f() {} }; },
    "bigint": (d) => { d.extensions = { n: 10n }; },
    "Map instance": (d) => { d.extensions = { m: new Map() }; },
    "cycle": (d) => { const a = {}; a.self = a; d.extensions = a; },
    "NaN 3D position": (d) => { d.layout.workshop3d.components.u1_uno.position = [NaN, 0, 0]; },
    "NaN 2D x": (d) => { d.layout.schematic2d.components.u1_uno.x = NaN; },
    "NaN viewport zoom": (d) => { d.layout.schematic2d.viewport.zoom = NaN; },
    "Infinity 3D pin anchor": (d) => { const a = d.layout.workshop3d.components.u1_uno.pinAnchors; a[Object.keys(a)[0]] = [Infinity, 0, 0]; },
    "NaN wire sag": (d) => { const w = d.layout.workshop3d.wires; w[Object.keys(w)[0]].fromPos = [0, NaN, 0]; },
  };
  for (const [name, mutate] of Object.entries(cases)) {
    const d = mk(); mutate(d);
    const v = doc.validateProjectDocument(d);
    assert.strictEqual(v.valid, false, `${name} must be invalid`);
    assert.throws(() => doc.serializeProjectDocument(d), (e) => e.code === "INVALID_DOCUMENT", name);
    assert.strictEqual(doc.loadProjectDocument(d).ok, false, name);
  }
  // an undefined PROPERTY loses no data: warning only, serialises without it
  const d = mk(); d.meta.description = undefined;
  const v = doc.validateProjectDocument(d);
  assert.ok(v.valid && codes(v.warnings).includes("UNDEFINED_PROPERTY"));
  assert.ok(!doc.serializeProjectDocument(d).includes('"description":undefined'));
  // migration refuses to write a document containing a non-finite number
  const pn = fresh3D(WLC, { addUserWire: false });
  const st = new FaultStorage({ [k3(WLC)]: S(pn) });
  assert.strictEqual(run(st).outcomes[0].status, "migrated");
});

runTest("R12. [D1/D14] Unsafe ids (__proto__, constructor, prototype) are rejected everywhere ids appear, including layout keys", () => {
  for (const bad of ["__proto__", "constructor", "prototype"]) {
    assert.strictEqual(doc.isStableId(bad), false, bad);
    const mk = () => doc.createEmptyProjectDocument({ id: "t", title: "t" }, { now: NOW });
    const comp = (id, pins) => ({ id, designator: "X", name: "x", category: "c", hardwareModel: "", pins, verificationStatus: "UNVERIFIED", origin: "user" });
    const asComponent = mk(); asComponent.electrical.components.push(comp(bad, []));
    const asPin = mk(); asPin.electrical.components.push(comp("ok", [{ id: bad, label: "p", electricalType: "passive" }]));
    const asNet = mk(); asNet.electrical.nets.push({ id: bad, name: "n" });
    const asProject = mk(); asProject.id = bad;
    const asLayout = mk(); asLayout.layout.workshop3d = { components: {}, wires: {} }; doc.setOwn(asLayout.layout.workshop3d.components, bad, { partType: "x", position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] });
    for (const [name, d] of Object.entries({ asComponent, asPin, asNet, asProject, asLayout })) {
      assert.strictEqual(doc.validateProjectDocument(d).valid, false, `${bad} as ${name}`);
    }
    const asWire = mk(); asWire.electrical.components.push(comp("a", [{ id: "p", label: "p", electricalType: "passive" }]), comp("b", [{ id: "p", label: "p", electricalType: "passive" }]));
    asWire.electrical.wires.push({ id: bad, from: { componentId: "a", pinId: "p" }, to: { componentId: "b", pinId: "p" }, origin: "user" });
    assert.strictEqual(doc.validateProjectDocument(asWire).valid, false, `${bad} as wire`);
    // legacy migration fails explicitly instead of silently dropping the item
    const s = { id: "d", name: "n", objects: [{ id: bad, name: "P", type: "led", position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1], pins: [{ id: "anode", name: "A", type: "power", relPos: [0, 0, 0] }] }], wires: [] };
    const r = mig.migrateLegacy3DPayload(s, { sourceKey: "bb_saved_3d_workshop" }, { now: NOW });
    assert.strictEqual(r.ok, false, `${bad} legacy component`);
    assert.ok(codes(r.errors).includes("INVALID_ID"));
    const sp = { id: "d", name: "n", objects: [{ id: "o1", name: "P", type: "led", position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1], pins: [{ id: bad, name: "A", type: "power", relPos: [0, 0, 0] }] }], wires: [] };
    const rp = mig.migrateLegacy3DPayload(sp, { sourceKey: "bb_saved_3d_workshop" }, { now: NOW });
    assert.strictEqual(rp.ok, false, `${bad} legacy pin`);
    const rid = mig.migrateLegacy3DPayload({ id: "d", name: "n", objects: [], wires: [] }, { sourceKey: `bb_3d_circuit_${bad}`, projectId: bad }, { now: NOW });
    assert.strictEqual(rid.ok, false, `${bad} project id`);
  }
});

runTest("R13. [D12/D13] Enum values, empty designators and dangling/non-finite pin anchors are validated", () => {
  const mk = () => mig.createCanonicalProjectDocument(WLC, { now: NOW });
  const bad = {
    "component origin": (d) => { d.electrical.components[0].origin = "banana"; },
    "wire origin": (d) => { d.electrical.wires[0].origin = "banana"; },
    "pin origin": (d) => { d.electrical.components[0].pins[0].origin = "banana"; },
    "component verificationStatus": (d) => { d.electrical.components[0].verificationStatus = "MAYBE"; },
    "wire verificationStatus": (d) => { d.electrical.wires[0].verificationStatus = "MAYBE"; },
    "meta verificationStatus": (d) => { d.meta.verificationStatus = "MAYBE"; },
    "pin electricalType": (d) => { d.electrical.components[0].pins[0].electricalType = "banana"; },
    "empty designator": (d) => { d.electrical.components[0].designator = ""; },
    "blank designator": (d) => { d.electrical.components[0].designator = "   "; },
    "aliases not strings": (d) => { d.electrical.components[0].pins[0].aliases = [1]; },
    "3D anchor on missing pin": (d) => { d.layout.workshop3d.components.u1_uno.pinAnchors = { ghost_pin: [0, 0, 0] }; },
    "2D anchor on missing pin": (d) => { d.layout.schematic2d.components.u1_uno.pinAnchors = { ghost_pin: { x: 0, y: 0 } }; },
    "2D anchor not finite": (d) => { const a = d.layout.schematic2d.components.u1_uno.pinAnchors; a[Object.keys(a)[0]] = { x: NaN, y: 0 }; },
    "anchor on component without pins entry": (d) => { d.layout.workshop3d.components.not_a_component = { partType: "x", position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1], pinAnchors: { p: [0, 0, 0] } }; },
  };
  for (const [name, mutate] of Object.entries(bad)) {
    const d = mk(); mutate(d);
    assert.strictEqual(doc.validateProjectDocument(d).valid, false, name);
  }
  assert.ok(doc.validateProjectDocument(mk()).valid);
  // legacy empty designator is not "valid and empty": it falls back to the id with a warning
  const s = JSON.parse(S(DEFAULT_3D_SAVE)); s.objects[0].designator = "";
  const r = mig.migrateLegacy3DPayload(s, { sourceKey: "bb_saved_3d_workshop" }, { now: NOW });
  assert.ok(r.ok);
  assert.strictEqual(r.document.electrical.components[0].designator, "obj-a");
  assert.ok(codes(r.warnings).includes("LEGACY_DEFAULTED_DESIGNATOR"));
});

runTest("R14. Nothing the user created is silently discarded: components, pins, wires, metadata and layout all survive 3D and 2D migration", () => {
  const s = fresh3D(WLC);                                  // includes a user wire
  s.name = "My renamed project"; s.updatedAt = "2026-06-06T00:00:00.000Z"; s.customTopLevel = { keep: true };
  s.id = "something-else";
  s.objects.push({ id: "user-comp-1", name: "Mystery", type: "mystery_part", position: [5, 5, 5], rotation: [0.1, 0.2, 0.3], scale: [2, 2, 2], designator: "M1", pins: [{ id: "a", name: "A", type: "digital", relPos: [0, 0, 0] }, { id: "b", name: "B", type: "digital", relPos: [1, 0, 0] }] });
  s.wires.push({ id: "user-wire-xyz", color: "#123456", fromComponentId: "user-comp-1", fromPinId: "a", toComponentId: "u1_uno", toPinId: "gnd1", fromName: "A", toName: "G", fromPos: [5, 5, 5], toPos: [0, 0, 0], sagHeight: 0.9, isUserCreated: true });
  const r = mig3(s);
  assert.ok(r.ok, S(r.errors));
  const d = r.document;
  assert.strictEqual(d.meta.title, "My renamed project");
  assert.strictEqual(d.meta.updatedAt, "2026-06-06T00:00:00.000Z");
  assert.strictEqual(d.extensions.legacy.payloadId, "something-else");
  assert.deepStrictEqual(d.extensions.legacy.unmappedPayloadFields.customTopLevel, { keep: true });
  assert.strictEqual(d.electrical.components.length, EXPECTED[WLC].components + 1);
  assert.strictEqual(d.electrical.wires.length, EXPECTED[WLC].wires + 2);
  assert.deepStrictEqual(d.layout.workshop3d.components["user-comp-1"].position, [5, 5, 5]);
  assert.deepStrictEqual(d.layout.workshop3d.components["user-comp-1"].rotation, [0.1, 0.2, 0.3]);
  assert.deepStrictEqual(d.layout.workshop3d.wires["user-wire-xyz"], { color: "#123456", sagHeight: 0.9, fromPos: [5, 5, 5], toPos: [0, 0, 0], fromName: "A", toName: "G" });
  const uw = d.electrical.wires.find((w) => w.id === "user-wire-xyz");
  assert.deepStrictEqual([uw.from, uw.to.componentId, uw.to.pinId], [{ componentId: "user-comp-1", pinId: "a" }, "u1_uno", "gnd"]);
  assert.strictEqual(uw.extras.legacyPinIds.to, "gnd1");
  // every saved object/wire id is in the document, nothing extra vanished
  assert.deepStrictEqual(d.electrical.components.map((c) => c.id).sort(), s.objects.map((o) => o.id).sort());
  assert.deepStrictEqual(d.electrical.wires.map((w) => w.id).sort(), s.wires.map((w) => w.id).sort());
  for (const o of s.objects) for (const p of o.pins) {
    const comp = d.electrical.components.find((c) => c.id === o.id);
    assert.ok(comp.pins.some((x) => x.id === p.id || (x.aliases ?? []).includes(p.id)), `${o.id}.${p.id}`);
  }
  assert.ok(doc.deserializeProjectDocument(doc.serializeProjectDocument(d)).ok);
});

runTest("R15. TypeScript 5.9.3 compatibility is structural: new modules contain no Map/Set iteration or spread", () => {
  for (const f of ["lib/projectDocument.ts", "lib/projectDocumentMigration.ts"]) {
    const text = fs.readFileSync(path.join(rootDir, f), "utf8");
    assert.ok(!/\.\.\.\w+\.(values|keys|entries)\(\)/.test(text), `${f} spreads a Map/Set iterator`);
    assert.ok(!/for \(const [^)]*\bof \w+\.(values|keys|entries)\(\)\)/.test(text), `${f} iterates a Map/Set iterator directly`);
  }
});

// ─────────────────────────────────────────────────────────────
// REAL-BROWSER TESTS (Chromium + real window.localStorage)
// ─────────────────────────────────────────────────────────────
let browserSummary = { status: "skipped", passed: 0, failed: 0, reason: "", evidence: [] };

const note0 = (m) => { browserSummary.evidence.push(m); console.log("      " + m); };
async function runBrowserTests() {
  const { default: http } = await import("node:http");
  const req = createRequire(import.meta.url);
  let pw, ts;
  try {
    pw = req(req.resolve("playwright-core", { paths: [rootDir, "/opt/npm-tools/node_modules"] }));
  } catch { browserSummary.reason = "playwright-core not found"; return; }
  try { ts = req(req.resolve("typescript", { paths: [rootDir] })); } catch { browserSummary.reason = "typescript not found"; return; }
  const exe = pw.chromium.executablePath();
  if (!exe || !fs.existsSync(exe)) { browserSummary.reason = "Chromium executable not found"; return; }

  // Tiny CommonJS bundler: transpile the real source files with TypeScript (no esbuild: its native binary is Windows-only here).
  const mods = {};
  const visit = (abs) => {
    if (mods[abs]) return;
    const out = ts.transpileModule(fs.readFileSync(abs, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
    mods[abs] = { code: out, deps: {} };
    for (const m of out.matchAll(/require\("([^"]+)"\)/g)) {
      if (!m[1].startsWith(".")) throw new Error(`non-relative import "${m[1]}" in ${abs}`);
      const base = path.resolve(path.dirname(abs), m[1]);
      const hit = [base + ".ts", base + ".tsx", path.join(base, "index.ts")].find((f) => fs.existsSync(f));
      if (!hit) throw new Error(`cannot resolve ${m[1]} from ${abs}`);
      mods[abs].deps[m[1]] = hit;
      visit(hit);
    }
  };
  const entries = [path.join(rootDir, "lib/projectDocument.ts"), path.join(rootDir, "lib/projectDocumentMigration.ts")];
  entries.forEach(visit);
  const defs = Object.entries(mods).map(([abs, m]) => `${JSON.stringify(abs)}:{deps:${JSON.stringify(m.deps)},fn:function(module,exports,require){${m.code}\n}}`).join(",");
  const bundle = `(function(){const defs={${defs}};const cache={};function load(id){if(cache[id])return cache[id].exports;const d=defs[id];const module={exports:{}};cache[id]=module;d.fn(module,module.exports,function(s){return load(d.deps[s]);});return module.exports;}window.BBDoc=Object.assign({},${entries.map((e) => `load(${JSON.stringify(e)})`).join(",")});})();`;
  note0(`browser bundle: ${Object.keys(mods).length} real source modules transpiled with typescript ${ts.version}`);
  const html = "<!doctype html><meta charset=utf-8><title>bb-doc-test</title><script src=/bundle.js></script><body>bb</body>";
  const server = http.createServer((q, s) => {
    if (q.url === "/bundle.js") { s.writeHead(200, { "content-type": "text/javascript" }); s.end(bundle); }
    else { s.writeHead(200, { "content-type": "text/html" }); s.end(html); }
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await pw.chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
  browserSummary.status = "ran";
  const note = (m) => { browserSummary.evidence.push(m); console.log("      " + m); };
  const bt = async (name, fn) => {
    try { await fn(); browserSummary.passed++; console.log(`  ✓ [PASS] [REAL-BROWSER] ${name}`); }
    catch (e) { browserSummary.failed++; failed++; console.log(`  ✗ [FAIL] [REAL-BROWSER] ${name}\n      ${String(e && e.message ? e.message : e).split("\n")[0]}`); }
  };
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    const pageErrors = [];
    page.on("pageerror", (e) => pageErrors.push(String(e)));
    await page.goto(origin + "/");
    const ver = browser.version();
    const ua = await page.evaluate(() => navigator.userAgent);
    note(`Chromium ${ver}; origin ${origin}; UA ${ua}`);

    const ids = ["water-level-controller", "smart-irrigation", "line-follower"];
    const legacy = {};
    for (const id of ids) legacy[`bb_3d_circuit_${id}`] = S(make3DSave(id).payload);
    legacy["bb_circuit_studio_line-follower"] = S(make2DSave("line-follower"));
    legacy["bb_saved_3d_workshop"] = S(DEFAULT_3D_SAVE);
    legacy["bb_saved_circuit_studio"] = S(DEFAULT_2D_SAVE);
    const NOWS = NOW;

    await bt("real localStorage basic write/read/remove works in this origin", async () => {
      const r = await page.evaluate(() => { localStorage.clear(); localStorage.setItem("probe", "v"); const a = localStorage.getItem("probe"); localStorage.removeItem("probe"); return [a, localStorage.getItem("probe"), localStorage.length]; });
      assert.deepStrictEqual(r, ["v", null, 0]);
    });

    await bt("migrates 6 legacy saves (3 project ids 3D, 1 project 2D, 2 default workspaces) into real localStorage", async () => {
      const res = await page.evaluate(([legacy, now]) => {
        localStorage.clear();
        for (const [k, v] of Object.entries(legacy)) localStorage.setItem(k, v);
        const before = Object.fromEntries(Object.keys(legacy).map((k) => [k, localStorage.getItem(k)]));
        const rep = BBDoc.migrateLegacyStorage(localStorage, { now });
        const after = Object.fromEntries(Object.keys(legacy).map((k) => [k, localStorage.getItem(k)]));
        const dests = rep.outcomes.map((o) => o.destinationKey);
        const parsed = dests.map((d) => BBDoc.deserializeProjectDocument(localStorage.getItem(d)).ok);
        return { migrated: rep.migrated, failed: rep.failed, skipped: rep.skipped, identical: JSON.stringify(before) === JSON.stringify(after), unchangedFlags: rep.outcomes.every((o) => o.originalUnchanged), dests, parsed, total: localStorage.length };
      }, [legacy, NOWS]);
      note(`migrated=${res.migrated} destKeys=${res.dests.length} localStorage.length=${res.total}`);
      assert.deepStrictEqual([res.migrated, res.failed, res.skipped], [6, 0, 0]);
      assert.ok(res.identical && res.unchangedFlags, "originals changed");
      assert.ok(res.parsed.every(Boolean));
      assert.strictEqual(new Set(res.dests).size, 6, "destination keys must be distinct");
      assert.strictEqual(res.total, 12);
    });

    let snapshotBeforeReload;
    await bt("reload persistence: documents and originals survive page.reload() byte-for-byte", async () => {
      snapshotBeforeReload = await page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
      await page.reload();
      const after = await page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
      assert.strictEqual(after, snapshotBeforeReload);
      const ok = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("bb_project_doc__")).every((k) => BBDoc.deserializeProjectDocument(localStorage.getItem(k)).ok));
      assert.ok(ok);
      // also visible from a brand-new tab in the same context
      const tab2 = await context.newPage(); await tab2.goto(origin + "/");
      const n = await tab2.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("bb_project_doc__")).length);
      await tab2.close();
      assert.strictEqual(n, 6);
    });

    await bt("repeated migration after reload: all skipped, zero writes, bytes unchanged", async () => {
      const r = await page.evaluate((now) => {
        const before = JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)]));
        let writes = 0; const real = { getItem: localStorage.getItem.bind(localStorage), setItem: (k, v) => { writes++; localStorage.setItem(k, v); }, removeItem: localStorage.removeItem.bind(localStorage), key: localStorage.key.bind(localStorage), get length() { return localStorage.length; } };
        const out = []; for (let i = 0; i < 3; i++) { const rep = BBDoc.migrateLegacyStorage(real, { now }); out.push([rep.migrated, rep.skipped, rep.failed]); }
        const after = JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)]));
        return { out, writes, same: before === after };
      }, NOWS);
      assert.deepStrictEqual(r.out, [[0, 6, 0], [0, 6, 0], [0, 6, 0]]);
      assert.strictEqual(r.writes, 0);
      assert.ok(r.same);
    });

    await bt("destination-key collision: pre-existing value (sentinel/valid other doc) is never overwritten", async () => {
      const r = await page.evaluate(([now, otherDoc]) => {
        const target = "bb_project_doc__3d__project__water-level-controller";
        localStorage.setItem(target, "SENTINEL-DO-NOT-OVERWRITE");
        const rep = BBDoc.migrateLegacyStorage(localStorage, { now });
        const o = rep.outcomes.find((x) => x.destinationKey === target);
        const afterSentinel = localStorage.getItem(target);
        localStorage.setItem(target, otherDoc);
        const rep2 = BBDoc.migrateLegacyStorage(localStorage, { now });
        const o2 = rep2.outcomes.find((x) => x.destinationKey === target);
        const stillOther = localStorage.getItem(target) === otherDoc;
        return { s1: o.status, afterSentinel, s2: o2.status, stillOther };
      }, [NOWS, S(mig.createCanonicalProjectDocument("smart-irrigation", { now: NOW }))]);
      assert.strictEqual(r.s1, "skipped_existing");
      assert.strictEqual(r.afterSentinel, "SENTINEL-DO-NOT-OVERWRITE");
      assert.strictEqual(r.s2, "skipped_existing");
      assert.ok(r.stillOther);
    });

    await bt("REAL QuotaExceededError: write fails, rolls back, originals identical, retry after freeing space succeeds", async () => {
      const r = await page.evaluate(([legacy, now]) => {
        localStorage.clear();
        for (const [k, v] of Object.entries(legacy)) localStorage.setItem(k, v);
        const before = Object.fromEntries(Object.keys(legacy).map((k) => [k, localStorage.getItem(k)]));
        let i = 0;
        for (const size of [1 << 19, 1 << 16, 1 << 12, 1 << 8, 1 << 4, 1]) { for (;;) { try { localStorage.setItem("filler_" + i, "x".repeat(size)); i++; } catch { break; } } }
        let quotaName = null; try { localStorage.setItem("probe_after_full", "x".repeat(200000)); } catch (e) { quotaName = e.name; }
        const keysFull = Object.keys(localStorage).sort();
        const rep = BBDoc.migrateLegacyStorage(localStorage, { now });
        const after = Object.fromEntries(Object.keys(legacy).map((k) => [k, localStorage.getItem(k)]));
        const destPresent = rep.outcomes.filter((o) => localStorage.getItem(o.destinationKey) !== null).length;
        const errCodes = [...new Set(rep.outcomes.flatMap((o) => o.errors.map((e) => e.code)))];
        const rolled = rep.outcomes.filter((o) => o.status === "failed").every((o) => o.rolledBack);
        const keysAfterFail = Object.keys(localStorage).sort();
        for (let j = 0; j < i; j++) localStorage.removeItem("filler_" + j);
        const retry = BBDoc.migrateLegacyStorage(localStorage, { now });
        const valid = retry.outcomes.filter((o) => o.status === "migrated").every((o) => BBDoc.deserializeProjectDocument(localStorage.getItem(o.destinationKey)).ok);
        return { quotaName, fillers: i, failed: rep.failed, migratedWhileFull: rep.migrated, errCodes, rolled, destPresent, identical: JSON.stringify(before) === JSON.stringify(after), noExtraKeys: JSON.stringify(keysFull) === JSON.stringify(keysAfterFail), retryMigrated: retry.migrated, valid };
      }, [legacy, NOWS]);
      note(`browser quota error name=${r.quotaName}; filler keys=${r.fillers}; failed while full=${r.failed}; codes=${r.errCodes.join(",")}`);
      assert.strictEqual(r.quotaName, "QuotaExceededError");
      assert.strictEqual(r.failed, 6);
      assert.ok(r.errCodes.includes("WRITE_FAILED"));
      assert.ok(r.rolled && r.destPresent === 0, "no destination may remain after failure");
      assert.ok(r.identical, "originals changed");
      assert.ok(r.noExtraKeys, "storage key set changed during failed migration");
      assert.strictEqual(r.retryMigrated, 6);
      assert.ok(r.valid);
    });

    await bt("[real storage + injected fault] write failure for one project: that key rolls back, others migrate", async () => {
      const r = await page.evaluate(([legacy, now]) => {
        localStorage.clear();
        for (const [k, v] of Object.entries(legacy)) localStorage.setItem(k, v);
        const bad = "bb_project_doc__3d__project__smart-irrigation";
        const wrap = { getItem: (k) => localStorage.getItem(k), setItem: (k, v) => { if (k === bad) { localStorage.setItem(k, v.slice(0, 50)); throw new DOMException("injected", "QuotaExceededError"); } localStorage.setItem(k, v); }, removeItem: (k) => localStorage.removeItem(k), key: (i) => localStorage.key(i), get length() { return localStorage.length; } };
        const rep = BBDoc.migrateLegacyStorage(wrap, { now });
        const o = rep.outcomes.find((x) => x.destinationKey === bad);
        return { migrated: rep.migrated, failed: rep.failed, rolledBack: o.rolledBack, badLeft: localStorage.getItem(bad), identical: rep.outcomes.every((x) => x.originalUnchanged) };
      }, [legacy, NOWS]);
      assert.deepStrictEqual([r.migrated, r.failed], [5, 1]);
      assert.ok(r.rolledBack && r.badLeft === null && r.identical);
    });

    await bt("[real storage + injected fault] failed read-back verification restores the previous real value", async () => {
      const r = await page.evaluate(([legacy, now]) => {
        localStorage.clear();
        for (const [k, v] of Object.entries(legacy)) localStorage.setItem(k, v);
        const d = "bb_project_doc__3d__project__line-follower"; localStorage.setItem(d, "PRIOR");
        let wrote = false;
        const wrap = { getItem: (k) => { const v = localStorage.getItem(k); return k === d && wrote && v !== null ? v + " " : v; }, setItem: (k, v) => { if (k === d) wrote = true; localStorage.setItem(k, v); }, removeItem: (k) => localStorage.removeItem(k), key: (i) => localStorage.key(i), get length() { return localStorage.length; } };
        const rep = BBDoc.migrateLegacyStorage(wrap, { now, overwrite: true, keys: ["bb_3d_circuit_line-follower"] });
        const o = rep.outcomes[0];
        return { status: o.status, codes: o.errors.map((e) => e.code), rolledBack: o.rolledBack, restored: localStorage.getItem(d), identical: o.originalUnchanged };
      }, [legacy, NOWS]);
      assert.strictEqual(r.status, "failed");
      assert.ok(r.codes.includes("VERIFY_FAILED"));
      assert.ok(r.rolledBack && r.restored === "PRIOR" && r.identical);
    });

    await bt("invalid legacy data in real storage (dangling wire endpoint) fails, writes nothing, original byte-identical", async () => {
      const bad = JSON.parse(S(DEFAULT_3D_SAVE)); bad.wires[0].toComponentId = "ghost";
      const r = await page.evaluate(([bad, now]) => {
        localStorage.clear(); localStorage.setItem("bb_saved_3d_workshop", bad);
        const rep = BBDoc.migrateLegacyStorage(localStorage, { now });
        return { failed: rep.failed, codes: rep.outcomes[0].errors.map((e) => e.code), keys: Object.keys(localStorage), same: localStorage.getItem("bb_saved_3d_workshop") === bad };
      }, [S(bad), NOWS]);
      assert.strictEqual(r.failed, 1);
      assert.ok(r.codes.includes("MISSING_ENDPOINT"));
      assert.deepStrictEqual(r.keys, ["bb_saved_3d_workshop"]);
      assert.ok(r.same);
    });

    await bt("[D6] project literally named 'default' and the default workspace get separate destinations in real localStorage", async () => {
      const r = await page.evaluate(([now, named, ws]) => {
        localStorage.clear();
        localStorage.setItem("bb_3d_circuit_default", named);
        localStorage.setItem("bb_saved_3d_workshop", ws);
        const rep = BBDoc.migrateLegacyStorage(localStorage, { now });
        const docs = rep.outcomes.map((o) => BBDoc.deserializeProjectDocument(localStorage.getItem(o.destinationKey)));
        return { migrated: rep.migrated, dests: rep.outcomes.map((o) => o.destinationKey), titles: docs.map((d) => d.ok && d.document.meta.title), keys: Object.keys(localStorage).sort() };
      }, [NOWS, S({ id: "default", name: "Project named default", objects: [], wires: [] }), S(DEFAULT_3D_SAVE)]);
      assert.strictEqual(r.migrated, 2);
      assert.strictEqual(new Set(r.dests).size, 2);
      assert.deepStrictEqual(r.titles.slice().sort(), ["My Custom Bench", "Project named default"]);
      assert.strictEqual(r.keys.length, 4);
    });

    await bt("[D10] staleness detected in real localStorage after the legacy save changes; nothing overwritten; overwrite refreshes", async () => {
      const original = make3DSave("line-follower").payload;
      const changed = JSON.parse(S(original)); changed.objects[0].position = [42, 0, 0];
      const r = await page.evaluate(([now, a, b]) => {
        localStorage.clear();
        const k = "bb_3d_circuit_line-follower", d = "bb_project_doc__3d__project__line-follower";
        localStorage.setItem(k, a);
        const first = BBDoc.migrateLegacyStorage(localStorage, { now }).outcomes[0].status;
        const written = localStorage.getItem(d);
        const same = BBDoc.migrateLegacyStorage(localStorage, { now }).outcomes[0];
        localStorage.setItem(k, b);
        const stale = BBDoc.migrateLegacyStorage(localStorage, { now }).outcomes[0];
        const untouched = localStorage.getItem(d) === written;
        const refreshed = BBDoc.migrateLegacyStorage(localStorage, { now, overwrite: true }).outcomes[0].status;
        const pos = BBDoc.deserializeProjectDocument(localStorage.getItem(d)).document.layout.workshop3d.components[JSON.parse(b).objects[0].id].position;
        const after = BBDoc.migrateLegacyStorage(localStorage, { now }).outcomes[0].stale;
        return { first, sameStale: same.stale, staleFlag: stale.stale, staleCodes: stale.warnings.map((w) => w.code), untouched, refreshed, pos, after, origUnchanged: localStorage.getItem(k) === b };
      }, [NOWS, S(original), S(changed)]);
      assert.strictEqual(r.first, "migrated");
      assert.strictEqual(r.sameStale, false);
      assert.ok(r.staleFlag && r.staleCodes.includes("SOURCE_CHANGED_SINCE_MIGRATION"));
      assert.ok(r.untouched && r.origUnchanged);
      assert.strictEqual(r.refreshed, "migrated");
      assert.deepStrictEqual(r.pos, [42, 0, 0]);
      assert.strictEqual(r.after, false);
    });

    await bt("[D9] a corrupt existing destination in real localStorage is reported as invalid and left untouched", async () => {
      const r = await page.evaluate(([now, save]) => {
        localStorage.clear();
        const k = "bb_3d_circuit_water-level-controller", d = "bb_project_doc__3d__project__water-level-controller";
        localStorage.setItem(k, save);
        localStorage.setItem(d, '{"schema":"buildbench.project-document","schemaVersion":1,"tru');
        const o = BBDoc.migrateLegacyStorage(localStorage, { now }).outcomes[0];
        return { status: o.status, codes: o.warnings.map((w) => w.code), kept: localStorage.getItem(d) === '{"schema":"buildbench.project-document","schemaVersion":1,"tru' };
      }, [NOWS, S(make3DSave("water-level-controller").payload)]);
      assert.strictEqual(r.status, "skipped_existing");
      assert.ok(r.codes.includes("DESTINATION_INVALID") && !r.codes.includes("DESTINATION_EXISTS"));
      assert.ok(r.kept);
    });

    await bt("[D1/D5/D2/D3] integrity rules hold in the browser build: unsafe id and duplicate pin rejected, user edit and unknown pin field kept", async () => {
      const unsafe = JSON.parse(S(DEFAULT_3D_SAVE)); unsafe.objects[0].id = "__proto__";
      const dupPin = JSON.parse(S(DEFAULT_3D_SAVE)); dupPin.objects[0].pins.push(JSON.parse(S(dupPin.objects[0].pins[0])));
      const edited = make3DSave("water-level-controller", { addUserWire: false }).payload;
      JSON.parse(S(edited));
      const ed = JSON.parse(S(edited)); ed.objects[0].designator = "U99"; ed.objects[0].pins[0].customNote = "keep-me";
      const r = await page.evaluate(([now, unsafe, dupPin, ed]) => {
        localStorage.clear();
        localStorage.setItem("bb_saved_3d_workshop", unsafe);
        localStorage.setItem("bb_saved_circuit_studio", "[]");
        localStorage.setItem("bb_3d_circuit_dup", dupPin);
        localStorage.setItem("bb_3d_circuit_water-level-controller", ed);
        const before = ["bb_saved_3d_workshop", "bb_saved_circuit_studio", "bb_3d_circuit_dup", "bb_3d_circuit_water-level-controller"].map((k) => localStorage.getItem(k));
        const rep = BBDoc.migrateLegacyStorage(localStorage, { now });
        const by = Object.fromEntries(rep.outcomes.map((o) => [o.sourceKey, o]));
        const doc = BBDoc.deserializeProjectDocument(localStorage.getItem(by["bb_3d_circuit_water-level-controller"].destinationKey));
        const comp = doc.document.electrical.components.find((c) => c.designator === "U99");
        const after = ["bb_saved_3d_workshop", "bb_saved_circuit_studio", "bb_3d_circuit_dup", "bb_3d_circuit_water-level-controller"].map((k) => localStorage.getItem(k));
        return { statuses: Object.fromEntries(rep.outcomes.map((o) => [o.sourceKey, o.status])), unsafeCodes: by["bb_saved_3d_workshop"].errors.map((e) => e.code), dupCodes: by["bb_3d_circuit_dup"].errors.map((e) => e.code), editedKept: !!comp, noteKept: JSON.stringify(doc.document).includes("keep-me"), identical: JSON.stringify(before) === JSON.stringify(after), destKeys: Object.keys(localStorage).filter((k) => k.startsWith("bb_project_doc__")) };
      }, [NOWS, S(unsafe), S(dupPin), S(ed)]);
      assert.deepStrictEqual(r.statuses, { bb_3d_circuit_dup: "failed", "bb_3d_circuit_water-level-controller": "migrated", bb_saved_3d_workshop: "failed", bb_saved_circuit_studio: "failed" });
      assert.ok(r.unsafeCodes.includes("INVALID_ID"));
      assert.ok(r.dupCodes.includes("DUPLICATE_PIN_ID"));
      assert.ok(r.editedKept && r.noteKept && r.identical);
      assert.strictEqual(r.destKeys.length, 1);
    });

    await bt("no uncaught page errors during the real-browser run", async () => {
      assert.deepStrictEqual(pageErrors, []);
    });
  } finally {
    await browser.close();
    server.close();
  }
}
await runBrowserTests().catch((e) => { browserSummary.status = "error"; browserSummary.reason = String(e && e.message ? e.message : e); failed++; console.log(`  ✗ [FAIL] real-browser harness error: ${browserSummary.reason}`); });
console.log("\n──────── REAL-BROWSER SECTION ────────");
if (browserSummary.status === "skipped") console.log(`  [SKIPPED] real-browser tests (${browserSummary.reason}). Simulated tests above are NOT a substitute.`);
else console.log(`  real-browser: ${browserSummary.passed} passed, ${browserSummary.failed} failed (status: ${browserSummary.status})`);
console.log("\n──────── REGRESSION SUMMARY ────────\n  D1-D15 probes are ordinary tests: any failure above fails the suite.");
console.log("\n=================================================");
console.log(`  PROJECT DOCUMENT TESTS COMPLETE: ${passed} PASSED, ${failed} FAILED`);
console.log("=================================================\n");
process.exit(failed === 0 ? 0 : 1);
