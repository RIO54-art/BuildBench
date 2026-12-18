/**
 * BUILDBENCH PROJECT DOCUMENT — LEGACY MIGRATION
 * Stage 4A.1
 *
 * Converts the existing editor saves into `BuildBenchProjectDocument`s without
 * touching the originals. This module only READS existing code (canonical
 * definitions, adapters' pure functions). Nothing in the editors imports it.
 *
 * Supported sources
 *   bb_3d_circuit_<projectId>   Workshop 3D per-project save
 *   bb_saved_3d_workshop        Workshop 3D default workspace save
 *   bb_circuit_studio_<id>      Circuit Studio per-project save
 *   bb_saved_circuit_studio     Circuit Studio default workspace save
 *   canonical definitions       via `createCanonicalProjectDocument`
 *
 * Strategy
 *   - One document per legacy source key. A 2D save and a 3D save of the same
 *     project can disagree electrically; merging them needs the
 *     synchronisation design that is out of scope for this stage, so they stay
 *     separate documents that point at the same canonicalId.
 *   - The saved data is the user's truth. Canonical wires/components the user
 *     deleted are NOT re-added; user-created wires/components are kept.
 *   - For canonical projects, pin definitions come from the canonical circuit
 *     and legacy pin ids are mapped onto canonical pin ids (3D alias ids such
 *     as `gnd1` -> `gnd`). The legacy id is kept in `pin.aliases` and in
 *     `wire.extras.legacyPinIds`. Legacy pins with no canonical counterpart are
 *     added as `origin: "legacy-*"` pins so no user wire loses an endpoint.
 *   - Unknown legacy fields are kept in `extras` / `extensions.legacy`.
 *   - Originals are never modified or deleted by this module.
 *   - New documents are written under their own keys, read back and verified;
 *     on any failure the destination is restored to its previous state, or the
 *     failure to restore is reported explicitly.
 *   - Nothing the user created is silently discarded. Edited component fields
 *     and renamed pin labels win over canonical defaults (the canonical value
 *     is kept in `extras`), unknown legacy fields are kept in `extras`, and
 *     anything that cannot be migrated safely (duplicate pin ids, unsafe ids,
 *     dangling endpoints...) fails that key with an explicit error.
 *   - Every key has an independent outcome: a failure, or a throwing storage
 *     read, on one key never hides or aborts the others.
 *   - Destination keys can never collide: project documents live under
 *     `...__project__<id>`, default workspaces under `...__workspace`.
 *   - Each migrated document records a fingerprint of the exact legacy text it
 *     came from, so a later run can report that the legacy source changed.
 */

import { getAdapted2DProject } from "./adapters/circuit2dAdapter";
import { getAdapted3DProject, resolvePinId } from "./adapters/circuit3dAdapter";
import { ALL_CANONICAL_CIRCUITS } from "./projectCircuits";
import {
  PROJECT_DOCUMENT_SCHEMA,
  PROJECT_DOCUMENT_SCHEMA_VERSION,
  cloneJson,
  connectionKey,
  fingerprintText,
  createProjectDocumentFromCanonical,
  deserializeProjectDocument,
  isStableId,
  serializeProjectDocument,
  setOwn,
  validateProjectDocument,
} from "./projectDocument";
import type {
  BuildBenchProjectDocument,
  DocComponent,
  DocPin,
  DocPinElectricalType,
  DocWire,
  DocumentIssue,
  DocumentOriginKind,
  PinRef,
  Schematic2DComponentLayout,
  Schematic2DLayout,
  Schematic2DWireLayout,
  Vec3,
  Workshop3DComponentLayout,
  Workshop3DLayout,
  Workshop3DWireLayout,
} from "./projectDocument";

// ─────────────────────────────────────────────────────────────
// 1. KEYS
// ─────────────────────────────────────────────────────────────

export type LegacySourceKind = "3d-project" | "3d-default" | "2d-project" | "2d-default";

export interface LegacyKeyInfo {
  kind: LegacySourceKind;
  sourceKey: string;
  /** Present for per-project saves. */
  projectId?: string;
  /** Where the migrated document is stored. Never equals a legacy key. */
  destinationKey: string;
}

export const PROJECT_DOCUMENT_KEY_PREFIX = "bb_project_doc__";

const KEY_3D_PROJECT_PREFIX = "bb_3d_circuit_";
const KEY_3D_DEFAULT = "bb_saved_3d_workshop";
const KEY_2D_PROJECT_PREFIX = "bb_circuit_studio_";
const KEY_2D_DEFAULT = "bb_saved_circuit_studio";

export function classifyLegacyKey(key: string): LegacyKeyInfo | null {
  if (key === KEY_3D_DEFAULT) {
    return { kind: "3d-default", sourceKey: key, destinationKey: `${PROJECT_DOCUMENT_KEY_PREFIX}3d__workspace` };
  }
  if (key === KEY_2D_DEFAULT) {
    return { kind: "2d-default", sourceKey: key, destinationKey: `${PROJECT_DOCUMENT_KEY_PREFIX}2d__workspace` };
  }
  if (key.startsWith(KEY_3D_PROJECT_PREFIX) && key.length > KEY_3D_PROJECT_PREFIX.length) {
    const projectId = key.slice(KEY_3D_PROJECT_PREFIX.length);
    return {
      kind: "3d-project",
      sourceKey: key,
      projectId,
      destinationKey: `${PROJECT_DOCUMENT_KEY_PREFIX}3d__project__${projectId}`,
    };
  }
  if (key.startsWith(KEY_2D_PROJECT_PREFIX) && key.length > KEY_2D_PROJECT_PREFIX.length) {
    const projectId = key.slice(KEY_2D_PROJECT_PREFIX.length);
    return {
      kind: "2d-project",
      sourceKey: key,
      projectId,
      destinationKey: `${PROJECT_DOCUMENT_KEY_PREFIX}2d__project__${projectId}`,
    };
  }
  return null;
}

// ─────────────────────────────────────────────────────────────
// 2. RESULT TYPES
// ─────────────────────────────────────────────────────────────

export interface MigrationResult {
  ok: boolean;
  /** Present only when `ok` is true and the document passed validation. */
  document?: BuildBenchProjectDocument;
  errors: DocumentIssue[];
  warnings: DocumentIssue[];
  sourceKey: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isVec3(value: unknown): value is Vec3 {
  return Array.isArray(value) && value.length === 3 && value.every(isFiniteNumber);
}

function pickUnknown(source: Record<string, unknown>, known: ReadonlySet<string>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(source)) {
    // `undefined` cannot be stored in JSON, so there is nothing to preserve.
    // setOwn keeps keys such as "__proto__" as ordinary own data.
    if (!known.has(k) && v !== undefined) setOwn(out, k, cloneJson(v));
  }
  return out;
}

// ─────────────────────────────────────────────────────────────
// 3. NORMALISED LEGACY SHAPES (shared by the 2D and 3D readers)
// ─────────────────────────────────────────────────────────────

interface NormPin {
  id: string;
  name: string;
  type?: string;
  voltage?: string;
  anchor2d?: { x: number; y: number };
  anchor3d?: Vec3;
  /** Legacy pin fields this migration has no dedicated home for. */
  extras: Record<string, unknown>;
}

interface NormComponent {
  id: string;
  name: string;
  designator?: string;
  category?: string;
  hardwareModel?: string;
  catalogueId?: string;
  partType?: string;
  pins: NormPin[];
  extras: Record<string, unknown>;
  layout2d?: Omit<Schematic2DComponentLayout, "pinAnchors">;
  layout3d?: Omit<Workshop3DComponentLayout, "pinAnchors">;
}

interface NormWire {
  id: string;
  from: PinRef;
  to: PinRef;
  isUser: boolean;
  extras: Record<string, unknown>;
  layout2d?: Schematic2DWireLayout;
  layout3d?: Workshop3DWireLayout;
}

interface NormSource {
  components: NormComponent[];
  wires: NormWire[];
  viewport2d?: { pan: { x: number; y: number }; zoom: number };
  title?: string;
  updatedAt?: string;
  payloadId?: string;
  unmappedPayloadFields: Record<string, unknown>;
  dimension: "2d" | "3d";
}

function mapLegacyPinType(type: string | undefined): DocPinElectricalType {
  // Legacy editors never recorded source vs sink, input vs output. Only
  // "ground" is unambiguous; everything else is honestly "unspecified" and the
  // original type string is kept in `pin.legacy.type`.
  return type === "ground" ? "ground" : "unspecified";
}

function err(code: string, message: string, sourceKey: string, path?: string): DocumentIssue {
  return { code, severity: "error", message, path, context: { sourceKey } };
}

function warn(code: string, message: string, sourceKey: string, path?: string): DocumentIssue {
  return { code, severity: "warning", message, path, context: { sourceKey } };
}

// ── 3D payload reader ──

const KNOWN_3D_PAYLOAD = new Set(["id", "name", "updatedAt", "objects", "wires"]);
const KNOWN_3D_OBJECT = new Set([
  "id", "name", "type", "position", "rotation", "scale", "designator", "hardwareModel", "pins", "genericBreakout",
]);
const KNOWN_3D_WIRE = new Set([
  "id", "color", "fromComponentId", "fromPinId", "toComponentId", "toPinId",
  "fromName", "toName", "fromPos", "toPos", "sagHeight", "isUserCreated",
]);

const KNOWN_3D_PIN = new Set(["id", "name", "type", "voltage", "relPos"]);
const KNOWN_2D_PIN = new Set(["id", "name", "type", "voltage", "x", "y"]);

/**
 * Appends the pins in `raw` to `into`. A repeated id is never merged silently:
 *  - repeated inside the same array  -> explicit error;
 *  - repeated from a second list (generic-breakout headers) with IDENTICAL
 *    content -> the same pin described twice, kept once;
 *  - repeated with DIFFERENT content -> explicit error.
 */
function readPinList(
  raw: unknown,
  into: NormPin[],
  ctx: { sourceKey: string; componentId: string; path: string; dimension: "2d" | "3d"; allowIdenticalRepeat: boolean },
  errors: DocumentIssue[]
): void {
  if (raw === undefined) return;
  if (!Array.isArray(raw)) {
    errors.push(err("LEGACY_INVALID_COMPONENT", `Component "${ctx.componentId}" pins must be an array.`, ctx.sourceKey, ctx.path));
    return;
  }
  const seenHere = new Set<string>();
  raw.forEach((p: unknown, i: number) => {
    const path = `${ctx.path}[${i}]`;
    if (!isRecord(p) || typeof p.id !== "string") {
      errors.push(err("LEGACY_INVALID_PIN", `Pin needs a string id on component "${ctx.componentId}".`, ctx.sourceKey, path));
      return;
    }
    const pin: NormPin = {
      id: p.id,
      name: typeof p.name === "string" ? p.name : p.id,
      type: typeof p.type === "string" ? p.type : undefined,
      voltage: typeof p.voltage === "string" ? p.voltage : undefined,
      extras: pickUnknown(p, ctx.dimension === "3d" ? KNOWN_3D_PIN : KNOWN_2D_PIN),
    };
    if (ctx.dimension === "3d") {
      pin.anchor3d = isVec3(p.relPos) ? [p.relPos[0], p.relPos[1], p.relPos[2]] : undefined;
    } else {
      pin.anchor2d = isFiniteNumber(p.x) && isFiniteNumber(p.y) ? { x: p.x, y: p.y } : undefined;
    }
    if (seenHere.has(pin.id)) {
      errors.push(
        err("DUPLICATE_PIN_ID", `Duplicate pin id "${pin.id}" on component "${ctx.componentId}".`, ctx.sourceKey, path)
      );
      return;
    }
    seenHere.add(pin.id);
    const existing = into.find((q) => q.id === pin.id);
    if (existing) {
      if (ctx.allowIdenticalRepeat && JSON.stringify(existing) === JSON.stringify(pin)) return;
      errors.push(
        err(
          "DUPLICATE_PIN_ID",
          `Pin id "${pin.id}" on component "${ctx.componentId}" is defined more than once with different content.`,
          ctx.sourceKey,
          path
        )
      );
      return;
    }
    into.push(pin);
  });
}

function read3DPayload(
  raw: unknown,
  sourceKey: string,
  errors: DocumentIssue[],
  warnings: DocumentIssue[]
): NormSource | null {
  if (!isRecord(raw)) {
    errors.push(err("LEGACY_INVALID_PAYLOAD", "3D save must be a JSON object.", sourceKey));
    return null;
  }
  if (!Array.isArray(raw.objects)) {
    errors.push(err("LEGACY_INVALID_PAYLOAD", "3D save has no `objects` array.", sourceKey, "objects"));
    return null;
  }
  if (raw.wires !== undefined && !Array.isArray(raw.wires)) {
    errors.push(err("LEGACY_INVALID_PAYLOAD", "3D save `wires` must be an array.", sourceKey, "wires"));
    return null;
  }

  const components: NormComponent[] = [];
  raw.objects.forEach((o: unknown, i: number) => {
    const path = `objects[${i}]`;
    if (!isRecord(o) || typeof o.id !== "string" || typeof o.type !== "string") {
      errors.push(err("LEGACY_INVALID_OBJECT", "Scene object needs a string id and type.", sourceKey, path));
      return;
    }
    if (!isVec3(o.position) || !isVec3(o.rotation)) {
      errors.push(err("LEGACY_INVALID_OBJECT", `Scene object "${o.id}" needs finite position and rotation.`, sourceKey, path));
      return;
    }
    let scale: Vec3 = [1, 1, 1];
    if (isVec3(o.scale)) {
      scale = [o.scale[0], o.scale[1], o.scale[2]];
    } else {
      warnings.push(warn("LEGACY_DEFAULTED_SCALE", `Scene object "${o.id}" had no valid scale; defaulted to [1,1,1].`, sourceKey, path));
    }
    const compId: string = o.id;
    const pins: NormPin[] = [];
    readPinList(o.pins, pins, { sourceKey, componentId: compId, path: `${path}.pins`, dimension: "3d", allowIdenticalRepeat: false }, errors);
    if (isRecord(o.genericBreakout) && Array.isArray(o.genericBreakout.headers)) {
      o.genericBreakout.headers.forEach((h: unknown, hi: number) => {
        if (isRecord(h)) {
          readPinList(h.pins, pins, { sourceKey, componentId: compId, path: `${path}.genericBreakout.headers[${hi}].pins`, dimension: "3d", allowIdenticalRepeat: true }, errors);
        }
      });
    }
    const extras = pickUnknown(o, KNOWN_3D_OBJECT);
    components.push({
      id: o.id,
      name: typeof o.name === "string" ? o.name : o.id,
      designator: typeof o.designator === "string" && o.designator.trim().length > 0 ? o.designator : undefined,
      hardwareModel: typeof o.hardwareModel === "string" ? o.hardwareModel : undefined,
      partType: o.type,
      pins,
      extras: { ...extras, legacy3dType: o.type },
      layout3d: {
        partType: o.type,
        position: [o.position[0], o.position[1], o.position[2]],
        rotation: [o.rotation[0], o.rotation[1], o.rotation[2]],
        scale,
        ...(o.genericBreakout !== undefined ? { genericBreakout: cloneJson(o.genericBreakout) } : {}),
      },
    });
  });

  const wires: NormWire[] = [];
  (Array.isArray(raw.wires) ? raw.wires : []).forEach((w: unknown, i: number) => {
    const path = `wires[${i}]`;
    if (
      !isRecord(w) ||
      typeof w.id !== "string" ||
      typeof w.fromComponentId !== "string" ||
      typeof w.fromPinId !== "string" ||
      typeof w.toComponentId !== "string" ||
      typeof w.toPinId !== "string"
    ) {
      errors.push(err("LEGACY_INVALID_WIRE", "Wire needs string id and from/to component and pin ids.", sourceKey, path));
      return;
    }
    wires.push({
      id: w.id,
      from: { componentId: w.fromComponentId, pinId: w.fromPinId },
      to: { componentId: w.toComponentId, pinId: w.toPinId },
      isUser: w.isUserCreated === true,
      extras: pickUnknown(w, KNOWN_3D_WIRE),
      layout3d: {
        ...(typeof w.color === "string" ? { color: w.color } : {}),
        ...(isFiniteNumber(w.sagHeight) ? { sagHeight: w.sagHeight } : {}),
        ...(isVec3(w.fromPos) ? { fromPos: [w.fromPos[0], w.fromPos[1], w.fromPos[2]] as Vec3 } : {}),
        ...(isVec3(w.toPos) ? { toPos: [w.toPos[0], w.toPos[1], w.toPos[2]] as Vec3 } : {}),
        ...(typeof w.fromName === "string" ? { fromName: w.fromName } : {}),
        ...(typeof w.toName === "string" ? { toName: w.toName } : {}),
      },
    });
  });

  return {
    components,
    wires,
    title: typeof raw.name === "string" ? raw.name : undefined,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : undefined,
    payloadId: typeof raw.id === "string" ? raw.id : undefined,
    unmappedPayloadFields: pickUnknown(raw, KNOWN_3D_PAYLOAD),
    dimension: "3d",
  };
}

// ── 2D payload reader ──

const KNOWN_2D_PAYLOAD = new Set(["id", "name", "updatedAt", "components", "wires", "pan", "zoom"]);
const KNOWN_2D_COMPONENT = new Set([
  "instanceId", "catalogueId", "designator", "name", "category", "valueOrModel",
  "x", "y", "width", "height", "pins", "iconType",
]);
const KNOWN_2D_WIRE = new Set(["id", "fromComponentId", "fromPinId", "toComponentId", "toPinId", "color", "label"]);

function read2DPayload(
  raw: unknown,
  sourceKey: string,
  errors: DocumentIssue[],
  warnings: DocumentIssue[]
): NormSource | null {
  if (!isRecord(raw)) {
    errors.push(err("LEGACY_INVALID_PAYLOAD", "2D save must be a JSON object.", sourceKey));
    return null;
  }
  if (!Array.isArray(raw.components)) {
    errors.push(err("LEGACY_INVALID_PAYLOAD", "2D save has no `components` array.", sourceKey, "components"));
    return null;
  }
  if (raw.wires !== undefined && !Array.isArray(raw.wires)) {
    errors.push(err("LEGACY_INVALID_PAYLOAD", "2D save `wires` must be an array.", sourceKey, "wires"));
    return null;
  }

  const components: NormComponent[] = [];
  raw.components.forEach((c: unknown, i: number) => {
    const path = `components[${i}]`;
    if (!isRecord(c) || typeof c.instanceId !== "string") {
      errors.push(err("LEGACY_INVALID_COMPONENT", "Component needs a string instanceId.", sourceKey, path));
      return;
    }
    if (!isFiniteNumber(c.x) || !isFiniteNumber(c.y)) {
      errors.push(err("LEGACY_INVALID_COMPONENT", `Component "${c.instanceId}" needs finite x and y.`, sourceKey, path));
      return;
    }
    let width = 120;
    let height = 80;
    if (isFiniteNumber(c.width) && isFiniteNumber(c.height)) {
      width = c.width;
      height = c.height;
    } else {
      warnings.push(warn("LEGACY_DEFAULTED_SIZE", `Component "${c.instanceId}" had no valid size; defaulted to 120x80.`, sourceKey, path));
    }
    const pins: NormPin[] = [];
    readPinList(c.pins, pins, { sourceKey, componentId: c.instanceId, path: `${path}.pins`, dimension: "2d", allowIdenticalRepeat: false }, errors);
    components.push({
      id: c.instanceId,
      name: typeof c.name === "string" ? c.name : c.instanceId,
      designator: typeof c.designator === "string" && c.designator.trim().length > 0 ? c.designator : undefined,
      category: typeof c.category === "string" ? c.category : undefined,
      hardwareModel: typeof c.valueOrModel === "string" ? c.valueOrModel : undefined,
      catalogueId: typeof c.catalogueId === "string" ? c.catalogueId : undefined,
      pins,
      extras: pickUnknown(c, KNOWN_2D_COMPONENT),
      layout2d: {
        x: c.x,
        y: c.y,
        width,
        height,
        ...(typeof c.iconType === "string" ? { iconType: c.iconType } : {}),
      },
    });
  });

  const wires: NormWire[] = [];
  (Array.isArray(raw.wires) ? raw.wires : []).forEach((w: unknown, i: number) => {
    const path = `wires[${i}]`;
    if (
      !isRecord(w) ||
      typeof w.id !== "string" ||
      typeof w.fromComponentId !== "string" ||
      typeof w.fromPinId !== "string" ||
      typeof w.toComponentId !== "string" ||
      typeof w.toPinId !== "string"
    ) {
      errors.push(err("LEGACY_INVALID_WIRE", "Wire needs string id and from/to component and pin ids.", sourceKey, path));
      return;
    }
    wires.push({
      id: w.id,
      from: { componentId: w.fromComponentId, pinId: w.fromPinId },
      to: { componentId: w.toComponentId, pinId: w.toPinId },
      isUser: false,
      extras: pickUnknown(w, KNOWN_2D_WIRE),
      layout2d: {
        ...(typeof w.color === "string" ? { color: w.color } : {}),
        ...(typeof w.label === "string" ? { label: w.label } : {}),
      },
    });
  });

  let viewport2d: NormSource["viewport2d"];
  if (
    isRecord(raw.pan) &&
    isFiniteNumber(raw.pan.x) &&
    isFiniteNumber(raw.pan.y) &&
    isFiniteNumber(raw.zoom)
  ) {
    viewport2d = { pan: { x: raw.pan.x, y: raw.pan.y }, zoom: raw.zoom };
  }

  return {
    components,
    wires,
    viewport2d,
    title: typeof raw.name === "string" ? raw.name : undefined,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : undefined,
    payloadId: typeof raw.id === "string" ? raw.id : undefined,
    unmappedPayloadFields: pickUnknown(raw, KNOWN_2D_PAYLOAD),
    dimension: "2d",
  };
}

// ─────────────────────────────────────────────────────────────
// 4. DOCUMENT BUILDER (shared)
// ─────────────────────────────────────────────────────────────

interface ComponentContext {
  doc: DocComponent;
  partType?: string;
  isCanonical: boolean;
  pinMap: Map<string, string>;
}

interface AdapterPinDefault {
  name?: string;
  type?: string;
  voltage?: string;
}

interface AdapterComponentDefault {
  name?: string;
  designator?: string;
  hardwareModel?: string;
  category?: string;
  catalogueId?: string;
  pins: Map<string, AdapterPinDefault>;
}

/**
 * What the existing adapters produce for a canonical project. Only used to
 * recognise USER EDITS: a saved value that equals what the adapter would have
 * generated is a default, anything else is the user's own data and is kept.
 * If the adapters cannot be consulted, every difference from the canonical
 * value is treated as an edit (the conservative choice: nothing is dropped).
 */
function loadAdapterDefaults(
  canonicalId: string | undefined,
  dimension: "2d" | "3d"
): Map<string, AdapterComponentDefault> {
  const out = new Map<string, AdapterComponentDefault>();
  if (canonicalId === undefined) return out;
  try {
    if (dimension === "3d") {
      const adapted = getAdapted3DProject(canonicalId);
      if (adapted) {
        for (const c of adapted.components) {
          const pins = new Map<string, AdapterPinDefault>();
          for (const p of c.pins) {
            pins.set(p.id, { name: p.name, type: p.type, voltage: (p as unknown as { voltage?: string }).voltage });
          }
          out.set(c.id, { name: c.name, designator: c.designator, hardwareModel: c.hardwareModel, pins });
        }
      }
    } else {
      const adapted = getAdapted2DProject(canonicalId);
      if (adapted) {
        for (const c of adapted.components) {
          const pins = new Map<string, AdapterPinDefault>();
          for (const p of c.pins) pins.set(p.id, { name: p.name, type: p.type, voltage: p.voltage });
          out.set(c.instanceId, {
            name: c.name,
            designator: c.designator,
            hardwareModel: c.valueOrModel,
            category: c.category,
            catalogueId: c.catalogueId,
            pins,
          });
        }
      }
    }
  } catch {
    /* see doc comment: fall back to treating every difference as an edit */
  }
  return out;
}

/** Returns the saved value only if it is a genuine user edit (differs from the canonical value and from the adapter default). */
function editedValue(
  saved: string | undefined,
  adapterDefault: string | undefined,
  canonical: string | undefined
): string | undefined {
  if (saved === undefined) return undefined;
  if (saved === canonical) return undefined;
  if (adapterDefault !== undefined && saved === adapterDefault) return undefined;
  return saved;
}

/** Finds the canonical pins whose 3D alias equals `legacyId` (canonical-origin pins only). */
function findAliasedCanonicalPins(ctx: ComponentContext, legacyId: string, dimension: "2d" | "3d"): DocPin[] {
  if (!ctx.isCanonical) return [];
  return ctx.doc.pins.filter((p) => {
    if (p.origin !== undefined) return false;
    const alias = dimension === "3d" && ctx.partType ? resolvePinId(ctx.partType, p.id) : p.id;
    return alias === legacyId;
  });
}

function resolveLegacyPin(ctx: ComponentContext, legacyId: string, dimension: "2d" | "3d"): string | null {
  const mapped = ctx.pinMap.get(legacyId);
  if (mapped !== undefined) return mapped;
  if (ctx.doc.pins.some((p) => p.id === legacyId)) return legacyId;
  const candidates = findAliasedCanonicalPins(ctx, legacyId, dimension);
  return candidates.length === 1 ? candidates[0].id : null;
}

function buildDocumentFromSource(
  source: NormSource,
  info: { kind: LegacySourceKind; sourceKey: string; projectId?: string; fingerprint?: string },
  now: string
): MigrationResult {
  const { sourceKey } = info;
  const errors: DocumentIssue[] = [];
  const warnings: DocumentIssue[] = [];

  const canonicalId =
    info.projectId !== undefined && ALL_CANONICAL_CIRCUITS[info.projectId] !== undefined
      ? info.projectId
      : info.kind.endsWith("default") && source.payloadId !== undefined && ALL_CANONICAL_CIRCUITS[source.payloadId] !== undefined
        ? source.payloadId
        : undefined;
  const canonical = canonicalId !== undefined ? ALL_CANONICAL_CIRCUITS[canonicalId] : undefined;
  const baseDoc = canonical ? createProjectDocumentFromCanonical(canonical, { now }) : undefined;
  const defaults = loadAdapterDefaults(canonicalId, source.dimension);
  const baseWires = new Map<string, DocWire>();
  for (const w of baseDoc?.electrical.wires ?? []) baseWires.set(w.id, w);

  // Document id
  let docId: string;
  if (info.projectId !== undefined) {
    docId = info.projectId;
    if (!isStableId(docId)) {
      errors.push(err("LEGACY_INVALID_PROJECT_ID", `Project id "${docId}" is not a valid stable id.`, sourceKey));
    }
  } else if (source.payloadId !== undefined && isStableId(source.payloadId)) {
    docId = source.payloadId;
  } else {
    docId = info.kind === "3d-default" ? "legacy_default_3d_workshop" : "legacy_default_circuit_studio";
    warnings.push(warn("LEGACY_DEFAULTED_PROJECT_ID", `Save had no usable id; using "${docId}".`, sourceKey));
  }

  // Components
  const contexts = new Map<string, ComponentContext>();
  const components: DocComponent[] = [];
  const seenIds = new Set<string>();
  const legacyPinOrigin = source.dimension === "3d" ? "legacy-3d" : "legacy-2d";

  for (const nc of source.components) {
    if (!isStableId(nc.id)) {
      errors.push(err("INVALID_ID", `Component id "${nc.id}" is not a valid stable id (reserved or unsafe names are rejected).`, sourceKey));
      continue;
    }
    if (seenIds.has(nc.id)) {
      errors.push(err("DUPLICATE_COMPONENT_ID", `Legacy save contains duplicate component id "${nc.id}".`, sourceKey));
      continue;
    }
    seenIds.add(nc.id);

    const canonicalComp = baseDoc?.electrical.components.find((c) => c.id === nc.id);
    const def = defaults.get(nc.id);
    let docComp: DocComponent;
    if (canonicalComp) {
      docComp = cloneJson(canonicalComp);
      if (Object.keys(nc.extras).length > 0) docComp.extras = nc.extras;

      // User edits win over canonical defaults; the canonical value is kept alongside.
      const canonicalValues: Record<string, unknown> = {};
      const target = docComp as unknown as Record<string, unknown>;
      const saved: Record<string, string | undefined> = {
        designator: nc.designator,
        name: nc.name,
        hardwareModel: nc.hardwareModel,
        category: nc.category,
        catalogueId: nc.catalogueId,
      };
      const defaultsByField: Record<string, string | undefined> = {
        designator: def?.designator,
        name: def?.name,
        hardwareModel: def?.hardwareModel,
        category: def?.category,
        catalogueId: def?.catalogueId,
      };
      const edited: string[] = [];
      for (const field of ["designator", "name", "hardwareModel", "category", "catalogueId"]) {
        const canonVal = target[field] as string | undefined;
        const value = editedValue(saved[field], defaultsByField[field], canonVal);
        if (value !== undefined) {
          setOwn(canonicalValues, field, canonVal === undefined ? null : canonVal);
          target[field] = value;
          edited.push(field);
        }
      }
      if (edited.length > 0) {
        docComp.extras = docComp.extras ?? {};
        setOwn(docComp.extras, "canonicalValues", canonicalValues);
        warnings.push(
          warn(
            "CANONICAL_COMPONENT_EDITED",
            `Component "${nc.id}" was edited by the user (${edited.join(", ")}); the edited values were kept and the canonical values stored in extras.canonicalValues.`,
            sourceKey
          )
        );
      }
    } else {
      if (nc.designator === undefined) {
        warnings.push(warn("LEGACY_DEFAULTED_DESIGNATOR", `Component "${nc.id}" had no designator; using its id.`, sourceKey));
      }
      docComp = {
        id: nc.id,
        designator: nc.designator ?? nc.id,
        name: nc.name,
        category: nc.category ?? "Unclassified",
        ...(nc.catalogueId !== undefined ? { catalogueId: nc.catalogueId } : {}),
        hardwareModel: nc.hardwareModel ?? "",
        pins: [],
        verificationStatus: "UNVERIFIED",
        origin: "legacy",
        ...(Object.keys(nc.extras).length > 0 ? { extras: nc.extras } : {}),
      };
    }

    const ctx: ComponentContext = {
      doc: docComp,
      partType: nc.partType,
      isCanonical: canonicalComp !== undefined,
      pinMap: new Map(),
    };

    const addLegacyPin = (sp: NormPin): void => {
      if (!isStableId(sp.id)) {
        errors.push(err("INVALID_ID", `Legacy pin id "${sp.id}" on "${nc.id}" is not a valid stable id.`, sourceKey));
        return;
      }
      const pin: DocPin = {
        id: sp.id,
        label: sp.name,
        electricalType: mapLegacyPinType(sp.type),
        origin: legacyPinOrigin,
        legacy: {
          source: legacyPinOrigin,
          ...(sp.type !== undefined ? { type: sp.type } : {}),
          ...(sp.voltage !== undefined ? { voltage: sp.voltage } : {}),
        },
        ...(Object.keys(sp.extras).length > 0 ? { extras: sp.extras } : {}),
      };
      docComp.pins.push(pin);
      ctx.pinMap.set(sp.id, sp.id);
    };

    // A canonical pin matched by a saved pin: keep canonical electrical truth, never drop what the user changed.
    const applyToCanonicalPin = (target: DocPin, sp: NormPin): void => {
      const pinDef = def?.pins.get(sp.id);
      if (sp.name !== target.label && sp.name !== pinDef?.name) {
        target.extras = target.extras ?? {};
        setOwn(target.extras, "canonicalLabel", target.label);
        target.label = sp.name;
        warnings.push(
          warn("LEGACY_PIN_LABEL_EDITED", `Pin "${target.id}" on "${nc.id}" was renamed by the user; the new label was kept.`, sourceKey)
        );
      }
      const typeChanged = sp.type !== undefined && (pinDef ? sp.type !== pinDef.type : true);
      const voltageChanged = sp.voltage !== undefined && (pinDef ? sp.voltage !== pinDef.voltage : true);
      if (typeChanged || voltageChanged) {
        target.legacy = {
          source: legacyPinOrigin,
          ...(sp.type !== undefined ? { type: sp.type } : {}),
          ...(sp.voltage !== undefined ? { voltage: sp.voltage } : {}),
        };
      }
      if (Object.keys(sp.extras).length > 0) {
        target.extras = target.extras ?? {};
        for (const k of Object.keys(sp.extras)) setOwn(target.extras, k, sp.extras[k]);
      }
      ctx.pinMap.set(sp.id, target.id);
    };

    // Pass 1: saved pins whose id IS a canonical pin id claim that pin.
    const claimed = new Set<string>();
    const remaining: NormPin[] = [];
    for (const sp of nc.pins) {
      const direct = docComp.pins.find((p) => p.id === sp.id);
      if (direct) {
        claimed.add(direct.id);
        applyToCanonicalPin(direct, sp);
      } else {
        remaining.push(sp);
      }
    }
    // Pass 2: remaining saved pins may be 3D aliases of an UNCLAIMED canonical pin; anything ambiguous or
    // conflicting becomes its own pin so two distinct legacy pins are never merged into one.
    for (const sp of remaining) {
      const all = findAliasedCanonicalPins(ctx, sp.id, source.dimension);
      const free = all.filter((p) => !claimed.has(p.id));
      if (all.length === 1 && free.length === 1) {
        const target = free[0];
        claimed.add(target.id);
        target.aliases = (target.aliases ?? []).filter((a) => a !== sp.id).concat([sp.id]);
        applyToCanonicalPin(target, sp);
        continue;
      }
      if (all.length > 1) {
        warnings.push(
          warn("LEGACY_PIN_ALIAS_AMBIGUOUS", `Legacy pin "${sp.id}" on "${nc.id}" matches several canonical pins; kept as its own pin.`, sourceKey)
        );
      } else if (all.length === 1) {
        warnings.push(
          warn("LEGACY_PIN_ALIAS_CONFLICT", `Legacy pin "${sp.id}" on "${nc.id}" aliases a canonical pin that is already used; kept as its own pin.`, sourceKey)
        );
      }
      addLegacyPin(sp);
    }

    contexts.set(nc.id, ctx);
    components.push(docComp);
  }

  // Wires
  const wires: DocWire[] = [];
  const usedBaseWires = new Set<string>();
  for (const nw of source.wires) {
    const resolveEnd = (ref: PinRef): PinRef => {
      const ctx = contexts.get(ref.componentId);
      if (!ctx) return { componentId: ref.componentId, pinId: ref.pinId };
      const pinId = resolveLegacyPin(ctx, ref.pinId, source.dimension);
      return { componentId: ref.componentId, pinId: pinId ?? ref.pinId };
    };
    const from = resolveEnd(nw.from);
    const to = resolveEnd(nw.to);

    const extras: Record<string, unknown> = { ...nw.extras };
    if (from.pinId !== nw.from.pinId || to.pinId !== nw.to.pinId) {
      extras.legacyPinIds = { from: nw.from.pinId, to: nw.to.pinId };
    }

    const base = baseWires.get(nw.id);
    let wire: DocWire;
    if (base && !nw.isUser) {
      if (connectionKey(base.from, base.to) === connectionKey(from, to)) {
        usedBaseWires.add(base.id);
        wire = { ...cloneJson(base), from, to };
      } else {
        warnings.push(
          warn(
            "CANONICAL_WIRE_MODIFIED",
            `Wire "${nw.id}" reuses a canonical wire id but joins different pins; kept as a user wire.`,
            sourceKey
          )
        );
        wire = { id: nw.id, from, to, origin: "user" };
      }
    } else {
      wire = { id: nw.id, from, to, origin: nw.isUser || canonical ? "user" : "legacy" };
    }
    if (Object.keys(extras).length > 0) wire.extras = extras;
    wires.push(wire);
  }

  if (baseDoc) {
    const removedComps = baseDoc.electrical.components.filter((c) => !seenIds.has(c.id)).map((c) => c.id);
    if (removedComps.length > 0) {
      warnings.push(
        warn(
          "CANONICAL_COMPONENTS_ABSENT",
          `Saved project does not contain canonical component(s) ${removedComps.join(", ")}; not re-added.`,
          sourceKey
        )
      );
    }
    const removedWires = baseDoc.electrical.wires.filter((w) => !usedBaseWires.has(w.id) && !wires.some((x) => x.id === w.id)).map((w) => w.id);
    if (removedWires.length > 0) {
      warnings.push(
        warn(
          "CANONICAL_WIRES_ABSENT",
          `Saved project does not contain canonical wire(s) ${removedWires.join(", ")}; not re-added.`,
          sourceKey
        )
      );
    }
  }

  // Layout (visual only). Keys are written with setOwn so no id can be lost to the prototype chain.
  const layout: BuildBenchProjectDocument["layout"] = {};
  if (source.dimension === "2d") {
    const s2d: Schematic2DLayout = { components: {}, wires: {} };
    for (const nc of source.components) {
      const ctx = contexts.get(nc.id);
      if (!nc.layout2d || !ctx) continue;
      const pinAnchors: Record<string, { x: number; y: number }> = {};
      for (const p of nc.pins) {
        const target = ctx.pinMap.get(p.id);
        if (p.anchor2d && target) setOwn(pinAnchors, target, p.anchor2d);
      }
      setOwn(s2d.components, nc.id, { ...nc.layout2d, ...(Object.keys(pinAnchors).length > 0 ? { pinAnchors } : {}) });
    }
    for (const nw of source.wires) if (nw.layout2d) setOwn(s2d.wires, nw.id, nw.layout2d);
    if (source.viewport2d) s2d.viewport = source.viewport2d;
    layout.schematic2d = s2d;
  } else {
    const w3d: Workshop3DLayout = { components: {}, wires: {} };
    for (const nc of source.components) {
      const ctx = contexts.get(nc.id);
      if (!nc.layout3d || !ctx) continue;
      const pinAnchors: Record<string, Vec3> = {};
      for (const p of nc.pins) {
        const target = ctx.pinMap.get(p.id);
        if (p.anchor3d && target) setOwn(pinAnchors, target, p.anchor3d);
      }
      setOwn(w3d.components, nc.id, { ...nc.layout3d, ...(Object.keys(pinAnchors).length > 0 ? { pinAnchors } : {}) });
    }
    for (const nw of source.wires) if (nw.layout3d) setOwn(w3d.wires, nw.id, nw.layout3d);
    layout.workshop3d = w3d;
  }

  const originKind: DocumentOriginKind =
    info.kind === "3d-project"
      ? "legacy-3d-project"
      : info.kind === "3d-default"
        ? "legacy-3d-default"
        : info.kind === "2d-project"
          ? "legacy-2d-project"
          : "legacy-2d-default";

  const legacyExtension: Record<string, unknown> = { sourceKey };
  if (source.payloadId !== undefined && source.payloadId !== docId) legacyExtension.payloadId = source.payloadId;
  if (Object.keys(source.unmappedPayloadFields).length > 0) legacyExtension.unmappedPayloadFields = source.unmappedPayloadFields;

  const doc: BuildBenchProjectDocument = {
    schema: PROJECT_DOCUMENT_SCHEMA,
    schemaVersion: PROJECT_DOCUMENT_SCHEMA_VERSION,
    id: docId,
    meta: {
      title: source.title ?? docId,
      ...(baseDoc?.meta.description !== undefined ? { description: baseDoc.meta.description } : {}),
      createdAt: now,
      updatedAt: source.updatedAt ?? now,
      origin: {
        kind: originKind,
        ...(canonicalId !== undefined ? { canonicalId } : {}),
        sourceKey,
        ...(source.updatedAt !== undefined ? { sourceUpdatedAt: source.updatedAt } : {}),
        ...(info.fingerprint !== undefined ? { sourceFingerprint: info.fingerprint } : {}),
      },
      ...(baseDoc?.meta.verificationStatus !== undefined ? { verificationStatus: baseDoc.meta.verificationStatus } : {}),
      ...(baseDoc?.meta.unverifiedAssumptions !== undefined ? { unverifiedAssumptions: baseDoc.meta.unverifiedAssumptions } : {}),
      ...(baseDoc?.meta.safetyGuidelines !== undefined ? { safetyGuidelines: baseDoc.meta.safetyGuidelines } : {}),
    },
    electrical: {
      components,
      nets: baseDoc ? baseDoc.electrical.nets : [],
      wires,
    },
    layout,
    ...(baseDoc?.simulation !== undefined ? { simulation: baseDoc.simulation } : {}),
    ...(Object.keys(legacyExtension).length > 1 ? { extensions: { legacy: legacyExtension } } : {}),
  };

  if (errors.length > 0) {
    return { ok: false, errors, warnings, sourceKey };
  }

  const validation = validateProjectDocument(doc);
  warnings.push(...validation.warnings);
  if (!validation.valid) {
    return { ok: false, errors: validation.errors, warnings, sourceKey };
  }
  return { ok: true, document: doc, errors: [], warnings, sourceKey };
}

// ─────────────────────────────────────────────────────────────
// 5. PUBLIC MIGRATION FUNCTIONS (pure; no storage access)
// ─────────────────────────────────────────────────────────────

export interface MigrateOptions {
  /** ISO timestamp for createdAt (and updatedAt when the save has none). */
  now?: string;
}

function migrateParsed(
  parsed: unknown,
  info: LegacyKeyInfo,
  options: MigrateOptions,
  fingerprint?: string
): MigrationResult {
  const now = options.now ?? new Date().toISOString();
  const errors: DocumentIssue[] = [];
  const warnings: DocumentIssue[] = [];
  try {
    const is3d = info.kind === "3d-project" || info.kind === "3d-default";
    const source = is3d
      ? read3DPayload(parsed, info.sourceKey, errors, warnings)
      : read2DPayload(parsed, info.sourceKey, errors, warnings);
    if (!source) return { ok: false, errors, warnings, sourceKey: info.sourceKey };
    const built = buildDocumentFromSource(source, { ...info, fingerprint }, now);
    return {
      ...built,
      errors: [...errors, ...built.errors],
      warnings: [...warnings, ...built.warnings],
      ok: built.ok && errors.length === 0,
      document: errors.length === 0 ? built.document : undefined,
    };
  } catch (e) {
    errors.push(err("MIGRATION_EXCEPTION", `Unexpected failure while converting: ${describeError(e)}`, info.sourceKey));
    return { ok: false, errors, warnings, sourceKey: info.sourceKey };
  }
}

/** Migrates an already-parsed Workshop 3D save. Pure: does not read or write storage. */
export function migrateLegacy3DPayload(
  parsed: unknown,
  info: { sourceKey: string; projectId?: string },
  options: MigrateOptions = {}
): MigrationResult {
  const classified = classifyLegacyKey(info.sourceKey);
  const kind: LegacySourceKind = info.projectId !== undefined ? "3d-project" : "3d-default";
  return migrateParsed(
    parsed,
    { kind, sourceKey: info.sourceKey, projectId: info.projectId, destinationKey: classified?.destinationKey ?? "" },
    options
  );
}

/** Migrates an already-parsed Circuit Studio save. Pure: does not read or write storage. */
export function migrateLegacy2DPayload(
  parsed: unknown,
  info: { sourceKey: string; projectId?: string },
  options: MigrateOptions = {}
): MigrationResult {
  const classified = classifyLegacyKey(info.sourceKey);
  const kind: LegacySourceKind = info.projectId !== undefined ? "2d-project" : "2d-default";
  return migrateParsed(
    parsed,
    { kind, sourceKey: info.sourceKey, projectId: info.projectId, destinationKey: classified?.destinationKey ?? "" },
    options
  );
}

// ─────────────────────────────────────────────────────────────
// 6. CANONICAL PROJECT -> DOCUMENT WITH ADAPTER LAYOUTS
// ─────────────────────────────────────────────────────────────

/**
 * Creates a document for a canonical project. Electrical content comes from
 * the canonical definition; layouts are copied from what the existing 2D and
 * 3D adapters produce. The adapters are only called, never changed.
 */
export function createCanonicalProjectDocument(
  projectId: string,
  options: MigrateOptions = {}
): BuildBenchProjectDocument {
  const canonical = ALL_CANONICAL_CIRCUITS[projectId];
  if (!canonical) {
    throw new Error(`No canonical circuit definition for project "${projectId}".`);
  }
  const doc = createProjectDocumentFromCanonical(canonical, { now: options.now });
  const byId = new Map(doc.electrical.components.map((c) => [c.id, c]));

  const adapted2d = getAdapted2DProject(projectId);
  if (adapted2d) {
    const s2d: Schematic2DLayout = {
      components: {},
      wires: doc.layout.schematic2d?.wires ?? {},
      viewport: { pan: { x: adapted2d.pan.x, y: adapted2d.pan.y }, zoom: adapted2d.zoom },
    };
    for (const c of adapted2d.components) {
      const target = byId.get(c.instanceId);
      const pinAnchors: Record<string, { x: number; y: number }> = {};
      for (const p of c.pins) {
        if (target?.pins.some((tp) => tp.id === p.id)) setOwn(pinAnchors, p.id, { x: p.x, y: p.y });
      }
      setOwn(s2d.components, c.instanceId, {
        x: c.x,
        y: c.y,
        width: c.width,
        height: c.height,
        ...(c.iconType !== undefined ? { iconType: c.iconType } : {}),
        ...(Object.keys(pinAnchors).length > 0 ? { pinAnchors } : {}),
      });
    }
    doc.layout.schematic2d = s2d;
  }

  const adapted3d = getAdapted3DProject(projectId);
  if (adapted3d) {
    const w3d: Workshop3DLayout = { components: {}, wires: {} };
    for (const c of adapted3d.components) {
      const target = byId.get(c.id);
      const pinAnchors: Record<string, Vec3> = {};
      if (target) {
        for (const p of c.pins) {
          const direct = target.pins.find((tp) => tp.id === p.id);
          const aliased = direct ?? target.pins.filter((tp) => resolvePinId(c.type, tp.id) === p.id);
          const match = Array.isArray(aliased) ? (aliased.length === 1 ? aliased[0] : undefined) : aliased;
          if (match) setOwn(pinAnchors, match.id, [p.relPos[0], p.relPos[1], p.relPos[2]] as Vec3);
        }
      }
      setOwn(w3d.components, c.id, {
        partType: c.type,
        position: [c.position[0], c.position[1], c.position[2]],
        rotation: [c.rotation[0], c.rotation[1], c.rotation[2]],
        scale: [c.scale[0], c.scale[1], c.scale[2]],
        ...(Object.keys(pinAnchors).length > 0 ? { pinAnchors } : {}),
        ...(c.genericBreakout !== undefined ? { genericBreakout: cloneJson(c.genericBreakout) } : {}),
      });
    }
    for (const w of adapted3d.wires) {
      setOwn(w3d.wires, w.id, {
        color: w.color,
        sagHeight: w.sagHeight,
        fromPos: [w.fromPos[0], w.fromPos[1], w.fromPos[2]],
        toPos: [w.toPos[0], w.toPos[1], w.toPos[2]],
        fromName: w.fromName,
        toName: w.toName,
      });
    }
    doc.layout.workshop3d = w3d;
  }

  const result = validateProjectDocument(doc);
  if (!result.valid) {
    throw new Error(
      `Canonical project "${projectId}" produced an invalid document: ${result.errors.map((e) => e.code).join(", ")}`
    );
  }
  return doc;
}

// ─────────────────────────────────────────────────────────────
// 7. STORAGE MIGRATION WITH VERIFY + ROLLBACK
// ─────────────────────────────────────────────────────────────

/** The subset of the Web Storage API used here, so tests can inject fakes. */
export interface StorageLike {
  readonly length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type KeyMigrationStatus = "migrated" | "skipped_existing" | "failed";

export interface KeyMigrationOutcome {
  sourceKey: string;
  destinationKey: string;
  status: KeyMigrationStatus;
  errors: DocumentIssue[];
  warnings: DocumentIssue[];
  /** True when a write was attempted and then undone (or an undo was attempted: see errors if it failed). */
  rolledBack: boolean;
  /** False only when a re-read PROVED the legacy value changed during migration. */
  originalUnchanged: boolean;
  /** True when the legacy value could be re-read and compared after the run. */
  originalVerified: boolean;
  /** True when an existing destination document was built from a legacy source that has since changed. */
  stale: boolean;
}

export interface StorageMigrationReport {
  outcomes: KeyMigrationOutcome[];
  migrated: number;
  skipped: number;
  failed: number;
  /** Problems affecting the whole run (e.g. the key list could not be read). */
  errors: DocumentIssue[];
}

export interface StorageMigrationOptions extends MigrateOptions {
  /** Replace an existing migrated document. Default false: existing documents are never overwritten. */
  overwrite?: boolean;
  /** Restrict to these legacy keys. Default: every legacy key found. */
  keys?: string[];
}

function describeError(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

function listKeys(storage: StorageLike, errors: DocumentIssue[]): string[] {
  const keys: string[] = [];
  try {
    const n = storage.length;
    for (let i = 0; i < n; i++) {
      const k = storage.key(i);
      if (k !== null) keys.push(k);
    }
  } catch (e) {
    errors.push(err("STORAGE_LIST_FAILED", `Could not list storage keys: ${describeError(e)}`, ""));
  }
  return keys.sort();
}

function migrateOneKey(
  storage: StorageLike,
  info: LegacyKeyInfo,
  options: StorageMigrationOptions
): KeyMigrationOutcome {
  const outcome: KeyMigrationOutcome = {
    sourceKey: info.sourceKey,
    destinationKey: info.destinationKey,
    status: "failed",
    errors: [],
    warnings: [],
    rolledBack: false,
    originalUnchanged: true,
    originalVerified: false,
    stale: false,
  };

  let original: string | null = null;
  let originalRead = false;

  const finish = (): KeyMigrationOutcome => {
    if (originalRead) {
      try {
        const again = storage.getItem(info.sourceKey);
        outcome.originalVerified = true;
        outcome.originalUnchanged = again === original;
        if (!outcome.originalUnchanged) {
          outcome.errors.push(err("ORIGINAL_MODIFIED", "The legacy save changed during migration.", info.sourceKey));
        }
      } catch (e) {
        outcome.warnings.push(
          warn("ORIGINAL_UNVERIFIABLE", `Could not re-read the legacy save to confirm it is unchanged: ${describeError(e)}`, info.sourceKey)
        );
      }
    }
    return outcome;
  };

  try {
    try {
      original = storage.getItem(info.sourceKey);
      originalRead = true;
    } catch (e) {
      outcome.errors.push(err("STORAGE_READ_FAILED", `Could not read the legacy save: ${describeError(e)}`, info.sourceKey));
      return finish();
    }

    if (original === null) {
      outcome.errors.push(err("LEGACY_KEY_MISSING", "Legacy key has no value.", info.sourceKey));
      return finish();
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(original);
    } catch (e) {
      outcome.errors.push(err("LEGACY_PARSE_ERROR", `Legacy save is not valid JSON: ${describeError(e)}`, info.sourceKey));
      return finish();
    }

    const fingerprint = fingerprintText(original);
    const migrated = migrateParsed(parsed, info, options, fingerprint);
    outcome.warnings.push(...migrated.warnings);
    if (!migrated.ok || !migrated.document) {
      outcome.errors.push(...migrated.errors);
      return finish();
    }

    let text: string;
    try {
      text = serializeProjectDocument(migrated.document);
    } catch (e) {
      outcome.errors.push(err("SERIALIZE_FAILED", `Migrated document could not be serialised: ${describeError(e)}`, info.sourceKey));
      return finish();
    }

    let prior: string | null;
    try {
      prior = storage.getItem(info.destinationKey);
    } catch (e) {
      outcome.errors.push(err("STORAGE_READ_FAILED", `Could not read the destination: ${describeError(e)}`, info.sourceKey));
      return finish();
    }

    if (prior !== null && !options.overwrite) {
      outcome.status = "skipped_existing";
      const existing = deserializeProjectDocument(prior);
      if (!existing.ok) {
        outcome.warnings.push({
          code: "DESTINATION_INVALID",
          severity: "warning",
          message: `The existing document at "${info.destinationKey}" is NOT a valid project document (${existing.kind}: ${existing.errors
            .slice(0, 3)
            .map((x) => x.code)
            .join(", ")}). It was left untouched; migrate with overwrite to replace it.`,
          context: { sourceKey: info.sourceKey, kind: existing.kind },
        });
      } else {
        outcome.warnings.push(
          warn("DESTINATION_EXISTS", `A document already exists at "${info.destinationKey}"; it was not overwritten.`, info.sourceKey)
        );
        const recorded = existing.document.meta.origin.sourceFingerprint;
        if (recorded === undefined) {
          outcome.warnings.push(
            warn("SOURCE_FINGERPRINT_MISSING", "The existing document has no source fingerprint, so staleness cannot be determined.", info.sourceKey)
          );
        } else if (recorded !== fingerprint) {
          outcome.stale = true;
          outcome.warnings.push(
            warn(
              "SOURCE_CHANGED_SINCE_MIGRATION",
              `The legacy save "${info.sourceKey}" changed after "${info.destinationKey}" was created; the document is stale. Nothing was overwritten.`,
              info.sourceKey
            )
          );
        }
      }
      return finish();
    }

    // Undo the write. Success is only claimed when the destination provably holds its previous value.
    const rollback = (): void => {
      outcome.rolledBack = true;
      let restored = false;
      try {
        if (prior === null) storage.removeItem(info.destinationKey);
        else storage.setItem(info.destinationKey, prior);
        restored = true;
      } catch (e) {
        outcome.errors.push(err("ROLLBACK_FAILED", `Rollback failed; the destination may hold unverified data: ${describeError(e)}`, info.sourceKey));
      }
      if (restored) {
        try {
          if (storage.getItem(info.destinationKey) !== prior) {
            outcome.errors.push(err("ROLLBACK_INCOMPLETE", "Destination could not be restored to its previous value.", info.sourceKey));
          }
        } catch (e) {
          outcome.errors.push(
            err("ROLLBACK_UNVERIFIED", `Rollback was issued but could not be verified: ${describeError(e)}`, info.sourceKey)
          );
        }
      }
    };

    try {
      storage.setItem(info.destinationKey, text);
    } catch (e) {
      outcome.errors.push(err("WRITE_FAILED", `Could not save migrated document: ${describeError(e)}`, info.sourceKey));
      rollback();
      return finish();
    }

    let verified = false;
    try {
      const readBack = storage.getItem(info.destinationKey);
      verified = readBack === text && deserializeProjectDocument(readBack).ok;
    } catch (e) {
      outcome.errors.push(err("VERIFY_READ_FAILED", `Could not read the saved document back: ${describeError(e)}`, info.sourceKey));
    }
    if (!verified) {
      outcome.errors.push(err("VERIFY_FAILED", "Saved document did not read back identically and valid.", info.sourceKey));
      rollback();
      return finish();
    }

    outcome.status = "migrated";
    return finish();
  } catch (e) {
    outcome.status = "failed";
    outcome.errors.push(err("MIGRATION_EXCEPTION", `Unexpected failure: ${describeError(e)}`, info.sourceKey));
    return finish();
  }
}

/**
 * Migrates every legacy save found in `storage` (or only `options.keys`).
 * Originals are never modified or deleted. Existing migrated documents are not
 * overwritten unless `overwrite` is set. Each key succeeds or is rolled back
 * independently; nothing thrown by the storage can abort the other keys.
 */
export function migrateLegacyStorage(
  storage: StorageLike,
  options: StorageMigrationOptions = {}
): StorageMigrationReport {
  const errors: DocumentIssue[] = [];
  const wanted = options.keys ? new Set<string>(options.keys) : null;
  const outcomes: KeyMigrationOutcome[] = [];
  for (const key of listKeys(storage, errors)) {
    if (wanted && !wanted.has(key)) continue;
    const info = classifyLegacyKey(key);
    if (!info) continue;
    outcomes.push(migrateOneKey(storage, info, options));
  }
  return {
    outcomes,
    migrated: outcomes.filter((o) => o.status === "migrated").length,
    skipped: outcomes.filter((o) => o.status === "skipped_existing").length,
    failed: outcomes.filter((o) => o.status === "failed").length,
    errors,
  };
}
