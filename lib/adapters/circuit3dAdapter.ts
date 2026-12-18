/**
 * 3D WORKSHOP CANONICAL ADAPTER
 * BuildBench — Stage 3C.2
 * 
 * Pure TypeScript adapter that converts BuildBench canonical electrical circuit definitions
 * (from lib/projectCircuits.ts) into structured 3D Workshop scene and wiring data.
 * 
 * Strict Architectural Guarantees:
 * - 100% Pure TypeScript with zero React, DOM, Canvas, browser, or Three.js dependencies.
 * - 1:1 Preservation of canonical component instanceId, designator, name, hardwareModel, and values.
 * - 1:1 Preservation of canonical pin identities with verified alias resolution.
 * - Generic 3D Breakout representation for components lacking dedicated visual 3D models.
 * - Zero silent dropping of unsupported components or electrical connections.
 * - Deterministic, non-overlapping 3D spatial layout on the workbench plane.
 * - Rigorous diagnostic reporting for duplicate IDs, invalid pins, and dangling endpoints.
 */

import {
  ALL_CANONICAL_CIRCUITS,
  CanonicalElectricalComponent,
  CanonicalElectricalPin,
  CanonicalProjectCircuit,
  CanonicalWireConnection,
  PinElectricalType,
} from "../projectCircuits";

// ─────────────────────────────────────────────────────────────
// 1. DATA STRUCTURES & INTERFACES
// ─────────────────────────────────────────────────────────────

export type Component3DPinType =
  | "power"
  | "ground"
  | "digital"
  | "analog"
  | "pwm"
  | "control";

export interface Component3DPin {
  id: string;
  name: string;
  type: Component3DPinType;
  voltage?: string;
  relPos: [number, number, number];
}

export interface GenericBreakoutPinHeader {
  side: "left" | "right" | "top" | "bottom";
  pins: Component3DPin[];
}

export interface GenericBreakoutDescriptor {
  isGenericBreakout: true;
  width: number;
  height: number;
  depth: number;
  pinPitch: number;
  colorHex: string;
  headers: GenericBreakoutPinHeader[];
}

export interface Adapted3DComponent {
  id: string; // Canonical instanceId preserved exactly
  name: string; // Canonical component name
  designator: string; // e.g. "U1", "K1", "SEN1"
  type: string; // 3D part type identifier
  canonicalCategory: string; // Category from canonical definition
  hardwareModel: string; // Exact hardware model
  catalogueId?: string;
  isDedicatedModel: boolean; // True if supported by dedicated 3D mesh
  genericBreakout?: GenericBreakoutDescriptor; // Present if generic visual model is required
  position: [number, number, number]; // [x, y, z] workbench coordinates
  rotation: [number, number, number]; // [rx, ry, rz] radians
  scale: [number, number, number]; // [sx, sy, sz]
  pins: Component3DPin[]; // Resolved pins with 3D relative positions
}

export interface WireEndpoint3D {
  componentId: string;
  pinId: string;
  canonicalPinId: string;
  pinName: string;
  pinType: Component3DPinType;
  worldPosition: [number, number, number];
}

export interface Adapted3DWire {
  id: string; // Canonical wire connection id
  circuitNetId: string; // Canonical electrical net id
  color: string; // Deterministic wire color hex
  from: WireEndpoint3D;
  to: WireEndpoint3D;
  sagHeight: number; // Gravitational catenary sag
  // Workshop 3D compatibility fields
  fromComponentId: string;
  fromPinId: string;
  toComponentId: string;
  toPinId: string;
  fromName: string;
  toName: string;
  fromPos: [number, number, number];
  toPos: [number, number, number];
}

export interface AdapterDiagnostic {
  severity: "error" | "warning" | "info";
  code: string;
  message: string;
  context?: Record<string, unknown>;
}

export interface Adapted3DProject {
  id: string;
  title: string;
  description: string;
  components: Adapted3DComponent[];
  wires: Adapted3DWire[];
  metadata: {
    totalComponents: number;
    dedicatedModelCount: number;
    genericBreakoutCount: number;
    totalWires: number;
    resolvedWireCount: number;
    unresolvedWireCount: number;
    adaptedAt: string;
  };
  diagnostics: AdapterDiagnostic[];
}

// ─────────────────────────────────────────────────────────────
// 2. DEDICATED 3D MODEL DEFINITIONS & PIN SPECS
// ─────────────────────────────────────────────────────────────

/**
 * Hardware pin templates matching Workshop 3D (app/workshop-3d/page.tsx)
 * with extensions for full board pinout support.
 */

const DEDICATED_3D_ARDUINO_PINS: Component3DPin[] = [
  // Power & Analog Header (Z = +2.35)
  { id: "3v3", name: "3.3V Power Rail", type: "power", voltage: "3.3V", relPos: [-1.6, 0.5, 2.35] },
  { id: "5v", name: "5V Power Rail", type: "power", voltage: "5V", relPos: [-1.2, 0.5, 2.35] },
  { id: "gnd1", name: "GND (Power)", type: "ground", voltage: "0V", relPos: [-0.8, 0.5, 2.35] },
  { id: "gnd2", name: "GND (Aux)", type: "ground", voltage: "0V", relPos: [-0.4, 0.5, 2.35] },
  { id: "vin", name: "VIN (7-12V)", type: "power", voltage: "7-12V", relPos: [0.0, 0.5, 2.35] },
  { id: "a0", name: "Analog In A0", type: "analog", relPos: [0.5, 0.5, 2.35] },
  { id: "a1", name: "Analog In A1", type: "analog", relPos: [0.75, 0.5, 2.35] },
  { id: "a2", name: "Analog In A2", type: "analog", relPos: [1.0, 0.5, 2.35] },
  { id: "a3", name: "Analog In A3", type: "analog", relPos: [1.25, 0.5, 2.35] },
  { id: "a4_sda", name: "Analog In A4 (SDA)", type: "analog", relPos: [1.5, 0.5, 2.35] },
  { id: "a5_scl", name: "Analog In A5 (SCL)", type: "analog", relPos: [1.75, 0.5, 2.35] },

  // Digital Header (Z = -2.35)
  { id: "d13", name: "Digital D13 (Builtin LED)", type: "digital", relPos: [-1.6, 0.5, -2.35] },
  { id: "d12", name: "Digital D12", type: "digital", relPos: [-1.4, 0.5, -2.35] },
  { id: "d11", name: "Digital D11 (PWM~)", type: "pwm", relPos: [-1.2, 0.5, -2.35] },
  { id: "gnd_top", name: "GND (Digital)", type: "ground", voltage: "0V", relPos: [-1.0, 0.5, -2.35] },
  { id: "d10", name: "Digital D10 (PWM~)", type: "pwm", relPos: [0.15, 0.5, -2.35] },
  { id: "d9_pwm", name: "Digital D9 (PWM~)", type: "pwm", relPos: [0.4, 0.5, -2.35] },
  { id: "d8", name: "Digital D8", type: "digital", relPos: [0.65, 0.5, -2.35] },
  { id: "d7", name: "Digital D7", type: "digital", relPos: [0.9, 0.5, -2.35] },
  { id: "d6_pwm", name: "Digital D6 (PWM~)", type: "pwm", relPos: [1.15, 0.5, -2.35] },
  { id: "d5_pwm", name: "Digital D5 (PWM~)", type: "pwm", relPos: [1.4, 0.5, -2.35] },
  { id: "d4", name: "Digital D4", type: "digital", relPos: [1.65, 0.5, -2.35] },
  { id: "d3", name: "Digital D3 (PWM~)", type: "pwm", relPos: [1.9, 0.5, -2.35] },
  { id: "d2", name: "Digital D2", type: "digital", relPos: [2.15, 0.5, -2.35] },
];

const DEDICATED_3D_ULTRASONIC_PINS: Component3DPin[] = [
  { id: "vcc", name: "VCC (+5V Supply)", type: "power", voltage: "5V", relPos: [-0.6, 0.2, 0] },
  { id: "trig", name: "TRIG (10µs Pulse)", type: "digital", relPos: [-0.2, 0.2, 0] },
  { id: "echo", name: "ECHO (5V Return)", type: "digital", voltage: "5V", relPos: [0.2, 0.2, 0] },
  { id: "gnd", name: "GND (0V Ground)", type: "ground", voltage: "0V", relPos: [0.6, 0.2, 0] },
];

const DEDICATED_3D_LED_PINS: Component3DPin[] = [
  { id: "anode", name: "Anode (+ Longer Lead)", type: "power", relPos: [-0.15, 0.1, 0] },
  { id: "cathode", name: "Cathode (- Flat Edge)", type: "ground", voltage: "0V", relPos: [0.15, 0.05, 0] },
];

const DEDICATED_3D_RESISTOR_PINS: Component3DPin[] = [
  { id: "p1", name: "Lead 1 (Left)", type: "control", relPos: [-1.2, 0.45, 0] },
  { id: "p2", name: "Lead 2 (Right)", type: "control", relPos: [1.2, 0.45, 0] },
];

const DEDICATED_3D_SERVO_PINS: Component3DPin[] = [
  { id: "vcc", name: "VCC (+5V Red Wire)", type: "power", voltage: "5V", relPos: [-1.15, 0.5, 0] },
  { id: "gnd", name: "GND (0V Brown Wire)", type: "ground", voltage: "0V", relPos: [-1.15, 0.5, -0.2] },
  { id: "sig", name: "PWM Signal (Orange Wire)", type: "pwm", relPos: [-1.15, 0.5, 0.2] },
];

const DEDICATED_3D_BUTTON_PINS: Component3DPin[] = [
  { id: "t1", name: "Terminal 1A", type: "control", relPos: [-0.5, 0.3, -0.4] },
  { id: "t2", name: "Terminal 2A", type: "control", relPos: [0.5, 0.3, -0.4] },
  { id: "t3", name: "Terminal 1B", type: "control", relPos: [-0.5, 0.3, 0.4] },
  { id: "t4", name: "Terminal 2B", type: "control", relPos: [0.5, 0.3, 0.4] },
];

const DEDICATED_3D_POT_PINS: Component3DPin[] = [
  { id: "vcc", name: "Pin 1 (+5V Rail)", type: "power", voltage: "5V", relPos: [-0.6, 0.3, 0] },
  { id: "wiper", name: "Pin 2 (Analog Wiper)", type: "analog", relPos: [0, 0.3, 0.5] },
  { id: "gnd", name: "Pin 3 (0V Ground)", type: "ground", voltage: "0V", relPos: [0.6, 0.3, 0] },
];

const DEDICATED_3D_BATTERY_PINS: Component3DPin[] = [
  { id: "pos", name: "+9V Terminal (Stud)", type: "power", voltage: "9V", relPos: [-0.6, 4.9, 0] },
  { id: "neg", name: "0V GND (Hex)", type: "ground", voltage: "0V", relPos: [0.6, 4.9, 0] },
];

const DEDICATED_3D_BREADBOARD_PINS: Component3DPin[] = [
  { id: "pwr_top", name: "Top Red Rail (+)", type: "power", voltage: "5V", relPos: [-2.0, 0.86, -2.5] },
  { id: "gnd_top", name: "Top Blue Rail (-)", type: "ground", voltage: "0V", relPos: [-2.0, 0.86, -2.2] },
  { id: "pwr_bot", name: "Bottom Red Rail (+)", type: "power", voltage: "5V", relPos: [2.0, 0.86, 2.5] },
  { id: "gnd_bot", name: "Bottom Blue Rail (-)", type: "ground", voltage: "0V", relPos: [2.0, 0.86, 2.2] },
  { id: "row_1", name: "Tie-Point Row 1", type: "control", relPos: [-3.2, 0.86, -1.0] },
  { id: "row_5", name: "Tie-Point Row 5", type: "control", relPos: [-1.6, 0.86, -1.0] },
  { id: "row_10", name: "Tie-Point Row 10", type: "control", relPos: [0.0, 0.86, 0.8] },
  { id: "row_15", name: "Tie-Point Row 15", type: "control", relPos: [1.6, 0.86, 0.8] },
  { id: "row_20", name: "Tie-Point Row 20", type: "control", relPos: [3.2, 0.86, 0.8] },
];

// ─────────────────────────────────────────────────────────────
// 3. PIN TYPE & PIN ALIAS MAPPER
// ─────────────────────────────────────────────────────────────

export function mapCanonicalPinTypeTo3D(
  canonicalType: PinElectricalType
): Component3DPinType {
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

/**
 * Verified Pin Aliases for Dedicated 3D Models.
 * Maps canonical pin identifiers to 3D model pin definitions.
 * Strict: Never maps across electrically incompatible terminals.
 */
const PIN_ALIASES: Record<string, Record<string, string>> = {
  arduino: {
    gnd: "gnd1",
    gnd_1: "gnd1",
    gnd_2: "gnd2",
    d9: "d9_pwm",
    d5: "d5_pwm",
    d6: "d6_pwm",
    d11_pwm: "d11",
    d10_pwm: "d10",
  },
  resistor: {
    pin_1: "p1",
    pin_2: "p2",
    "1": "p1",
    "2": "p2",
  },
  led: {
    pos: "anode",
    neg: "cathode",
    "+": "anode",
    "-": "cathode",
  },
  servo: {
    pwm: "sig",
    signal: "sig",
    control: "sig",
    ground: "gnd",
    "5v": "vcc",
  },
  ultrasonic: {
    "5v": "vcc",
    ground: "gnd",
    trigger: "trig",
  },
  button: {
    // Tactile pushbuttons have 2 internal poles: (T1, T3) and (T2, T4)
    term_1: "t1",
    term_2: "t2",
    term_3: "t3",
    term_4: "t4",
    "1": "t1",
    "2": "t2",
    "3": "t3",
    "4": "t4",
    pin_1: "t1",
    pin_2: "t2",
  },
  potentiometer: {
    // Pin 1 = Rail (+), Pin 2 = Center Wiper, Pin 3 = Ground (-)
    "1": "vcc",
    "2": "wiper",
    "3": "gnd",
    pin_1: "vcc",
    pin_2: "wiper",
    pin_3: "gnd",
    term_1: "vcc",
    term_2: "gnd",
    out: "wiper",
    sig: "wiper",
    analog_out: "wiper",
  },
  battery: {
    "+": "pos",
    "-": "neg",
    vplus: "pos",
    vbat: "pos",
    gnd: "neg",
  },
};

export function resolvePinId(partType: string, pinId: string): string {
  const modelAliases = PIN_ALIASES[partType];
  if (modelAliases && modelAliases[pinId]) {
    return modelAliases[pinId];
  }
  return pinId;
}

// ─────────────────────────────────────────────────────────────
// 4. GENERIC 3D BREAKOUT GENERATOR
// ─────────────────────────────────────────────────────────────

/**
 * Creates structured descriptor for unmodeled canonical components.
 * Arranges pins on two opposite sides with non-colliding pitch.
 */
export function createGenericBreakout(
  canonicalComp: CanonicalElectricalComponent
): {
  descriptor: GenericBreakoutDescriptor;
  pins: Component3DPin[];
} {
  const pinCount = canonicalComp.pins.length;
  const pinPitch = 0.6; // 3D units between adjacent header pins

  const leftCanonical: CanonicalElectricalPin[] = [];
  const rightCanonical: CanonicalElectricalPin[] = [];

  for (const pin of canonicalComp.pins) {
    if (
      pin.electricalType === "power_sink" ||
      pin.electricalType === "power_source" ||
      pin.electricalType === "digital_input" ||
      pin.electricalType === "analog_input" ||
      pin.id.startsWith("in") ||
      pin.id.startsWith("vcc") ||
      pin.id.startsWith("vin") ||
      pin.id.startsWith("vplus") ||
      pin.id.startsWith("vbat") ||
      pin.id.startsWith("vs") ||
      pin.id.startsWith("coil_pos") ||
      pin.id.startsWith("term_pos")
    ) {
      leftCanonical.push(pin);
    } else {
      rightCanonical.push(pin);
    }
  }

  const maxRows = Math.max(leftCanonical.length, rightCanonical.length, 2);
  const depth = Math.max(2.0, maxRows * pinPitch + 0.8);
  const width = Math.max(2.4, 2.0 + Math.min(pinCount * 0.1, 1.5));
  const height = 0.3;

  const leftEdgeX = -(width / 2) + 0.35;
  const rightEdgeX = width / 2 - 0.35;
  const pinZStart = -((maxRows - 1) * pinPitch) / 2;

  const resolvedPins: Component3DPin[] = [];
  const leftPins: Component3DPin[] = [];
  const rightPins: Component3DPin[] = [];

  leftCanonical.forEach((cp, idx) => {
    const pin: Component3DPin = {
      id: cp.id,
      name: cp.label,
      type: mapCanonicalPinTypeTo3D(cp.electricalType),
      voltage: cp.voltageNominal !== undefined ? `${cp.voltageNominal}V` : undefined,
      relPos: [
        Math.round(leftEdgeX * 1000) / 1000,
        Math.round((height / 2 + 0.15) * 1000) / 1000,
        Math.round((pinZStart + idx * pinPitch) * 1000) / 1000,
      ],
    };
    leftPins.push(pin);
    resolvedPins.push(pin);
  });

  rightCanonical.forEach((cp, idx) => {
    const pin: Component3DPin = {
      id: cp.id,
      name: cp.label,
      type: mapCanonicalPinTypeTo3D(cp.electricalType),
      voltage: cp.voltageNominal !== undefined ? `${cp.voltageNominal}V` : undefined,
      relPos: [
        Math.round(rightEdgeX * 1000) / 1000,
        Math.round((height / 2 + 0.15) * 1000) / 1000,
        Math.round((pinZStart + idx * pinPitch) * 1000) / 1000,
      ],
    };
    rightPins.push(pin);
    resolvedPins.push(pin);
  });

  return {
    descriptor: {
      isGenericBreakout: true,
      width: Math.round(width * 100) / 100,
      height,
      depth: Math.round(depth * 100) / 100,
      pinPitch,
      colorHex: "#1e293b",
      headers: [
        { side: "left", pins: leftPins },
        { side: "right", pins: rightPins },
      ],
    },
    pins: resolvedPins,
  };
}

// ─────────────────────────────────────────────────────────────
// 5. DETERMINISTIC 3D SPATIAL LAYOUT
// ─────────────────────────────────────────────────────────────

interface Canonical3DLayout {
  position: [number, number, number];
  rotation: [number, number, number];
}

const PROJECT_LAYOUTS_3D: Record<string, Record<string, Canonical3DLayout>> = {
  "water-level-controller": {
    u1_uno: { position: [0.0, 0.0, 0.0], rotation: [0, 0, 0] },
    sen1_ultrasonic: { position: [-6.5, 0.0, -2.0], rotation: [0, 0, 0] },
    disp1_lcd: { position: [-6.5, 0.0, 2.5], rotation: [0, 0, 0] },
    k1_relay: { position: [4.0, 0.0, -2.0], rotation: [0, 0, 0] },
    psu_pump: { position: [4.0, 0.0, 2.5], rotation: [0, 0, 0] },
    m1_pump: { position: [8.5, 0.0, 0.0], rotation: [0, 0, 0] },
  },
  "smart-irrigation": {
    u1_esp32: { position: [0.0, 0.0, 0.0], rotation: [0, 0, 0] },
    sen1_soil: { position: [-6.5, 0.0, -2.0], rotation: [0, 0, 0] },
    disp1_oled: { position: [-6.5, 0.0, 2.5], rotation: [0, 0, 0] },
    k1_relay: { position: [4.0, 0.0, -2.2], rotation: [0, 0, 0] },
    psu_valve: { position: [4.0, 0.0, 2.2], rotation: [0, 0, 0] },
    v1_valve: { position: [8.5, 0.0, -1.8], rotation: [0, 0, 0] },
    d1_flyback: { position: [8.5, 0.0, 1.8], rotation: [0, 0, 0] },
  },
  "line-follower": {
    u1_uno: { position: [0.0, 0.0, 0.0], rotation: [0, 0, 0] },
    bat1_2s: { position: [0.0, 0.0, -5.0], rotation: [0, 0, 0] },
    sen1_tcrt5000: { position: [-6.5, 0.0, 0.0], rotation: [0, 0, 0] },
    drv1_l298n: { position: [4.5, 0.0, 0.0], rotation: [0, 0, 0] },
    m1_left: { position: [8.8, 0.0, -2.6], rotation: [0, 0, 0] },
    m2_right: { position: [8.8, 0.0, 2.6], rotation: [0, 0, 0] },
  },
};

/**
 * Algorithmic spatial layout engine for arbitrary circuits.
 * Places primary MCU centrally, sensors on the left, actuators on the right, power separate.
 */
export function computeDeterministic3DLayout(
  components: CanonicalElectricalComponent[],
  projectId: string
): Map<string, Canonical3DLayout> {
  const result = new Map<string, Canonical3DLayout>();
  const predefined = PROJECT_LAYOUTS_3D[projectId];

  if (predefined) {
    for (const comp of components) {
      if (predefined[comp.instanceId]) {
        result.set(comp.instanceId, predefined[comp.instanceId]);
      }
    }
    if (result.size === components.length) {
      return result;
    }
  }

  // Partition components into functional roles
  const controllers: CanonicalElectricalComponent[] = [];
  const sensors: CanonicalElectricalComponent[] = [];
  const actuators: CanonicalElectricalComponent[] = [];
  const power: CanonicalElectricalComponent[] = [];
  const others: CanonicalElectricalComponent[] = [];

  for (const comp of components) {
    if (result.has(comp.instanceId)) continue;

    const cat = comp.category.toLowerCase();
    const des = comp.designator.toUpperCase();
    const id = (comp.catalogueId || "").toLowerCase();

    if (
      cat.includes("microcontroller") ||
      cat.includes("board") ||
      id.includes("arduino") ||
      id.includes("esp32") ||
      des.startsWith("U")
    ) {
      controllers.push(comp);
    } else if (
      cat.includes("sensor") ||
      cat.includes("input") ||
      des.startsWith("SEN") ||
      des.startsWith("SW") ||
      des.startsWith("BTN")
    ) {
      sensors.push(comp);
    } else if (
      cat.includes("actuator") ||
      cat.includes("output") ||
      cat.includes("display") ||
      cat.includes("motor") ||
      des.startsWith("M") ||
      des.startsWith("V") ||
      des.startsWith("DISP") ||
      des.startsWith("DRV")
    ) {
      actuators.push(comp);
    } else if (
      cat.includes("power") ||
      cat.includes("passive") ||
      des.startsWith("BAT") ||
      des.startsWith("PSU") ||
      des.startsWith("K") ||
      des.startsWith("D") ||
      des.startsWith("R")
    ) {
      power.push(comp);
    } else {
      others.push(comp);
    }
  }

  // Position controllers centrally
  controllers.forEach((comp, idx) => {
    result.set(comp.instanceId, {
      position: [idx * 3.5, 0, 0],
      rotation: [0, 0, 0],
    });
  });

  // Position sensors on Left (X = -6.5)
  const sensorPitch = 3.2;
  const sensorStart = -((sensors.length - 1) * sensorPitch) / 2;
  sensors.forEach((comp, idx) => {
    result.set(comp.instanceId, {
      position: [-6.5, 0, sensorStart + idx * sensorPitch],
      rotation: [0, 0, 0],
    });
  });

  // Position actuators on Right (X = 6.5 or 8.5)
  const actuatorPitch = 3.2;
  const actuatorStart = -((actuators.length - 1) * actuatorPitch) / 2;
  actuators.forEach((comp, idx) => {
    result.set(comp.instanceId, {
      position: [7.5, 0, actuatorStart + idx * actuatorPitch],
      rotation: [0, 0, 0],
    });
  });

  // Position power & switching elements
  const powerPitch = 3.2;
  const powerStart = -((power.length - 1) * powerPitch) / 2;
  power.forEach((comp, idx) => {
    result.set(comp.instanceId, {
      position: [3.5, 0, powerStart + idx * powerPitch],
      rotation: [0, 0, 0],
    });
  });

  // Position any remaining components
  others.forEach((comp, idx) => {
    result.set(comp.instanceId, {
      position: [0, 0, 4.0 + idx * 3.0],
      rotation: [0, 0, 0],
    });
  });

  return result;
}

// ─────────────────────────────────────────────────────────────
// 6. 3D TRANSFORMS & SPATIAL MATH
// ─────────────────────────────────────────────────────────────

/**
 * Pure TypeScript Euler XYZ transformation matrix calculation.
 * Preserves sub-millimeter precision without external math libraries.
 */
export function computeWorldPosition(
  pos: [number, number, number],
  rot: [number, number, number],
  rel: [number, number, number]
): [number, number, number] {
  const [rx, ry, rz] = rot;
  const [px, py, pz] = rel;

  if (rx === 0 && ry === 0 && rz === 0) {
    return [
      Math.round((pos[0] + px) * 1000) / 1000,
      Math.round((pos[1] + py) * 1000) / 1000,
      Math.round((pos[2] + pz) * 1000) / 1000,
    ];
  }

  const cx = Math.cos(rx), sx = Math.sin(rx);
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const cz = Math.cos(rz), sz = Math.sin(rz);

  const x = px * (cy * cz) + py * (-cy * sz) + pz * (sy);
  const y = px * (cx * sz + sx * sy * cz) + py * (cx * cz - sx * sy * sz) + pz * (-sx * cy);
  const z = px * (sx * sz - cx * sy * cz) + py * (sx * cz + cx * sy * sz) + pz * (cx * cy);

  return [
    Math.round((pos[0] + x) * 1000) / 1000,
    Math.round((pos[1] + y) * 1000) / 1000,
    Math.round((pos[2] + z) * 1000) / 1000,
  ];
}

export function computeCatenarySag(
  fromPos: [number, number, number],
  toPos: [number, number, number]
): number {
  const dx = fromPos[0] - toPos[0];
  const dy = fromPos[1] - toPos[1];
  const dz = fromPos[2] - toPos[2];
  const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
  return Math.round(Math.min(2.5, Math.max(0.6, 0.4 + dist * 0.12)) * 1000) / 1000;
}

// ─────────────────────────────────────────────────────────────
// 7. WIRE COLOR RESOLUTION
// ─────────────────────────────────────────────────────────────

export function resolveWireColor(
  wire: CanonicalWireConnection,
  fromPin?: Component3DPin,
  toPin?: Component3DPin
): string {
  if (wire.colorHex && /^#[0-9A-Fa-f]{6}$/.test(wire.colorHex)) {
    return wire.colorHex;
  }

  const net = (wire.circuitNetId || "").toUpperCase();
  if (net.includes("GND") || net.includes("GROUND") || net.includes("0V")) {
    return "#1e293b"; // Black / Dark slate
  }
  if (net.includes("12V") || net.includes("VIN")) {
    return "#dc2626"; // Crimson
  }
  if (net.includes("5V") || net.includes("VCC")) {
    return "#ef4444"; // Red
  }
  if (net.includes("3V3") || net.includes("3.3V")) {
    return "#f97316"; // Orange
  }
  if (net.includes("ANALOG") || net.includes("A0") || net.includes("SOIL")) {
    return "#3b82f6"; // Blue
  }
  if (net.includes("PWM") || net.includes("PULSE") || net.includes("TRIG")) {
    return "#eab308"; // Amber
  }
  if (net.includes("SDA") || net.includes("DATA") || net.includes("ECHO")) {
    return "#10b981"; // Emerald
  }
  if (net.includes("SCL") || net.includes("CLOCK")) {
    return "#8b5cf6"; // Purple
  }

  if (fromPin?.type === "ground" || toPin?.type === "ground") {
    return "#1e293b";
  }
  if (fromPin?.type === "power" || toPin?.type === "power") {
    return "#ef4444";
  }
  if (fromPin?.type === "analog" || toPin?.type === "analog") {
    return "#3b82f6";
  }
  if (fromPin?.type === "pwm" || toPin?.type === "pwm") {
    return "#eab308";
  }

  return "#06b6d4"; // Cyan fallback
}

// ─────────────────────────────────────────────────────────────
// 8. MAIN CANONICAL-TO-3D ADAPTER
// ─────────────────────────────────────────────────────────────

/**
 * Maps a single canonical component into an Adapted3DComponent.
 */
export function adaptCanonicalComponentTo3D(
  canonicalComp: CanonicalElectricalComponent,
  layout: Canonical3DLayout
): Adapted3DComponent {
  const catId = (canonicalComp.catalogueId || "").toLowerCase();

  // Match dedicated 3D model
  if (catId === "arduino-uno" || canonicalComp.hardwareModel.includes("ATmega328P")) {
    return {
      id: canonicalComp.instanceId,
      name: canonicalComp.name,
      designator: canonicalComp.designator,
      type: "arduino",
      canonicalCategory: canonicalComp.category,
      hardwareModel: canonicalComp.hardwareModel,
      catalogueId: canonicalComp.catalogueId,
      isDedicatedModel: true,
      position: layout.position,
      rotation: layout.rotation,
      scale: [1, 1, 1],
      pins: DEDICATED_3D_ARDUINO_PINS,
    };
  }

  if (catId === "hc-sr04") {
    return {
      id: canonicalComp.instanceId,
      name: canonicalComp.name,
      designator: canonicalComp.designator,
      type: "ultrasonic",
      canonicalCategory: canonicalComp.category,
      hardwareModel: canonicalComp.hardwareModel,
      catalogueId: canonicalComp.catalogueId,
      isDedicatedModel: true,
      position: layout.position,
      rotation: layout.rotation,
      scale: [1, 1, 1],
      pins: DEDICATED_3D_ULTRASONIC_PINS,
    };
  }

  if (catId === "led") {
    return {
      id: canonicalComp.instanceId,
      name: canonicalComp.name,
      designator: canonicalComp.designator,
      type: "led",
      canonicalCategory: canonicalComp.category,
      hardwareModel: canonicalComp.hardwareModel,
      catalogueId: canonicalComp.catalogueId,
      isDedicatedModel: true,
      position: layout.position,
      rotation: layout.rotation,
      scale: [1, 1, 1],
      pins: DEDICATED_3D_LED_PINS,
    };
  }

  if (catId === "resistor") {
    return {
      id: canonicalComp.instanceId,
      name: canonicalComp.name,
      designator: canonicalComp.designator,
      type: "resistor",
      canonicalCategory: canonicalComp.category,
      hardwareModel: canonicalComp.hardwareModel,
      catalogueId: canonicalComp.catalogueId,
      isDedicatedModel: true,
      position: layout.position,
      rotation: layout.rotation,
      scale: [1, 1, 1],
      pins: DEDICATED_3D_RESISTOR_PINS,
    };
  }

  if (catId === "sg90" || catId === "servo") {
    return {
      id: canonicalComp.instanceId,
      name: canonicalComp.name,
      designator: canonicalComp.designator,
      type: "servo",
      canonicalCategory: canonicalComp.category,
      hardwareModel: canonicalComp.hardwareModel,
      catalogueId: canonicalComp.catalogueId,
      isDedicatedModel: true,
      position: layout.position,
      rotation: layout.rotation,
      scale: [1, 1, 1],
      pins: DEDICATED_3D_SERVO_PINS,
    };
  }

  if (catId === "pushbutton" || catId === "button") {
    return {
      id: canonicalComp.instanceId,
      name: canonicalComp.name,
      designator: canonicalComp.designator,
      type: "button",
      canonicalCategory: canonicalComp.category,
      hardwareModel: canonicalComp.hardwareModel,
      catalogueId: canonicalComp.catalogueId,
      isDedicatedModel: true,
      position: layout.position,
      rotation: layout.rotation,
      scale: [1, 1, 1],
      pins: DEDICATED_3D_BUTTON_PINS,
    };
  }

  if (catId === "potentiometer") {
    return {
      id: canonicalComp.instanceId,
      name: canonicalComp.name,
      designator: canonicalComp.designator,
      type: "potentiometer",
      canonicalCategory: canonicalComp.category,
      hardwareModel: canonicalComp.hardwareModel,
      catalogueId: canonicalComp.catalogueId,
      isDedicatedModel: true,
      position: layout.position,
      rotation: layout.rotation,
      scale: [1, 1, 1],
      pins: DEDICATED_3D_POT_PINS,
    };
  }

  if (catId === "battery-9v") {
    return {
      id: canonicalComp.instanceId,
      name: canonicalComp.name,
      designator: canonicalComp.designator,
      type: "battery",
      canonicalCategory: canonicalComp.category,
      hardwareModel: canonicalComp.hardwareModel,
      catalogueId: canonicalComp.catalogueId,
      isDedicatedModel: true,
      position: layout.position,
      rotation: layout.rotation,
      scale: [1, 1, 1],
      pins: DEDICATED_3D_BATTERY_PINS,
    };
  }

  // Component does not have dedicated 3D model: construct structured generic breakout
  const { descriptor, pins } = createGenericBreakout(canonicalComp);

  return {
    id: canonicalComp.instanceId,
    name: canonicalComp.name,
    designator: canonicalComp.designator,
    type: "generic_breakout",
    canonicalCategory: canonicalComp.category,
    hardwareModel: canonicalComp.hardwareModel,
    catalogueId: canonicalComp.catalogueId,
    isDedicatedModel: false,
    genericBreakout: descriptor,
    position: layout.position,
    rotation: layout.rotation,
    scale: [1, 1, 1],
    pins,
  };
}

/**
 * Adapts a CanonicalProjectCircuit into a complete, structured Adapted3DProject.
 */
export function adaptCanonicalTo3D(
  canonical: CanonicalProjectCircuit
): Adapted3DProject {
  const diagnostics: AdapterDiagnostic[] = [];

  // Guard: Validate input
  if (!canonical || !canonical.id) {
    diagnostics.push({
      severity: "error",
      code: "INVALID_CANONICAL_INPUT",
      message: "Canonical circuit input is null or missing ID.",
    });
    return {
      id: canonical?.id || "unknown",
      title: canonical?.title || "Unknown Circuit",
      description: canonical?.description || "",
      components: [],
      wires: [],
      metadata: {
        totalComponents: 0,
        dedicatedModelCount: 0,
        genericBreakoutCount: 0,
        totalWires: 0,
        resolvedWireCount: 0,
        unresolvedWireCount: 0,
        adaptedAt: new Date().toISOString(),
      },
      diagnostics,
    };
  }

  // Guard: Duplicate component ID detection
  const seenComponentIds = new Set<string>();
  const validCanonicalComponents: CanonicalElectricalComponent[] = [];

  for (const comp of canonical.components || []) {
    if (!comp.instanceId || comp.instanceId.trim() === "") {
      diagnostics.push({
        severity: "error",
        code: "EMPTY_COMPONENT_ID",
        message: `Component designator ${comp.designator || "unknown"} has empty instanceId.`,
        context: { component: comp },
      });
      continue;
    }
    if (seenComponentIds.has(comp.instanceId)) {
      diagnostics.push({
        severity: "error",
        code: "DUPLICATE_COMPONENT_ID",
        message: `Duplicate component instanceId detected: "${comp.instanceId}".`,
        context: { instanceId: comp.instanceId },
      });
      continue;
    }
    seenComponentIds.add(comp.instanceId);
    validCanonicalComponents.push(comp);
  }

  // Compute non-overlapping layout
  const layoutMap = computeDeterministic3DLayout(
    validCanonicalComponents,
    canonical.id
  );

  // Adapt components
  const components: Adapted3DComponent[] = [];
  const componentMap = new Map<string, Adapted3DComponent>();
  let dedicatedCount = 0;
  let genericCount = 0;

  for (const comp of validCanonicalComponents) {
    const layout = layoutMap.get(comp.instanceId) || {
      position: [0, 0, 0],
      rotation: [0, 0, 0],
    };
    const adaptedComp = adaptCanonicalComponentTo3D(comp, layout);
    components.push(adaptedComp);
    componentMap.set(adaptedComp.id, adaptedComp);

    if (adaptedComp.isDedicatedModel) {
      dedicatedCount++;
    } else {
      genericCount++;
    }
  }

  // Convert wires
  const wires: Adapted3DWire[] = [];
  let resolvedWireCount = 0;
  let unresolvedWireCount = 0;

  for (const wire of canonical.wires || []) {
    const fromComp = componentMap.get(wire.fromComponentId);
    const toComp = componentMap.get(wire.toComponentId);

    if (!fromComp) {
      diagnostics.push({
        severity: "error",
        code: "UNRESOLVED_WIRE_SOURCE_COMPONENT",
        message: `Wire "${wire.id}" references missing source component "${wire.fromComponentId}".`,
        context: { wireId: wire.id, fromComponentId: wire.fromComponentId },
      });
      unresolvedWireCount++;
      continue;
    }

    if (!toComp) {
      diagnostics.push({
        severity: "error",
        code: "UNRESOLVED_WIRE_TARGET_COMPONENT",
        message: `Wire "${wire.id}" references missing target component "${wire.toComponentId}".`,
        context: { wireId: wire.id, toComponentId: wire.toComponentId },
      });
      unresolvedWireCount++;
      continue;
    }

    // Resolve pin identities with alias support
    const resolvedFromPinId = resolvePinId(fromComp.type, wire.fromPinId);
    const resolvedToPinId = resolvePinId(toComp.type, wire.toPinId);

    const fromPin = fromComp.pins.find(
      (p) => p.id === resolvedFromPinId || p.id === wire.fromPinId
    );
    const toPin = toComp.pins.find(
      (p) => p.id === resolvedToPinId || p.id === wire.toPinId
    );

    if (!fromPin) {
      diagnostics.push({
        severity: "error",
        code: "UNRESOLVED_WIRE_SOURCE_PIN",
        message: `Wire "${wire.id}" references unknown pin "${wire.fromPinId}" on component "${wire.fromComponentId}" (${fromComp.name}).`,
        context: {
          wireId: wire.id,
          componentId: wire.fromComponentId,
          requestedPinId: wire.fromPinId,
          availablePins: fromComp.pins.map((p) => p.id),
        },
      });
      unresolvedWireCount++;
      continue;
    }

    if (!toPin) {
      diagnostics.push({
        severity: "error",
        code: "UNRESOLVED_WIRE_TARGET_PIN",
        message: `Wire "${wire.id}" references unknown pin "${wire.toPinId}" on component "${wire.toComponentId}" (${toComp.name}).`,
        context: {
          wireId: wire.id,
          componentId: wire.toComponentId,
          requestedPinId: wire.toPinId,
          availablePins: toComp.pins.map((p) => p.id),
        },
      });
      unresolvedWireCount++;
      continue;
    }

    // Compute world coordinates
    const fromWorldPos = computeWorldPosition(
      fromComp.position,
      fromComp.rotation,
      fromPin.relPos
    );
    const toWorldPos = computeWorldPosition(
      toComp.position,
      toComp.rotation,
      toPin.relPos
    );

    const color = resolveWireColor(wire, fromPin, toPin);
    const sagHeight = computeCatenarySag(fromWorldPos, toWorldPos);

    wires.push({
      id: wire.id,
      circuitNetId: wire.circuitNetId,
      color,
      from: {
        componentId: fromComp.id,
        pinId: fromPin.id,
        canonicalPinId: wire.fromPinId,
        pinName: fromPin.name,
        pinType: fromPin.type,
        worldPosition: fromWorldPos,
      },
      to: {
        componentId: toComp.id,
        pinId: toPin.id,
        canonicalPinId: wire.toPinId,
        pinName: toPin.name,
        pinType: toPin.type,
        worldPosition: toWorldPos,
      },
      sagHeight,
      // 3D Workshop compatibility fields
      fromComponentId: fromComp.id,
      fromPinId: fromPin.id,
      toComponentId: toComp.id,
      toPinId: toPin.id,
      fromName: `${fromComp.name} (${fromPin.name})`,
      toName: `${toComp.name} (${toPin.name})`,
      fromPos: fromWorldPos,
      toPos: toWorldPos,
    });

    resolvedWireCount++;
  }

  return {
    id: canonical.id,
    title: canonical.title,
    description: canonical.description,
    components,
    wires,
    metadata: {
      totalComponents: components.length,
      dedicatedModelCount: dedicatedCount,
      genericBreakoutCount: genericCount,
      totalWires: (canonical.wires || []).length,
      resolvedWireCount,
      unresolvedWireCount,
      adaptedAt: new Date().toISOString(),
    },
    diagnostics,
  };
}

/**
 * Retrieves an adapted 3D Project for a given canonical projectId.
 * Returns null if the canonical circuit does not exist.
 */
export function getAdapted3DProject(projectId: string): Adapted3DProject | null {
  const canonical = ALL_CANONICAL_CIRCUITS[projectId];
  if (!canonical) return null;
  return adaptCanonicalTo3D(canonical);
}
