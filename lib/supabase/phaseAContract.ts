/**
 * BuildBench — Phase A Backend Mutation Contract (Step 1)
 *
 * Pure TypeScript contract and runtime validators matching:
 *   - supabase/migrations/0001_phase_a_foundation.sql
 *   - supabase/migrations/0003_phase_a_commands.sql
 *
 * Zero runtime dependency on Supabase SDK; safe to test offline and use with
 * @supabase/supabase-js once a dev/test project is connected.
 */

export const STABLE_ID_REGEX = /^[A-Za-z0-9_][A-Za-z0-9_.:-]*$/;
export const STABLE_ID_MAX_LEN = 128;
export const UNSAFE_PROTOTYPE_IDS = new Set(["__proto__", "constructor", "prototype"]);

export type PhaseACommandName =
  | "component.add"
  | "component.remove"
  | "wire.create"
  | "wire.remove";

export interface PhaseAPinPayload {
  id: string;
  label?: string;
  electricalType?: string;
  voltageNominal?: number;
  [key: string]: unknown;
}

export interface ComponentAddPayload {
  id: string;
  catalogue_id?: string | null;
  designator: string;
  name: string;
  category?: string;
  hardware_model?: string;
  pins: PhaseAPinPayload[];
  properties?: Record<string, unknown>;
  origin?: "canonical" | "legacy" | "user";
  extras?: Record<string, unknown> | null;
}

export interface ComponentRemovePayload {
  id: string;
  cascade_wires?: boolean;
}

export interface WireCreatePayload {
  id: string;
  from_instance_id: string;
  from_pin_id: string;
  to_instance_id: string;
  to_pin_id: string;
  net_id?: string | null;
  attributes?: Record<string, unknown>;
  origin?: "canonical" | "user" | "legacy";
}

export interface WireRemovePayload {
  id: string;
}

export interface PhaseACommandEnvelope<T = Record<string, unknown>> {
  project_id: string;
  document_id: string;
  expected_seq: number;
  mutation_id: string;
  command: PhaseACommandName;
  payload: T;
  client_created_at?: string;
}

export interface PhaseACommandResult {
  ok: boolean;
  conflict?: boolean;
  expected_seq?: number;
  current_seq?: number;
  head_seq?: number;
  event_id?: string;
  idempotent_replay?: boolean;
  component_id?: string;
  wire_id?: string;
  removed_component_id?: string;
  removed_wire_id?: string;
  removed_wire_ids?: string[];
}

export function isValidStableId(id: unknown): id is string {
  return (
    typeof id === "string" &&
    id.length >= 1 &&
    id.length <= STABLE_ID_MAX_LEN &&
    STABLE_ID_REGEX.test(id) &&
    !UNSAFE_PROTOTYPE_IDS.has(id)
  );
}

export function isUuid(val: unknown): val is string {
  return (
    typeof val === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val)
  );
}

export function validateCommandEnvelope(
  envelope: PhaseACommandEnvelope
): { valid: true } | { valid: false; error: string } {
  if (!isUuid(envelope.project_id)) return { valid: false, error: "Invalid project_id UUID" };
  if (!isUuid(envelope.document_id)) return { valid: false, error: "Invalid document_id UUID" };
  if (!isUuid(envelope.mutation_id)) return { valid: false, error: "Invalid mutation_id UUID" };
  if (!Number.isInteger(envelope.expected_seq) || envelope.expected_seq < 0) {
    return { valid: false, error: "expected_seq must be a non-negative integer" };
  }

  const p = envelope.payload as Record<string, unknown>;
  if (!p || typeof p !== "object" || Array.isArray(p)) {
    return { valid: false, error: "payload must be an object" };
  }

  switch (envelope.command) {
    case "component.add": {
      if (!isValidStableId(p.id)) return { valid: false, error: "Invalid component id" };
      if (typeof p.designator !== "string" || p.designator.trim().length === 0) {
        return { valid: false, error: "designator is required" };
      }
      if (typeof p.name !== "string" || p.name.trim().length === 0) {
        return { valid: false, error: "name is required" };
      }
      if (!Array.isArray(p.pins)) return { valid: false, error: "pins must be an array" };
      const seenPins = new Set<string>();
      for (const pin of p.pins) {
        if (!pin || typeof pin !== "object" || !isValidStableId((pin as PhaseAPinPayload).id)) {
          return { valid: false, error: "Each pin must have a valid stable id" };
        }
        const pid = (pin as PhaseAPinPayload).id;
        if (seenPins.has(pid)) return { valid: false, error: `Duplicate pin id: ${pid}` };
        seenPins.add(pid);
      }
      return { valid: true };
    }
    case "component.remove": {
      if (!isValidStableId(p.id)) return { valid: false, error: "Invalid component id" };
      return { valid: true };
    }
    case "wire.create": {
      if (!isValidStableId(p.id)) return { valid: false, error: "Invalid wire id" };
      if (!isValidStableId(p.from_instance_id)) return { valid: false, error: "Invalid from_instance_id" };
      if (!isValidStableId(p.from_pin_id)) return { valid: false, error: "Invalid from_pin_id" };
      if (!isValidStableId(p.to_instance_id)) return { valid: false, error: "Invalid to_instance_id" };
      if (!isValidStableId(p.to_pin_id)) return { valid: false, error: "Invalid to_pin_id" };
      if (p.from_instance_id === p.to_instance_id && p.from_pin_id === p.to_pin_id) {
        return { valid: false, error: "Self-loop wire is prohibited" };
      }
      return { valid: true };
    }
    case "wire.remove": {
      if (!isValidStableId(p.id)) return { valid: false, error: "Invalid wire id" };
      return { valid: true };
    }
    default:
      return { valid: false, error: `Unsupported command: ${String(envelope.command)}` };
  }
}
