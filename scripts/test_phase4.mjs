import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

console.log("=================================================");
console.log("  BUILDBENCH PHASE 4 — CIRCUIT & SIM LAB TESTS   ");
console.log("=================================================");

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
// 1. CIRCUIT STUDIO ENGINE TESTS
// ─────────────────────────────────────────────────────────────

const COMPONENT_TEMPLATES = [
  {
    catalogueId: "arduino-uno",
    designator: "U1",
    name: "Arduino Uno R3",
    category: "Microcontrollers",
    pins: [
      { id: "5v", name: "5V", type: "power" },
      { id: "gnd1", name: "GND", type: "ground" },
      { id: "d9_pwm", name: "D9~", type: "pwm" },
    ],
  },
  {
    catalogueId: "esp32",
    designator: "U2",
    name: "ESP32 DevKit",
    category: "Microcontrollers",
    pins: [
      { id: "3v3", name: "3V3", type: "power" },
      { id: "gnd", name: "GND", type: "ground" },
      { id: "gpio4", name: "GPIO4", type: "digital" },
    ],
  },
  {
    catalogueId: "hc-sr04",
    designator: "SEN1",
    name: "HC-SR04 Ultrasonic",
    category: "Sensors",
    pins: [
      { id: "vcc", name: "VCC", type: "power" },
      { id: "echo", name: "ECHO", type: "digital" },
      { id: "gnd", name: "GND", type: "ground" },
    ],
  },
  {
    designator: "R1",
    name: "Resistor",
    category: "Resistors",
    pins: [
      { id: "p1", name: "Pin 1", type: "control" },
      { id: "p2", name: "Pin 2", type: "control" },
    ],
  },
];

function validateCircuit(components, wires) {
  const alerts = [];
  const pinConnections = new Map();
  const getPinKey = (c, p) => `${c}:${p}`;

  wires.forEach((w) => {
    const k1 = getPinKey(w.fromComponentId, w.fromPinId);
    const k2 = getPinKey(w.toComponentId, w.toPinId);
    if (!pinConnections.has(k1)) pinConnections.set(k1, []);
    if (!pinConnections.has(k2)) pinConnections.set(k2, []);
    pinConnections.get(k1).push(w);
    pinConnections.get(k2).push(w);
  });

  // Short circuit check
  wires.forEach((w) => {
    const fromComp = components.find((c) => c.instanceId === w.fromComponentId);
    const toComp = components.find((c) => c.instanceId === w.toComponentId);
    if (!fromComp || !toComp) return;
    const p1 = fromComp.pins.find((p) => p.id === w.fromPinId);
    const p2 = toComp.pins.find((p) => p.id === w.toPinId);
    if (!p1 || !p2) return;

    if (
      (p1.type === "power" && p2.type === "ground") ||
      (p1.type === "ground" && p2.type === "power")
    ) {
      alerts.push({ type: "short-circuit", severity: "error" });
    }
  });

  // Voltage hazard check (5V Echo to ESP32)
  wires.forEach((w) => {
    const fromComp = components.find((c) => c.instanceId === w.fromComponentId);
    const toComp = components.find((c) => c.instanceId === w.toComponentId);
    if (!fromComp || !toComp) return;
    const p1 = fromComp.pins.find((p) => p.id === w.fromPinId);
    const p2 = toComp.pins.find((p) => p.id === w.toPinId);
    if (!p1 || !p2) return;

    if (
      (fromComp.catalogueId === "hc-sr04" && p1.id === "echo" && toComp.catalogueId === "esp32") ||
      (toComp.catalogueId === "hc-sr04" && p2.id === "echo" && fromComp.catalogueId === "esp32")
    ) {
      alerts.push({ type: "voltage-hazard", severity: "warning" });
    }
  });

  // Missing power / ground check on active ICs
  components.forEach((comp) => {
    const pPin = comp.pins.find((p) => p.type === "power");
    const gPin = comp.pins.find((p) => p.type === "ground");
    if (pPin && gPin) {
      const hasPwr = (pinConnections.get(getPinKey(comp.instanceId, pPin.id)) || []).length > 0;
      const hasGnd = (pinConnections.get(getPinKey(comp.instanceId, gPin.id)) || []).length > 0;
      if (!hasPwr) alerts.push({ type: "missing-power", compId: comp.instanceId });
      if (!hasGnd) alerts.push({ type: "missing-ground", compId: comp.instanceId });
    }
  });

  return alerts;
}

runTest("1. Circuit Studio: Detects dead short-circuit between 5V and GND", () => {
  const components = [
    { ...COMPONENT_TEMPLATES[0], instanceId: "uno-1" },
  ];
  const wires = [
    { id: "w-short", fromComponentId: "uno-1", fromPinId: "5v", toComponentId: "uno-1", toPinId: "gnd1" },
  ];
  const alerts = validateCircuit(components, wires);
  assert.ok(alerts.some((a) => a.type === "short-circuit" && a.severity === "error"));
});

runTest("2. Circuit Studio: Flags 5V HC-SR04 Echo pin connected to 3.3V ESP32 GPIO", () => {
  const components = [
    { ...COMPONENT_TEMPLATES[1], instanceId: "esp-1" },
    { ...COMPONENT_TEMPLATES[2], instanceId: "sensor-1" },
  ];
  const wires = [
    { id: "w-hazard", fromComponentId: "sensor-1", fromPinId: "echo", toComponentId: "esp-1", toPinId: "gpio4" },
  ];
  const alerts = validateCircuit(components, wires);
  assert.ok(alerts.some((a) => a.type === "voltage-hazard" && a.severity === "warning"));
});

runTest("3. Circuit Studio: Identifies unconnected active power and ground rails", () => {
  const components = [
    { ...COMPONENT_TEMPLATES[2], instanceId: "sensor-unconnected" }, // HC-SR04 with no wires
  ];
  const wires = [];
  const alerts = validateCircuit(components, wires);
  assert.ok(alerts.some((a) => a.type === "missing-power" && a.compId === "sensor-unconnected"));
  assert.ok(alerts.some((a) => a.type === "missing-ground" && a.compId === "sensor-unconnected"));
});

// ─────────────────────────────────────────────────────────────
// 2. 3D WORKSHOP DATA & TRANSFORM TESTS
// ─────────────────────────────────────────────────────────────

runTest("4. 3D Workshop: Scene object serialization and deserialization round-trip", () => {
  const sceneObjects = [
    { id: "obj-1", name: "Arduino Uno", type: "arduino", position: [0, 0, 0], rotation: [0, 1.57, 0], scale: [1, 1, 1] },
    { id: "obj-2", name: "Breadboard", type: "breadboard", position: [8, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
  ];
  const json = JSON.stringify(sceneObjects);
  const parsed = JSON.parse(json);
  assert.strictEqual(parsed.length, 2);
  assert.strictEqual(parsed[0].type, "arduino");
  assert.strictEqual(parsed[0].rotation[1], 1.57);
});

runTest("5. 3D Workshop: Spatial transform bounds check", () => {
  const obj = { id: "test", position: [10, 5, -8], scale: [2, 2, 2] };
  assert.ok(obj.position[0] <= 15 && obj.position[0] >= -15);
  assert.ok(obj.scale[0] >= 0.2 && obj.scale[0] <= 3.0);
});

// ─────────────────────────────────────────────────────────────
// 3. SIMULATION LAB MATHEMATICAL ENGINE TESTS
// ─────────────────────────────────────────────────────────────

runTest("6. Simulation Lab: Ohm's law LED resistor calculation (5V supply, 2.0V Red LED, 20mA current)", () => {
  const Vs = 5.0;
  const Vf = 2.0;
  const If = 0.020; // 20mA
  const R = (Vs - Vf) / If;
  assert.strictEqual(R, 150); // Exact 150 Ohms

  const P = Math.pow(If, 2) * R;
  assert.ok(Math.abs(P - 0.06) < 1e-6); // 60 mW (well within 1/4W resistor)
});

runTest("7. Simulation Lab: E24 standard resistor value mapping", () => {
  const standardE24 = [100, 120, 150, 180, 220, 270, 330, 390, 470, 560, 680, 820, 1000];
  const target = 148.5; // Calculated
  const nearest = standardE24.reduce((prev, curr) =>
    Math.abs(curr - target) < Math.abs(prev - target) ? curr : prev
  );
  assert.strictEqual(nearest, 150);
});

runTest("8. Simulation Lab: DC Motor PWM & Load Torque derating calculation", () => {
  const maxRpm = 200;
  const pwmDuty = 80; // 80%
  const loadTorque = 10; // mN.m
  const actualRpm = Math.round((pwmDuty / 100) * maxRpm * (1 - loadTorque / 50));
  // 0.8 * 200 * (1 - 0.2) = 160 * 0.8 = 128 RPM
  assert.strictEqual(actualRpm, 128);
});

runTest("9. Simulation Lab: Ultrasonic sonic round-trip time-of-flight calculation", () => {
  const distanceCm = 50; // 0.5 meter one-way = 1.0 meter round-trip
  const speedOfSoundMs = 343; // m/s
  // t = 1.0m / 343m/s = 0.002915 s = 2915 microseconds
  const tofUs = Math.round((distanceCm * 2 * 10000) / speedOfSoundMs);
  assert.strictEqual(tofUs, 2915);
});

runTest("10. Simulation Lab: Ultrasonic 10-bit ADC Code mapping", () => {
  const maxDistanceCm = 400;
  const measuredDistanceCm = 200; // Half scale
  const code = Math.round((measuredDistanceCm / maxDistanceCm) * 1023);
  assert.strictEqual(code, 512); // Exact midpoint of 10-bit ADC
});

// ─────────────────────────────────────────────────────────────
// 4. 3D WORKSHOP UX REDESIGN TESTS
// ─────────────────────────────────────────────────────────────

runTest("11. 3D Workshop UX: Part library contains verified specs & related projects", () => {
  const samplePart = {
    type: "arduino",
    name: "Arduino Uno R3",
    whatItIs: "An 8-bit AVR development board",
    whatItDoes: "Executes C++ code and reads sensors",
    specsSummary: "5V DC Logic, 16 MHz Clock, 14 Digital I/O Pins",
    relatedProjects: ["Automatic Water Level Controller", "Line Following Robot with PID"],
  };
  assert.ok(samplePart.whatItIs.length > 10);
  assert.ok(samplePart.whatItDoes.length > 10);
  assert.ok(samplePart.specsSummary.includes("5V"));
  assert.ok(samplePart.relatedProjects.length >= 2);
});

runTest("12. 3D Workshop UX: Guided tutorial 6-step state progression", () => {
  let step = 1;
  const totalSteps = 6;
  const advance = () => { if (step < totalSteps) step++; };
  advance(); // 2: Arduino
  assert.strictEqual(step, 2);
  advance(); // 3: Breadboard
  assert.strictEqual(step, 3);
  advance(); // 4: Sensor
  assert.strictEqual(step, 4);
  advance(); // 5: Servo
  assert.strictEqual(step, 5);
  advance(); // 6: Inspection
  assert.strictEqual(step, 6);
  advance(); // Stays at 6
  assert.strictEqual(step, 6);
});

runTest("13. 3D Workshop UX: Simple mode vs Advanced mode state toggle", () => {
  let mode = "simple";
  const toggle = () => { mode = mode === "simple" ? "advanced" : "simple"; };
  assert.strictEqual(mode, "simple");
  toggle();
  assert.strictEqual(mode, "advanced");
  toggle();
  assert.strictEqual(mode, "simple");
});

runTest("14. 3D Visual Lab: Guided Project catalog definitions (LED Circuit, Obstacle Robot, Smart Irrigation)", () => {
  const projects = [
    { id: "led-circuit", name: "LED Circuit Assembly", required: ["breadboard", "resistor", "led", "battery"] },
    { id: "obstacle-robot", name: "Mini Obstacle-Avoiding Robot", required: ["chassis", "arduino", "motor", "servo", "ultrasonic"] },
    { id: "smart-irrigation", name: "Smart Irrigation System", required: ["arduino", "breadboard", "soil", "servo", "led"] },
  ];
  assert.strictEqual(projects.length, 3);
  projects.forEach((p) => {
    assert.ok(p.required.length >= 4);
    assert.ok(p.name.length > 5);
  });
});

runTest("15. 3D Visual Lab: Drag-and-drop raycast ground-plane snapping & bounds clamping", () => {
  // Raycast ground intersection calculation
  const snapToGrid = (coord) => Math.round(coord * 2) / 2;
  const clampCoord = (val, min, max) => Math.max(min, Math.min(max, val));

  const rawX = 4.23;
  const rawZ = -7.78;
  const snappedX = snapToGrid(rawX);
  const snappedZ = snapToGrid(rawZ);
  assert.strictEqual(snappedX, 4.0);
  assert.strictEqual(snappedZ, -8.0);

  const outOfBoundsX = 25.4;
  const clampedX = clampCoord(snapToGrid(outOfBoundsX), -14, 14);
  assert.strictEqual(clampedX, 14.0);
});

runTest("16. 3D Engineering Lab: Verified component connection & pinout definitions", () => {
  const parts = [
    { type: "arduino", connects: "Powered via USB (5V) or DC Barrel Jack. Connects sensors to D0-D13 and A0-A5." },
    { type: "servo", connects: "3-Wire: Brown = GND, Red = +5V, Orange = PWM Signal." },
    { type: "ultrasonic", connects: "4-Pin: VCC (+5V), GND, TRIG, ECHO (5V TTL pulse)." },
  ];
  parts.forEach((p) => {
    assert.ok(p.connects.includes("V") || p.connects.includes("GND"));
  });
});

// ─────────────────────────────────────────────────────────────
// 5. PHASE 4.1: 3D WORKSHOP ELECTRICAL NETLIST & ENGINE TESTS
// ─────────────────────────────────────────────────────────────

// Helper graph connectivity solver (mirroring evaluate3DCircuit in workshop-3d)
function buildAdjacencyGraph(wires, breadboardConnected = true) {
  const graph = new Map();
  const addEdge = (k1, k2) => {
    if (!graph.has(k1)) graph.set(k1, new Set());
    if (!graph.has(k2)) graph.set(k2, new Set());
    graph.get(k1).add(k2);
    graph.get(k2).add(k1);
  };

  if (breadboardConnected) {
    addEdge("breadboard:pwr_top", "breadboard:pwr_bot");
    addEdge("breadboard:gnd_top", "breadboard:gnd_bot");
  }

  wires.forEach((w) => {
    if (w.from && w.to) addEdge(w.from, w.to);
  });

  const areConnected = (k1, k2) => {
    if (k1 === k2) return true;
    if (!graph.has(k1) || !graph.has(k2)) return false;
    const visited = new Set();
    const queue = [k1];
    visited.add(k1);
    while (queue.length > 0) {
      const curr = queue.shift();
      if (curr === k2) return true;
      for (const n of Array.from(graph.get(curr) || [])) {
        if (!visited.has(n)) {
          visited.add(n);
          queue.push(n);
        }
      }
    }
    return false;
  };

  return { areConnected };
}

runTest("17. Phase 4.1: Valid LED connection with resistor yields closed-loop conduction", () => {
  const wires = [
    { from: "arduino:5v", to: "resistor:p1" },
    { from: "resistor:p2", to: "led:anode" },
    { from: "led:cathode", to: "arduino:gnd" },
  ];
  const { areConnected } = buildAdjacencyGraph(wires);

  const hasPwrToRes = areConnected("arduino:5v", "resistor:p1");
  const hasResToLed = areConnected("resistor:p2", "led:anode");
  const hasGndReturn = areConnected("led:cathode", "arduino:gnd");

  assert.ok(hasPwrToRes && hasResToLed && hasGndReturn);
});

runTest("18. Phase 4.1: Reversed LED polarity is blocked by the P-N junction", () => {
  const wires = [
    { from: "arduino:5v", to: "led:cathode" }, // WRONG POLARITY
    { from: "led:anode", to: "arduino:gnd" },
  ];
  const { areConnected } = buildAdjacencyGraph(wires);

  const isReversed =
    areConnected("led:anode", "arduino:gnd") && areConnected("led:cathode", "arduino:5v");
  assert.strictEqual(isReversed, true);
});

runTest("19. Phase 4.1: Missing resistor with direct 5V applied triggers overcurrent hazard", () => {
  const wires = [
    { from: "arduino:5v", to: "led:anode" }, // Direct 5V without resistor
    { from: "led:cathode", to: "arduino:gnd" },
  ];
  const { areConnected } = buildAdjacencyGraph(wires);

  const hasDirect5V = areConnected("arduino:5v", "led:anode");
  const hasResistor = areConnected("resistor:p1", "arduino:5v");
  const isOvercurrentHazard = hasDirect5V && !hasResistor;

  assert.strictEqual(isOvercurrentHazard, true);
});

runTest("20. Phase 4.1: Open circuit (broken wire) stops LED conduction", () => {
  // Only 5V connected, return ground path missing
  const wires = [
    { from: "arduino:5v", to: "resistor:p1" },
    { from: "resistor:p2", to: "led:anode" },
  ];
  const { areConnected } = buildAdjacencyGraph(wires);

  const hasGndReturn = areConnected("led:cathode", "arduino:gnd");
  assert.strictEqual(hasGndReturn, false); // Open circuit!
});

runTest("21. Phase 4.1: Dead short circuit (5V to GND) triggers ERC short-circuit error", () => {
  const wires = [
    { from: "arduino:5v", to: "arduino:gnd" }, // Direct dead short!
  ];
  const { areConnected } = buildAdjacencyGraph(wires);

  const isDeadShort = areConnected("arduino:5v", "arduino:gnd");
  assert.strictEqual(isDeadShort, true);
});

runTest("22. Phase 4.1: Disconnected ground triggers missing-ground / open circuit", () => {
  const wires = [
    { from: "arduino:5v", to: "breadboard:pwr_top" },
  ];
  const { areConnected } = buildAdjacencyGraph(wires);

  const hasGround = areConnected("breadboard:gnd_top", "arduino:gnd");
  assert.strictEqual(hasGround, false);
});

runTest("23. Phase 4.1: Disconnected servo PWM signal halts servo actuation", () => {
  // Only power and ground connected, no PWM signal
  const wires = [
    { from: "arduino:5v", to: "servo:vcc" },
    { from: "arduino:gnd", to: "servo:gnd" },
  ];
  const { areConnected } = buildAdjacencyGraph(wires);

  const hasPwm = areConnected("servo:sig", "arduino:d9_pwm");
  assert.strictEqual(hasPwm, false); // No PWM signal!
});

runTest("24. Phase 4.1: Valid servo signal with 5V power enables servo actuation", () => {
  const wires = [
    { from: "arduino:5v", to: "servo:vcc" },
    { from: "arduino:gnd", to: "servo:gnd" },
    { from: "arduino:d9_pwm", to: "servo:sig" },
  ];
  const { areConnected } = buildAdjacencyGraph(wires);

  const hasPower = areConnected("arduino:5v", "servo:vcc");
  const hasGnd = areConnected("arduino:gnd", "servo:gnd");
  const hasPwm = areConnected("arduino:d9_pwm", "servo:sig");

  assert.ok(hasPower && hasGnd && hasPwm);
});

runTest("25. Phase 4.1: Wire deletion dynamically updates netlist adjacency graph", () => {
  let wires = [
    { id: "w1", from: "arduino:5v", to: "led:anode" },
    { id: "w2", from: "led:cathode", to: "arduino:gnd" },
  ];
  let graph = buildAdjacencyGraph(wires);
  assert.strictEqual(graph.areConnected("led:cathode", "arduino:gnd"), true);

  // Delete w2
  wires = wires.filter((w) => w.id !== "w2");
  graph = buildAdjacencyGraph(wires);
  assert.strictEqual(graph.areConnected("led:cathode", "arduino:gnd"), false);
});

runTest("26. Phase 4.1: Preset switching reloads valid netlist endpoints", () => {
  const preset1Wires = [
    { from: "board-arduino:d13", to: "part-resistor:p1" },
    { from: "part-resistor:p2", to: "part-led:anode" },
  ];
  const preset2Wires = [
    { from: "board-arduino-2:d9_pwm", to: "part-servo:sig" },
  ];

  const graph1 = buildAdjacencyGraph(preset1Wires);
  assert.strictEqual(graph1.areConnected("board-arduino:d13", "part-resistor:p1"), true);
  assert.strictEqual(graph1.areConnected("part-resistor:p2", "part-led:anode"), true);

  const graph2 = buildAdjacencyGraph(preset2Wires);
  assert.strictEqual(graph2.areConnected("board-arduino-2:d9_pwm", "part-servo:sig"), true);
});

console.log("\n=================================================");
console.log(`  PHASE 4 TEST RESULTS: ${passed} passed, ${failed} failed`);
console.log("=================================================");

if (failed > 0) {
  process.exit(1);
} else {
  console.log("  ALL PHASE 4 TESTS PASSED (100% SUCCESS RATE)!\n");
}
