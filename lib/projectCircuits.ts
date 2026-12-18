/**
 * CANONICAL ELECTRICAL SCHEMA & PROJECT NETLISTS
 * BuildBench — Stage 3B.1
 * 
 * Strict Canonical Source of Truth for Project Circuit Definitions.
 * Completely decoupled from 2D canvas and 3D scene rendering coordinates.
 */

// ─────────────────────────────────────────────────────────────
// 1. HARDWARE VERIFICATION METADATA & RATINGS INTERFACES
// ─────────────────────────────────────────────────────────────

export type HardwareVerificationStatus =
  | "DATASHEET_VERIFIED"
  | "HARDWARE_TESTED"
  | "ASSUMED"
  | "UNVERIFIED";

export type PinElectricalType =
  | "power_source"
  | "power_sink"
  | "ground"
  | "digital_input"
  | "digital_output"
  | "digital_bidirectional"
  | "analog_input"
  | "analog_output"
  | "pwm_output"
  | "relay_contact_common"
  | "relay_contact_no"
  | "relay_contact_nc"
  | "relay_coil"
  | "passive";

export interface OperatingVoltageRange {
  min: number;
  max: number;
}

export interface AbsoluteMaximumRatings {
  voltageMin?: number;
  voltageMax?: number;
  currentMaxMa?: number;
}

export interface CanonicalPinEndpoint {
  componentId: string;
  pinId: string;
}

export interface CanonicalElectricalPin {
  id: string; // e.g. "5v", "gnd", "gpio26"
  label: string; // e.g. "5V Power Out", "Ground", "GPIO26"
  electricalType: PinElectricalType;
  voltageNominal?: number; // e.g. 5.0, 3.3, 0.0
  operatingVoltageRange?: OperatingVoltageRange; // safe operational limits
  absoluteMaximumRatings?: AbsoluteMaximumRatings; // stress limits before breakdown
  isPolarized?: boolean;
  polarityRole?: "positive" | "negative" | "anode" | "cathode";
  activeSemantics?: "active_high" | "active_low";
  internalPullResistor?: "pullup" | "pulldown" | "none";
  description?: string;
}

export interface CanonicalElectricalComponent {
  instanceId: string; // Unique within circuit, e.g. "u1_uno", "sen1_hc_sr04"
  catalogueId?: string; // Cross-reference to catalogueData.ts
  designator: string; // Schematic designator, e.g. "U1", "SEN1", "K1", "R1"
  name: string;
  category: string;
  hardwareModel: string; // Exact hardware model, e.g. "ATmega328P-PU", "Songle SRD-05VDC-SL-C"
  pins: CanonicalElectricalPin[];
  verificationStatus: HardwareVerificationStatus;
  verificationNotes?: string;
  assumptions?: string[];
  safetyWarnings?: string[];
}

export interface CanonicalElectricalNet {
  id: string; // Unique net ID, e.g. "NET_5V_LOGIC", "NET_GND_STAR"
  name: string; // Human-readable net name
  voltageNominal?: number; // Nominal DC voltage (omitted for passive/signal nets)
  isReferenceGround?: boolean; // True for 0V reference ground nets
  sourceCapacityMa?: number; // Source current capacity in mA where known
  connectedPins: CanonicalPinEndpoint[]; // All pins terminating at this electrical node
  description?: string;
}

export interface CanonicalWireConnection {
  id: string; // Unique wire ID, e.g. "wire-1"
  fromComponentId: string;
  fromPinId: string;
  toComponentId: string;
  toPinId: string;
  colorHex: string; // Standard schematic wire color
  circuitNetId: string; // Corresponding CanonicalElectricalNet.id
  gaugeAwg?: number;
  verificationStatus?: HardwareVerificationStatus;
}

export interface CanonicalProjectCircuit {
  id: string; // Unique project ID: "water-level-controller", "smart-irrigation", "line-follower"
  title: string;
  description: string;
  components: CanonicalElectricalComponent[];
  nets: CanonicalElectricalNet[];
  wires: CanonicalWireConnection[];
  verificationStatus: HardwareVerificationStatus;
  unverifiedAssumptions: string[];
  safetyGuidelines: string[];
  simulationParameters?: Record<string, unknown>;
}

export interface CanonicalValidationError {
  rule: string;
  severity: "error" | "warning";
  message: string;
  context?: Record<string, unknown>;
}

export interface CanonicalValidationResult {
  valid: boolean;
  errors: CanonicalValidationError[];
  warnings: CanonicalValidationError[];
}

// ─────────────────────────────────────────────────────────────
// 2. CANONICAL VALIDATION ENGINE
// ─────────────────────────────────────────────────────────────

export function validateCanonicalCircuit(circuit: CanonicalProjectCircuit): CanonicalValidationResult {
  const errors: CanonicalValidationError[] = [];
  const warnings: CanonicalValidationError[] = [];

  // Rule 1: Validate Unique Component Instance IDs
  const seenComponentIds = new Set<string>();
  const componentMap = new Map<string, CanonicalElectricalComponent>();

  for (const comp of circuit.components) {
    if (!comp.instanceId || comp.instanceId.trim() === "") {
      errors.push({
        rule: "NON_EMPTY_COMPONENT_ID",
        severity: "error",
        message: `Component designator ${comp.designator} has an empty instanceId.`,
        context: { component: comp }
      });
      continue;
    }
    if (seenComponentIds.has(comp.instanceId)) {
      errors.push({
        rule: "UNIQUE_COMPONENT_ID",
        severity: "error",
        message: `Duplicate component instanceId found: "${comp.instanceId}".`,
        context: { instanceId: comp.instanceId }
      });
    }
    seenComponentIds.add(comp.instanceId);
    componentMap.set(comp.instanceId, comp);

    // Rule 2: Validate Unique Pin IDs within Component
    const seenPinIds = new Set<string>();
    for (const pin of comp.pins) {
      if (!pin.id || pin.id.trim() === "") {
        errors.push({
          rule: "NON_EMPTY_PIN_ID",
          severity: "error",
          message: `Component "${comp.instanceId}" has a pin with an empty id.`,
          context: { componentId: comp.instanceId, pin }
        });
        continue;
      }
      if (seenPinIds.has(pin.id)) {
        errors.push({
          rule: "UNIQUE_PIN_ID",
          severity: "error",
          message: `Duplicate pin id "${pin.id}" in component "${comp.instanceId}".`,
          context: { componentId: comp.instanceId, pinId: pin.id }
        });
      }
      seenPinIds.add(pin.id);

      // Rule 3: Operating Voltage Range sanity check
      if (pin.operatingVoltageRange) {
        if (pin.operatingVoltageRange.min > pin.operatingVoltageRange.max) {
          errors.push({
            rule: "VALID_OPERATING_VOLTAGE_RANGE",
            severity: "error",
            message: `Pin "${pin.id}" on "${comp.instanceId}" has min voltage (${pin.operatingVoltageRange.min}V) > max voltage (${pin.operatingVoltageRange.max}V).`,
            context: { componentId: comp.instanceId, pinId: pin.id, range: pin.operatingVoltageRange }
          });
        }
      }

      // Rule 4: Absolute Maximum Ratings sanity check
      if (pin.absoluteMaximumRatings) {
        const { voltageMin, voltageMax } = pin.absoluteMaximumRatings;
        if (voltageMin !== undefined && voltageMax !== undefined && voltageMin > voltageMax) {
          errors.push({
            rule: "VALID_ABSOLUTE_MAX_RATINGS",
            severity: "error",
            message: `Pin "${pin.id}" on "${comp.instanceId}" has absolute voltageMin (${voltageMin}V) > voltageMax (${voltageMax}V).`,
            context: { componentId: comp.instanceId, pinId: pin.id, ratings: pin.absoluteMaximumRatings }
          });
        }
      }
    }
  }

  // Rule 5: Validate Nets and Net Membership
  const netMap = new Map<string, CanonicalElectricalNet>();
  let hasReferenceGround = false;

  for (const net of circuit.nets) {
    if (!net.id || net.id.trim() === "") {
      errors.push({
        rule: "NON_EMPTY_NET_ID",
        severity: "error",
        message: "Found a net with an empty id.",
        context: { net }
      });
      continue;
    }
    if (netMap.has(net.id)) {
      errors.push({
        rule: "UNIQUE_NET_ID",
        severity: "error",
        message: `Duplicate net id found: "${net.id}".`,
        context: { netId: net.id }
      });
    }
    netMap.set(net.id, net);

    if (net.isReferenceGround) {
      hasReferenceGround = true;
    }

    if (net.sourceCapacityMa !== undefined && net.sourceCapacityMa <= 0) {
      errors.push({
        rule: "POSITIVE_SOURCE_CAPACITY",
        severity: "error",
        message: `Net "${net.id}" has invalid non-positive source capacity: ${net.sourceCapacityMa}mA.`,
        context: { netId: net.id, sourceCapacityMa: net.sourceCapacityMa }
      });
    }

    // Check all pins connected to net exist
    for (const endpoint of net.connectedPins) {
      const comp = componentMap.get(endpoint.componentId);
      if (!comp) {
        errors.push({
          rule: "NET_ENDPOINT_COMPONENT_EXISTS",
          severity: "error",
          message: `Net "${net.id}" references non-existent component "${endpoint.componentId}".`,
          context: { netId: net.id, endpoint }
        });
        continue;
      }
      const pin = comp.pins.find((p) => p.id === endpoint.pinId);
      if (!pin) {
        errors.push({
          rule: "NET_ENDPOINT_PIN_EXISTS",
          severity: "error",
          message: `Net "${net.id}" references non-existent pin "${endpoint.pinId}" on component "${endpoint.componentId}".`,
          context: { netId: net.id, endpoint }
        });
      }
    }
  }

  if (!hasReferenceGround && circuit.components.length > 0) {
    errors.push({
      rule: "REFERENCE_GROUND_REQUIRED",
      severity: "error",
      message: `Circuit "${circuit.id}" must contain at least one reference ground net (isReferenceGround: true).`,
      context: { circuitId: circuit.id }
    });
  }

  // Rule 6: Validate Wires & Endpoints
  const seenWireIds = new Set<string>();

  for (const wire of circuit.wires) {
    if (!wire.id || wire.id.trim() === "") {
      errors.push({
        rule: "NON_EMPTY_WIRE_ID",
        severity: "error",
        message: "Found a wire with empty id.",
        context: { wire }
      });
      continue;
    }
    if (seenWireIds.has(wire.id)) {
      errors.push({
        rule: "UNIQUE_WIRE_ID",
        severity: "error",
        message: `Duplicate wire id found: "${wire.id}".`,
        context: { wireId: wire.id }
      });
    }
    seenWireIds.add(wire.id);

    // Validate from endpoint
    const fromComp = componentMap.get(wire.fromComponentId);
    if (!fromComp) {
      errors.push({
        rule: "WIRE_ENDPOINT_FROM_COMPONENT_EXISTS",
        severity: "error",
        message: `Wire "${wire.id}" references non-existent source component "${wire.fromComponentId}".`,
        context: { wireId: wire.id, fromComponentId: wire.fromComponentId }
      });
    } else {
      const fromPin = fromComp.pins.find((p) => p.id === wire.fromPinId);
      if (!fromPin) {
        errors.push({
          rule: "WIRE_ENDPOINT_FROM_PIN_EXISTS",
          severity: "error",
          message: `Wire "${wire.id}" references non-existent source pin "${wire.fromPinId}" on component "${wire.fromComponentId}".`,
          context: { wireId: wire.id, fromComponentId: wire.fromComponentId, fromPinId: wire.fromPinId }
        });
      }
    }

    // Validate to endpoint
    const toComp = componentMap.get(wire.toComponentId);
    if (!toComp) {
      errors.push({
        rule: "WIRE_ENDPOINT_TO_COMPONENT_EXISTS",
        severity: "error",
        message: `Wire "${wire.id}" references non-existent target component "${wire.toComponentId}".`,
        context: { wireId: wire.id, toComponentId: wire.toComponentId }
      });
    } else {
      const toPin = toComp.pins.find((p) => p.id === wire.toPinId);
      if (!toPin) {
        errors.push({
          rule: "WIRE_ENDPOINT_TO_PIN_EXISTS",
          severity: "error",
          message: `Wire "${wire.id}" references non-existent target pin "${wire.toPinId}" on component "${wire.toComponentId}".`,
          context: { wireId: wire.id, toComponentId: wire.toComponentId, toPinId: wire.toPinId }
        });
      }
    }

    // Validate Net Membership Consistency
    const net = netMap.get(wire.circuitNetId);
    if (!net) {
      errors.push({
        rule: "WIRE_NET_EXISTS",
        severity: "error",
        message: `Wire "${wire.id}" references non-existent net "${wire.circuitNetId}".`,
        context: { wireId: wire.id, netId: wire.circuitNetId }
      });
    } else {
      // Both ends of wire must be members of the declared net
      const fromInNet = net.connectedPins.some(
        (ep) => ep.componentId === wire.fromComponentId && ep.pinId === wire.fromPinId
      );
      const toInNet = net.connectedPins.some(
        (ep) => ep.componentId === wire.toComponentId && ep.pinId === wire.toPinId
      );

      if (!fromInNet) {
        errors.push({
          rule: "WIRE_NET_MEMBERSHIP_FROM",
          severity: "error",
          message: `Wire "${wire.id}" source terminal (${wire.fromComponentId}.${wire.fromPinId}) is not in declared net "${net.id}".`,
          context: { wireId: wire.id, netId: net.id, endpoint: { comp: wire.fromComponentId, pin: wire.fromPinId } }
        });
      }
      if (!toInNet) {
        errors.push({
          rule: "WIRE_NET_MEMBERSHIP_TO",
          severity: "error",
          message: `Wire "${wire.id}" target terminal (${wire.toComponentId}.${wire.toPinId}) is not in declared net "${net.id}".`,
          context: { wireId: wire.id, netId: net.id, endpoint: { comp: wire.toComponentId, pin: wire.toPinId } }
        });
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}

// ─────────────────────────────────────────────────────────────
// 3. CANONICAL PROJECT DEFINITIONS
// ─────────────────────────────────────────────────────────────

/**
 * PROJECT A: AUTOMATIC WATER LEVEL CONTROLLER
 * Header tank level controller with ultrasonic depth sensing and relay control.
 * Simulation uses safe DC/educational pump model with isolated contacts.
 */
export const WATER_LEVEL_CONTROLLER_CIRCUIT: CanonicalProjectCircuit = {
  id: "water-level-controller",
  title: "Automatic Water Level Controller",
  description: "Closed-loop overhead tank depth monitor and pump controller with ultrasonic sensing and isolated relay switching.",
  verificationStatus: "DATASHEET_VERIFIED",
  unverifiedAssumptions: [
    "External I2C pull-up resistors are conditional: standard PCF8574 backpack includes onboard 4.7kΩ pull-ups. External pull-ups omitted to prevent bus over-loading unless non-pullup backpack is used.",
    "Intake dry-run sensor not present in single-tank BOM; intake dry-run state is modeled via simulated telemetry."
  ],
  safetyGuidelines: [
    "DANGER: Mains AC voltage (110V/230V) presents a fatal electric shock risk and MUST NOT be wired on solderless breadboards.",
    "This design strictly models an educational 12V DC pump simulation or isolated bench relay switching.",
    "Relay contacts must be treated as galvanic isolation boundaries."
  ],
  components: [
    {
      instanceId: "u1_uno",
      catalogueId: "arduino-uno",
      designator: "U1",
      name: "Arduino Uno R3",
      category: "Microcontrollers",
      hardwareModel: "ATmega328P-PU (5V, 16MHz)",
      verificationStatus: "DATASHEET_VERIFIED",
      verificationNotes: "Standard Arduino Uno R3 pinout and power specifications verified against Microchip ATmega328P datasheet.",
      pins: [
        {
          id: "5v",
          label: "5V Power Rail Out",
          electricalType: "power_source",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 4.8, max: 5.2 },
          absoluteMaximumRatings: { voltageMax: 5.5, currentMaxMa: 500 }
        },
        {
          id: "gnd",
          label: "Reference Ground",
          electricalType: "ground",
          voltageNominal: 0.0,
          operatingVoltageRange: { min: 0.0, max: 0.0 }
        },
        {
          id: "d2",
          label: "D2 (Ultrasonic TRIG)",
          electricalType: "digital_output",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 },
          absoluteMaximumRatings: { voltageMax: 5.5, currentMaxMa: 40 }
        },
        {
          id: "d3",
          label: "D3 (Ultrasonic ECHO)",
          electricalType: "digital_input",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 },
          absoluteMaximumRatings: { voltageMax: 5.5 }
        },
        {
          id: "d4",
          label: "D4 (Relay Control)",
          electricalType: "digital_output",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 },
          activeSemantics: "active_low",
          absoluteMaximumRatings: { voltageMax: 5.5, currentMaxMa: 40 }
        },
        {
          id: "a4_sda",
          label: "A4 / SDA (I2C Data)",
          electricalType: "digital_bidirectional",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 },
          absoluteMaximumRatings: { voltageMax: 5.5 }
        },
        {
          id: "a5_scl",
          label: "A5 / SCL (I2C Clock)",
          electricalType: "digital_bidirectional",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 },
          absoluteMaximumRatings: { voltageMax: 5.5 }
        }
      ]
    },
    {
      instanceId: "sen1_ultrasonic",
      catalogueId: "hc-sr04",
      designator: "SEN1",
      name: "HC-SR04 Ultrasonic Distance Sensor",
      category: "Sensors",
      hardwareModel: "HC-SR04 (5V TTL Sonar)",
      verificationStatus: "DATASHEET_VERIFIED",
      verificationNotes: "Operating supply 5V DC, trigger 10us TTL pulse, echo output 5V TTL pulse proportional to distance.",
      pins: [
        {
          id: "vcc",
          label: "VCC (5V)",
          electricalType: "power_sink",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 4.5, max: 5.5 },
          absoluteMaximumRatings: { voltageMax: 6.0, currentMaxMa: 20 }
        },
        {
          id: "gnd",
          label: "GND",
          electricalType: "ground",
          voltageNominal: 0.0,
          operatingVoltageRange: { min: 0.0, max: 0.0 }
        },
        {
          id: "trig",
          label: "TRIG",
          electricalType: "digital_input",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 },
          activeSemantics: "active_high"
        },
        {
          id: "echo",
          label: "ECHO",
          electricalType: "digital_output",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 }
        }
      ]
    },
    {
      instanceId: "k1_relay",
      catalogueId: "relay-module",
      designator: "K1",
      name: "5V Optocoupled Relay Module",
      category: "Power",
      hardwareModel: "Songle SRD-05VDC-SL-C with Optocoupler",
      verificationStatus: "DATASHEET_VERIFIED",
      verificationNotes: "Nominal coil voltage 5V DC, ~70mA coil current. Input logic active-low with onboard flyback diode across coil.",
      pins: [
        {
          id: "vcc",
          label: "VCC (5V Coil & Opto)",
          electricalType: "power_sink",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 4.5, max: 5.5 },
          absoluteMaximumRatings: { voltageMax: 6.0, currentMaxMa: 100 }
        },
        {
          id: "gnd",
          label: "GND (Logic Ground)",
          electricalType: "ground",
          voltageNominal: 0.0,
          operatingVoltageRange: { min: 0.0, max: 0.0 }
        },
        {
          id: "in",
          label: "IN (Relay Trigger)",
          electricalType: "digital_input",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 },
          activeSemantics: "active_low"
        },
        {
          id: "com",
          label: "COM (Common Contact)",
          electricalType: "relay_contact_common",
          absoluteMaximumRatings: { voltageMax: 250, currentMaxMa: 10000 }
        },
        {
          id: "no",
          label: "NO (Normally Open)",
          electricalType: "relay_contact_no",
          absoluteMaximumRatings: { voltageMax: 250, currentMaxMa: 10000 }
        },
        {
          id: "nc",
          label: "NC (Normally Closed)",
          electricalType: "relay_contact_nc",
          absoluteMaximumRatings: { voltageMax: 250, currentMaxMa: 10000 }
        }
      ]
    },
    {
      instanceId: "disp1_lcd",
      catalogueId: "lcd-1602",
      designator: "DISP1",
      name: "16x2 Character LCD with I2C Backpack",
      category: "Display",
      hardwareModel: "HD44780 + PCF8574T I2C Backpack",
      verificationStatus: "DATASHEET_VERIFIED",
      verificationNotes: "Standard PCF8574T backpack operating at 5V, provides onboard 4.7k pull-up resistors on SDA/SCL lines.",
      pins: [
        {
          id: "vcc",
          label: "VCC (5V)",
          electricalType: "power_sink",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 4.5, max: 5.5 }
        },
        {
          id: "gnd",
          label: "GND",
          electricalType: "ground",
          voltageNominal: 0.0,
          operatingVoltageRange: { min: 0.0, max: 0.0 }
        },
        {
          id: "sda",
          label: "SDA (I2C Serial Data)",
          electricalType: "digital_bidirectional",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 }
        },
        {
          id: "scl",
          label: "SCL (I2C Serial Clock)",
          electricalType: "digital_bidirectional",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 }
        }
      ]
    },
    {
      instanceId: "m1_pump",
      catalogueId: "water-pump",
      designator: "M1",
      name: "12V DC Simulated Water Pump Load",
      category: "Actuator",
      hardwareModel: "12V Submersible Educational Simulation Model",
      verificationStatus: "DATASHEET_VERIFIED",
      verificationNotes: "Represents the controlled pump load. Safe low-voltage DC model.",
      pins: [
        {
          id: "pos",
          label: "Power Terminal (+)",
          electricalType: "power_sink",
          voltageNominal: 12.0,
          operatingVoltageRange: { min: 9.0, max: 12.5 },
          isPolarized: true,
          polarityRole: "positive"
        },
        {
          id: "neg",
          label: "Return Terminal (-)",
          electricalType: "ground",
          voltageNominal: 0.0,
          operatingVoltageRange: { min: 0.0, max: 0.0 },
          isPolarized: true,
          polarityRole: "negative"
        }
      ]
    },
    {
      instanceId: "psu_pump",
      catalogueId: "dc-supply-12v",
      designator: "PSU1",
      name: "12V Isolated Pump Power Supply",
      category: "Power",
      hardwareModel: "12V 2A DC Regulated Wall Adapter",
      verificationStatus: "DATASHEET_VERIFIED",
      pins: [
        {
          id: "vplus",
          label: "12V DC (+)",
          electricalType: "power_source",
          voltageNominal: 12.0,
          operatingVoltageRange: { min: 11.5, max: 12.5 },
          absoluteMaximumRatings: { voltageMax: 13.0, currentMaxMa: 2000 }
        },
        {
          id: "gnd",
          label: "12V DC Return (-)",
          electricalType: "ground",
          voltageNominal: 0.0,
          operatingVoltageRange: { min: 0.0, max: 0.0 }
        }
      ]
    }
  ],
  nets: [
    {
      id: "NET_5V_LOGIC",
      name: "5V MCU Regulated Rail",
      voltageNominal: 5.0,
      sourceCapacityMa: 500,
      connectedPins: [
        { componentId: "u1_uno", pinId: "5v" },
        { componentId: "sen1_ultrasonic", pinId: "vcc" },
        { componentId: "k1_relay", pinId: "vcc" },
        { componentId: "disp1_lcd", pinId: "vcc" }
      ]
    },
    {
      id: "NET_GND_STAR",
      name: "MCU Reference Ground",
      voltageNominal: 0.0,
      isReferenceGround: true,
      connectedPins: [
        { componentId: "u1_uno", pinId: "gnd" },
        { componentId: "sen1_ultrasonic", pinId: "gnd" },
        { componentId: "k1_relay", pinId: "gnd" },
        { componentId: "disp1_lcd", pinId: "gnd" }
      ]
    },
    {
      id: "NET_US_TRIG",
      name: "Ultrasonic Trigger Signal",
      voltageNominal: 5.0,
      connectedPins: [
        { componentId: "u1_uno", pinId: "d2" },
        { componentId: "sen1_ultrasonic", pinId: "trig" }
      ]
    },
    {
      id: "NET_US_ECHO",
      name: "Ultrasonic Echo Signal",
      voltageNominal: 5.0,
      connectedPins: [
        { componentId: "u1_uno", pinId: "d3" },
        { componentId: "sen1_ultrasonic", pinId: "echo" }
      ]
    },
    {
      id: "NET_RELAY_CTL",
      name: "Relay Control Signal (Active Low)",
      voltageNominal: 5.0,
      connectedPins: [
        { componentId: "u1_uno", pinId: "d4" },
        { componentId: "k1_relay", pinId: "in" }
      ]
    },
    {
      id: "NET_I2C_SDA",
      name: "I2C Serial Data",
      voltageNominal: 5.0,
      connectedPins: [
        { componentId: "u1_uno", pinId: "a4_sda" },
        { componentId: "disp1_lcd", pinId: "sda" }
      ]
    },
    {
      id: "NET_I2C_SCL",
      name: "I2C Serial Clock",
      voltageNominal: 5.0,
      connectedPins: [
        { componentId: "u1_uno", pinId: "a5_scl" },
        { componentId: "disp1_lcd", pinId: "scl" }
      ]
    },
    {
      id: "NET_PUMP_PWR_RAW",
      name: "Isolated 12V Supply Rail to Relay Common",
      voltageNominal: 12.0,
      sourceCapacityMa: 2000,
      connectedPins: [
        { componentId: "psu_pump", pinId: "vplus" },
        { componentId: "k1_relay", pinId: "com" }
      ]
    },
    {
      id: "NET_PUMP_SWITCHED",
      name: "Switched 12V Rail to Pump Load",
      voltageNominal: 12.0,
      connectedPins: [
        { componentId: "k1_relay", pinId: "no" },
        { componentId: "m1_pump", pinId: "pos" }
      ]
    },
    {
      id: "NET_PUMP_RETURN",
      name: "Isolated 12V Supply Return",
      voltageNominal: 0.0,
      connectedPins: [
        { componentId: "psu_pump", pinId: "gnd" },
        { componentId: "m1_pump", pinId: "neg" }
      ]
    }
  ],
  wires: [
    { id: "w_pwr_5v_sen", fromComponentId: "u1_uno", fromPinId: "5v", toComponentId: "sen1_ultrasonic", toPinId: "vcc", colorHex: "#ef4444", circuitNetId: "NET_5V_LOGIC" },
    { id: "w_pwr_5v_relay", fromComponentId: "u1_uno", fromPinId: "5v", toComponentId: "k1_relay", toPinId: "vcc", colorHex: "#ef4444", circuitNetId: "NET_5V_LOGIC" },
    { id: "w_pwr_5v_lcd", fromComponentId: "u1_uno", fromPinId: "5v", toComponentId: "disp1_lcd", toPinId: "vcc", colorHex: "#ef4444", circuitNetId: "NET_5V_LOGIC" },
    { id: "w_gnd_sen", fromComponentId: "u1_uno", fromPinId: "gnd", toComponentId: "sen1_ultrasonic", toPinId: "gnd", colorHex: "#000000", circuitNetId: "NET_GND_STAR" },
    { id: "w_gnd_relay", fromComponentId: "u1_uno", fromPinId: "gnd", toComponentId: "k1_relay", toPinId: "gnd", colorHex: "#000000", circuitNetId: "NET_GND_STAR" },
    { id: "w_gnd_lcd", fromComponentId: "u1_uno", fromPinId: "gnd", toComponentId: "disp1_lcd", toPinId: "gnd", colorHex: "#000000", circuitNetId: "NET_GND_STAR" },
    { id: "w_sig_trig", fromComponentId: "u1_uno", fromPinId: "d2", toComponentId: "sen1_ultrasonic", toPinId: "trig", colorHex: "#3b82f6", circuitNetId: "NET_US_TRIG" },
    { id: "w_sig_echo", fromComponentId: "u1_uno", fromPinId: "d3", toComponentId: "sen1_ultrasonic", toPinId: "echo", colorHex: "#10b981", circuitNetId: "NET_US_ECHO" },
    { id: "w_sig_relay", fromComponentId: "u1_uno", fromPinId: "d4", toComponentId: "k1_relay", toPinId: "in", colorHex: "#f59e0b", circuitNetId: "NET_RELAY_CTL" },
    { id: "w_i2c_sda", fromComponentId: "u1_uno", fromPinId: "a4_sda", toComponentId: "disp1_lcd", toPinId: "sda", colorHex: "#8b5cf6", circuitNetId: "NET_I2C_SDA" },
    { id: "w_i2c_scl", fromComponentId: "u1_uno", fromPinId: "a5_scl", toComponentId: "disp1_lcd", toPinId: "scl", colorHex: "#ec4899", circuitNetId: "NET_I2C_SCL" },
    { id: "w_pump_supply", fromComponentId: "psu_pump", fromPinId: "vplus", toComponentId: "k1_relay", toPinId: "com", colorHex: "#b91c1c", circuitNetId: "NET_PUMP_PWR_RAW" },
    { id: "w_pump_switched", fromComponentId: "k1_relay", fromPinId: "no", toComponentId: "m1_pump", toPinId: "pos", colorHex: "#ea580c", circuitNetId: "NET_PUMP_SWITCHED" },
    { id: "w_pump_return", fromComponentId: "m1_pump", fromPinId: "neg", toComponentId: "psu_pump", toPinId: "gnd", colorHex: "#1e293b", circuitNetId: "NET_PUMP_RETURN" }
  ]
};

/**
 * PROJECT B: SMART IRRIGATION SYSTEM
 * ESP32 DevKit with capacitive soil moisture sensor, SSD1306 OLED, and 12V solenoid valve.
 * Solenoid is protected by anti-parallel 1N4007 flyback diode.
 */
export const SMART_IRRIGATION_CIRCUIT: CanonicalProjectCircuit = {
  id: "smart-irrigation",
  title: "Smart Irrigation System",
  description: "Automated precision watering controller featuring capacitive soil moisture sensing, OLED status display, and optocoupled solenoid drive with flyback clamp.",
  verificationStatus: "ASSUMED",
  unverifiedAssumptions: [
    "ESP32 3.3V GPIO compatibility with generic 5V optocoupled relay modules is ASSUMED: many 5V relay modules require bench verification of optocoupler cathode current under 3.3V HIGH. A 4.7k external pull-up or level buffer is recommended.",
    "ESP32 boot state assumption: GPIO26 defaults to input/high-impedance during reset. Firmware MUST configure GPIO26 as OUTPUT HIGH immediately at initialization to prevent valve glitch on boot."
  ],
  safetyGuidelines: [
    "Inductive spike suppression: 12V solenoid coil releases high-voltage back-EMF upon de-energizing. 1N4007 flyback diode MUST be connected anti-parallel across the solenoid coil.",
    "Solenoid power path is electrically isolated from ESP32 logic rail but shares system ground return in non-isolated DC configurations."
  ],
  components: [
    {
      instanceId: "u1_esp32",
      catalogueId: "esp32",
      designator: "U1",
      name: "ESP32 DevKit V1 (30-pin)",
      category: "Microcontrollers",
      hardwareModel: "ESP-WROOM-32 (3.3V Logic)",
      verificationStatus: "DATASHEET_VERIFIED",
      verificationNotes: "Power via 5V USB (VIN). Onboard AMS1117-3.3 provides 3.3V rail. GPIO pins are 3.3V only (NOT 5V tolerant).",
      pins: [
        {
          id: "vin",
          label: "VIN (5V USB Power Input/Output)",
          electricalType: "power_sink",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 4.5, max: 5.5 },
          absoluteMaximumRatings: { voltageMax: 6.0, currentMaxMa: 1000 }
        },
        {
          id: "3v3",
          label: "3V3 Regulated Power Rail",
          electricalType: "power_source",
          voltageNominal: 3.3,
          operatingVoltageRange: { min: 3.15, max: 3.45 },
          absoluteMaximumRatings: { voltageMax: 3.6, currentMaxMa: 500 }
        },
        {
          id: "gnd",
          label: "GND (System Ground)",
          electricalType: "ground",
          voltageNominal: 0.0,
          operatingVoltageRange: { min: 0.0, max: 0.0 }
        },
        {
          id: "gpio36",
          label: "GPIO36 / VP (ADC1_CH0)",
          electricalType: "analog_input",
          voltageNominal: 3.3,
          operatingVoltageRange: { min: 0.0, max: 3.3 },
          absoluteMaximumRatings: { voltageMax: 3.6 }
        },
        {
          id: "gpio26",
          label: "GPIO26 (Relay Control)",
          electricalType: "digital_output",
          voltageNominal: 3.3,
          operatingVoltageRange: { min: 0.0, max: 3.3 },
          activeSemantics: "active_low",
          absoluteMaximumRatings: { voltageMax: 3.6, currentMaxMa: 40 }
        },
        {
          id: "gpio21_sda",
          label: "GPIO21 (I2C SDA)",
          electricalType: "digital_bidirectional",
          voltageNominal: 3.3,
          operatingVoltageRange: { min: 0.0, max: 3.3 },
          absoluteMaximumRatings: { voltageMax: 3.6 }
        },
        {
          id: "gpio22_scl",
          label: "GPIO22 (I2C SCL)",
          electricalType: "digital_bidirectional",
          voltageNominal: 3.3,
          operatingVoltageRange: { min: 0.0, max: 3.3 },
          absoluteMaximumRatings: { voltageMax: 3.6 }
        }
      ]
    },
    {
      instanceId: "sen1_soil",
      catalogueId: "soil-moisture",
      designator: "SEN1",
      name: "Capacitive Soil Moisture Sensor v1.2",
      category: "Sensors",
      hardwareModel: "Capacitive Corrosion-Resistant v1.2 (3.3V-5.5V)",
      verificationStatus: "DATASHEET_VERIFIED",
      verificationNotes: "Powered from 3.3V rail to ensure analog output remains strictly within 0V - 3.0V (safe for ESP32 ADC).",
      pins: [
        {
          id: "vcc",
          label: "VCC (3.3V)",
          electricalType: "power_sink",
          voltageNominal: 3.3,
          operatingVoltageRange: { min: 3.0, max: 5.5 }
        },
        {
          id: "gnd",
          label: "GND",
          electricalType: "ground",
          voltageNominal: 0.0,
          operatingVoltageRange: { min: 0.0, max: 0.0 }
        },
        {
          id: "aout",
          label: "AOUT (Analog Output)",
          electricalType: "analog_output",
          voltageNominal: 3.0,
          operatingVoltageRange: { min: 0.0, max: 3.3 }
        }
      ]
    },
    {
      instanceId: "disp1_oled",
      catalogueId: "oled-096",
      designator: "DISP1",
      name: "0.96-inch I2C OLED Display",
      category: "Display",
      hardwareModel: "SSD1306 128x64 Monochrome OLED",
      verificationStatus: "DATASHEET_VERIFIED",
      verificationNotes: "Standard 3.3V I2C display. Address 0x3C.",
      pins: [
        {
          id: "vcc",
          label: "VCC (3.3V)",
          electricalType: "power_sink",
          voltageNominal: 3.3,
          operatingVoltageRange: { min: 3.0, max: 5.0 }
        },
        {
          id: "gnd",
          label: "GND",
          electricalType: "ground",
          voltageNominal: 0.0,
          operatingVoltageRange: { min: 0.0, max: 0.0 }
        },
        {
          id: "sda",
          label: "SDA",
          electricalType: "digital_bidirectional",
          voltageNominal: 3.3,
          operatingVoltageRange: { min: 0.0, max: 3.3 }
        },
        {
          id: "scl",
          label: "SCL",
          electricalType: "digital_bidirectional",
          voltageNominal: 3.3,
          operatingVoltageRange: { min: 0.0, max: 3.3 }
        }
      ]
    },
    {
      instanceId: "k1_relay",
      catalogueId: "relay-module",
      designator: "K1",
      name: "5V Optocoupled Relay Module",
      category: "Power",
      hardwareModel: "Songle SRD-05VDC-SL-C Active-Low",
      verificationStatus: "ASSUMED",
      assumptions: [
        "VCC connected to 5V USB rail for sufficient coil actuation current.",
        "Optocoupler input trigger is assumed compatible with ESP32 3.3V logic; requires hardware confirmation."
      ],
      pins: [
        {
          id: "vcc",
          label: "VCC (5V Coil Power)",
          electricalType: "power_sink",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 4.5, max: 5.5 },
          absoluteMaximumRatings: { voltageMax: 6.0, currentMaxMa: 100 }
        },
        {
          id: "gnd",
          label: "GND",
          electricalType: "ground",
          voltageNominal: 0.0,
          operatingVoltageRange: { min: 0.0, max: 0.0 }
        },
        {
          id: "in",
          label: "IN (Trigger)",
          electricalType: "digital_input",
          voltageNominal: 3.3,
          operatingVoltageRange: { min: 0.0, max: 5.0 },
          activeSemantics: "active_low"
        },
        {
          id: "com",
          label: "COM (Common Contact)",
          electricalType: "relay_contact_common",
          absoluteMaximumRatings: { voltageMax: 250, currentMaxMa: 10000 }
        },
        {
          id: "no",
          label: "NO (Normally Open)",
          electricalType: "relay_contact_no",
          absoluteMaximumRatings: { voltageMax: 250, currentMaxMa: 10000 }
        },
        {
          id: "nc",
          label: "NC (Normally Closed)",
          electricalType: "relay_contact_nc"
        }
      ]
    },
    {
      instanceId: "v1_valve",
      catalogueId: "solenoid-valve",
      designator: "V1",
      name: "12V DC Electric Solenoid Valve",
      category: "Actuator",
      hardwareModel: "12V 1/2-inch Normally Closed Solenoid Valve (~350mA)",
      verificationStatus: "DATASHEET_VERIFIED",
      verificationNotes: "Nominal voltage 12V DC, current consumption 350-450mA when energized.",
      pins: [
        {
          id: "coil_pos",
          label: "Coil Terminal (+)",
          electricalType: "relay_coil",
          voltageNominal: 12.0,
          operatingVoltageRange: { min: 10.0, max: 13.0 }
        },
        {
          id: "coil_neg",
          label: "Coil Terminal (-)",
          electricalType: "ground",
          voltageNominal: 0.0,
          operatingVoltageRange: { min: 0.0, max: 0.0 }
        }
      ]
    },
    {
      instanceId: "d1_flyback",
      catalogueId: "diode-1n4007",
      designator: "D1",
      name: "1N4007 Flyback Suppression Diode",
      category: "Passives",
      hardwareModel: "1N4007 1A 1000V Standard Rectifier",
      verificationStatus: "DATASHEET_VERIFIED",
      verificationNotes: "Anti-parallel flyback clamp diode across inductive solenoid coil.",
      pins: [
        {
          id: "cathode",
          label: "Cathode (Band, to +12V Switched)",
          electricalType: "passive",
          isPolarized: true,
          polarityRole: "cathode"
        },
        {
          id: "anode",
          label: "Anode (to Return Ground)",
          electricalType: "passive",
          isPolarized: true,
          polarityRole: "anode"
        }
      ]
    },
    {
      instanceId: "psu_valve",
      catalogueId: "dc-supply-12v",
      designator: "PSU2",
      name: "12V 1A DC Regulated Adapter",
      category: "Power",
      hardwareModel: "12V 1000mA DC Power Supply",
      verificationStatus: "DATASHEET_VERIFIED",
      pins: [
        {
          id: "vplus",
          label: "12V DC (+)",
          electricalType: "power_source",
          voltageNominal: 12.0,
          operatingVoltageRange: { min: 11.5, max: 12.5 },
          absoluteMaximumRatings: { voltageMax: 13.0, currentMaxMa: 1000 }
        },
        {
          id: "gnd",
          label: "12V Return (-)",
          electricalType: "ground",
          voltageNominal: 0.0,
          operatingVoltageRange: { min: 0.0, max: 0.0 }
        }
      ]
    }
  ],
  nets: [
    {
      id: "NET_5V_USB",
      name: "5V USB Power Rail",
      voltageNominal: 5.0,
      sourceCapacityMa: 1000,
      connectedPins: [
        { componentId: "u1_esp32", pinId: "vin" },
        { componentId: "k1_relay", pinId: "vcc" }
      ]
    },
    {
      id: "NET_3V3_MCU",
      name: "3.3V ESP32 Regulated Rail",
      voltageNominal: 3.3,
      sourceCapacityMa: 500,
      connectedPins: [
        { componentId: "u1_esp32", pinId: "3v3" },
        { componentId: "sen1_soil", pinId: "vcc" },
        { componentId: "disp1_oled", pinId: "vcc" }
      ]
    },
    {
      id: "NET_GND_SYS",
      name: "Common System Reference Ground",
      voltageNominal: 0.0,
      isReferenceGround: true,
      connectedPins: [
        { componentId: "u1_esp32", pinId: "gnd" },
        { componentId: "sen1_soil", pinId: "gnd" },
        { componentId: "disp1_oled", pinId: "gnd" },
        { componentId: "k1_relay", pinId: "gnd" }
      ]
    },
    {
      id: "NET_SOIL_ANALOG",
      name: "Soil Moisture Analog Voltage",
      voltageNominal: 3.0,
      connectedPins: [
        { componentId: "sen1_soil", pinId: "aout" },
        { componentId: "u1_esp32", pinId: "gpio36" }
      ]
    },
    {
      id: "NET_RELAY_IN",
      name: "Relay Control Signal (Active Low)",
      voltageNominal: 3.3,
      connectedPins: [
        { componentId: "u1_esp32", pinId: "gpio26" },
        { componentId: "k1_relay", pinId: "in" }
      ]
    },
    {
      id: "NET_I2C_SDA",
      name: "I2C Serial Data",
      voltageNominal: 3.3,
      connectedPins: [
        { componentId: "u1_esp32", pinId: "gpio21_sda" },
        { componentId: "disp1_oled", pinId: "sda" }
      ]
    },
    {
      id: "NET_I2C_SCL",
      name: "I2C Serial Clock",
      voltageNominal: 3.3,
      connectedPins: [
        { componentId: "u1_esp32", pinId: "gpio22_scl" },
        { componentId: "disp1_oled", pinId: "scl" }
      ]
    },
    {
      id: "NET_12V_RAW",
      name: "12V Valve Supply Rail to Relay Common",
      voltageNominal: 12.0,
      sourceCapacityMa: 1000,
      connectedPins: [
        { componentId: "psu_valve", pinId: "vplus" },
        { componentId: "k1_relay", pinId: "com" }
      ]
    },
    {
      id: "NET_VALVE_SWITCHED",
      name: "Switched 12V to Solenoid (+) & Flyback Cathode",
      voltageNominal: 12.0,
      connectedPins: [
        { componentId: "k1_relay", pinId: "no" },
        { componentId: "v1_valve", pinId: "coil_pos" },
        { componentId: "d1_flyback", pinId: "cathode" }
      ]
    },
    {
      id: "NET_VALVE_RETURN",
      name: "12V Valve Return to PSU (-) & Flyback Anode",
      voltageNominal: 0.0,
      connectedPins: [
        { componentId: "psu_valve", pinId: "gnd" },
        { componentId: "v1_valve", pinId: "coil_neg" },
        { componentId: "d1_flyback", pinId: "anode" }
      ]
    }
  ],
  wires: [
    { id: "w_5v_relay", fromComponentId: "u1_esp32", fromPinId: "vin", toComponentId: "k1_relay", toPinId: "vcc", colorHex: "#ef4444", circuitNetId: "NET_5V_USB" },
    { id: "w_3v3_soil", fromComponentId: "u1_esp32", fromPinId: "3v3", toComponentId: "sen1_soil", toPinId: "vcc", colorHex: "#f97316", circuitNetId: "NET_3V3_MCU" },
    { id: "w_3v3_oled", fromComponentId: "u1_esp32", fromPinId: "3v3", toComponentId: "disp1_oled", toPinId: "vcc", colorHex: "#f97316", circuitNetId: "NET_3V3_MCU" },
    { id: "w_gnd_soil", fromComponentId: "u1_esp32", fromPinId: "gnd", toComponentId: "sen1_soil", toPinId: "gnd", colorHex: "#000000", circuitNetId: "NET_GND_SYS" },
    { id: "w_gnd_oled", fromComponentId: "u1_esp32", fromPinId: "gnd", toComponentId: "disp1_oled", toPinId: "gnd", colorHex: "#000000", circuitNetId: "NET_GND_SYS" },
    { id: "w_gnd_relay", fromComponentId: "u1_esp32", fromPinId: "gnd", toComponentId: "k1_relay", toPinId: "gnd", colorHex: "#000000", circuitNetId: "NET_GND_SYS" },
    { id: "w_sig_soil", fromComponentId: "sen1_soil", fromPinId: "aout", toComponentId: "u1_esp32", toPinId: "gpio36", colorHex: "#06b6d4", circuitNetId: "NET_SOIL_ANALOG" },
    { id: "w_sig_relay", fromComponentId: "u1_esp32", fromPinId: "gpio26", toComponentId: "k1_relay", toPinId: "in", colorHex: "#eab308", circuitNetId: "NET_RELAY_IN" },
    { id: "w_i2c_sda", fromComponentId: "u1_esp32", fromPinId: "gpio21_sda", toComponentId: "disp1_oled", toPinId: "sda", colorHex: "#8b5cf6", circuitNetId: "NET_I2C_SDA" },
    { id: "w_i2c_scl", fromComponentId: "u1_esp32", fromPinId: "gpio22_scl", toComponentId: "disp1_oled", toPinId: "scl", colorHex: "#ec4899", circuitNetId: "NET_I2C_SCL" },
    { id: "w_12v_feed", fromComponentId: "psu_valve", fromPinId: "vplus", toComponentId: "k1_relay", toPinId: "com", colorHex: "#dc2626", circuitNetId: "NET_12V_RAW" },
    { id: "w_12v_switched_v", fromComponentId: "k1_relay", fromPinId: "no", toComponentId: "v1_valve", toPinId: "coil_pos", colorHex: "#ea580c", circuitNetId: "NET_VALVE_SWITCHED" },
    { id: "w_12v_switched_d", fromComponentId: "k1_relay", fromPinId: "no", toComponentId: "d1_flyback", toPinId: "cathode", colorHex: "#ea580c", circuitNetId: "NET_VALVE_SWITCHED" },
    { id: "w_12v_ret_v", fromComponentId: "psu_valve", fromPinId: "gnd", toComponentId: "v1_valve", toPinId: "coil_neg", colorHex: "#1e293b", circuitNetId: "NET_VALVE_RETURN" },
    { id: "w_12v_ret_d", fromComponentId: "psu_valve", fromPinId: "gnd", toComponentId: "d1_flyback", toPinId: "anode", colorHex: "#1e293b", circuitNetId: "NET_VALVE_RETURN" }
  ]
};

/**
 * PROJECT C: LINE FOLLOWING ROBOT WITH PID CONTROL
 * Arduino Uno R3, L298N dual H-bridge motor driver, 5-channel TCRT5000 IR reflectance array,
 * two 1:48 DC TT gearmotors, powered by 7.4V 2S Li-ion battery.
 */
export const LINE_FOLLOWER_CIRCUIT: CanonicalProjectCircuit = {
  id: "line-follower",
  title: "Line Following Robot with PID Control",
  description: "Differential drive autonomous line tracker with 5-channel optical reflectance sensing and dual H-bridge motor regulation.",
  verificationStatus: "ASSUMED",
  unverifiedAssumptions: [
    "Arduino onboard linear regulator (VIN supplied by 7.4V 2S battery) is ASSUMED: requires bench verification under peak current load of Uno + TCRT5000 array to confirm thermal dissipation within NCP1117 SOT-223 limits.",
    "L298N 5V onboard regulator jumper MUST be removed. Logic 5V is supplied from Arduino 5V rail.",
    "TCRT5000 array digital output polarity (active-low over black vs white surface) is ASSUMED and must match firmware comparator threshold.",
    "PID anti-windup clamping algorithm is a THEORETICAL_MODEL requiring empirical loop tuning."
  ],
  safetyGuidelines: [
    "Never connect 7.4V battery to Arduino 5V pin. VIN must be used to protect the microcontroller through the onboard regulator.",
    "L298N onboard 5V regulator jumper must be disabled when motor supply voltage drops below 7.0V to avoid regulator brownout.",
    "Motor terminal voltage at 7.4V battery minus L298N internal drop (~2.0V) yields ~5.4V, safely within 3V-6V TT motor rating."
  ],
  components: [
    {
      instanceId: "u1_uno",
      catalogueId: "arduino-uno",
      designator: "U1",
      name: "Arduino Uno R3",
      category: "Microcontrollers",
      hardwareModel: "ATmega328P-PU",
      verificationStatus: "ASSUMED",
      assumptions: [
        "Power supplied via VIN from 7.4V battery pack. Thermal dissipation on Uno onboard 5V regulator must be verified."
      ],
      pins: [
        {
          id: "vin",
          label: "VIN (Battery 7.4V Input)",
          electricalType: "power_sink",
          voltageNominal: 7.4,
          operatingVoltageRange: { min: 6.0, max: 12.0 },
          absoluteMaximumRatings: { voltageMax: 20.0 }
        },
        {
          id: "5v",
          label: "5V Regulated Logic Out",
          electricalType: "power_source",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 4.8, max: 5.2 },
          absoluteMaximumRatings: { voltageMax: 5.5, currentMaxMa: 500 }
        },
        {
          id: "gnd",
          label: "GND (System Ground)",
          electricalType: "ground",
          voltageNominal: 0.0,
          operatingVoltageRange: { min: 0.0, max: 0.0 }
        },
        {
          id: "d5_pwm",
          label: "D5~ (PWM ENA Left Motor Speed)",
          electricalType: "pwm_output",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 }
        },
        {
          id: "d6_pwm",
          label: "D6~ (PWM ENB Right Motor Speed)",
          electricalType: "pwm_output",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 }
        },
        {
          id: "d7",
          label: "D7 (IN1 Left Motor Dir A)",
          electricalType: "digital_output",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 }
        },
        {
          id: "d8",
          label: "D8 (IN2 Left Motor Dir B)",
          electricalType: "digital_output",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 }
        },
        {
          id: "d9",
          label: "D9 (IN3 Right Motor Dir A)",
          electricalType: "digital_output",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 }
        },
        {
          id: "d10",
          label: "D10 (IN4 Right Motor Dir B)",
          electricalType: "digital_output",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 }
        },
        {
          id: "a0",
          label: "A0 / D14 (Sensor 1 Far-Left)",
          electricalType: "digital_input",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 }
        },
        {
          id: "a1",
          label: "A1 / D15 (Sensor 2 Mid-Left)",
          electricalType: "digital_input",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 }
        },
        {
          id: "a2",
          label: "A2 / D16 (Sensor 3 Center)",
          electricalType: "digital_input",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 }
        },
        {
          id: "a3",
          label: "A3 / D17 (Sensor 4 Mid-Right)",
          electricalType: "digital_input",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 }
        },
        {
          id: "d11",
          label: "D11 (Sensor 5 Far-Right)",
          electricalType: "digital_input",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 }
        }
      ]
    },
    {
      instanceId: "drv1_l298n",
      catalogueId: "l298n-driver",
      designator: "DRV1",
      name: "L298N Dual H-Bridge Motor Driver Module",
      category: "Motor Driver",
      hardwareModel: "L298N Multiwatt-15 Module (Jumper Disabled)",
      verificationStatus: "DATASHEET_VERIFIED",
      verificationNotes: "Onboard 5V regulator disabled (jumper removed). 5V logic powered from Arduino 5V rail. Motor power VS connected to 7.4V battery.",
      pins: [
        {
          id: "vs",
          label: "VS (Motor Power Supply)",
          electricalType: "power_sink",
          voltageNominal: 7.4,
          operatingVoltageRange: { min: 4.5, max: 35.0 },
          absoluteMaximumRatings: { voltageMax: 46.0, currentMaxMa: 2000 }
        },
        {
          id: "gnd",
          label: "GND (Power & Logic Common)",
          electricalType: "ground",
          voltageNominal: 0.0,
          operatingVoltageRange: { min: 0.0, max: 0.0 }
        },
        {
          id: "vss_5v",
          label: "VSS (5V Logic Supply In, Jumper REMOVED)",
          electricalType: "power_sink",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 4.5, max: 5.5 },
          absoluteMaximumRatings: { voltageMax: 7.0 }
        },
        {
          id: "ena",
          label: "ENA (Motor A Speed PWM)",
          electricalType: "digital_input",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 }
        },
        {
          id: "in1",
          label: "IN1 (Motor A Dir 1)",
          electricalType: "digital_input",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 }
        },
        {
          id: "in2",
          label: "IN2 (Motor A Dir 2)",
          electricalType: "digital_input",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 }
        },
        {
          id: "in3",
          label: "IN3 (Motor B Dir 1)",
          electricalType: "digital_input",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 }
        },
        {
          id: "in4",
          label: "IN4 (Motor B Dir 2)",
          electricalType: "digital_input",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 }
        },
        {
          id: "enb",
          label: "ENB (Motor B Speed PWM)",
          electricalType: "digital_input",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 }
        },
        {
          id: "out1",
          label: "OUT1 (Motor A Output +)",
          electricalType: "passive"
        },
        {
          id: "out2",
          label: "OUT2 (Motor A Output -)",
          electricalType: "passive"
        },
        {
          id: "out3",
          label: "OUT3 (Motor B Output +)",
          electricalType: "passive"
        },
        {
          id: "out4",
          label: "OUT4 (Motor B Output -)",
          electricalType: "passive"
        }
      ]
    },
    {
      instanceId: "sen1_tcrt5000",
      catalogueId: "tcrt5000-sensor",
      designator: "SEN1",
      name: "5-Channel TCRT5000 IR Line Tracking Array",
      category: "Sensors",
      hardwareModel: "TCRT5000 5-Way Reflective Optical Sensor Board",
      verificationStatus: "ASSUMED",
      assumptions: [
        "Polarity configuration: Active-low output when infrared light is reflected from light surface, high when absorbed by dark line."
      ],
      pins: [
        {
          id: "vcc",
          label: "VCC (5V)",
          electricalType: "power_sink",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 4.5, max: 5.5 }
        },
        {
          id: "gnd",
          label: "GND",
          electricalType: "ground",
          voltageNominal: 0.0,
          operatingVoltageRange: { min: 0.0, max: 0.0 }
        },
        {
          id: "out1",
          label: "OUT1 (Sensor 1)",
          electricalType: "digital_output",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 }
        },
        {
          id: "out2",
          label: "OUT2 (Sensor 2)",
          electricalType: "digital_output",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 }
        },
        {
          id: "out3",
          label: "OUT3 (Sensor 3)",
          electricalType: "digital_output",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 }
        },
        {
          id: "out4",
          label: "OUT4 (Sensor 4)",
          electricalType: "digital_output",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 }
        },
        {
          id: "out5",
          label: "OUT5 (Sensor 5)",
          electricalType: "digital_output",
          voltageNominal: 5.0,
          operatingVoltageRange: { min: 0.0, max: 5.0 }
        }
      ]
    },
    {
      instanceId: "m1_left",
      catalogueId: "dc-motor",
      designator: "M1",
      name: "Left DC TT Gearmotor (1:48)",
      category: "Actuator",
      hardwareModel: "TT Gearbox Micro DC Motor 3V-6V",
      verificationStatus: "DATASHEET_VERIFIED",
      pins: [
        { id: "term_pos", label: "Motor Terminal (+)", electricalType: "passive" },
        { id: "term_neg", label: "Motor Terminal (-)", electricalType: "passive" }
      ]
    },
    {
      instanceId: "m2_right",
      catalogueId: "dc-motor",
      designator: "M2",
      name: "Right DC TT Gearmotor (1:48)",
      category: "Actuator",
      hardwareModel: "TT Gearbox Micro DC Motor 3V-6V",
      verificationStatus: "DATASHEET_VERIFIED",
      pins: [
        { id: "term_pos", label: "Motor Terminal (+)", electricalType: "passive" },
        { id: "term_neg", label: "Motor Terminal (-)", electricalType: "passive" }
      ]
    },
    {
      instanceId: "bat1_2s",
      catalogueId: "battery-7.4v",
      designator: "BAT1",
      name: "7.4V 2S Li-ion Battery Pack",
      category: "Power",
      hardwareModel: "2S 18650 Li-ion 7.4V Nominal (6.0V-8.4V)",
      verificationStatus: "DATASHEET_VERIFIED",
      pins: [
        {
          id: "vbat",
          label: "VBAT (+7.4V Nominal)",
          electricalType: "power_source",
          voltageNominal: 7.4,
          operatingVoltageRange: { min: 6.0, max: 8.4 },
          absoluteMaximumRatings: { voltageMax: 9.0, currentMaxMa: 5000 }
        },
        {
          id: "gnd",
          label: "GND (Battery Negative)",
          electricalType: "ground",
          voltageNominal: 0.0,
          operatingVoltageRange: { min: 0.0, max: 0.0 }
        }
      ]
    }
  ],
  nets: [
    {
      id: "NET_VBAT_7V4",
      name: "7.4V Battery Power Rail",
      voltageNominal: 7.4,
      sourceCapacityMa: 5000,
      connectedPins: [
        { componentId: "bat1_2s", pinId: "vbat" },
        { componentId: "u1_uno", pinId: "vin" },
        { componentId: "drv1_l298n", pinId: "vs" }
      ]
    },
    {
      id: "NET_GND_STAR",
      name: "Common System Reference Ground",
      voltageNominal: 0.0,
      isReferenceGround: true,
      connectedPins: [
        { componentId: "bat1_2s", pinId: "gnd" },
        { componentId: "u1_uno", pinId: "gnd" },
        { componentId: "drv1_l298n", pinId: "gnd" },
        { componentId: "sen1_tcrt5000", pinId: "gnd" }
      ]
    },
    {
      id: "NET_5V_REG",
      name: "Arduino 5V Regulated Rail to Sensors & L298N Logic",
      voltageNominal: 5.0,
      sourceCapacityMa: 500,
      connectedPins: [
        { componentId: "u1_uno", pinId: "5v" },
        { componentId: "drv1_l298n", pinId: "vss_5v" },
        { componentId: "sen1_tcrt5000", pinId: "vcc" }
      ]
    },
    {
      id: "NET_PWM_ENA",
      name: "Motor A PWM Speed Control",
      voltageNominal: 5.0,
      connectedPins: [
        { componentId: "u1_uno", pinId: "d5_pwm" },
        { componentId: "drv1_l298n", pinId: "ena" }
      ]
    },
    {
      id: "NET_PWM_ENB",
      name: "Motor B PWM Speed Control",
      voltageNominal: 5.0,
      connectedPins: [
        { componentId: "u1_uno", pinId: "d6_pwm" },
        { componentId: "drv1_l298n", pinId: "enb" }
      ]
    },
    {
      id: "NET_DIR_IN1",
      name: "Motor A Direction In 1",
      voltageNominal: 5.0,
      connectedPins: [
        { componentId: "u1_uno", pinId: "d7" },
        { componentId: "drv1_l298n", pinId: "in1" }
      ]
    },
    {
      id: "NET_DIR_IN2",
      name: "Motor A Direction In 2",
      voltageNominal: 5.0,
      connectedPins: [
        { componentId: "u1_uno", pinId: "d8" },
        { componentId: "drv1_l298n", pinId: "in2" }
      ]
    },
    {
      id: "NET_DIR_IN3",
      name: "Motor B Direction In 1",
      voltageNominal: 5.0,
      connectedPins: [
        { componentId: "u1_uno", pinId: "d9" },
        { componentId: "drv1_l298n", pinId: "in3" }
      ]
    },
    {
      id: "NET_DIR_IN4",
      name: "Motor B Direction In 2",
      voltageNominal: 5.0,
      connectedPins: [
        { componentId: "u1_uno", pinId: "d10" },
        { componentId: "drv1_l298n", pinId: "in4" }
      ]
    },
    {
      id: "NET_LINE_S1",
      name: "Line Sensor 1 (Far-Left)",
      voltageNominal: 5.0,
      connectedPins: [
        { componentId: "sen1_tcrt5000", pinId: "out1" },
        { componentId: "u1_uno", pinId: "a0" }
      ]
    },
    {
      id: "NET_LINE_S2",
      name: "Line Sensor 2 (Mid-Left)",
      voltageNominal: 5.0,
      connectedPins: [
        { componentId: "sen1_tcrt5000", pinId: "out2" },
        { componentId: "u1_uno", pinId: "a1" }
      ]
    },
    {
      id: "NET_LINE_S3",
      name: "Line Sensor 3 (Center)",
      voltageNominal: 5.0,
      connectedPins: [
        { componentId: "sen1_tcrt5000", pinId: "out3" },
        { componentId: "u1_uno", pinId: "a2" }
      ]
    },
    {
      id: "NET_LINE_S4",
      name: "Line Sensor 4 (Mid-Right)",
      voltageNominal: 5.0,
      connectedPins: [
        { componentId: "sen1_tcrt5000", pinId: "out4" },
        { componentId: "u1_uno", pinId: "a3" }
      ]
    },
    {
      id: "NET_LINE_S5",
      name: "Line Sensor 5 (Far-Right)",
      voltageNominal: 5.0,
      connectedPins: [
        { componentId: "sen1_tcrt5000", pinId: "out5" },
        { componentId: "u1_uno", pinId: "d11" }
      ]
    },
    {
      id: "NET_M1_OUT1",
      name: "Motor A Coil Drive 1",
      connectedPins: [
        { componentId: "drv1_l298n", pinId: "out1" },
        { componentId: "m1_left", pinId: "term_pos" }
      ]
    },
    {
      id: "NET_M1_OUT2",
      name: "Motor A Coil Drive 2",
      connectedPins: [
        { componentId: "drv1_l298n", pinId: "out2" },
        { componentId: "m1_left", pinId: "term_neg" }
      ]
    },
    {
      id: "NET_M2_OUT3",
      name: "Motor B Coil Drive 1",
      connectedPins: [
        { componentId: "drv1_l298n", pinId: "out3" },
        { componentId: "m2_right", pinId: "term_pos" }
      ]
    },
    {
      id: "NET_M2_OUT4",
      name: "Motor B Coil Drive 2",
      connectedPins: [
        { componentId: "drv1_l298n", pinId: "out4" },
        { componentId: "m2_right", pinId: "term_neg" }
      ]
    }
  ],
  wires: [
    { id: "w_bat_vin", fromComponentId: "bat1_2s", fromPinId: "vbat", toComponentId: "u1_uno", toPinId: "vin", colorHex: "#dc2626", circuitNetId: "NET_VBAT_7V4" },
    { id: "w_bat_vs", fromComponentId: "bat1_2s", fromPinId: "vbat", toComponentId: "drv1_l298n", toPinId: "vs", colorHex: "#dc2626", circuitNetId: "NET_VBAT_7V4" },
    { id: "w_gnd_uno", fromComponentId: "bat1_2s", fromPinId: "gnd", toComponentId: "u1_uno", toPinId: "gnd", colorHex: "#000000", circuitNetId: "NET_GND_STAR" },
    { id: "w_gnd_l298n", fromComponentId: "bat1_2s", fromPinId: "gnd", toComponentId: "drv1_l298n", toPinId: "gnd", colorHex: "#000000", circuitNetId: "NET_GND_STAR" },
    { id: "w_gnd_tcrt", fromComponentId: "u1_uno", fromPinId: "gnd", toComponentId: "sen1_tcrt5000", toPinId: "gnd", colorHex: "#000000", circuitNetId: "NET_GND_STAR" },
    { id: "w_5v_l298n", fromComponentId: "u1_uno", fromPinId: "5v", toComponentId: "drv1_l298n", toPinId: "vss_5v", colorHex: "#ef4444", circuitNetId: "NET_5V_REG" },
    { id: "w_5v_tcrt", fromComponentId: "u1_uno", fromPinId: "5v", toComponentId: "sen1_tcrt5000", toPinId: "vcc", colorHex: "#ef4444", circuitNetId: "NET_5V_REG" },
    { id: "w_pwm_ena", fromComponentId: "u1_uno", fromPinId: "d5_pwm", toComponentId: "drv1_l298n", toPinId: "ena", colorHex: "#3b82f6", circuitNetId: "NET_PWM_ENA" },
    { id: "w_pwm_enb", fromComponentId: "u1_uno", fromPinId: "d6_pwm", toComponentId: "drv1_l298n", toPinId: "enb", colorHex: "#3b82f6", circuitNetId: "NET_PWM_ENB" },
    { id: "w_dir_in1", fromComponentId: "u1_uno", fromPinId: "d7", toComponentId: "drv1_l298n", toPinId: "in1", colorHex: "#10b981", circuitNetId: "NET_DIR_IN1" },
    { id: "w_dir_in2", fromComponentId: "u1_uno", fromPinId: "d8", toComponentId: "drv1_l298n", toPinId: "in2", colorHex: "#10b981", circuitNetId: "NET_DIR_IN2" },
    { id: "w_dir_in3", fromComponentId: "u1_uno", fromPinId: "d9", toComponentId: "drv1_l298n", toPinId: "in3", colorHex: "#f59e0b", circuitNetId: "NET_DIR_IN3" },
    { id: "w_dir_in4", fromComponentId: "u1_uno", fromPinId: "d10", toComponentId: "drv1_l298n", toPinId: "in4", colorHex: "#f59e0b", circuitNetId: "NET_DIR_IN4" },
    { id: "w_sen_out1", fromComponentId: "sen1_tcrt5000", fromPinId: "out1", toComponentId: "u1_uno", toPinId: "a0", colorHex: "#8b5cf6", circuitNetId: "NET_LINE_S1" },
    { id: "w_sen_out2", fromComponentId: "sen1_tcrt5000", fromPinId: "out2", toComponentId: "u1_uno", toPinId: "a1", colorHex: "#8b5cf6", circuitNetId: "NET_LINE_S2" },
    { id: "w_sen_out3", fromComponentId: "sen1_tcrt5000", fromPinId: "out3", toComponentId: "u1_uno", toPinId: "a2", colorHex: "#8b5cf6", circuitNetId: "NET_LINE_S3" },
    { id: "w_sen_out4", fromComponentId: "sen1_tcrt5000", fromPinId: "out4", toComponentId: "u1_uno", toPinId: "a3", colorHex: "#8b5cf6", circuitNetId: "NET_LINE_S4" },
    { id: "w_sen_out5", fromComponentId: "sen1_tcrt5000", fromPinId: "out5", toComponentId: "u1_uno", toPinId: "d11", colorHex: "#8b5cf6", circuitNetId: "NET_LINE_S5" },
    { id: "w_mot_a_pos", fromComponentId: "drv1_l298n", fromPinId: "out1", toComponentId: "m1_left", toPinId: "term_pos", colorHex: "#6366f1", circuitNetId: "NET_M1_OUT1" },
    { id: "w_mot_a_neg", fromComponentId: "drv1_l298n", fromPinId: "out2", toComponentId: "m1_left", toPinId: "term_neg", colorHex: "#4338ca", circuitNetId: "NET_M1_OUT2" },
    { id: "w_mot_b_pos", fromComponentId: "drv1_l298n", fromPinId: "out3", toComponentId: "m2_right", toPinId: "term_pos", colorHex: "#ec4899", circuitNetId: "NET_M2_OUT3" },
    { id: "w_mot_b_neg", fromComponentId: "drv1_l298n", fromPinId: "out4", toComponentId: "m2_right", toPinId: "term_neg", colorHex: "#be185d", circuitNetId: "NET_M2_OUT4" }
  ]
};

/**
 * Registry of all Canonical Project Circuits
 */
export const ALL_CANONICAL_CIRCUITS: Record<string, CanonicalProjectCircuit> = {
  "water-level-controller": WATER_LEVEL_CONTROLLER_CIRCUIT,
  "smart-irrigation": SMART_IRRIGATION_CIRCUIT,
  "line-follower": LINE_FOLLOWER_CIRCUIT
};

export function getCanonicalCircuit(projectId: string): CanonicalProjectCircuit | undefined {
  return ALL_CANONICAL_CIRCUITS[projectId];
}
