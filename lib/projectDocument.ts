/**
 * BUILDBENCH UNIFIED PROJECT DOCUMENT
 * Stage 4A.1 — Unified Project Document Foundation
 *
 * One authoritative, versioned, serialisable project data model that sits
 * ALONGSIDE the existing editors. Nothing in Circuit Studio, Workshop 3D, the
 * adapters, the canonical definitions or Wire Intelligence depends on this
 * module yet.
 *
 * ─────────────────────────────────────────────────────────────
 * ELECTRICAL TRUTH vs VISUAL LAYOUT
 * ─────────────────────────────────────────────────────────────
 *  - `electrical` holds everything that defines the circuit:
 *    components, their pins, wires and net metadata.
 *  - `layout` holds everything that only defines how it looks:
 *    2D positions, 3D positions/rotations, wire colours and sag.
 *  - Layout entries are keyed by component id / wire id and may NEVER carry
 *    connectivity. A component's position never determines connectivity and
 *    two meshes intersecting never creates a connection. The validator
 *    rejects layout wire entries that carry endpoint or net fields.
 *
 * ─────────────────────────────────────────────────────────────
 * WIRE / NET RELATIONSHIP RULES
 * ─────────────────────────────────────────────────────────────
 *  R1. Wires are the ONLY source of electrical connectivity. A wire is an
 *      edge between two pin endpoints (componentId + pinId).
 *  R2. A net is the connected group of pins produced by following wires
 *      (see `deriveConnectivity`). Net connectivity is DERIVED and is never
 *      stored, so no second copy of a connection can contradict a wire.
 *  R3. `electrical.nets` holds net METADATA only (name, nominal voltage,
 *      reference-ground flag, source capacity). A net record never lists pins.
 *  R4. A wire may carry an optional `netId` annotation naming a net record.
 *      The annotation must reference an existing net (error otherwise). If the
 *      wire graph disagrees with the annotations (two annotated nets merged by
 *      a wire, or one net id split across disconnected groups) the WIRE GRAPH
 *      WINS and a warning is reported. The disagreement is never auto-fixed.
 *  R5. A pin can have any number of wires, but two wires may not join the same
 *      pair of endpoints and a wire may not join a pin to itself.
 *
 * ─────────────────────────────────────────────────────────────
 * DATA SAFETY
 * ─────────────────────────────────────────────────────────────
 *  - Invalid documents never load as valid: `deserializeProjectDocument`
 *    returns `ok: false` with the reasons.
 *  - Unknown fields are never silently dropped. Unknown top-level fields stay
 *    on the object (and are reported as warnings); legacy fields that have no
 *    home in this schema are kept under `extras` / `extensions`.
 *  - A document with a newer schemaVersion than this code understands is
 *    refused (not downgraded, not rewritten).
 *  - Only JSON-lossless data is accepted: NaN/Infinity, functions, dates,
 *    class instances and cycles are rejected so serialisation can never
 *    silently change what was stored.
 *  - Ids named `__proto__`, `constructor` or `prototype` are rejected, and
 *    every id-keyed record is written with `setOwn`, so no key can ever be
 *    lost to the prototype chain.
 *
 * Compatibility: the project tsconfig has no `target` (ES5 default), so this
 * file never iterates a Map/Set/iterator directly or spreads one; it uses
 * `Array.from` / `forEach` instead.
 */

import type {
  CanonicalElectricalPin,
  CanonicalProjectCircuit,
  HardwareVerificationStatus,
  PinElectricalType,
} from "./projectCircuits";

// ─────────────────────────────────────────────────────────────
// 1. CONSTANTS
// ─────────────────────────────────────────────────────────────

export const PROJECT_DOCUMENT_SCHEMA = "buildbench.project-document" as const;
export const PROJECT_DOCUMENT_SCHEMA_VERSION = 1;

/** Stable ids: start with a letter/digit/underscore, then letters, digits, `_ . : -`. Max 128 chars. */
export const STABLE_ID_PATTERN = /^[A-Za-z0-9_][A-Za-z0-9_.:\-]*$/;
export const STABLE_ID_MAX_LENGTH = 128;
/** Names that must never be used as an id or as a record key (prototype-pollution / silent loss). */
export const UNSAFE_KEYS: ReadonlySet<string> = new Set<string>(["__proto__", "constructor", "prototype"]);

const KNOWN_ELECTRICAL_TYPES: ReadonlySet<string> = new Set<string>([
  "power_source",
  "power_sink",
  "ground",
  "digital_input",
  "digital_output",
  "digital_bidirectional",
  "analog_input",
  "analog_output",
  "pwm_output",
  "relay_contact_common",
  "relay_contact_no",
  "relay_contact_nc",
  "relay_coil",
  "passive",
  "unspecified",
]);

const KNOWN_VERIFICATION: ReadonlySet<string> = new Set<string>([
  "DATASHEET_VERIFIED",
  "HARDWARE_TESTED",
  "ASSUMED",
  "UNVERIFIED",
]);
const KNOWN_COMPONENT_ORIGINS: ReadonlySet<string> = new Set<string>(["canonical", "legacy", "user"]);
const KNOWN_WIRE_ORIGINS: ReadonlySet<string> = new Set<string>(["canonical", "user", "legacy"]);
const KNOWN_PIN_ORIGINS: ReadonlySet<string> = new Set<string>(["canonical", "legacy-2d", "legacy-3d", "user"]);

const KNOWN_ORIGIN_KINDS: ReadonlySet<string> = new Set<string>([
  "new",
  "canonical",
  "legacy-3d-project",
  "legacy-3d-default",
  "legacy-2d-project",
  "legacy-2d-default",
]);

const KNOWN_TOP_LEVEL_KEYS: ReadonlySet<string> = new Set<string>([
  "schema",
  "schemaVersion",
  "id",
  "meta",
  "electrical",
  "layout",
  "firmware",
  "simulation",
  "pcb",
  "enclosure",
  "extensions",
]);

// ─────────────────────────────────────────────────────────────
// 2. DOCUMENT TYPES
// ─────────────────────────────────────────────────────────────

/** Canonical pin types plus `unspecified` for legacy pins that never recorded an electrical role. */
export type DocPinElectricalType = PinElectricalType | "unspecified";

export type DocumentOriginKind =
  | "new"
  | "canonical"
  | "legacy-3d-project"
  | "legacy-3d-default"
  | "legacy-2d-project"
  | "legacy-2d-default";

export interface DocumentOrigin {
  kind: DocumentOriginKind;
  /** Canonical project id this document was derived from, if any. */
  canonicalId?: string;
  /** localStorage key the legacy data came from. */
  sourceKey?: string;
  /** `updatedAt` value recorded in the legacy payload, if any. */
  sourceUpdatedAt?: string;
  /** Fingerprint of the exact legacy text this document was migrated from; used to detect a changed source. */
  sourceFingerprint?: string;
}

export interface DocumentMeta {
  title: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  origin: DocumentOrigin;
  verificationStatus?: HardwareVerificationStatus;
  unverifiedAssumptions?: string[];
  safetyGuidelines?: string[];
  tags?: string[];
}

export interface PinRef {
  componentId: string;
  pinId: string;
}

export interface DocPinLegacyInfo {
  source: "legacy-2d" | "legacy-3d";
  /** Pin type string as the legacy editor stored it (e.g. "power", "pwm"). */
  type?: string;
  /** Voltage label as the legacy editor stored it (e.g. "5V"). */
  voltage?: string;
}

export interface DocPin extends Omit<CanonicalElectricalPin, "electricalType"> {
  electricalType: DocPinElectricalType;
  /** Where this pin definition came from. Absent means the canonical/authoritative definition. */
  origin?: "canonical" | "legacy-2d" | "legacy-3d" | "user";
  /** Other pin ids that legacy data used for this pin (e.g. 3D `gnd1` for canonical `gnd`). */
  aliases?: string[];
  legacy?: DocPinLegacyInfo;
  /** Legacy pin fields with no home in this schema (and replaced canonical values), kept verbatim. */
  extras?: Record<string, unknown>;
}

export type ComponentOrigin = "canonical" | "legacy" | "user";

export interface DocComponent {
  /** Stable component id. For canonical components this equals the canonical `instanceId`. */
  id: string;
  designator: string;
  name: string;
  category: string;
  catalogueId?: string;
  hardwareModel: string;
  pins: DocPin[];
  verificationStatus: HardwareVerificationStatus;
  verificationNotes?: string;
  assumptions?: string[];
  safetyWarnings?: string[];
  origin: ComponentOrigin;
  /** Legacy fields with no home in this schema, kept verbatim so nothing is lost. */
  extras?: Record<string, unknown>;
}

export interface DocNet {
  id: string;
  name: string;
  voltageNominal?: number;
  isReferenceGround?: boolean;
  sourceCapacityMa?: number;
  description?: string;
}

export type WireOrigin = "canonical" | "user" | "legacy";

export interface DocWire {
  id: string;
  from: PinRef;
  to: PinRef;
  /** Advisory net annotation (rule R4). Never the source of connectivity. */
  netId?: string;
  gaugeAwg?: number;
  verificationStatus?: HardwareVerificationStatus;
  origin: WireOrigin;
  extras?: Record<string, unknown>;
}

export interface DocElectrical {
  components: DocComponent[];
  nets: DocNet[];
  wires: DocWire[];
}

export type Vec3 = [number, number, number];

export interface Schematic2DComponentLayout {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Visual pin anchor offsets, keyed by pin id. Purely visual. */
  pinAnchors?: Record<string, { x: number; y: number }>;
  iconType?: string;
}

export interface Schematic2DWireLayout {
  color?: string;
  label?: string;
}

export interface Schematic2DLayout {
  components: Record<string, Schematic2DComponentLayout>;
  wires: Record<string, Schematic2DWireLayout>;
  viewport?: { pan: { x: number; y: number }; zoom: number };
}

export interface Workshop3DComponentLayout {
  /** Workshop 3D part type (e.g. "arduino", "generic_breakout"). */
  partType: string;
  position: Vec3;
  rotation: Vec3; // radians
  scale: Vec3;
  /** Visual pin anchors relative to component centre, keyed by pin id. */
  pinAnchors?: Record<string, Vec3>;
  /** Opaque generic-breakout visual descriptor, preserved verbatim. */
  genericBreakout?: unknown;
}

export interface Workshop3DWireLayout {
  color?: string;
  sagHeight?: number;
  fromPos?: Vec3;
  toPos?: Vec3;
  fromName?: string;
  toName?: string;
}

export interface Workshop3DLayout {
  components: Record<string, Workshop3DComponentLayout>;
  wires: Record<string, Workshop3DWireLayout>;
}

export interface DocLayout {
  schematic2d?: Schematic2DLayout;
  workshop3d?: Workshop3DLayout;
}

export interface DocFirmware {
  language: string;
  filename: string;
  code?: string;
  libraries?: string[];
}

export interface DocSimulation {
  parameters: Record<string, unknown>;
}

export interface DocOpaqueSection {
  metadata: Record<string, unknown>;
}

export interface BuildBenchProjectDocument {
  schema: typeof PROJECT_DOCUMENT_SCHEMA;
  schemaVersion: number;
  /** Stable project identity. */
  id: string;
  meta: DocumentMeta;
  electrical: DocElectrical;
  layout: DocLayout;
  firmware?: DocFirmware;
  simulation?: DocSimulation;
  pcb?: DocOpaqueSection;
  enclosure?: DocOpaqueSection;
  /** Data this schema version has no field for, preserved verbatim. */
  extensions?: Record<string, unknown>;
}

// ─────────────────────────────────────────────────────────────
// 3. ISSUES AND ERRORS
// ─────────────────────────────────────────────────────────────

export interface DocumentIssue {
  code: string;
  severity: "error" | "warning";
  message: string;
  /** Dotted path into the document, e.g. `electrical.wires[3].to`. */
  path?: string;
  context?: Record<string, unknown>;
}

export interface DocumentValidationResult {
  valid: boolean;
  errors: DocumentIssue[];
  warnings: DocumentIssue[];
}

export class ProjectDocumentError extends Error {
  readonly code: string;
  readonly issues: DocumentIssue[];

  constructor(code: string, message: string, issues: DocumentIssue[] = []) {
    super(message);
    this.name = "ProjectDocumentError";
    this.code = code;
    this.issues = issues;
  }
}

// ─────────────────────────────────────────────────────────────
// 4. SMALL HELPERS
// ─────────────────────────────────────────────────────────────

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isVec3(value: unknown): value is Vec3 {
  return Array.isArray(value) && value.length === 3 && value.every(isFiniteNumber);
}

export function isStableId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= STABLE_ID_MAX_LENGTH &&
    STABLE_ID_PATTERN.test(value) &&
    !UNSAFE_KEYS.has(value)
  );
}

/** Defines an own, enumerable data property. Safe for any key, including `__proto__`. */
export function setOwn<T>(target: Record<string, T>, key: string, value: T): void {
  Object.defineProperty(target, key, { value, enumerable: true, writable: true, configurable: true });
}

/** Non-cryptographic fingerprint (length + two 32-bit hashes) used only to detect that a legacy save changed. */
export function fingerprintText(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const hex = (n: number): string => ("00000000" + (n >>> 0).toString(16)).slice(-8);
  return `${text.length}:${hex(h2)}${hex(h1)}`;
}

export function pinKey(ref: PinRef): string {
  return `${ref.componentId}\u0000${ref.pinId}`;
}

/** Order-independent key identifying the pair of endpoints a wire joins. */
export function connectionKey(a: PinRef, b: PinRef): string {
  const ka = pinKey(a);
  const kb = pinKey(b);
  return ka <= kb ? `${ka}\u0001${kb}` : `${kb}\u0001${ka}`;
}

export function cloneJson<T>(value: T): T {
  if (value === undefined) return value;
  return JSON.parse(JSON.stringify(value)) as T;
}

// ─────────────────────────────────────────────────────────────
// 5. DOCUMENT CREATION
// ─────────────────────────────────────────────────────────────

export interface CreateDocumentOptions {
  /** ISO timestamp used for createdAt/updatedAt. Defaults to the current time. */
  now?: string;
}

export function createEmptyProjectDocument(
  input: { id: string; title: string; description?: string },
  options: CreateDocumentOptions = {}
): BuildBenchProjectDocument {
  const now = options.now ?? new Date().toISOString();
  const doc: BuildBenchProjectDocument = {
    schema: PROJECT_DOCUMENT_SCHEMA,
    schemaVersion: PROJECT_DOCUMENT_SCHEMA_VERSION,
    id: input.id,
    meta: {
      title: input.title,
      ...(input.description !== undefined ? { description: input.description } : {}),
      createdAt: now,
      updatedAt: now,
      origin: { kind: "new" },
    },
    electrical: { components: [], nets: [], wires: [] },
    layout: {},
  };
  assertValid(doc, "Cannot create an empty project document");
  return doc;
}

function canonicalPinToDocPin(pin: CanonicalElectricalPin): DocPin {
  return cloneJson(pin) as DocPin;
}

/**
 * Builds a document from a canonical project circuit. Electrical content is a
 * 1:1 copy (ids preserved). Canonical nets are copied as metadata only. Throws
 * if the canonical `connectedPins` list disagrees with the wires, because
 * storing both would create contradictory copies of a connection (rule R2).
 *
 * Wire colours are copied into the 2D layout (they are visual). Component
 * placement is not known here; see `createCanonicalProjectDocument` in
 * `projectDocumentMigration.ts` which fills layouts from the existing adapters.
 */
export function createProjectDocumentFromCanonical(
  circuit: CanonicalProjectCircuit,
  options: CreateDocumentOptions = {}
): BuildBenchProjectDocument {
  const now = options.now ?? new Date().toISOString();

  // Rule R2 guard: canonical net pin lists must equal what the wires imply.
  const impliedByNet = new Map<string, Set<string>>();
  for (const wire of circuit.wires) {
    const set = impliedByNet.get(wire.circuitNetId) ?? new Set<string>();
    set.add(pinKey({ componentId: wire.fromComponentId, pinId: wire.fromPinId }));
    set.add(pinKey({ componentId: wire.toComponentId, pinId: wire.toPinId }));
    impliedByNet.set(wire.circuitNetId, set);
  }
  const mismatches: DocumentIssue[] = [];
  for (const net of circuit.nets) {
    const declared = new Set(net.connectedPins.map((p) => pinKey(p)));
    const implied = impliedByNet.get(net.id) ?? new Set<string>();
    const same =
      declared.size === implied.size && Array.from(declared).every((k) => implied.has(k));
    if (!same) {
      mismatches.push({
        code: "CANONICAL_NET_WIRE_MISMATCH",
        severity: "error",
        message: `Canonical net "${net.id}" lists pins that differ from the pins its wires connect.`,
        path: `nets.${net.id}`,
      });
    }
  }
  if (mismatches.length > 0) {
    throw new ProjectDocumentError(
      "CANONICAL_NET_WIRE_MISMATCH",
      `Canonical circuit "${circuit.id}" has net pin lists that contradict its wires.`,
      mismatches
    );
  }

  const components: DocComponent[] = circuit.components.map((c) => ({
    id: c.instanceId,
    designator: c.designator,
    name: c.name,
    category: c.category,
    ...(c.catalogueId !== undefined ? { catalogueId: c.catalogueId } : {}),
    hardwareModel: c.hardwareModel,
    pins: c.pins.map(canonicalPinToDocPin),
    verificationStatus: c.verificationStatus,
    ...(c.verificationNotes !== undefined ? { verificationNotes: c.verificationNotes } : {}),
    ...(c.assumptions !== undefined ? { assumptions: [...c.assumptions] } : {}),
    ...(c.safetyWarnings !== undefined ? { safetyWarnings: [...c.safetyWarnings] } : {}),
    origin: "canonical",
  }));

  const nets: DocNet[] = circuit.nets.map((n) => ({
    id: n.id,
    name: n.name,
    ...(n.voltageNominal !== undefined ? { voltageNominal: n.voltageNominal } : {}),
    ...(n.isReferenceGround !== undefined ? { isReferenceGround: n.isReferenceGround } : {}),
    ...(n.sourceCapacityMa !== undefined ? { sourceCapacityMa: n.sourceCapacityMa } : {}),
    ...(n.description !== undefined ? { description: n.description } : {}),
  }));

  const wires: DocWire[] = circuit.wires.map((w) => ({
    id: w.id,
    from: { componentId: w.fromComponentId, pinId: w.fromPinId },
    to: { componentId: w.toComponentId, pinId: w.toPinId },
    netId: w.circuitNetId,
    ...(w.gaugeAwg !== undefined ? { gaugeAwg: w.gaugeAwg } : {}),
    ...(w.verificationStatus !== undefined ? { verificationStatus: w.verificationStatus } : {}),
    origin: "canonical",
  }));

  const wireStyles: Record<string, Schematic2DWireLayout> = {};
  for (const w of circuit.wires) {
    setOwn(wireStyles, w.id, { color: w.colorHex });
  }

  const doc: BuildBenchProjectDocument = {
    schema: PROJECT_DOCUMENT_SCHEMA,
    schemaVersion: PROJECT_DOCUMENT_SCHEMA_VERSION,
    id: circuit.id,
    meta: {
      title: circuit.title,
      description: circuit.description,
      createdAt: now,
      updatedAt: now,
      origin: { kind: "canonical", canonicalId: circuit.id },
      verificationStatus: circuit.verificationStatus,
      unverifiedAssumptions: [...circuit.unverifiedAssumptions],
      safetyGuidelines: [...circuit.safetyGuidelines],
    },
    electrical: { components, nets, wires },
    layout: { schematic2d: { components: {}, wires: wireStyles } },
    ...(circuit.simulationParameters !== undefined
      ? { simulation: { parameters: cloneJson(circuit.simulationParameters) } }
      : {}),
  };

  assertValid(doc, `Canonical circuit "${circuit.id}" produced an invalid project document`);
  return doc;
}

function assertValid(doc: unknown, message: string): void {
  const result = validateProjectDocument(doc);
  if (!result.valid) {
    throw new ProjectDocumentError("INVALID_DOCUMENT", message, result.errors);
  }
}

// ─────────────────────────────────────────────────────────────
// 6. VALIDATION
// ─────────────────────────────────────────────────────────────

class IssueCollector {
  readonly errors: DocumentIssue[] = [];
  readonly warnings: DocumentIssue[] = [];

  error(code: string, message: string, path?: string, context?: Record<string, unknown>): void {
    this.errors.push({ code, severity: "error", message, path, context });
  }

  warn(code: string, message: string, path?: string, context?: Record<string, unknown>): void {
    this.warnings.push({ code, severity: "warning", message, path, context });
  }

  result(): DocumentValidationResult {
    return { valid: this.errors.length === 0, errors: this.errors, warnings: this.warnings };
  }
}

export interface NonJsonProblem {
  path: string;
  reason: string;
}

/**
 * Finds values that JSON cannot represent faithfully: NaN/Infinity, functions,
 * symbols, bigint, undefined array elements, class instances (Date, Map, ...),
 * cycles and absurd depth. `UNDEFINED_PROPERTY` is reported separately because
 * JSON simply omits it (no data is lost).
 */
export function findNonJsonValues(root: unknown): NonJsonProblem[] {
  const problems: NonJsonProblem[] = [];
  const ancestors: object[] = [];
  const visit = (v: unknown, path: string, depth: number, inArray: boolean): void => {
    if (problems.length >= 50) return;
    const t = typeof v;
    if (v === null || t === "string" || t === "boolean") return;
    if (t === "number") {
      if (!Number.isFinite(v as number)) problems.push({ path, reason: "NON_FINITE_NUMBER" });
      return;
    }
    if (t === "undefined") {
      problems.push({ path, reason: inArray ? "UNDEFINED_ARRAY_ELEMENT" : "UNDEFINED_PROPERTY" });
      return;
    }
    if (t === "function" || t === "symbol" || t === "bigint") {
      problems.push({ path, reason: `UNSERIALIZABLE_${t.toUpperCase()}` });
      return;
    }
    const obj = v as object;
    if (depth > 100) {
      problems.push({ path, reason: "TOO_DEEP" });
      return;
    }
    if (ancestors.indexOf(obj) !== -1) {
      problems.push({ path, reason: "CYCLE" });
      return;
    }
    const isArr = Array.isArray(obj);
    if (!isArr) {
      const proto = Object.getPrototypeOf(obj);
      if (proto !== Object.prototype && proto !== null) {
        problems.push({ path, reason: "NON_PLAIN_OBJECT" });
        return;
      }
    }
    ancestors.push(obj);
    if (isArr) {
      const arr = obj as unknown[];
      for (let i = 0; i < arr.length; i++) visit(arr[i], `${path}[${i}]`, depth + 1, true);
    } else {
      const rec = obj as Record<string, unknown>;
      for (const key of Object.keys(rec)) visit(rec[key], path ? `${path}.${key}` : key, depth + 1, false);
    }
    ancestors.pop();
  };
  visit(root, "", 0, false);
  return problems;
}

/**
 * Validates anything claiming to be a project document. Never throws.
 * Reports (does not repair) every problem found.
 */
export function validateProjectDocument(input: unknown): DocumentValidationResult {
  const issues = new IssueCollector();

  if (!isRecord(input)) {
    issues.error("DOC_NOT_OBJECT", "Project document must be a JSON object.", "");
    return issues.result();
  }

  // ── Schema and version ──
  if (input.schema !== PROJECT_DOCUMENT_SCHEMA) {
    issues.error(
      "SCHEMA_MISMATCH",
      `Expected schema "${PROJECT_DOCUMENT_SCHEMA}" but found ${JSON.stringify(input.schema)}.`,
      "schema"
    );
    return issues.result();
  }
  const version = input.schemaVersion;
  if (typeof version !== "number" || !Number.isInteger(version) || version < 1) {
    issues.error(
      "SCHEMA_VERSION_INVALID",
      `schemaVersion must be a positive integer but found ${JSON.stringify(version)}.`,
      "schemaVersion"
    );
    return issues.result();
  }
  if (version > PROJECT_DOCUMENT_SCHEMA_VERSION) {
    issues.error(
      "UNSUPPORTED_FUTURE_VERSION",
      `Document schemaVersion ${version} is newer than the supported version ${PROJECT_DOCUMENT_SCHEMA_VERSION}. It was left untouched.`,
      "schemaVersion",
      { found: version, supported: PROJECT_DOCUMENT_SCHEMA_VERSION }
    );
    return issues.result();
  }
  if (version < PROJECT_DOCUMENT_SCHEMA_VERSION) {
    issues.error(
      "SCHEMA_VERSION_OUTDATED",
      `Document schemaVersion ${version} must be upgraded to ${PROJECT_DOCUMENT_SCHEMA_VERSION} before validation.`,
      "schemaVersion",
      { found: version, supported: PROJECT_DOCUMENT_SCHEMA_VERSION }
    );
    return issues.result();
  }

  // ── Unknown top-level fields: kept, but reported ──
  for (const key of Object.keys(input)) {
    if (!KNOWN_TOP_LEVEL_KEYS.has(key)) {
      issues.warn(
        "UNKNOWN_FIELD",
        `Unknown top-level field "${key}" was preserved but is not understood by this version.`,
        key
      );
    }
  }

  for (const problem of findNonJsonValues(input)) {
    if (problem.reason === "UNDEFINED_PROPERTY") {
      issues.warn("UNDEFINED_PROPERTY", `Property is undefined and will be omitted when serialised.`, problem.path);
    } else {
      issues.error(
        "NON_JSON_VALUE",
        `Value cannot be stored losslessly as JSON (${problem.reason}).`,
        problem.path,
        { reason: problem.reason }
      );
    }
  }

  if (!isStableId(input.id)) {
    issues.error("INVALID_ID", `Project id ${JSON.stringify(input.id)} is not a valid stable id.`, "id");
  }

  validateMeta(input.meta, issues);

  const electrical = input.electrical;
  if (!isRecord(electrical)) {
    issues.error("STRUCTURE_INVALID", "`electrical` must be an object.", "electrical");
    return issues.result();
  }
  if (
    !Array.isArray(electrical.components) ||
    !Array.isArray(electrical.nets) ||
    !Array.isArray(electrical.wires)
  ) {
    issues.error(
      "STRUCTURE_INVALID",
      "`electrical.components`, `electrical.nets` and `electrical.wires` must all be arrays.",
      "electrical"
    );
    return issues.result();
  }

  const pinsByComponent = validateComponents(electrical.components, issues);
  const netIds = validateNets(electrical.nets, issues);
  validateWires(electrical.wires, pinsByComponent, netIds, issues);

  validateLayout(input.layout, pinsByComponent, electrical.wires, issues);
  validateOptionalSections(input, issues);

  return issues.result();
}

function validateMeta(meta: unknown, issues: IssueCollector): void {
  if (!isRecord(meta)) {
    issues.error("STRUCTURE_INVALID", "`meta` must be an object.", "meta");
    return;
  }
  if (typeof meta.title !== "string") {
    issues.error("STRUCTURE_INVALID", "`meta.title` must be a string.", "meta.title");
  }
  if (typeof meta.createdAt !== "string" || typeof meta.updatedAt !== "string") {
    issues.error(
      "STRUCTURE_INVALID",
      "`meta.createdAt` and `meta.updatedAt` must be strings.",
      "meta"
    );
  }
  if (meta.verificationStatus !== undefined && !(typeof meta.verificationStatus === "string" && KNOWN_VERIFICATION.has(meta.verificationStatus))) {
    issues.error("INVALID_ENUM", `meta.verificationStatus ${JSON.stringify(meta.verificationStatus)} is not a known status.`, "meta.verificationStatus");
  }
  const origin = meta.origin;
  if (!isRecord(origin) || typeof origin.kind !== "string" || !KNOWN_ORIGIN_KINDS.has(origin.kind)) {
    issues.error(
      "STRUCTURE_INVALID",
      "`meta.origin.kind` must be one of the known origin kinds.",
      "meta.origin"
    );
  }
}

/** Returns Map<componentId, Set<pinId>> for components that were structurally valid. */
function validateComponents(
  components: unknown[],
  issues: IssueCollector
): Map<string, Set<string>> {
  const pinsByComponent = new Map<string, Set<string>>();
  const seen = new Set<string>();

  components.forEach((raw, index) => {
    const path = `electrical.components[${index}]`;
    if (!isRecord(raw)) {
      issues.error("STRUCTURE_INVALID", "Component must be an object.", path);
      return;
    }
    const id = raw.id;
    if (!isStableId(id)) {
      issues.error("INVALID_ID", `Component id ${JSON.stringify(id)} is not a valid stable id.`, `${path}.id`);
      return;
    }
    if (seen.has(id)) {
      issues.error("DUPLICATE_COMPONENT_ID", `Duplicate component id "${id}".`, `${path}.id`, {
        componentId: id,
      });
      return;
    }
    seen.add(id);

    if (typeof raw.designator !== "string" || typeof raw.name !== "string") {
      issues.error(
        "STRUCTURE_INVALID",
        `Component "${id}" must have string designator and name.`,
        path
      );
    } else if (raw.designator.trim().length === 0) {
      issues.error("INVALID_DESIGNATOR", `Component "${id}" has an empty designator.`, `${path}.designator`);
    }
    if (typeof raw.origin !== "string" || !KNOWN_COMPONENT_ORIGINS.has(raw.origin)) {
      issues.error("INVALID_ENUM", `Component "${id}" origin ${JSON.stringify(raw.origin)} is not one of canonical|legacy|user.`, `${path}.origin`);
    }
    if (typeof raw.verificationStatus !== "string" || !KNOWN_VERIFICATION.has(raw.verificationStatus)) {
      issues.error("INVALID_ENUM", `Component "${id}" verificationStatus ${JSON.stringify(raw.verificationStatus)} is not a known status.`, `${path}.verificationStatus`);
    }
    if (!Array.isArray(raw.pins)) {
      issues.error("STRUCTURE_INVALID", `Component "${id}" must have a pins array.`, `${path}.pins`);
      pinsByComponent.set(id, new Set());
      return;
    }

    const pinIds = new Set<string>();
    raw.pins.forEach((pin: unknown, pinIndex: number) => {
      const pinPath = `${path}.pins[${pinIndex}]`;
      if (!isRecord(pin)) {
        issues.error("STRUCTURE_INVALID", "Pin must be an object.", pinPath);
        return;
      }
      if (!isStableId(pin.id)) {
        issues.error(
          "INVALID_ID",
          `Pin id ${JSON.stringify(pin.id)} on component "${id}" is not a valid stable id.`,
          `${pinPath}.id`
        );
        return;
      }
      if (pinIds.has(pin.id)) {
        issues.error(
          "DUPLICATE_PIN_ID",
          `Duplicate pin id "${pin.id}" on component "${id}".`,
          `${pinPath}.id`,
          { componentId: id, pinId: pin.id }
        );
        return;
      }
      pinIds.add(pin.id);
      if (typeof pin.label !== "string") {
        issues.error("STRUCTURE_INVALID", `Pin "${pin.id}" on "${id}" needs a string label.`, pinPath);
      }
      if (pin.origin !== undefined && !(typeof pin.origin === "string" && KNOWN_PIN_ORIGINS.has(pin.origin))) {
        issues.error("INVALID_ENUM", `Pin "${pin.id}" on "${id}" has unknown origin ${JSON.stringify(pin.origin)}.`, `${pinPath}.origin`);
      }
      if (pin.aliases !== undefined && !(Array.isArray(pin.aliases) && pin.aliases.every((a: unknown) => typeof a === "string"))) {
        issues.error("STRUCTURE_INVALID", `Pin "${pin.id}" on "${id}" aliases must be an array of strings.`, `${pinPath}.aliases`);
      }
      if (pin.extras !== undefined && !isRecord(pin.extras)) {
        issues.error("STRUCTURE_INVALID", `Pin "${pin.id}" on "${id}" extras must be an object.`, `${pinPath}.extras`);
      }
      if (typeof pin.electricalType !== "string" || !KNOWN_ELECTRICAL_TYPES.has(pin.electricalType)) {
        issues.error(
          "INVALID_PIN_TYPE",
          `Pin "${pin.id}" on "${id}" has unknown electricalType ${JSON.stringify(pin.electricalType)}.`,
          `${pinPath}.electricalType`
        );
      }
    });
    pinsByComponent.set(id, pinIds);
  });

  return pinsByComponent;
}

function validateNets(nets: unknown[], issues: IssueCollector): Set<string> {
  const ids = new Set<string>();
  nets.forEach((raw, index) => {
    const path = `electrical.nets[${index}]`;
    if (!isRecord(raw)) {
      issues.error("STRUCTURE_INVALID", "Net must be an object.", path);
      return;
    }
    if (!isStableId(raw.id)) {
      issues.error("INVALID_ID", `Net id ${JSON.stringify(raw.id)} is not a valid stable id.`, `${path}.id`);
      return;
    }
    if (ids.has(raw.id)) {
      issues.error("DUPLICATE_NET_ID", `Duplicate net id "${raw.id}".`, `${path}.id`, { netId: raw.id });
      return;
    }
    ids.add(raw.id);
    if (typeof raw.name !== "string") {
      issues.error("STRUCTURE_INVALID", `Net "${raw.id}" needs a string name.`, path);
    }
    if ("connectedPins" in raw) {
      issues.error(
        "NET_STORES_CONNECTIVITY",
        `Net "${raw.id}" must not store pins. Connectivity is derived from wires (rule R2).`,
        `${path}.connectedPins`
      );
    }
  });
  return ids;
}

function readEndpoint(
  value: unknown,
  side: "from" | "to",
  wireId: string,
  path: string,
  pinsByComponent: Map<string, Set<string>>,
  issues: IssueCollector
): PinRef | null {
  if (!isRecord(value) || typeof value.componentId !== "string" || typeof value.pinId !== "string") {
    issues.error(
      "MISSING_ENDPOINT",
      `Wire "${wireId}" is missing its "${side}" endpoint (needs componentId and pinId).`,
      `${path}.${side}`,
      { wireId, side }
    );
    return null;
  }
  const ref: PinRef = { componentId: value.componentId, pinId: value.pinId };
  const pins = pinsByComponent.get(ref.componentId);
  if (!pins) {
    issues.error(
      "MISSING_ENDPOINT",
      `Wire "${wireId}" ${side} endpoint references missing component "${ref.componentId}".`,
      `${path}.${side}.componentId`,
      { wireId, side, componentId: ref.componentId }
    );
    return null;
  }
  if (!pins.has(ref.pinId)) {
    issues.error(
      "INVALID_PIN_REF",
      `Wire "${wireId}" ${side} endpoint references pin "${ref.pinId}" which does not exist on component "${ref.componentId}".`,
      `${path}.${side}.pinId`,
      { wireId, side, componentId: ref.componentId, pinId: ref.pinId }
    );
    return null;
  }
  return ref;
}

function validateWires(
  wires: unknown[],
  pinsByComponent: Map<string, Set<string>>,
  netIds: Set<string>,
  issues: IssueCollector
): void {
  const seenIds = new Set<string>();
  const seenConnections = new Map<string, string>();
  const resolved: Array<{ id: string; from: PinRef; to: PinRef; netId?: string }> = [];

  wires.forEach((raw, index) => {
    const path = `electrical.wires[${index}]`;
    if (!isRecord(raw)) {
      issues.error("STRUCTURE_INVALID", "Wire must be an object.", path);
      return;
    }
    if (!isStableId(raw.id)) {
      issues.error("INVALID_ID", `Wire id ${JSON.stringify(raw.id)} is not a valid stable id.`, `${path}.id`);
      return;
    }
    const wireId = raw.id;
    let duplicateId = false;
    if (seenIds.has(wireId)) {
      duplicateId = true;
      issues.error("DUPLICATE_WIRE_ID", `Duplicate wire id "${wireId}".`, `${path}.id`, { wireId });
    }
    seenIds.add(wireId);

    const from = readEndpoint(raw.from, "from", wireId, path, pinsByComponent, issues);
    const to = readEndpoint(raw.to, "to", wireId, path, pinsByComponent, issues);

    if (typeof raw.origin !== "string" || !KNOWN_WIRE_ORIGINS.has(raw.origin)) {
      issues.error("INVALID_ENUM", `Wire "${wireId}" origin ${JSON.stringify(raw.origin)} is not one of canonical|user|legacy.`, `${path}.origin`);
    }
    if (raw.verificationStatus !== undefined && !(typeof raw.verificationStatus === "string" && KNOWN_VERIFICATION.has(raw.verificationStatus))) {
      issues.error("INVALID_ENUM", `Wire "${wireId}" verificationStatus ${JSON.stringify(raw.verificationStatus)} is not a known status.`, `${path}.verificationStatus`);
    }

    let netId: string | undefined;
    if (raw.netId !== undefined) {
      if (typeof raw.netId !== "string" || !netIds.has(raw.netId)) {
        issues.error(
          "UNKNOWN_NET_REF",
          `Wire "${wireId}" references unknown net ${JSON.stringify(raw.netId)}.`,
          `${path}.netId`,
          { wireId, netId: raw.netId }
        );
      } else {
        netId = raw.netId;
      }
    }

    if (!from || !to || duplicateId) return;

    if (from.componentId === to.componentId && from.pinId === to.pinId) {
      issues.error(
        "SELF_CONNECTION",
        `Wire "${wireId}" connects pin "${from.componentId}.${from.pinId}" to itself.`,
        path,
        { wireId }
      );
      return;
    }

    const key = connectionKey(from, to);
    const previous = seenConnections.get(key);
    if (previous !== undefined) {
      issues.error(
        "DUPLICATE_WIRE_CONNECTION",
        `Wire "${wireId}" duplicates wire "${previous}" (same pair of endpoints).`,
        path,
        { wireId, duplicateOf: previous }
      );
      return;
    }
    seenConnections.set(key, wireId);
    resolved.push({ id: wireId, from, to, netId });
  });

  // Rule R4: annotations are advisory; the wire graph wins. Report disagreements.
  const groups = new UnionFind();
  for (const w of resolved) groups.union(pinKey(w.from), pinKey(w.to));
  const netsPerGroup = new Map<string, Set<string>>();
  const groupsPerNet = new Map<string, Set<string>>();
  for (const w of resolved) {
    if (w.netId === undefined) continue;
    const root = groups.find(pinKey(w.from));
    const a = netsPerGroup.get(root) ?? new Set<string>();
    a.add(w.netId);
    netsPerGroup.set(root, a);
    const b = groupsPerNet.get(w.netId) ?? new Set<string>();
    b.add(root);
    groupsPerNet.set(w.netId, b);
  }
  for (const [, nets] of Array.from(netsPerGroup)) {
    if (nets.size > 1) {
      issues.warn(
        "NET_ANNOTATION_CONFLICT",
        `Wires are connected together but annotated with different nets (${Array.from(nets).join(", ")}). The wire graph is authoritative.`,
        "electrical.wires",
        { netIds: Array.from(nets) }
      );
    }
  }
  for (const [netId, roots] of Array.from(groupsPerNet)) {
    if (roots.size > 1) {
      issues.warn(
        "NET_ANNOTATION_SPLIT",
        `Net "${netId}" is annotated on wires that are not connected to each other. The wire graph is authoritative.`,
        "electrical.wires",
        { netId, groups: roots.size }
      );
    }
  }
}

function validateLayout(
  layout: unknown,
  pinsByComponent: Map<string, Set<string>>,
  rawWires: unknown[],
  issues: IssueCollector
): void {
  if (layout === undefined) {
    issues.error("STRUCTURE_INVALID", "`layout` must be present (it may be an empty object).", "layout");
    return;
  }
  if (!isRecord(layout)) {
    issues.error("STRUCTURE_INVALID", "`layout` must be an object.", "layout");
    return;
  }
  const wireIds = new Set<string>();
  for (const w of rawWires) {
    if (isRecord(w) && typeof w.id === "string") wireIds.add(w.id);
  }

  const forbiddenWireFields = [
    "from",
    "to",
    "fromComponentId",
    "toComponentId",
    "fromPinId",
    "toPinId",
    "netId",
    "connectedPins",
  ];

  const checkWireLayoutEntry = (entry: unknown, wireId: string, base: string): void => {
    if (!wireIds.has(wireId)) {
      issues.warn(
        "DANGLING_LAYOUT_WIRE",
        `Layout entry "${wireId}" has no matching wire. It was preserved.`,
        `${base}.${wireId}`
      );
    }
    if (!isRecord(entry)) {
      issues.error("STRUCTURE_INVALID", `Wire layout "${wireId}" must be an object.`, `${base}.${wireId}`);
      return;
    }
    for (const field of forbiddenWireFields) {
      if (field in entry) {
        issues.error(
          "LAYOUT_CARRIES_CONNECTIVITY",
          `Wire layout "${wireId}" contains "${field}". Visual layout must never carry connectivity.`,
          `${base}.${wireId}.${field}`
        );
      }
    }
  };

  const checkKey = (key: string, path: string): void => {
    if (UNSAFE_KEYS.has(key)) {
      issues.error("LAYOUT_UNSAFE_KEY", `Layout key "${key}" is reserved and not allowed.`, path);
    }
  };

  const checkAnchors = (compId: string, entry: unknown, dimension: "2d" | "3d", path: string): void => {
    if (!isRecord(entry) || entry.pinAnchors === undefined) return;
    const anchors = entry.pinAnchors;
    if (!isRecord(anchors)) {
      issues.error("LAYOUT_INVALID_VALUE", `pinAnchors for "${compId}" must be an object.`, `${path}.pinAnchors`);
      return;
    }
    const pins = pinsByComponent.get(compId);
    for (const [pinId, value] of Object.entries(anchors)) {
      checkKey(pinId, `${path}.pinAnchors`);
      if (!pins || !pins.has(pinId)) {
        issues.error(
          "LAYOUT_DANGLING_PIN_ANCHOR",
          `Pin anchor "${pinId}" on "${compId}" does not match any pin of that component.`,
          `${path}.pinAnchors.${pinId}`,
          { componentId: compId, pinId }
        );
      }
      const finite = dimension === "3d" ? isVec3(value) : isRecord(value) && isFiniteNumber(value.x) && isFiniteNumber(value.y);
      if (!finite) {
        issues.error("LAYOUT_INVALID_VALUE", `Pin anchor "${pinId}" on "${compId}" has non-finite values.`, `${path}.pinAnchors.${pinId}`);
      }
    }
  };

  const s2d = layout.schematic2d;
  if (s2d !== undefined) {
    if (!isRecord(s2d) || !isRecord(s2d.components) || !isRecord(s2d.wires)) {
      issues.error(
        "STRUCTURE_INVALID",
        "`layout.schematic2d` needs `components` and `wires` objects.",
        "layout.schematic2d"
      );
    } else {
      for (const [id, entry] of Object.entries(s2d.components)) {
        const path = `layout.schematic2d.components.${id}`;
        checkKey(id, path);
        checkAnchors(id, entry, "2d", path);
        if (!pinsByComponent.has(id)) {
          issues.warn("DANGLING_LAYOUT_COMPONENT", `2D layout entry "${id}" has no matching component. It was preserved.`, path);
        }
        if (
          !isRecord(entry) ||
          !isFiniteNumber(entry.x) ||
          !isFiniteNumber(entry.y) ||
          !isFiniteNumber(entry.width) ||
          !isFiniteNumber(entry.height)
        ) {
          issues.error(
            "LAYOUT_INVALID_VALUE",
            `2D layout for "${id}" needs finite x, y, width and height.`,
            path
          );
        }
      }
      for (const [id, entry] of Object.entries(s2d.wires)) {
        checkKey(id, "layout.schematic2d.wires");
        checkWireLayoutEntry(entry, id, "layout.schematic2d.wires");
      }
      const viewport = s2d.viewport;
      if (viewport !== undefined) {
        if (
          !isRecord(viewport) ||
          !isRecord(viewport.pan) ||
          !isFiniteNumber(viewport.pan.x) ||
          !isFiniteNumber(viewport.pan.y) ||
          !isFiniteNumber(viewport.zoom)
        ) {
          issues.error("LAYOUT_INVALID_VALUE", "2D viewport needs finite pan.x, pan.y and zoom.", "layout.schematic2d.viewport");
        }
      }
    }
  }

  const w3d = layout.workshop3d;
  if (w3d !== undefined) {
    if (!isRecord(w3d) || !isRecord(w3d.components) || !isRecord(w3d.wires)) {
      issues.error(
        "STRUCTURE_INVALID",
        "`layout.workshop3d` needs `components` and `wires` objects.",
        "layout.workshop3d"
      );
    } else {
      for (const [id, entry] of Object.entries(w3d.components)) {
        const path = `layout.workshop3d.components.${id}`;
        checkKey(id, path);
        checkAnchors(id, entry, "3d", path);
        if (!pinsByComponent.has(id)) {
          issues.warn("DANGLING_LAYOUT_COMPONENT", `3D layout entry "${id}" has no matching component. It was preserved.`, path);
        }
        if (
          !isRecord(entry) ||
          typeof entry.partType !== "string" ||
          !isVec3(entry.position) ||
          !isVec3(entry.rotation) ||
          !isVec3(entry.scale)
        ) {
          issues.error(
            "LAYOUT_INVALID_VALUE",
            `3D layout for "${id}" needs a partType and finite position, rotation and scale triples.`,
            path
          );
        }
      }
      for (const [id, entry] of Object.entries(w3d.wires)) {
        checkKey(id, "layout.workshop3d.wires");
        checkWireLayoutEntry(entry, id, "layout.workshop3d.wires");
        if (isRecord(entry)) {
          for (const key of ["fromPos", "toPos"] as const) {
            if (entry[key] !== undefined && !isVec3(entry[key])) {
              issues.error(
                "LAYOUT_INVALID_VALUE",
                `3D wire layout "${id}" ${key} must be a finite triple.`,
                `layout.workshop3d.wires.${id}.${key}`
              );
            }
          }
        }
      }
    }
  }
}

function validateOptionalSections(doc: Record<string, unknown>, issues: IssueCollector): void {
  const firmware = doc.firmware;
  if (firmware !== undefined) {
    if (!isRecord(firmware) || typeof firmware.language !== "string" || typeof firmware.filename !== "string") {
      issues.error("STRUCTURE_INVALID", "`firmware` needs string language and filename.", "firmware");
    }
  }
  const simulation = doc.simulation;
  if (simulation !== undefined && (!isRecord(simulation) || !isRecord(simulation.parameters))) {
    issues.error("STRUCTURE_INVALID", "`simulation` needs a `parameters` object.", "simulation");
  }
  for (const key of ["pcb", "enclosure"] as const) {
    const section = doc[key];
    if (section !== undefined && (!isRecord(section) || !isRecord(section.metadata))) {
      issues.error("STRUCTURE_INVALID", `\`${key}\` needs a \`metadata\` object.`, key);
    }
  }
  if (doc.extensions !== undefined && !isRecord(doc.extensions)) {
    issues.error("STRUCTURE_INVALID", "`extensions` must be an object.", "extensions");
  }
}

// ─────────────────────────────────────────────────────────────
// 7. DERIVED CONNECTIVITY (rule R2)
// ─────────────────────────────────────────────────────────────

class UnionFind {
  private readonly parent = new Map<string, string>();

  find(x: string): string {
    let root = this.parent.get(x);
    if (root === undefined) {
      this.parent.set(x, x);
      return x;
    }
    while (root !== this.parent.get(root)) {
      const next = this.parent.get(root) as string;
      this.parent.set(root, this.parent.get(next) as string);
      root = next;
    }
    this.parent.set(x, root);
    return root;
  }

  union(a: string, b: string): void {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent.set(ra, rb);
  }
}

export interface DerivedConnectivityGroup {
  /** Pins joined together by wires, in first-seen order. */
  pins: PinRef[];
  wireIds: string[];
  /** Distinct `netId` annotations found on the group's wires (advisory). */
  annotatedNetIds: string[];
}

/**
 * Derives electrical connectivity from wires alone. Layout is never consulted.
 * Assumes the document is valid; wires with malformed endpoints are skipped.
 */
export function deriveConnectivity(doc: BuildBenchProjectDocument): DerivedConnectivityGroup[] {
  const uf = new UnionFind();
  const pinOrder: PinRef[] = [];
  const seen = new Set<string>();

  const remember = (ref: PinRef): void => {
    const k = pinKey(ref);
    if (!seen.has(k)) {
      seen.add(k);
      pinOrder.push({ componentId: ref.componentId, pinId: ref.pinId });
    }
  };

  const usable = doc.electrical.wires.filter(
    (w) => isRecord(w.from) && isRecord(w.to) && typeof w.from.componentId === "string" && typeof w.to.componentId === "string"
  );
  for (const w of usable) {
    remember(w.from);
    remember(w.to);
    uf.union(pinKey(w.from), pinKey(w.to));
  }

  const groups = new Map<string, DerivedConnectivityGroup>();
  for (const ref of pinOrder) {
    const root = uf.find(pinKey(ref));
    const g = groups.get(root) ?? { pins: [], wireIds: [], annotatedNetIds: [] };
    g.pins.push(ref);
    groups.set(root, g);
  }
  for (const w of usable) {
    const g = groups.get(uf.find(pinKey(w.from)));
    if (!g) continue;
    g.wireIds.push(w.id);
    if (w.netId !== undefined && !g.annotatedNetIds.includes(w.netId)) g.annotatedNetIds.push(w.netId);
  }
  return Array.from(groups.values());
}

// ─────────────────────────────────────────────────────────────
// 8. SERIALIZATION / DESERIALIZATION
// ─────────────────────────────────────────────────────────────

/** Upgrade steps keyed by the version they upgrade FROM. Empty while only v1 exists. */
const VERSION_UPGRADES: Record<number, (doc: Record<string, unknown>) => Record<string, unknown>> = {};

/**
 * Serialises a document. Refuses to serialise an invalid document so that bad
 * data can never be written as if it were a good project.
 */
export function serializeProjectDocument(
  doc: BuildBenchProjectDocument,
  options: { pretty?: boolean } = {}
): string {
  const result = validateProjectDocument(doc);
  if (!result.valid) {
    throw new ProjectDocumentError(
      "INVALID_DOCUMENT",
      `Refusing to serialise an invalid project document (${result.errors.length} error(s)).`,
      result.errors
    );
  }
  return JSON.stringify(doc, null, options.pretty ? 2 : undefined);
}

export type DeserializeFailureKind =
  | "PARSE_ERROR"
  | "NOT_A_PROJECT_DOCUMENT"
  | "UNSUPPORTED_FUTURE_VERSION"
  | "UNSUPPORTED_OLD_VERSION"
  | "UPGRADE_FAILED"
  | "INVALID_DOCUMENT";

export type DeserializeResult =
  | {
      ok: true;
      document: BuildBenchProjectDocument;
      warnings: DocumentIssue[];
      /** Set when the document was upgraded from an older schemaVersion in memory. */
      upgradedFromVersion?: number;
    }
  | { ok: false; kind: DeserializeFailureKind; errors: DocumentIssue[]; warnings: DocumentIssue[] };

function failure(
  kind: DeserializeFailureKind,
  errors: DocumentIssue[],
  warnings: DocumentIssue[] = []
): DeserializeResult {
  return { ok: false, kind, errors, warnings };
}

/**
 * Parses and validates stored text. Never throws and never returns a document
 * that failed validation. The input string is never modified.
 */
export function deserializeProjectDocument(text: string): DeserializeResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    return failure("PARSE_ERROR", [
      {
        code: "PARSE_ERROR",
        severity: "error",
        message: `Stored text is not valid JSON: ${e instanceof Error ? e.message : String(e)}`,
      },
    ]);
  }
  return loadProjectDocument(parsed);
}

/** Same as `deserializeProjectDocument` but starts from an already parsed value. */
export function loadProjectDocument(parsed: unknown): DeserializeResult {
  if (!isRecord(parsed)) {
    return failure("NOT_A_PROJECT_DOCUMENT", [
      { code: "DOC_NOT_OBJECT", severity: "error", message: "Project document must be a JSON object." },
    ]);
  }
  if (parsed.schema !== PROJECT_DOCUMENT_SCHEMA) {
    return failure("NOT_A_PROJECT_DOCUMENT", [
      {
        code: "SCHEMA_MISMATCH",
        severity: "error",
        message: `Not a ${PROJECT_DOCUMENT_SCHEMA} document. It may be a legacy save that needs migration.`,
        path: "schema",
      },
    ]);
  }

  let working: Record<string, unknown> = parsed;
  let upgradedFrom: number | undefined;
  const version = working.schemaVersion;

  if (typeof version === "number" && Number.isInteger(version)) {
    if (version > PROJECT_DOCUMENT_SCHEMA_VERSION) {
      return failure("UNSUPPORTED_FUTURE_VERSION", [
        {
          code: "UNSUPPORTED_FUTURE_VERSION",
          severity: "error",
          message: `Document schemaVersion ${version} is newer than the supported version ${PROJECT_DOCUMENT_SCHEMA_VERSION}. It was not loaded or modified.`,
          path: "schemaVersion",
          context: { found: version, supported: PROJECT_DOCUMENT_SCHEMA_VERSION },
        },
      ]);
    }
    if (version < 1) {
      return failure("UNSUPPORTED_OLD_VERSION", [
        {
          code: "UNSUPPORTED_OLD_VERSION",
          severity: "error",
          message: `Document schemaVersion ${version} is not supported.`,
          path: "schemaVersion",
        },
      ]);
    }
    let current = version;
    while (current < PROJECT_DOCUMENT_SCHEMA_VERSION) {
      const step = VERSION_UPGRADES[current];
      if (!step) {
        return failure("UPGRADE_FAILED", [
          {
            code: "UPGRADE_FAILED",
            severity: "error",
            message: `No upgrade path from schemaVersion ${current} to ${current + 1}.`,
            path: "schemaVersion",
          },
        ]);
      }
      try {
        working = step(cloneJson(working));
      } catch (e) {
        return failure("UPGRADE_FAILED", [
          {
            code: "UPGRADE_FAILED",
            severity: "error",
            message: `Upgrade from schemaVersion ${current} failed: ${e instanceof Error ? e.message : String(e)}`,
            path: "schemaVersion",
          },
        ]);
      }
      current += 1;
      working.schemaVersion = current;
      upgradedFrom = upgradedFrom ?? version;
    }
  }

  const result = validateProjectDocument(working);
  if (!result.valid) {
    const kind: DeserializeFailureKind = result.errors.some((e) => e.code === "UNSUPPORTED_FUTURE_VERSION")
      ? "UNSUPPORTED_FUTURE_VERSION"
      : "INVALID_DOCUMENT";
    return failure(kind, result.errors, result.warnings);
  }
  return {
    ok: true,
    document: working as unknown as BuildBenchProjectDocument,
    warnings: result.warnings,
    ...(upgradedFrom !== undefined ? { upgradedFromVersion: upgradedFrom } : {}),
  };
}
