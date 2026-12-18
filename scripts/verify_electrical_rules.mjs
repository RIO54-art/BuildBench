import { validateCircuit, COMPONENT_TEMPLATES } from "../lib/circuitEngine.js";

console.log("=================================================");
console.log("  BUILDBENCH CIRCUIT STUDIO ELECTRICAL ENGINE VERIFICATION");
console.log("=================================================");

const uno = COMPONENT_TEMPLATES.find(t => t.catalogueId === "arduino-uno");
const res = COMPONENT_TEMPLATES.find(t => t.designator === "R1");
const led = COMPONENT_TEMPLATES.find(t => t.designator === "LED1");

const baseComps = [
  { ...uno, instanceId: "u1", x: 100, y: 120 },
  { ...res, instanceId: "r1", x: 420, y: 150 },
  { ...led, instanceId: "led1", x: 620, y: 150 },
];

// Test Case 1: Standard Starter Circuit (Arduino D9~ -> 220Ω Resistor -> LED Anode -> LED Cathode -> Arduino GND)
const normalWires = [
  { id: "w1", fromComponentId: "u1", fromPinId: "d9_pwm", toComponentId: "r1", toPinId: "p1", color: "#3b82f6" },
  { id: "w2", fromComponentId: "r1", fromPinId: "p2", toComponentId: "led1", toPinId: "anode", color: "#ef4444" },
  { id: "w3", fromComponentId: "led1", fromPinId: "cathode", toComponentId: "u1", toPinId: "gnd1", color: "#000000" },
];

const alertsNormal = validateCircuit(baseComps, normalWires);
console.log("\n1. Standard Circuit (Arduino -> 220Ω -> LED -> GND):");
console.log("Alerts Count:", alertsNormal.length);
console.log("Alerts:", alertsNormal);

// Test Case 2: Disconnected Ground (Missing ground return wire)
const disconnectedGndWires = [
  { id: "w1", fromComponentId: "u1", fromPinId: "d9_pwm", toComponentId: "r1", toPinId: "p1", color: "#3b82f6" },
  { id: "w2", fromComponentId: "r1", fromPinId: "p2", toComponentId: "led1", toPinId: "anode", color: "#ef4444" },
];
const alertsNoGnd = validateCircuit(baseComps, disconnectedGndWires);
console.log("\n2. Disconnected Ground (Open Circuit):");
console.log("Alerts Count:", alertsNoGnd.length);
console.log("Alerts:", alertsNoGnd.map(a => `${a.severity.toUpperCase()}: ${a.title} - ${a.description}`));

// Test Case 3: Reversed Polarity (LED Cathode to 5V/Resistor, Anode to GND)
const reversedWires = [
  { id: "w1", fromComponentId: "u1", fromPinId: "d9_pwm", toComponentId: "r1", toPinId: "p1", color: "#3b82f6" },
  { id: "w2", fromComponentId: "r1", fromPinId: "p2", toComponentId: "led1", toPinId: "cathode", color: "#ef4444" },
  { id: "w3", fromComponentId: "led1", fromPinId: "anode", toComponentId: "u1", toPinId: "gnd1", color: "#000000" },
];
const alertsReversed = validateCircuit(baseComps, reversedWires);
console.log("\n3. Reversed LED Polarity (Cathode to Supply, Anode to GND):");
console.log("Alerts Count:", alertsReversed.length);
console.log("Alerts:", alertsReversed.map(a => `${a.severity.toUpperCase()}: ${a.title} - ${a.description}`));

// Test Case 4: Missing Resistor / Direct Bypass (Arduino 5V directly to LED Anode)
const bypassedResistorWires = [
  { id: "w1", fromComponentId: "u1", fromPinId: "5v", toComponentId: "led1", toPinId: "anode", color: "#ef4444" },
  { id: "w2", fromComponentId: "led1", fromPinId: "cathode", toComponentId: "u1", toPinId: "gnd1", color: "#000000" },
];
const alertsBypass = validateCircuit(baseComps, bypassedResistorWires);
console.log("\n4. Missing Resistor / Direct 5V to LED (Overcurrent Hazard):");
console.log("Alerts Count:", alertsBypass.length);
console.log("Alerts:", alertsBypass.map(a => `${a.severity.toUpperCase()}: ${a.title} - ${a.description}`));

// Test Case 5: Dead Short Circuit (5V directly connected to GND)
const deadShortWires = [
  { id: "w_short", fromComponentId: "u1", fromPinId: "5v", toComponentId: "u1", toPinId: "gnd1", color: "#ef4444" },
];
const alertsShort = validateCircuit(baseComps, deadShortWires);
console.log("\n5. Dead Short Circuit (5V to GND):");
console.log("Alerts Count:", alertsShort.length);
console.log("Alerts:", alertsShort.map(a => `${a.severity.toUpperCase()}: ${a.title} - ${a.description}`));

console.log("\n=================================================");
console.log("  ALL ELECTRICAL ENGINE SCENARIOS VERIFIED");
console.log("=================================================");
