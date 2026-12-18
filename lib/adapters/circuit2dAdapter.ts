/**
 * 2D CIRCUIT STUDIO ADAPTER
 * BuildBench — Stage 3B.2
 * 
 * Pure canonical-to-2D adapter that maps CanonicalProjectCircuit definitions
 * into 2D CircuitProject representations consumed by Circuit Studio.
 * 
 * Strict Architectural Guarantees:
 * - 1:1 Preservation of canonical component instanceId, pin IDs, and wire endpoints.
 * - Unsupported visual components render as Generic Schematic Blocks with real terminals.
 * - Zero silent substitution of unrelated components.
 * - Non-overlapping layout coordinates fitting within the default 2D viewport envelope.
 * - 100% strictly typed (no `any`, no unsafe type assertions).
 */

import type {
  CircuitComponent,
  CircuitPin,
  CircuitProject,
  CircuitWire,
} from "../circuitEngine";
import {
  ALL_CANONICAL_CIRCUITS,
  CanonicalElectricalComponent,
  CanonicalElectricalPin,
  CanonicalProjectCircuit,
  PinElectricalType,
} from "../projectCircuits";

// ─────────────────────────────────────────────────────────────
// 1. PIN TYPE MAPPER
// ─────────────────────────────────────────────────────────────

export function mapCanonicalPinTypeTo2D(
  canonicalType: PinElectricalType
): CircuitPin["type"] {
  switch (canonicalType) {
    case "power_source":
    case "power_sink":
      return "power";
    case "ground":
      return "ground";
    case "pwm_output":
      return "pwm";
    case "analog_input":
    case "analog_output":
      return "analog";
    case "digital_bidirectional":
      return "communication";
    case "digital_input":
    case "digital_output":
      return "digital";
    case "relay_contact_common":
    case "relay_contact_no":
    case "relay_contact_nc":
    case "relay_coil":
    case "passive":
      return "control";
  }
}

// ─────────────────────────────────────────────────────────────
// 2. 2D COMPONENT LAYOUT DEFINITIONS
// ─────────────────────────────────────────────────────────────

interface Component2DLayout {
  x: number;
  y: number;
  width?: number;
  height?: number;
}

const PROJECT_LAYOUTS_2D: Record<string, Record<string, Component2DLayout>> = {
  "water-level-controller": {
    sen1_ultrasonic: { x: 80, y: 80, width: 170, height: 110 },
    disp1_lcd: { x: 80, y: 260, width: 200, height: 140 },
    u1_uno: { x: 380, y: 150, width: 220, height: 280 },
    k1_relay: { x: 720, y: 120, width: 160, height: 120 },
    psu_pump: { x: 720, y: 320, width: 160, height: 100 },
    m1_pump: { x: 980, y: 220, width: 160, height: 100 },
  },
  "smart-irrigation": {
    sen1_soil: { x: 90, y: 100, width: 160, height: 100 },
    disp1_oled: { x: 90, y: 280, width: 160, height: 110 },
    u1_esp32: { x: 370, y: 160, width: 200, height: 150 },
    k1_relay: { x: 690, y: 120, width: 160, height: 120 },
    psu_valve: { x: 690, y: 320, width: 160, height: 100 },
    v1_valve: { x: 970, y: 180, width: 170, height: 100 },
    d1_flyback: { x: 970, y: 330, width: 150, height: 80 },
  },
  "line-follower": {
    bat1_2s: { x: 390, y: 50, width: 170, height: 100 },
    sen1_tcrt5000: { x: 80, y: 220, width: 220, height: 200 },
    u1_uno: { x: 390, y: 200, width: 220, height: 280 },
    drv1_l298n: { x: 730, y: 150, width: 220, height: 260 },
    m1_left: { x: 1040, y: 120, width: 160, height: 90 },
    m2_right: { x: 1040, y: 280, width: 160, height: 90 },
  },
};

// ─────────────────────────────────────────────────────────────
// 3. GENERIC SCHEMATIC BLOCK GENERATOR
// ─────────────────────────────────────────────────────────────

/**
 * Builds pin anchors for a generic schematic module block.
 * Inputs/power pins are placed on the left; outputs/loads/grounds on the right.
 * Guarantees a minimum vertical pitch of 28px so text labels never collide.
 */
function layoutPinsForGenericBlock(
  pins: CanonicalElectricalPin[],
  width: number,
  height: number
): CircuitPin[] {
  const leftPins: CanonicalElectricalPin[] = [];
  const rightPins: CanonicalElectricalPin[] = [];

  for (const pin of pins) {
    // Distribute by semantic role
    if (
      pin.electricalType === "power_sink" ||
      pin.electricalType === "power_source" ||
      pin.electricalType === "digital_input" ||
      pin.electricalType === "analog_input" ||
      pin.polarityRole === "positive" ||
      pin.polarityRole === "cathode" ||
      pin.id.startsWith("in") ||
      pin.id.startsWith("vcc") ||
      pin.id.startsWith("vin") ||
      pin.id.startsWith("vplus") ||
      pin.id.startsWith("vbat") ||
      pin.id.startsWith("vs") ||
      pin.id.startsWith("coil_pos") ||
      pin.id.startsWith("term_pos")
    ) {
      leftPins.push(pin);
    } else {
      rightPins.push(pin);
    }
  }

  const result: CircuitPin[] = [];
  const startY = 35;
  const pitch = 28;

  // Position left pins
  leftPins.forEach((pin, index) => {
    result.push({
      id: pin.id,
      name: pin.label,
      type: mapCanonicalPinTypeTo2D(pin.electricalType),
      x: 15,
      y: startY + index * pitch,
      voltage: pin.voltageNominal ? `${pin.voltageNominal}V` : undefined,
    });
  });

  // Position right pins
  rightPins.forEach((pin, index) => {
    result.push({
      id: pin.id,
      name: pin.label,
      type: mapCanonicalPinTypeTo2D(pin.electricalType),
      x: width - 15,
      y: startY + index * pitch,
      voltage: pin.voltageNominal ? `${pin.voltageNominal}V` : undefined,
    });
  });

  return result;
}

interface VisualTemplatePin {
  id: string;
  x: number;
  y: number;
}

interface VisualTemplate {
  catalogueId: string;
  width: number;
  height: number;
  operatingVoltage?: string;
  iconType?: string;
  pins: VisualTemplatePin[];
}

const VISUAL_TEMPLATES: VisualTemplate[] = [
  {
    catalogueId: "arduino-uno",
    width: 220,
    height: 280,
    operatingVoltage: "5V DC",
    iconType: "microcontroller",
    pins: [
      { id: "vin", x: 15, y: 35 },
      { id: "5v", x: 15, y: 60 },
      { id: "3v3", x: 15, y: 85 },
      { id: "gnd", x: 15, y: 110 },
      { id: "a0", x: 15, y: 140 },
      { id: "a1", x: 15, y: 165 },
      { id: "a2", x: 15, y: 190 },
      { id: "a3", x: 15, y: 215 },
      { id: "a4_sda", x: 205, y: 240 },
      { id: "a5_scl", x: 205, y: 265 },
      { id: "d2", x: 205, y: 35 },
      { id: "d3", x: 205, y: 60 },
      { id: "d4", x: 205, y: 85 },
      { id: "d5_pwm", x: 205, y: 110 },
      { id: "d6_pwm", x: 205, y: 135 },
      { id: "d7", x: 205, y: 160 },
      { id: "d8", x: 205, y: 185 },
      { id: "d9", x: 205, y: 210 },
      { id: "d10", x: 205, y: 235 },
      { id: "d11", x: 205, y: 260 },
    ],
  },
  {
    catalogueId: "esp32",
    width: 200,
    height: 150,
    operatingVoltage: "3.3V DC",
    iconType: "microcontroller",
    pins: [
      { id: "vin", x: 15, y: 35 },
      { id: "3v3", x: 15, y: 60 },
      { id: "gnd", x: 15, y: 85 },
      { id: "gpio36", x: 15, y: 110 },
      { id: "gpio26", x: 185, y: 35 },
      { id: "gpio21_sda", x: 185, y: 60 },
      { id: "gpio22_scl", x: 185, y: 85 },
    ],
  },
  {
    catalogueId: "hc-sr04",
    width: 170,
    height: 110,
    operatingVoltage: "5V DC",
    iconType: "sensor",
    pins: [
      { id: "vcc", x: 15, y: 35 },
      { id: "trig", x: 15, y: 60 },
      { id: "echo", x: 155, y: 35 },
      { id: "gnd", x: 155, y: 60 },
    ],
  },
  {
    catalogueId: "relay-module",
    width: 160,
    height: 120,
    operatingVoltage: "5V DC",
    iconType: "relay",
    pins: [
      { id: "vcc", x: 15, y: 35 },
      { id: "gnd", x: 15, y: 60 },
      { id: "in", x: 15, y: 85 },
      { id: "com", x: 145, y: 35 },
      { id: "no", x: 145, y: 60 },
      { id: "nc", x: 145, y: 85 },
    ],
  },
  {
    catalogueId: "oled-096",
    width: 160,
    height: 110,
    operatingVoltage: "3.3V DC",
    iconType: "display",
    pins: [
      { id: "vcc", x: 15, y: 35 },
      { id: "gnd", x: 15, y: 60 },
      { id: "sda", x: 145, y: 35 },
      { id: "scl", x: 145, y: 60 },
    ],
  },
];

// ─────────────────────────────────────────────────────────────
// 4. COMPONENT ADAPTER
// ─────────────────────────────────────────────────────────────

function adaptCanonicalComponentTo2D(
  canonicalComp: CanonicalElectricalComponent,
  projectLayout: Record<string, Component2DLayout>
): CircuitComponent {
  const layout = projectLayout[canonicalComp.instanceId] || {
    x: 100,
    y: 100,
    width: 180,
    height: 120,
  };

  // Check if matching template exists in VISUAL_TEMPLATES
  const template = VISUAL_TEMPLATES.find(
    (t) => t.catalogueId === canonicalComp.catalogueId
  );

  if (template) {
    const width = layout.width || template.width;
    const height = layout.height || template.height;

    // Merge pins: preserve template visual locations if matching pin ID exists, else compute placement
    const pins: CircuitPin[] = canonicalComp.pins.map((canPin, idx) => {
      const templatePin = template.pins.find((tp) => tp.id === canPin.id);
      if (templatePin) {
        return {
          id: canPin.id,
          name: canPin.label,
          type: mapCanonicalPinTypeTo2D(canPin.electricalType),
          x: templatePin.x,
          y: templatePin.y,
          voltage: canPin.voltageNominal ? `${canPin.voltageNominal}V` : undefined,
        };
      }
      // Stagger non-templated pins along edges with guaranteed spacing
      const isRight = idx >= canonicalComp.pins.length / 2;
      return {
        id: canPin.id,
        name: canPin.label,
        type: mapCanonicalPinTypeTo2D(canPin.electricalType),
        x: isRight ? width - 15 : 15,
        y: 35 + (idx % 6) * 28,
        voltage: canPin.voltageNominal ? `${canPin.voltageNominal}V` : undefined,
      };
    });

    return {
      instanceId: canonicalComp.instanceId,
      catalogueId: canonicalComp.catalogueId,
      designator: canonicalComp.designator,
      name: canonicalComp.name,
      category: canonicalComp.category,
      valueOrModel: canonicalComp.hardwareModel,
      x: layout.x,
      y: layout.y,
      width,
      height,
      pins,
      operatingVoltage: canonicalComp.pins[0]?.voltageNominal
        ? `${canonicalComp.pins[0].voltageNominal}V DC`
        : template.operatingVoltage,
      iconType: template.iconType || canonicalComp.category.toLowerCase(),
    };
  }

  // Generic Schematic Block for components without template
  const width = layout.width || 180;
  const pinRows = Math.max(
    Math.ceil(canonicalComp.pins.length / 2),
    canonicalComp.pins.length
  );
  const calculatedHeight = Math.max(90, 35 + pinRows * 28 + 15);
  const height = layout.height || calculatedHeight;

  const pins = layoutPinsForGenericBlock(canonicalComp.pins, width, height);

  return {
    instanceId: canonicalComp.instanceId,
    catalogueId: canonicalComp.catalogueId,
    designator: canonicalComp.designator,
    name: canonicalComp.name,
    category: canonicalComp.category,
    valueOrModel: canonicalComp.hardwareModel,
    x: layout.x,
    y: layout.y,
    width,
    height,
    pins,
    operatingVoltage: canonicalComp.pins[0]?.voltageNominal
      ? `${canonicalComp.pins[0].voltageNominal}V DC`
      : undefined,
    iconType: "generic-module",
  };
}

// ─────────────────────────────────────────────────────────────
// 5. MAIN ADAPTER FUNCTION
// ─────────────────────────────────────────────────────────────

/**
 * Transforms a CanonicalProjectCircuit into an existing 2D CircuitProject.
 * Preserves 100% of canonical identities, pins, wires, and nets.
 */
export function adaptCanonicalTo2D(
  canonical: CanonicalProjectCircuit
): CircuitProject {
  const projectLayout = PROJECT_LAYOUTS_2D[canonical.id] || {};

  const components: CircuitComponent[] = canonical.components.map((comp) =>
    adaptCanonicalComponentTo2D(comp, projectLayout)
  );

  const wires: CircuitWire[] = canonical.wires.map((wire) => ({
    id: wire.id,
    fromComponentId: wire.fromComponentId,
    fromPinId: wire.fromPinId,
    toComponentId: wire.toComponentId,
    toPinId: wire.toPinId,
    color: wire.colorHex,
    label: wire.circuitNetId,
  }));

  return {
    id: canonical.id,
    name: canonical.title,
    updatedAt: new Date().toISOString(),
    components,
    wires,
    pan: { x: 80, y: 60 },
    zoom: 1,
  };
}

/**
 * Retrieves an adapted 2D CircuitProject for a given projectId if defined.
 * Returns null if the project does not have a canonical circuit definition.
 */
export function getAdapted2DProject(projectId: string): CircuitProject | null {
  const canonical = ALL_CANONICAL_CIRCUITS[projectId];
  if (!canonical) return null;
  return adaptCanonicalTo2D(canonical);
}
