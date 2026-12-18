import { ALL_COMPONENTS, ALL_PROJECTS } from "@/data/catalogueData";
import { PinDefinition } from "@/data/types";

export interface CircuitPin {
  id: string; // e.g. "pin-0", "pin-vcc"
  name: string; // e.g. "VCC", "GND", "D13"
  type: "power" | "ground" | "digital" | "analog" | "communication" | "pwm" | "control";
  x: number; // relative to component left (px)
  y: number; // relative to component top (px)
  voltage?: string;
}

export interface CircuitComponent {
  instanceId: string; // unique ID on canvas, e.g. "comp-1700000000"
  catalogueId?: string; // e.g. "arduino-uno", "hc-sr04"
  designator: string; // e.g. "U1", "R1", "C1", "M1"
  name: string;
  category: string;
  valueOrModel: string; // e.g. "220Ω", "ATmega328P", "5V"
  x: number; // canvas coordinate X
  y: number; // canvas coordinate Y
  width: number;
  height: number;
  pins: CircuitPin[];
  operatingVoltage?: string;
  iconType?: string;
}

export interface CircuitWire {
  id: string; // e.g. "wire-1700000000"
  fromComponentId: string;
  fromPinId: string;
  toComponentId: string;
  toPinId: string;
  color: string; // e.g. "#ef4444" (red), "#000000" (black), "#3b82f6" (blue)
  label?: string;
}

export interface CircuitValidationAlert {
  id: string;
  type: "short-circuit" | "voltage-hazard" | "missing-ground" | "missing-power" | "floating-pin";
  severity: "error" | "warning" | "info";
  title: string;
  description: string;
  componentIds: string[];
}

export interface CircuitProject {
  id: string;
  name: string;
  updatedAt: string;
  components: CircuitComponent[];
  wires: CircuitWire[];
  pan: { x: number; y: number };
  zoom: number;
}

/**
 * Standard templates for generic circuit elements and catalogue components.
 */
export const COMPONENT_TEMPLATES: Array<Omit<CircuitComponent, "instanceId" | "x" | "y">> = [
  // --- Microcontrollers ---
  {
    catalogueId: "arduino-uno",
    designator: "U1",
    name: "Arduino Uno R3",
    category: "Microcontrollers",
    valueOrModel: "ATmega328P (5V)",
    width: 220,
    height: 160,
    operatingVoltage: "5V DC",
    pins: [
      { id: "vin", name: "VIN", type: "power", x: 15, y: 35, voltage: "7-12V" },
      { id: "5v", name: "5V", type: "power", x: 15, y: 60, voltage: "5V" },
      { id: "3v3", name: "3.3V", type: "power", x: 15, y: 85, voltage: "3.3V" },
      { id: "gnd1", name: "GND", type: "ground", x: 15, y: 110, voltage: "0V" },
      { id: "a0", name: "A0", type: "analog", x: 15, y: 135 },
      { id: "d2", name: "D2", type: "digital", x: 205, y: 35 },
      { id: "d3_pwm", name: "D3~", type: "pwm", x: 205, y: 60 },
      { id: "d9_pwm", name: "D9~", type: "pwm", x: 205, y: 85 },
      { id: "sda", name: "SDA", type: "communication", x: 205, y: 110 },
      { id: "scl", name: "SCL", type: "communication", x: 205, y: 135 },
    ],
  },
  {
    catalogueId: "esp32",
    designator: "U2",
    name: "ESP32 DevKit",
    category: "Microcontrollers",
    valueOrModel: "WROOM-32 (3.3V)",
    width: 200,
    height: 140,
    operatingVoltage: "3.3V DC",
    pins: [
      { id: "3v3", name: "3V3", type: "power", x: 15, y: 35, voltage: "3.3V" },
      { id: "gnd", name: "GND", type: "ground", x: 15, y: 60, voltage: "0V" },
      { id: "vin", name: "VIN", type: "power", x: 15, y: 85, voltage: "5V" },
      { id: "gpio21_sda", name: "G21 (SDA)", type: "communication", x: 185, y: 35 },
      { id: "gpio22_scl", name: "G22 (SCL)", type: "communication", x: 185, y: 60 },
      { id: "gpio4", name: "GPIO4", type: "digital", x: 185, y: 85 },
      { id: "gpio2", name: "GPIO2", type: "pwm", x: 185, y: 110 },
    ],
  },

  // --- Sensors ---
  {
    catalogueId: "hc-sr04",
    designator: "SEN1",
    name: "HC-SR04 Ultrasonic",
    category: "Sensors",
    valueOrModel: "Distance (5V TTL)",
    width: 170,
    height: 110,
    operatingVoltage: "5V DC",
    pins: [
      { id: "vcc", name: "VCC", type: "power", x: 15, y: 35, voltage: "5V" },
      { id: "trig", name: "TRIG", type: "digital", x: 15, y: 60 },
      { id: "echo", name: "ECHO", type: "digital", x: 155, y: 35, voltage: "5V" },
      { id: "gnd", name: "GND", type: "ground", x: 155, y: 60, voltage: "0V" },
    ],
  },
  {
    catalogueId: "bme280",
    designator: "SEN2",
    name: "BME280 Environmental",
    category: "Sensors",
    valueOrModel: "Temp/Hum/Press (I2C)",
    width: 160,
    height: 110,
    operatingVoltage: "3.3V DC",
    pins: [
      { id: "vin", name: "VIN", type: "power", x: 15, y: 35, voltage: "3.3V" },
      { id: "gnd", name: "GND", type: "ground", x: 15, y: 60, voltage: "0V" },
      { id: "scl", name: "SCL", type: "communication", x: 145, y: 35 },
      { id: "sda", name: "SDA", type: "communication", x: 145, y: 60 },
    ],
  },

  // --- Actuators & Motors ---
  {
    catalogueId: "sg90",
    designator: "M1",
    name: "SG90 Micro Servo",
    category: "Motors",
    valueOrModel: "5V Positional (PWM)",
    width: 160,
    height: 100,
    operatingVoltage: "5V DC",
    pins: [
      { id: "sig", name: "SIGNAL", type: "pwm", x: 15, y: 35 },
      { id: "vcc", name: "VCC (+5V)", type: "power", x: 15, y: 60, voltage: "5V" },
      { id: "gnd", name: "GND", type: "ground", x: 145, y: 48, voltage: "0V" },
    ],
  },
  {
    catalogueId: "dc-motor",
    designator: "M2",
    name: "Micro DC Gearmotor",
    category: "Motors",
    valueOrModel: "3-6V Brushed DC",
    width: 150,
    height: 80,
    operatingVoltage: "5V DC",
    pins: [
      { id: "pos", name: "MOTOR (+)", type: "control", x: 15, y: 40 },
      { id: "neg", name: "MOTOR (-)", type: "control", x: 135, y: 40 },
    ],
  },

  // --- Power & Passives ---
  {
    designator: "PWR1",
    name: "DC Power Supply (5V)",
    category: "Power Supplies",
    valueOrModel: "5.0V Regulated",
    width: 150,
    height: 80,
    operatingVoltage: "5V DC",
    pins: [
      { id: "vcc", name: "+5V VCC", type: "power", x: 15, y: 40, voltage: "5V" },
      { id: "gnd", name: "0V GND", type: "ground", x: 135, y: 40, voltage: "0V" },
    ],
  },
  {
    designator: "GND1",
    name: "Ground Rail (GND)",
    category: "Power Supplies",
    valueOrModel: "Common Ground 0V",
    width: 120,
    height: 70,
    operatingVoltage: "0V",
    pins: [{ id: "gnd", name: "GND", type: "ground", x: 60, y: 15, voltage: "0V" }],
  },
  {
    designator: "R1",
    name: "Resistor",
    category: "Resistors",
    valueOrModel: "220 Ω 1/4W",
    width: 140,
    height: 65,
    pins: [
      { id: "p1", name: "Pin 1", type: "control", x: 15, y: 35 },
      { id: "p2", name: "Pin 2", type: "control", x: 125, y: 35 },
    ],
  },
  {
    designator: "R2",
    name: "Pull-Up Resistor",
    category: "Resistors",
    valueOrModel: "10 kΩ 1/4W",
    width: 140,
    height: 65,
    pins: [
      { id: "p1", name: "Pin 1", type: "control", x: 15, y: 35 },
      { id: "p2", name: "Pin 2", type: "control", x: 125, y: 35 },
    ],
  },
  {
    designator: "C1",
    name: "Electrolytic Capacitor",
    category: "Capacitors",
    valueOrModel: "100 µF 25V",
    width: 130,
    height: 75,
    pins: [
      { id: "anode", name: "+ (Anode)", type: "power", x: 18, y: 45 },
      { id: "cathode", name: "- (Cathode)", type: "ground", x: 112, y: 45, voltage: "0V" },
    ],
  },
  {
    designator: "LED1",
    name: "5mm Indicator LED",
    category: "LEDs",
    valueOrModel: "Red (Vf = 2.0V)",
    width: 140,
    height: 75,
    pins: [
      { id: "anode", name: "+ (Anode)", type: "power", x: 18, y: 45 },
      { id: "cathode", name: "- (Cathode)", type: "ground", x: 122, y: 45, voltage: "0V" },
    ],
  },
  {
    catalogueId: "relay-module",
    designator: "K1",
    name: "5V Relay Module",
    category: "Switches",
    valueOrModel: "Optocoupled 250V/10A",
    width: 180,
    height: 120,
    operatingVoltage: "5V DC",
    pins: [
      { id: "vcc", name: "VCC", type: "power", x: 15, y: 35, voltage: "5V" },
      { id: "in", name: "IN", type: "digital", x: 15, y: 60 },
      { id: "gnd", name: "GND", type: "ground", x: 15, y: 85, voltage: "0V" },
      { id: "com", name: "COM", type: "control", x: 165, y: 35 },
      { id: "no", name: "NO", type: "control", x: 165, y: 60 },
      { id: "nc", name: "NC", type: "control", x: 165, y: 85 },
    ],
  },
  {
    catalogueId: "oled-096",
    designator: "DISP1",
    name: "SSD1306 0.96 OLED",
    category: "Displays",
    valueOrModel: "128x64 Monochrome I2C",
    width: 170,
    height: 110,
    operatingVoltage: "3.3V-5V",
    pins: [
      { id: "gnd", name: "GND", type: "ground", x: 15, y: 35, voltage: "0V" },
      { id: "vcc", name: "VCC", type: "power", x: 15, y: 60, voltage: "5V" },
      { id: "scl", name: "SCL", type: "communication", x: 155, y: 35 },
      { id: "sda", name: "SDA", type: "communication", x: 155, y: 60 },
    ],
  },
];

/**
 * Validates electronic circuits using deterministic electrical rules.
 */
export function validateCircuit(
  components: CircuitComponent[],
  wires: CircuitWire[]
): CircuitValidationAlert[] {
  const alerts: CircuitValidationAlert[] = [];

  if (components.length === 0) {
    return alerts;
  }

  // Map wire connections per pin
  const pinConnections = new Map<string, Array<{ compId: string; pinId: string; wireId: string }>>();
  const getPinKey = (compId: string, pinId: string) => `${compId}:${pinId}`;

  wires.forEach((w) => {
    const fromKey = getPinKey(w.fromComponentId, w.fromPinId);
    const toKey = getPinKey(w.toComponentId, w.toPinId);

    if (!pinConnections.has(fromKey)) pinConnections.set(fromKey, []);
    if (!pinConnections.has(toKey)) pinConnections.set(toKey, []);

    pinConnections.get(fromKey)!.push({ compId: w.toComponentId, pinId: w.toPinId, wireId: w.id });
    pinConnections.get(toKey)!.push({ compId: w.fromComponentId, pinId: w.fromPinId, wireId: w.id });
  });

  // 1. Direct Short-Circuit Check (Power pin connected directly to Ground pin)
  wires.forEach((w) => {
    const fromComp = components.find((c) => c.instanceId === w.fromComponentId);
    const toComp = components.find((c) => c.instanceId === w.toComponentId);
    if (!fromComp || !toComp) return;

    const fromPin = fromComp.pins.find((p) => p.id === w.fromPinId);
    const toPin = toComp.pins.find((p) => p.id === w.toPinId);
    if (!fromPin || !toPin) return;

    if (
      (fromPin.type === "power" && toPin.type === "ground") ||
      (fromPin.type === "ground" && toPin.type === "power")
    ) {
      alerts.push({
        id: `short-${w.id}`,
        type: "short-circuit",
        severity: "error",
        title: "Dead Short Circuit Detected!",
        description: `Direct low-impedance bridge between Power (${fromComp.name} ${fromPin.name}) and Ground (${toComp.name} ${toPin.name}). This will trigger overcurrent protection or destroy power rails.`,
        componentIds: [fromComp.instanceId, toComp.instanceId],
      });
    }
  });

  // 2. Logic-Level Voltage Incompatibility Check (5V output pin directly connected to 3.3V-only pin)
  wires.forEach((w) => {
    const fromComp = components.find((c) => c.instanceId === w.fromComponentId);
    const toComp = components.find((c) => c.instanceId === w.toComponentId);
    if (!fromComp || !toComp) return;

    const fromPin = fromComp.pins.find((p) => p.id === w.fromPinId);
    const toPin = toComp.pins.find((p) => p.id === w.toPinId);
    if (!fromPin || !toPin) return;

    // Check HC-SR04 ECHO (5V output) directly connected to ESP32 (3.3V input)
    if (
      (fromComp.catalogueId === "hc-sr04" && fromPin.id === "echo" && toComp.catalogueId === "esp32") ||
      (toComp.catalogueId === "hc-sr04" && toPin.id === "echo" && fromComp.catalogueId === "esp32")
    ) {
      alerts.push({
        id: `hazard-${w.id}`,
        type: "voltage-hazard",
        severity: "warning",
        title: "Logic Level Voltage Hazard (5V -> 3.3V)",
        description: `HC-SR04 Echo pin outputs 5V TTL pulses. The ESP32 GPIO inputs have a 3.6V absolute maximum rating. A resistive divider (1kΩ/2kΩ) or logic level shifter is required to prevent silicon breakdown.`,
        componentIds: [fromComp.instanceId, toComp.instanceId],
      });
    }
  });

  // 3. Missing Power / Ground Connections on Active Integrated Circuits
  components.forEach((comp) => {
    // Check if component is an active IC needing both power and ground
    const powerPin = comp.pins.find((p) => p.type === "power");
    const groundPin = comp.pins.find((p) => p.type === "ground");

    if (
      powerPin &&
      groundPin &&
      comp.category !== "Power Supplies" &&
      comp.category !== "Microcontrollers" &&
      comp.category !== "Boards"
    ) {
      const pKey = getPinKey(comp.instanceId, powerPin.id);
      const gKey = getPinKey(comp.instanceId, groundPin.id);

      const hasPowerConn = (pinConnections.get(pKey) || []).length > 0;
      const hasGroundConn = (pinConnections.get(gKey) || []).length > 0;

      if (!hasPowerConn) {
        alerts.push({
          id: `missing-pwr-${comp.instanceId}`,
          type: "missing-power",
          severity: "warning",
          title: `Unconnected Power: ${comp.name}`,
          description: `The power supply pin (${powerPin.name}) on ${comp.name} (${comp.designator}) is not wired. The component cannot operate without an active supply voltage.`,
          componentIds: [comp.instanceId],
        });
      }

      if (!hasGroundConn) {
        alerts.push({
          id: `missing-gnd-${comp.instanceId}`,
          type: "missing-ground",
          severity: "warning",
          title: `Floating Ground Reference: ${comp.name}`,
          description: `The ground reference pin (${groundPin.name}) on ${comp.name} (${comp.designator}) is unconnected. A common ground reference is mandatory for closed circuit current loops.`,
          componentIds: [comp.instanceId],
        });
      }
    }
  });

  // 4. Floating / Unconnected Components
  components.forEach((comp) => {
    const totalPins = comp.pins.length;
    let connectedPins = 0;
    comp.pins.forEach((p) => {
      const key = getPinKey(comp.instanceId, p.id);
      if ((pinConnections.get(key) || []).length > 0) connectedPins++;
    });

    if (connectedPins === 0 && components.length > 1) {
      alerts.push({
        id: `floating-${comp.instanceId}`,
        type: "floating-pin",
        severity: "info",
        title: `Isolated Component: ${comp.name}`,
        description: `${comp.name} (${comp.designator}) is placed on the canvas but has zero wire connections to any other circuit node.`,
        componentIds: [comp.instanceId],
      });
    }
  });

  return alerts;
}

/**
 * Loads project-specific circuit diagrams and netlists for 2D Circuit Studio.
 * Returns null if the project ID is unknown/invalid.
 */
export function getProjectCircuitData(projectId: string): {
  name: string;
  components: CircuitComponent[];
  wires: CircuitWire[];
} | null {
  const project = ALL_PROJECTS.find(
    (p) => p.id === projectId || p.id.toLowerCase() === projectId.toLowerCase()
  );
  if (!project) return null;

  // Specific curated netlists for key projects
  if (projectId === "water-level-controller") {
    const uno = COMPONENT_TEMPLATES.find((t) => t.catalogueId === "arduino-uno")!;
    const sonar = COMPONENT_TEMPLATES.find((t) => t.catalogueId === "hc-sr04")!;
    const relay = COMPONENT_TEMPLATES.find((t) => t.catalogueId === "relay-module")!;
    return {
      name: project.title,
      components: [
        { ...uno, instanceId: "comp-uno-1", x: 80, y: 120 },
        { ...sonar, instanceId: "comp-sonar-1", x: 420, y: 90 },
        { ...relay, instanceId: "comp-relay-1", x: 700, y: 110 },
      ],
      wires: [
        { id: "w-pwr-sonar", fromComponentId: "comp-uno-1", fromPinId: "5v", toComponentId: "comp-sonar-1", toPinId: "vcc", color: "#ef4444" },
        { id: "w-gnd-sonar", fromComponentId: "comp-uno-1", fromPinId: "gnd1", toComponentId: "comp-sonar-1", toPinId: "gnd", color: "#18181b" },
        { id: "w-trig", fromComponentId: "comp-uno-1", fromPinId: "d9_pwm", toComponentId: "comp-sonar-1", toPinId: "trig", color: "#3b82f6" },
        { id: "w-echo", fromComponentId: "comp-uno-1", fromPinId: "d2", toComponentId: "comp-sonar-1", toPinId: "echo", color: "#eab308" },
        { id: "w-pwr-relay", fromComponentId: "comp-uno-1", fromPinId: "5v", toComponentId: "comp-relay-1", toPinId: "vcc", color: "#ef4444" },
        { id: "w-gnd-relay", fromComponentId: "comp-uno-1", fromPinId: "gnd1", toComponentId: "comp-relay-1", toPinId: "gnd", color: "#18181b" },
        { id: "w-sig-relay", fromComponentId: "comp-uno-1", fromPinId: "d3_pwm", toComponentId: "comp-relay-1", toPinId: "in", color: "#10b981" },
      ],
    };
  }

  if (projectId === "smart-irrigation") {
    const esp = COMPONENT_TEMPLATES.find((t) => t.catalogueId === "esp32")!;
    const oled = COMPONENT_TEMPLATES.find((t) => t.catalogueId === "oled-096")!;
    const relay = COMPONENT_TEMPLATES.find((t) => t.catalogueId === "relay-module")!;
    return {
      name: project.title,
      components: [
        { ...esp, instanceId: "comp-esp32-1", x: 80, y: 120 },
        { ...oled, instanceId: "comp-oled-1", x: 400, y: 90 },
        { ...relay, instanceId: "comp-relay-1", x: 680, y: 110 },
      ],
      wires: [
        { id: "w-oled-pwr", fromComponentId: "comp-esp32-1", fromPinId: "3v3", toComponentId: "comp-oled-1", toPinId: "vcc", color: "#ef4444" },
        { id: "w-oled-gnd", fromComponentId: "comp-esp32-1", fromPinId: "gnd", toComponentId: "comp-oled-1", toPinId: "gnd", color: "#18181b" },
        { id: "w-oled-sda", fromComponentId: "comp-esp32-1", fromPinId: "gpio21_sda", toComponentId: "comp-oled-1", toPinId: "sda", color: "#3b82f6" },
        { id: "w-oled-scl", fromComponentId: "comp-esp32-1", fromPinId: "gpio22_scl", toComponentId: "comp-oled-1", toPinId: "scl", color: "#eab308" },
        { id: "w-relay-pwr", fromComponentId: "comp-esp32-1", fromPinId: "vin", toComponentId: "comp-relay-1", toPinId: "vcc", color: "#ef4444" },
        { id: "w-relay-gnd", fromComponentId: "comp-esp32-1", fromPinId: "gnd", toComponentId: "comp-relay-1", toPinId: "gnd", color: "#18181b" },
        { id: "w-relay-sig", fromComponentId: "comp-esp32-1", fromPinId: "gpio4", toComponentId: "comp-relay-1", toPinId: "in", color: "#10b981" },
      ],
    };
  }

  if (projectId === "line-follower") {
    const uno = COMPONENT_TEMPLATES.find((t) => t.catalogueId === "arduino-uno")!;
    const sonar = COMPONENT_TEMPLATES.find((t) => t.catalogueId === "hc-sr04")!;
    const servo = COMPONENT_TEMPLATES.find((t) => t.catalogueId === "sg90")!;
    return {
      name: project.title,
      components: [
        { ...uno, instanceId: "comp-uno-1", x: 80, y: 120 },
        { ...sonar, instanceId: "comp-sonar-1", x: 400, y: 90 },
        { ...servo, instanceId: "comp-servo-1", x: 680, y: 110 },
      ],
      wires: [
        { id: "w-sonar-pwr", fromComponentId: "comp-uno-1", fromPinId: "5v", toComponentId: "comp-sonar-1", toPinId: "vcc", color: "#ef4444" },
        { id: "w-sonar-gnd", fromComponentId: "comp-uno-1", fromPinId: "gnd1", toComponentId: "comp-sonar-1", toPinId: "gnd", color: "#18181b" },
        { id: "w-sonar-trig", fromComponentId: "comp-uno-1", fromPinId: "d9_pwm", toComponentId: "comp-sonar-1", toPinId: "trig", color: "#3b82f6" },
        { id: "w-sonar-echo", fromComponentId: "comp-uno-1", fromPinId: "d2", toComponentId: "comp-sonar-1", toPinId: "echo", color: "#eab308" },
        { id: "w-servo-pwr", fromComponentId: "comp-uno-1", fromPinId: "5v", toComponentId: "comp-servo-1", toPinId: "vcc", color: "#ef4444" },
        { id: "w-servo-gnd", fromComponentId: "comp-uno-1", fromPinId: "gnd1", toComponentId: "comp-servo-1", toPinId: "gnd", color: "#18181b" },
        { id: "w-servo-sig", fromComponentId: "comp-uno-1", fromPinId: "d3_pwm", toComponentId: "comp-servo-1", toPinId: "sig", color: "#f97316" },
      ],
    };
  }

  if (projectId === "solar-tracking") {
    const uno = COMPONENT_TEMPLATES.find((t) => t.catalogueId === "arduino-uno")!;
    const servo = COMPONENT_TEMPLATES.find((t) => t.catalogueId === "sg90")!;
    const res = COMPONENT_TEMPLATES.find((t) => t.designator === "R2")!;
    return {
      name: project.title,
      components: [
        { ...uno, instanceId: "comp-uno-1", x: 80, y: 120 },
        { ...servo, instanceId: "comp-servo-1", x: 400, y: 110 },
        { ...res, instanceId: "comp-res-1", x: 670, y: 130 },
      ],
      wires: [
        { id: "w-servo-pwr", fromComponentId: "comp-uno-1", fromPinId: "5v", toComponentId: "comp-servo-1", toPinId: "vcc", color: "#ef4444" },
        { id: "w-servo-gnd", fromComponentId: "comp-uno-1", fromPinId: "gnd1", toComponentId: "comp-servo-1", toPinId: "gnd", color: "#18181b" },
        { id: "w-servo-sig", fromComponentId: "comp-uno-1", fromPinId: "d9_pwm", toComponentId: "comp-servo-1", toPinId: "sig", color: "#f97316" },
        { id: "w-res-pwr", fromComponentId: "comp-uno-1", fromPinId: "5v", toComponentId: "comp-res-1", toPinId: "p1", color: "#ef4444" },
        { id: "w-res-sense", fromComponentId: "comp-res-1", fromPinId: "p2", toComponentId: "comp-uno-1", toPinId: "a0", color: "#3b82f6" },
      ],
    };
  }

  if (projectId === "wireless-weather-station") {
    const esp = COMPONENT_TEMPLATES.find((t) => t.catalogueId === "esp32")!;
    const bme = COMPONENT_TEMPLATES.find((t) => t.catalogueId === "bme280")!;
    const oled = COMPONENT_TEMPLATES.find((t) => t.catalogueId === "oled-096")!;
    return {
      name: project.title,
      components: [
        { ...esp, instanceId: "comp-esp32-1", x: 80, y: 120 },
        { ...bme, instanceId: "comp-bme-1", x: 390, y: 100 },
        { ...oled, instanceId: "comp-oled-1", x: 660, y: 100 },
      ],
      wires: [
        { id: "w-bme-pwr", fromComponentId: "comp-esp32-1", fromPinId: "3v3", toComponentId: "comp-bme-1", toPinId: "vin", color: "#ef4444" },
        { id: "w-bme-gnd", fromComponentId: "comp-esp32-1", fromPinId: "gnd", toComponentId: "comp-bme-1", toPinId: "gnd", color: "#18181b" },
        { id: "w-bme-sda", fromComponentId: "comp-esp32-1", fromPinId: "gpio21_sda", toComponentId: "comp-bme-1", toPinId: "sda", color: "#3b82f6" },
        { id: "w-bme-scl", fromComponentId: "comp-esp32-1", fromPinId: "gpio22_scl", toComponentId: "comp-bme-1", toPinId: "scl", color: "#eab308" },
        { id: "w-oled-pwr", fromComponentId: "comp-esp32-1", fromPinId: "3v3", toComponentId: "comp-oled-1", toPinId: "vcc", color: "#ef4444" },
        { id: "w-oled-gnd", fromComponentId: "comp-esp32-1", fromPinId: "gnd", toComponentId: "comp-oled-1", toPinId: "gnd", color: "#18181b" },
        { id: "w-oled-sda", fromComponentId: "comp-esp32-1", fromPinId: "gpio21_sda", toComponentId: "comp-oled-1", toPinId: "sda", color: "#3b82f6" },
        { id: "w-oled-scl", fromComponentId: "comp-esp32-1", fromPinId: "gpio22_scl", toComponentId: "comp-oled-1", toPinId: "scl", color: "#eab308" },
      ],
    };
  }

  // Fallback layout for any other project in ALL_PROJECTS
  const selectedComps: CircuitComponent[] = [];
  let currentX = 80;

  const hasEsp = project.componentsPreview.some(
    (c) => c.componentId === "esp32" || c.name.toLowerCase().includes("esp32")
  );
  const mcuTemplate = hasEsp
    ? COMPONENT_TEMPLATES.find((t) => t.catalogueId === "esp32")
    : COMPONENT_TEMPLATES.find((t) => t.catalogueId === "arduino-uno");

  if (mcuTemplate) {
    selectedComps.push({
      ...mcuTemplate,
      instanceId: `comp-${mcuTemplate.catalogueId}-1`,
      x: currentX,
      y: 120,
    });
    currentX += mcuTemplate.width + 80;
  }

  project.componentsPreview.forEach((item, idx) => {
    if (selectedComps.length >= 4) return;
    const match = COMPONENT_TEMPLATES.find(
      (t) =>
        (item.componentId && t.catalogueId === item.componentId) ||
        t.name.toLowerCase().includes(item.name.toLowerCase().split(" ")[0])
    );
    if (match && !selectedComps.some((c) => c.catalogueId === match.catalogueId && c.name === match.name)) {
      selectedComps.push({
        ...match,
        instanceId: `comp-${match.catalogueId || "item"}-${idx + 1}`,
        x: currentX,
        y: 100 + (idx % 2) * 20,
      });
      currentX += match.width + 60;
    }
  });

  return {
    name: project.title,
    components: selectedComps,
    wires: [],
  };
}
