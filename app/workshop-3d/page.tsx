"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";

import Link from "next/link";
import Navbar from "@/components/Navbar";

// =============================================================================
// CIRCUIT VALIDATION & SIMULATED DMM STATE
// =============================================================================

type DmmReadingType = "voltage" | "resistance" | "continuity";

interface DmmReading {
  type: DmmReadingType;
  value: string;
  description: string;
  /** What the two probes are resting on. */
  probe: string;
}
// =============================================================================
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { SSAOPass } from "three/examples/jsm/postprocessing/SSAOPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { ALL_COMPONENTS } from "@/data/catalogueData";
import {
  BENCH_PRESETS,
  layoutBenchParts,
  type BenchPartType,
  type BenchPreset,
} from "@/data/benchPresets";
import { PART_LESSONS, partLessonHref } from "@/data/partLessons";
import {
  validateCircuit,
  CircuitComponent,
  CircuitWire,
  CircuitValidationAlert,
} from "@/lib/circuitEngine";
import {
  Box,
  Layers,
  RotateCcw,
  RotateCw,
  Trash2,
  Download,
  Upload,
  Camera,
  Plus,
  ArrowLeft,
  ArrowRight,
  Eye,
  Sliders,
  Move,
  Sparkles,
  HelpCircle,
  Copy,
  Cpu,
  CheckCircle2,
  X,
  Info,
  ExternalLink,
  Compass,
  Wrench,
  BookOpen,
  Zap,
  Play,
  Square,
  Rotate3d,
  Crosshair,
  ShieldAlert,
  ShieldCheck,
  ChevronRight,
  ChevronDown,
  Maximize2,
  Focus,
  Grid,
  Clock,
  Radio,
  Share2,
  AlertTriangle,
  Link2,
  Unlink,
  Save,
  Search,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { getAdapted3DProject } from "@/lib/adapters/circuit3dAdapter";
import { loadModelTemplate, instantiateModel } from "@/lib/modelRegistry";
import {
  resolveWireExplanation,
  tracePinConnections,
  classifySignalType,
  getSignalTheme,
  WireExplanationData,
  TracedEndpoint,
  SignalClassification,
} from "@/lib/wireIntelligence";

// =============================================================================
// COMPONENT PIN & ELECTRICAL DATA TYPES
// =============================================================================

type PartType = BenchPartType;

interface Component3DPin {
  id: string; // e.g. "5v", "gnd", "anode", "p1"
  name: string; // e.g. "5V Power", "GND", "A (Anode +)"
  type: "power" | "ground" | "digital" | "analog" | "pwm" | "control";
  voltage?: string;
  relPos: [number, number, number]; // 3D position relative to component center
}

interface SceneObjectData {
  id: string;
  name: string;
  type: PartType;
  position: [number, number, number];
  rotation: [number, number, number]; // radians
  scale: [number, number, number];
  designator?: string;
  hardwareModel?: string;
  pins?: Component3DPin[];
  genericBreakout?: {
    isGenericBreakout: true;
    width: number;
    height: number;
    depth: number;
    pinPitch: number;
    colorHex: string;
    headers: {
      side: "left" | "right" | "top" | "bottom";
      pins: Component3DPin[];
    }[];
  };
}

interface JumperWireData {
  id: string;
  color: string;
  fromComponentId: string;
  fromPinId: string;
  toComponentId: string;
  toPinId: string;
  fromName: string;
  toName: string;
  fromPos: [number, number, number];
  toPos: [number, number, number];
  sagHeight: number;
  isUserCreated?: boolean;
}

interface PartDefinition {
  type: PartType;
  name: string;
  category: "Boards" | "Passives" | "Inputs" | "Outputs" | "Power";
  oneLiner: string;
  whatItIs: string;
  whatItDoes: string;
  howItConnects: string;
  specsSummary: string;
  catalogueId?: string;
  iconLabel: string;
  pins: Component3DPin[];
}

interface CircuitPreset {
  id: string;
  name: string;
  tagline: string;
  description: string;
  objects: SceneObjectData[];
  wires: JumperWireData[];
}

interface DiagnosticCheckItem {
  id: string;
  label: string;
  state: "connected" | "partial" | "disconnected" | "missing" | "unavailable";
  detail: string;
}

interface PinNetState {
  /** Voltage of the supply rail this wired net reaches, or null when it floats. */
  supplyVolts: number | null;
  /** True when the net is tied to a ground pin. */
  grounded: boolean;
}

interface PoweredPartState {
  partId: string;
  partName: string;
  supplyVolts: number;
  supplyPinName: string;
  groundPinName: string;
}

interface SimulationDiagnostic {
  status: "normal" | "warning" | "error" | "idle";
  ledConducting: boolean;
  ledDiagnostic: string;
  servoActive: boolean;
  servoDiagnostic: string;
  projectContextLabel: string;
  checks: DiagnosticCheckItem[];
  alerts: CircuitValidationAlert[];
  /** Rail/ground state of every pin touched by a wire, keyed "<componentId>:<pinId>". */
  pinNets: Record<string, PinNetState>;
  /** Root key of the net each wired pin sits on, keyed "<componentId>:<pinId>". */
  pinNetRoots: Record<string, string>;
  /** Components whose supply pin reaches a rail and whose ground pin reaches ground. */
  poweredParts: PoweredPartState[];
}

// =============================================================================
// STRUCTURED COMPONENT PINS DEFINITIONS (STEP 2)
// =============================================================================

const ARDUINO_PINS: Component3DPin[] = [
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
  { id: "d1", name: "Digital D1 (TX)", type: "digital", relPos: [2.4, 0.5, -2.35] },
  { id: "d0", name: "Digital D0 (RX)", type: "digital", relPos: [2.65, 0.5, -2.35] },
];

const BREADBOARD_PINS: Component3DPin[] = [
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

const LED_PINS: Component3DPin[] = [
  { id: "anode", name: "Anode (+ Longer Lead)", type: "power", relPos: [-0.15, 0.1, 0] },
  { id: "cathode", name: "Cathode (- Flat Edge)", type: "ground", voltage: "0V", relPos: [0.15, 0.05, 0] },
];

const RESISTOR_PINS: Component3DPin[] = [
  { id: "p1", name: "Lead 1 (Left)", type: "control", relPos: [-1.2, 0.45, 0] },
  { id: "p2", name: "Lead 2 (Right)", type: "control", relPos: [1.2, 0.45, 0] },
];

const BUTTON_PINS: Component3DPin[] = [
  { id: "t1", name: "Terminal 1A", type: "control", relPos: [-0.5, 0.3, -0.4] },
  { id: "t2", name: "Terminal 2A", type: "control", relPos: [0.5, 0.3, -0.4] },
  { id: "t3", name: "Terminal 1B", type: "control", relPos: [-0.5, 0.3, 0.4] },
  { id: "t4", name: "Terminal 2B", type: "control", relPos: [0.5, 0.3, 0.4] },
];

const SERVO_PINS: Component3DPin[] = [
  { id: "vcc", name: "VCC (+5V Red Wire)", type: "power", voltage: "5V", relPos: [-1.15, 0.5, 0] },
  { id: "gnd", name: "GND (0V Brown Wire)", type: "ground", voltage: "0V", relPos: [-1.15, 0.5, -0.2] },
  { id: "sig", name: "PWM Signal (Orange Wire)", type: "pwm", relPos: [-1.15, 0.5, 0.2] },
];

const ULTRASONIC_PINS: Component3DPin[] = [
  { id: "vcc", name: "VCC (+5V Supply)", type: "power", voltage: "5V", relPos: [-0.6, 0.2, 0] },
  { id: "trig", name: "TRIG (10µs Pulse)", type: "digital", relPos: [-0.2, 0.2, 0] },
  { id: "echo", name: "ECHO (5V Return)", type: "digital", voltage: "5V", relPos: [0.2, 0.2, 0] },
  { id: "gnd", name: "GND (0V Ground)", type: "ground", voltage: "0V", relPos: [0.6, 0.2, 0] },
];

const POT_PINS: Component3DPin[] = [
  { id: "vcc", name: "Pin 1 (+5V Rail)", type: "power", voltage: "5V", relPos: [-0.6, 0.3, 0] },
  { id: "wiper", name: "Pin 2 (Analog Wiper)", type: "analog", relPos: [0, 0.3, 0.5] },
  { id: "gnd", name: "Pin 3 (0V Ground)", type: "ground", voltage: "0V", relPos: [0.6, 0.3, 0] },
];

const BATTERY_PINS: Component3DPin[] = [
  { id: "pos", name: "+9V Terminal (Stud)", type: "power", voltage: "9V", relPos: [-0.6, 4.9, 0] },
  { id: "neg", name: "0V GND (Hex)", type: "ground", voltage: "0V", relPos: [0.6, 4.9, 0] },
];

const L298N_PINS: Component3DPin[] = [
  { id: "vcc", name: "12V Motor Supply", type: "power", voltage: "6–12V", relPos: [-2.0, 0.55, -1.9] },
  { id: "gnd", name: "GND (Common)", type: "ground", voltage: "0V", relPos: [-1.5, 0.55, -1.9] },
  { id: "v5", name: "5V Logic Output", type: "power", voltage: "5V", relPos: [-1.0, 0.55, -1.9] },
  { id: "in1", name: "IN1 (Left Direction)", type: "digital", relPos: [-0.5, 0.55, -1.9] },
  { id: "in2", name: "IN2 (Left Direction)", type: "digital", relPos: [0.0, 0.55, -1.9] },
  { id: "in3", name: "IN3 (Right Direction)", type: "digital", relPos: [0.5, 0.55, -1.9] },
  { id: "in4", name: "IN4 (Right Direction)", type: "digital", relPos: [1.0, 0.55, -1.9] },
  { id: "ena", name: "ENA (Left PWM)", type: "pwm", relPos: [1.5, 0.55, -1.9] },
  { id: "enb", name: "ENB (Right PWM)", type: "pwm", relPos: [2.0, 0.55, -1.9] },
  { id: "out1", name: "OUT1 (Motor A +)", type: "control", relPos: [-1.8, 0.55, 1.9] },
  { id: "out2", name: "OUT2 (Motor A −)", type: "control", relPos: [-0.9, 0.55, 1.9] },
  { id: "out3", name: "OUT3 (Motor B +)", type: "control", relPos: [0.9, 0.55, 1.9] },
  { id: "out4", name: "OUT4 (Motor B −)", type: "control", relPos: [1.8, 0.55, 1.9] },
];

const OLED_PINS: Component3DPin[] = [
  { id: "gnd", name: "GND (0V)", type: "ground", voltage: "0V", relPos: [-0.9, 0.35, 1.28] },
  { id: "vcc", name: "VCC (+3.3–5V)", type: "power", voltage: "3.3–5V", relPos: [-0.3, 0.35, 1.28] },
  { id: "scl", name: "SCL (I2C Clock)", type: "digital", relPos: [0.3, 0.35, 1.28] },
  { id: "sda", name: "SDA (I2C Data)", type: "digital", relPos: [0.9, 0.35, 1.28] },
];

const GEAR_MOTOR_PINS: Component3DPin[] = [
  { id: "pos", name: "Motor + (Red Lead)", type: "power", relPos: [-0.4, 0.9, 0.78] },
  { id: "neg", name: "Motor − (Black Lead)", type: "power", relPos: [0.4, 0.9, 0.78] },
];

// Component Definitions with Real Engineering Pins
const PART_DEFINITIONS: PartDefinition[] = [
  {
    type: "oled",
    name: "0.96\" I2C OLED (SSD1306)",
    category: "Outputs",
    oneLiner: "128x64 monochrome graphics display on a two-wire I2C bus.",
    whatItIs: "A small OLED panel driven by an SSD1306 controller, mounted on a 4-pin breakout board with an I2C level shifter.",
    whatItDoes: "Draws text, numbers and simple graphics without a backlight: each pixel emits its own light, so black pixels draw no current.",
    howItConnects: "Four pins: GND and VCC (3.3V or 5V), then SCL and SDA on the I2C bus. On an Uno that is A5 = SCL and A4 = SDA, and the address is usually 0x3C.",
    specsSummary: "128x64 pixels, SSD1306 controller, 3.3–5V, I2C address 0x3C, ~20mA.",
    iconLabel: "OLED",
    pins: OLED_PINS,
  },
  {
    type: "l298n",
    name: "L298N Dual H-Bridge Driver",
    category: "Outputs",
    oneLiner: "Two H-bridges that let a 5V microcontroller drive 6–12V DC motors both ways.",
    whatItIs: "A dual H-bridge module built around the L298N die, with a heatsink, a 5V regulator and screw terminals for the motors.",
    whatItDoes: "Switches each motor's polarity from two logic pins (direction) and chops the supply from an enable pin (PWM speed).",
    howItConnects: "IN1/IN2 steer motor A and IN3/IN4 steer motor B. ENA/ENB take the PWM speed. OUT1–OUT4 go to the motor leads, and the driver needs its own 6–12V supply plus a shared GND with the Arduino.",
    specsSummary: "2A per channel peak, 5–35V motor supply, 1.8V drop per bridge, onboard 5V regulator.",
    catalogueId: "l298n-driver",
    iconLabel: "DRV",
    pins: L298N_PINS,
  },
  {
    type: "gear_motor",
    name: "TT DC Gearmotor (1:48)",
    category: "Outputs",
    oneLiner: "A small brushed DC motor behind a 1:48 plastic gearbox, driving a wheel.",
    whatItIs: "A 3–6V brushed DC motor with a moulded reduction gearbox and a dual-flat output shaft for the wheel hub.",
    whatItDoes: "Turns at roughly 200 RPM at 6V and about 0.8 kg·cm of torque: fast enough to drive a rover, strong enough to climb a ramp.",
    howItConnects: "Two leads only, and it has no polarity: swap them to reverse the wheel. Never wire it straight to an Arduino pin, a stalled motor pulls far more than 40mA. Use an H-bridge.",
    specsSummary: "3–6V, ~200 RPM no-load, 1:48 ratio, 0.8 kg·cm stall torque, 250mA no-load.",
    catalogueId: "dc-motor",
    iconLabel: "MOT",
    pins: GEAR_MOTOR_PINS,
  },
  {
    type: "arduino",
    name: "Arduino Uno R3",
    category: "Boards",
    oneLiner: "Reference microcontroller prototyping board with ATmega328P.",
    whatItIs: "An 8-bit AVR development board containing an ATmega328P MCU, 16 MHz crystal, and USB interface.",
    whatItDoes: "Executes C++ instructions, reads digital/analog inputs, and controls outputs like LEDs and servos.",
    howItConnects: "Powered via USB Type-B or DC Barrel Jack. Connects via 14 Digital I/O and 6 Analog pins.",
    specsSummary: "5V DC Logic, 16 MHz Clock, 14 Digital I/O, 6 Analog Inputs, 32 KB Flash Memory.",
    catalogueId: "arduino-uno",
    iconLabel: "MCU",
    pins: ARDUINO_PINS,
  },
  {
    type: "breadboard",
    name: "Solderless Breadboard",
    category: "Boards",
    oneLiner: "Reusable plug-and-play wiring base with 400 tie points.",
    whatItIs: "A prototyping block with internal spring clips and dual power rails for solderless connections.",
    whatItDoes: "Enables fast, non-destructive wiring between microcontrollers, resistors, switches, and LEDs.",
    howItConnects: "Numbered rows 1-30 are connected across columns A-E and F-J. Side rails distribute +5V and GND.",
    specsSummary: "400 Tie Points, 2 Distribution Rails, standard 2.54mm (0.1\") pitch.",
    catalogueId: "breadboard",
    iconLabel: "PCB",
    pins: BREADBOARD_PINS,
  },
  {
    type: "led",
    name: "5mm Indicator LED",
    category: "Outputs",
    oneLiner: "Light Emitting Diode visual indicator lamp.",
    whatItIs: "A semiconductor P-N junction encapsulated in an epoxy dome that emits light when forward-biased.",
    whatItDoes: "Provides visual status. Must have Anode facing +5V and Cathode facing GND through a ballast resistor.",
    howItConnects: "Polarized: Longer lead = Anode (+), Flat rim edge / shorter lead = Cathode (-).",
    specsSummary: "2.0V Forward Drop (Vf), 20mA Forward Current (If), Series Resistor Required.",
    catalogueId: "led",
    iconLabel: "LED",
    pins: LED_PINS,
  },
  {
    type: "resistor",
    name: "220Ω Resistor",
    category: "Passives",
    oneLiner: "Current-limiting metal film resistor (Red-Red-Brown).",
    whatItIs: "A ceramic rod coated with a thin resistive alloy film that drops voltage and throttles electron flow.",
    whatItDoes: "Protects sensitive components like LEDs from excessive current according to Ohm's Law (V = I × R).",
    howItConnects: "Non-polarized 2-lead axial component. Can be inserted in either orientation across tie-points.",
    specsSummary: "220 Ohms, 0.25W (1/4 Watt), ±1% Tolerance, 4 Color Bands.",
    catalogueId: "resistor",
    iconLabel: "RES",
    pins: RESISTOR_PINS,
  },
  {
    type: "button",
    name: "Tactile Pushbutton",
    category: "Inputs",
    oneLiner: "Momentary normally-open micro tactile switch.",
    whatItIs: "A miniature mechanical switch with a stainless steel snap dome providing tactile click feedback.",
    whatItDoes: "Closes an electrical circuit when held down, allowing current to flow or triggering digital logic HIGH/LOW.",
    howItConnects: "4 Pins: Pin pairs across the switch body are connected internally when pressed.",
    specsSummary: "12V 50mA Rating, 100,000 Click Cycles, standard breadboard DIP-4 footprint.",
    iconLabel: "BTN",
    pins: BUTTON_PINS,
  },
  {
    type: "servo",
    name: "SG90 Micro Servo",
    category: "Outputs",
    oneLiner: "Positional geared actuator with 0° to 180° sweep.",
    whatItIs: "A miniature DC motor with gear reduction, feedback potentiometer, and closed-loop control board.",
    whatItDoes: "Rotates an output arm to precise angles (0° to 180°) based on 50 Hz PWM timing pulses.",
    howItConnects: "3-Wire Cable: Brown = Ground (0V), Red = Power (+5V), Orange = PWM Signal (e.g. Pin 9).",
    specsSummary: "4.8V–6V Operating Voltage, 1.8 kg·cm Stall Torque, 0.10s / 60° Speed.",
    catalogueId: "sg90",
    iconLabel: "SRV",
    pins: SERVO_PINS,
  },
  {
    type: "ultrasonic",
    name: "HC-SR04 Sensor",
    category: "Inputs",
    oneLiner: "Ultrasonic non-contact acoustic distance detector.",
    whatItIs: "Dual-transducer module measuring echo return time of 40 kHz ultrasound waves.",
    whatItDoes: "Calculates distance to physical obstacles from 2 cm to 400 cm with 3mm precision.",
    howItConnects: "4 Pins: VCC (+5V), GND (0V), TRIG (10µs pulse), ECHO (pulse width represents distance).",
    specsSummary: "5V Supply, 2cm to 400cm Range, 15° Detection Cone.",
    catalogueId: "hc-sr04",
    iconLabel: "SON",
    pins: ULTRASONIC_PINS,
  },
  {
    type: "potentiometer",
    name: "Rotary Potentiometer",
    category: "Inputs",
    oneLiner: "10kΩ variable analog rotary voltage divider.",
    whatItIs: "A three-terminal resistor with a rotating wiper contact for manual analog adjustment.",
    whatItDoes: "Produces an adjustable analog voltage between 0V and 5V proportional to dial position.",
    howItConnects: "3 Pins: Outer pin 1 = 5V, Outer pin 2 = GND, Center wiper pin = Analog Input (A0).",
    specsSummary: "10 kΩ Resistance, Linear (B-Type) Taper, 300° Rotation Angle.",
    iconLabel: "POT",
    pins: POT_PINS,
  },
  {
    type: "battery",
    name: "9V Battery Pack",
    category: "Power",
    oneLiner: "Portable DC chemical power source with snap terminals.",
    whatItIs: "A 9-volt direct current power supply for mobile bench testing and untethered robot prototypes.",
    whatItDoes: "Supplies current to microcontrollers (via VIN / barrel jack) and motor driver boards.",
    howItConnects: "Snap Studs: Circular male stud = Positive (+9V), Hexagonal female stud = Negative (0V).",
    specsSummary: "9.0V DC Nominal, 500 mAh Alkaline capacity, Standard 2-stud connector.",
    iconLabel: "BAT",
    pins: BATTERY_PINS,
  },
  {
    type: "generic_breakout",
    name: "Generic 3D Breakout",
    category: "Boards",
    oneLiner: "Modular breakout board for canonical hardware components.",
    whatItIs: "A standardized PCB breakout module representing an unmodeled canonical hardware component with metallic pin headers.",
    whatItDoes: "Provides structured 3D spatial presence and terminal anchors for canonical electrical connections.",
    howItConnects: "Header pins provide physical contact points for DuPont jumper wires.",
    specsSummary: "Standard 2.54mm pitch dual-row pin headers.",
    iconLabel: "MOD",
    pins: [],
  },
];

// Shared pin resolution helper: prefers instance pins (canonical/adapted), falls back to PART_DEFINITIONS (Stage 3C.7B)
function getComponentPins(obj: SceneObjectData | undefined): Component3DPin[] {
  if (!obj) return [];
  if (obj.pins && obj.pins.length > 0) {
    return obj.pins;
  }
  const partDef = PART_DEFINITIONS.find((p) => p.type === obj.type);
  return partDef?.pins || [];
}

// Short pin caption for the selected part's in-scene pin names: keeps the
// designator and a short parenthetical, drops the long descriptive prefix.
function compactPinLabel(pin: Component3DPin): string {
  const parenthetical = pin.name.match(/\(([^)]*)\)/)?.[1]?.trim();
  const core = pin.name
    .replace(/\s*\([^)]*\)/g, "")
    .replace(/^(digital|analog in|analog|power rail)\s+/i, "")
    .trim();
  const base = core || pin.id.toUpperCase();
  if (parenthetical && parenthetical.length <= 6) {
    return `${base} (${parenthetical})`;
  }
  return base;
}

// Net colours: every wire on one electrical node gets the same colour, so a
// shared node reads as one connection. Ground and supply keep bench habits.
const NET_GROUND_COLOR = "#94a3b8";
const NET_SUPPLY_COLOR = "#ef4444";
const NET_PALETTE = [
  "#22c55e",
  "#3b82f6",
  "#a855f7",
  "#f59e0b",
  "#ec4899",
  "#14b8a6",
  "#eab308",
  "#06b6d4",
  "#84cc16",
  "#f97316",
];

// Browser-stored view state. The library panel is one setting for the whole
// browser; the other overlays are stored per circuit, under its own key.
const VIEW_PREFS_KEY = "bb_3d_view_prefs";
const CIRCUIT_VIEW_PREFS_PREFIX = "bb_3d_view_prefs_circuit_";
type ViewPrefs = {
  showLibrary: boolean;
  showSceneLabels: boolean;
  showWireTags: boolean;
  showDiagnosticsHud: boolean;
  showCameraControls: boolean;
  showConnections: boolean;
};

// Height above each part's origin where its floating name tag sits.
const PART_LABEL_HEIGHT: Partial<Record<PartType, number>> = {
  arduino: 3.2,
  breadboard: 1.3,
  battery: 6.1,
  l298n: 2.5,
  oled: 1.9,
  servo: 2.3,
  gear_motor: 2.0,
  ultrasonic: 1.6,
  potentiometer: 1.7,
  resistor: 1.2,
  led: 1.2,
  button: 1.2,
  generic_breakout: 1.8,
};

// Part models are detailed and often thin, so a click that lands a little off
// the geometry used to select nothing. Each part carries one invisible box
// around its bounding volume that catches those near misses.
const PART_CLICK_PROXY_NAME = "partClickProxy";
const PART_CLICK_PADDING = 0.55;
const partClickProxyMaterial = new THREE.MeshBasicMaterial({
  colorWrite: false,
  depthWrite: false,
});

const ensurePartClickProxy = (group: THREE.Group) => {
  group.updateWorldMatrix(true, true);
  const existing = group.getObjectByName(PART_CLICK_PROXY_NAME) as THREE.Mesh | undefined;

  const box = new THREE.Box3();
  group.children.forEach((child) => {
    if (child === existing) return;
    box.expandByObject(child);
  });
  if (box.isEmpty()) return;

  const size = box.getSize(new THREE.Vector3()).addScalar(PART_CLICK_PADDING * 2);
  const centre = group.worldToLocal(box.getCenter(new THREE.Vector3()));
  const geometry = new THREE.BoxGeometry(
    Math.max(size.x, 0.8),
    Math.max(size.y, 0.8),
    Math.max(size.z, 0.8)
  );

  if (existing) {
    existing.geometry.dispose();
    existing.geometry = geometry;
    existing.position.copy(centre);
    return;
  }

  const proxy = new THREE.Mesh(geometry, partClickProxyMaterial);
  proxy.name = PART_CLICK_PROXY_NAME;
  proxy.position.copy(centre);
  proxy.castShadow = false;
  proxy.receiveShadow = false;
  group.add(proxy);
};

const EQUIPMENT_LIBRARY_CATEGORIES: {
  id: string;
  label: string;
  items: {
    id: string;
    name: string;
    iconLabel: string;
    subtitle: string;
    partType?: PartType;
    comingSoon?: boolean;
  }[];
}[] = [
  {
    id: "boards",
    label: "Development Boards",
    items: [
      { id: "eq-uno", name: "Arduino Uno R3", iconLabel: "UNO", subtitle: "26 Pins • ATmega328P", partType: "arduino" },
      { id: "eq-esp32", name: "ESP32 DevKit V1", iconLabel: "ESP", subtitle: "3.3V Wi-Fi/BLE MCU", comingSoon: true },
    ],
  },
  {
    id: "breadboards",
    label: "Breadboards",
    items: [
      { id: "eq-bb", name: "Solderless Breadboard", iconLabel: "BRD", subtitle: "9 Rail Anchors • Prototyping", partType: "breadboard" },
    ],
  },
  {
    id: "basic",
    label: "Basic Components",
    items: [
      { id: "eq-res", name: "220Ω Axial Resistor", iconLabel: "RES", subtitle: "2 Pins • Current Limiter", partType: "resistor" },
      { id: "eq-led", name: "5mm Red LED", iconLabel: "LED", subtitle: "2 Pins • Indicator", partType: "led" },
      { id: "eq-btn", name: "Tactile Pushbutton", iconLabel: "BTN", subtitle: "4 Pins • Momentary", partType: "button" },
      { id: "eq-diode", name: "1N4007 Rectifier Diode", iconLabel: "DIO", subtitle: "Flyback / Protection", comingSoon: true },
      { id: "eq-cap", name: "Electrolytic Capacitor", iconLabel: "CAP", subtitle: "Decoupling / Timing", comingSoon: true },
      { id: "eq-npn", name: "2N2222 NPN Transistor", iconLabel: "BJT", subtitle: "Switching / Driver", comingSoon: true },
    ],
  },
  {
    id: "sensors",
    label: "Sensors",
    items: [
      { id: "eq-us", name: "HC-SR04 Ultrasonic", iconLabel: "SON", subtitle: "4 Pins • Distance", partType: "ultrasonic" },
      { id: "eq-pot", name: "Rotary Potentiometer", iconLabel: "POT", subtitle: "3 Pins • Analog Input", partType: "potentiometer" },
      { id: "eq-soil", name: "Soil Moisture Sensor", iconLabel: "SOIL", subtitle: "Capacitive Probe", comingSoon: true },
      { id: "eq-ir", name: "TCRT5000 IR Array", iconLabel: "IR5", subtitle: "5-Ch Line Sensor", comingSoon: true },
    ],
  },
  {
    id: "displays",
    label: "Displays",
    items: [
      { id: "eq-lcd", name: "16x2 I2C LCD", iconLabel: "LCD", subtitle: "Character Display", comingSoon: true },
      { id: "eq-oled", name: "0.96\" I2C OLED", iconLabel: "OLED", subtitle: "4 Pins • SSD1306 Graphics", partType: "oled" },
    ],
  },
  {
    id: "motors",
    label: "Motors and Drivers",
    items: [
      { id: "eq-servo", name: "SG90 Micro Servo", iconLabel: "SRV", subtitle: "3 Pins • PWM Actuator", partType: "servo" },
      { id: "eq-l298n", name: "L298N Motor Driver", iconLabel: "DRV", subtitle: "13 Pins • Dual H-Bridge", partType: "l298n" },
      { id: "eq-dc", name: "DC TT Gearmotor", iconLabel: "MOT", subtitle: "2 Leads • 1:48 Gearbox", partType: "gear_motor" },
    ],
  },
  {
    id: "power",
    label: "Power Supplies",
    items: [
      { id: "eq-bat", name: "9V Battery Pack", iconLabel: "BAT", subtitle: "2 Pins • Portable DC", partType: "battery" },
      { id: "eq-psu", name: "DC Bench Power Supply", iconLabel: "PSU", subtitle: "0–30V Adjustable", comingSoon: true },
    ],
  },
  {
    id: "instruments",
    label: "Testing Instruments",
    items: [
      { id: "eq-dmm", name: "Digital Multimeter", iconLabel: "DMM", subtitle: "V / mA / Ω / Continuity", comingSoon: true },
      { id: "eq-scope", name: "2-Ch Oscilloscope", iconLabel: "OSC", subtitle: "Live Waveform Scope", comingSoon: true },
      { id: "eq-fg", name: "Function Generator", iconLabel: "GEN", subtitle: "Sine / Square / Tri", comingSoon: true },
    ],
  },
];

// Helper to find pin definition on an object (from its own pins or PART_DEFINITIONS)
function findPinDef(obj: SceneObjectData, pinId: string): Component3DPin | undefined {
  return getComponentPins(obj).find((p) => p.id === pinId);
}

interface PinConnectionValidationResult {
  valid: boolean;
  severity: "ok" | "warning" | "error";
  message: string;
}

// Validate pin-to-pin connection before commit (Stage 3C.4D)
function validatePinConnection(
  fromCompId: string,
  fromPinId: string,
  toCompId: string,
  toPinId: string,
  sceneObjects: SceneObjectData[],
  existingWires: JumperWireData[]
): PinConnectionValidationResult {
  const fromComp = sceneObjects.find((o) => o.id === fromCompId);
  const toComp = sceneObjects.find((o) => o.id === toCompId);
  if (!fromComp || !toComp) {
    return { valid: false, severity: "error", message: "Invalid connection: source or target component not found." };
  }

  const fromPin = findPinDef(fromComp, fromPinId);
  const toPin = findPinDef(toComp, toPinId);
  if (!fromPin || !toPin) {
    return { valid: false, severity: "error", message: "Invalid connection: source or target pin ID does not exist." };
  }

  if (fromCompId === toCompId && fromPinId === toPinId) {
    return { valid: false, severity: "error", message: "Cannot connect a physical pin to itself." };
  }

  const isDuplicate = existingWires.some(
    (w) =>
      (w.fromComponentId === fromCompId && w.fromPinId === fromPinId && w.toComponentId === toCompId && w.toPinId === toPinId) ||
      (w.fromComponentId === toCompId && w.fromPinId === toPinId && w.toComponentId === fromCompId && w.toPinId === fromPinId)
  );
  if (isDuplicate) {
    return { valid: false, severity: "error", message: "Duplicate connection rejected: these pins are already connected." };
  }

  const isFixedPower = (p: Component3DPin) =>
    p.type === "power" && Boolean(p.voltage) && p.voltage !== "0V";
  const isFixedGround = (p: Component3DPin) =>
    p.type === "ground" && (p.voltage === "0V" || p.id.toLowerCase().includes("gnd"));

  if ((isFixedPower(fromPin) && isFixedGround(toPin)) || (isFixedPower(toPin) && isFixedGround(fromPin))) {
    return {
      valid: false,
      severity: "error",
      message: `Short-circuit hazard: cannot connect power rail (${fromPin.name}) directly to ground (${toPin.name}).`,
    };
  }

  if (fromCompId === toCompId) {
    return {
      valid: false,
      severity: "error",
      message: `Direct loopback between ${fromPin.name} and ${toPin.name} on the same component is not allowed.`,
    };
  }

  const KNOWN_PIN_TYPES = new Set(["power", "ground", "digital", "analog", "pwm", "control"]);
  if (
    !fromPin.type ||
    !toPin.type ||
    !KNOWN_PIN_TYPES.has(fromPin.type) ||
    !KNOWN_PIN_TYPES.has(toPin.type)
  ) {
    return {
      valid: true,
      severity: "warning",
      message: `Unclassified pin type (${fromPin.name}: ${fromPin.type || "unknown"} → ${toPin.name}: ${toPin.type || "unknown"}). Verify electrical compatibility before connecting.`,
    };
  }

  if (
    fromPin.type === "power" &&
    toPin.type === "power" &&
    fromPin.voltage &&
    toPin.voltage &&
    fromPin.voltage !== toPin.voltage
  ) {
    return {
      valid: true,
      severity: "warning",
      message: `Voltage rail mismatch (${fromPin.name} ${fromPin.voltage} → ${toPin.name} ${toPin.voltage}). Connecting different power rails may damage components.`,
    };
  }

  return {
    valid: true,
    severity: "ok",
    message: `Connected ${fromComp.name} ${fromPin.name} → ${toComp.name} ${toPin.name}`,
  };
}

// Calculate gravitational catenary sag based on distance
function calculateSag(p1: [number, number, number], p2: [number, number, number]): number {
  const dx = p1[0] - p2[0];
  const dy = p1[1] - p2[1];
  const dz = p1[2] - p2[2];
  const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
  return Math.min(2.5, Math.max(0.6, 0.4 + dist * 0.12));
}

// Autosave: one draft per circuit, so a reload keeps the bench as it was left
// instead of waiting for the Save 3D button.
const AUTOSAVE_KEY = "bb_3d_autosave";
const AUTOSAVE_DELAY_MS = 600;

const readAutosaveDraft = (): {
  context?: string;
  name?: string;
  objects?: SceneObjectData[];
  wires?: JumperWireData[];
} | null => {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.objects) || parsed.objects.length === 0) return null;
    return parsed;
  } catch {
    return null;
  }
};

// Which circuit this page shows: a deep-linked preset, a named project, or the
// default workspace. The draft is restored only for the same circuit.
const autosaveContextFor = (): string => {
  if (typeof window === "undefined") return "default";
  const params = new URLSearchParams(window.location.search);
  const presetParam = params.get("preset");
  if (presetParam) return `preset:${presetParam}`;
  const projectParam = params.get("project");
  if (projectParam) return `project:${projectParam}`;
  return "default";
};

// A lesson preset opens with its circuit wired: turn the pin pairs declared in
// data/benchPresets into jumper wires over the placed parts.
function buildPresetWires(
  preset: BenchPreset,
  objects: SceneObjectData[]
): JumperWireData[] {
  const pinOf = (object: SceneObjectData, pinId: string) => {
    const definition = PART_DEFINITIONS.find((entry) => entry.type === object.type);
    return (
      object.pins?.find((pin) => pin.id === pinId) ??
      definition?.pins.find((pin) => pin.id === pinId)
    );
  };

  return (preset.wires ?? []).flatMap((spec, index) => {
    const fromObject = objects[spec.from[0]];
    const toObject = objects[spec.to[0]];
    if (!fromObject || !toObject) return [];
    const fromPin = pinOf(fromObject, spec.from[1]);
    const toPin = pinOf(toObject, spec.to[1]);
    if (!fromPin || !toPin) return [];

    const fromPos: [number, number, number] = [
      fromObject.position[0] + fromPin.relPos[0],
      fromObject.position[1] + fromPin.relPos[1],
      fromObject.position[2] + fromPin.relPos[2],
    ];
    const toPos: [number, number, number] = [
      toObject.position[0] + toPin.relPos[0],
      toObject.position[1] + toPin.relPos[1],
      toObject.position[2] + toPin.relPos[2],
    ];

    return [
      {
        id: `preset-wire-${preset.id}-${index}`,
        color: spec.color ?? "#18181b",
        fromComponentId: fromObject.id,
        fromPinId: fromPin.id,
        toComponentId: toObject.id,
        toPinId: toPin.id,
        fromName: `${fromObject.name} ${fromPin.name}`,
        toName: `${toObject.name} ${toPin.name}`,
        fromPos,
        toPos,
        sagHeight: calculateSag(fromPos, toPos),
      },
    ];
  });
}

// Helper to calculate world coordinates of a pin on an object with Euler rotation
function getPinWorldPos(
  obj: SceneObjectData,
  pin: Component3DPin
): [number, number, number] {
  const rx = obj.rotation[0];
  const ry = obj.rotation[1];
  const rz = obj.rotation[2];
  const px = pin.relPos[0];
  const py = pin.relPos[1];
  const pz = pin.relPos[2];

  if (rx === 0 && ry === 0 && rz === 0) {
    return [
      Math.round((obj.position[0] + px) * 1000) / 1000,
      Math.round((obj.position[1] + py) * 1000) / 1000,
      Math.round((obj.position[2] + pz) * 1000) / 1000,
    ];
  }

  const cx = Math.cos(rx), sx = Math.sin(rx);
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const cz = Math.cos(rz), sz = Math.sin(rz);

  const x = px * (cy * cz) + py * (-cy * sz) + pz * (sy);
  const y = px * (cx * sz + sx * sy * cz) + py * (cx * cz - sx * sy * sz) + pz * (-sx * cy);
  const z = px * (sx * sz - cx * sy * cz) + py * (sx * cz + cx * sy * sz) + pz * (cx * cy);

  return [
    Math.round((obj.position[0] + x) * 1000) / 1000,
    Math.round((obj.position[1] + y) * 1000) / 1000,
    Math.round((obj.position[2] + z) * 1000) / 1000,
  ];
}

// Silkscreen texture generator for Generic Breakout PCB modules
function createBreakoutLabelTexture(
  name: string,
  designator?: string
): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // Background PCB Dark Slate/Navy
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, 512, 512);

  // Silkscreen Border Frame (White)
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 6;
  ctx.strokeRect(20, 20, 472, 472);

  // Gold Corner Pads
  ctx.fillStyle = "#eab308";
  const padSize = 24;
  ctx.fillRect(24, 24, padSize, padSize);
  ctx.fillRect(512 - 24 - padSize, 24, padSize, padSize);
  ctx.fillRect(24, 512 - 24 - padSize, padSize, padSize);
  ctx.fillRect(512 - 24 - padSize, 512 - 24 - padSize, padSize, padSize);

  // Designator badge (e.g. "K1", "U1", "SEN1")
  if (designator) {
    ctx.fillStyle = "#ccff00"; // Neon yellow/green
    ctx.fillRect(40, 45, 140, 50);
    ctx.fillStyle = "#000000";
    ctx.font = "bold 32px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(designator, 110, 70);
  }

  // Component Name
  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 34px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const displayTitle = name.length > 20 ? name.slice(0, 18) + "…" : name;
  ctx.fillText(displayTitle, 256, 210);

  // Subtitle
  ctx.fillStyle = "#94a3b8";
  ctx.font = "bold 20px monospace";
  ctx.fillText("CANONICAL 3D MODULE", 256, 260);

  // Horizontal divider
  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(60, 310);
  ctx.lineTo(452, 310);
  ctx.stroke();

  // Pin Direction Indicators
  ctx.fillStyle = "#38bdf8";
  ctx.font = "bold 22px monospace";
  ctx.textAlign = "left";
  ctx.fillText("◄ INPUTS / PWR", 45, 345);
  ctx.textAlign = "right";
  ctx.fillText("OUTPUTS / GND ►", 467, 345);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

// Walks every standard material under a part, skipping anything that is not
// PBR (the decals, the contact shadow blob and the wire tubes).
function forEachStandardMaterial(
  root: THREE.Object3D,
  fn: (mat: THREE.MeshStandardMaterial) => void
) {
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    materials.forEach((material) => {
      const mat = material as THREE.MeshStandardMaterial;
      if (mat && "envMapIntensity" in mat) fn(mat);
    });
  });
}

// Adds a printed decal flush with a part face. polygonOffset keeps it from
// z-fighting with the surface it sits on.
function addSilkDecal(
  group: THREE.Group,
  texture: THREE.CanvasTexture | null,
  width: number,
  height: number,
  position: [number, number, number],
  layFlat = false
) {
  if (!texture) return;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshStandardMaterial({
      map: texture,
      transparent: true,
      roughness: 0.55,
      metalness: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  if (layFlat) mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(position[0], position[1], position[2]);
  mesh.renderOrder = 2;
  group.add(mesh);
}

// =============================================================================
// VERIFIED CIRCUIT PRESETS WITH REAL ELECTRICAL CONNECTIONS (STEP 3)
// =============================================================================

const CIRCUIT_PRESETS: CircuitPreset[] = [
  {
    id: "arduino-led-toggler",
    name: "Arduino LED Toggler",
    tagline: "Closed-Loop Breadboard LED Circuit",
    description: "Arduino Uno Pin 13 driving a 5mm LED through a protective 220Ω ballast resistor and breadboard ground return.",
    objects: [
      {
        id: "board-arduino",
        name: "Arduino Uno R3",
        type: "arduino",
        position: [-7.5, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      {
        id: "board-breadboard",
        name: "Solderless Breadboard",
        type: "breadboard",
        position: [4.5, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      {
        id: "part-resistor",
        name: "220Ω Ballast Resistor",
        type: "resistor",
        position: [2.5, 0.85, -0.5],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      {
        id: "part-led",
        name: "5mm Indicator LED",
        type: "led",
        position: [5.5, 0.85, 0.5],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      {
        id: "part-button",
        name: "Tactile Pushbutton",
        type: "button",
        position: [4.5, 0.8, -1.8],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
    ],
    wires: [
      // Wire 1: Arduino 5V -> Breadboard Red Rail
      {
        id: "w-5v",
        color: "#ef4444",
        fromComponentId: "board-arduino",
        fromPinId: "5v",
        toComponentId: "board-breadboard",
        toPinId: "pwr_top",
        fromName: "Arduino 5V",
        toName: "Breadboard + Rail",
        fromPos: [-8.7, 0.5, 2.35],
        toPos: [2.5, 0.86, -2.5],
        sagHeight: 2.8,
      },
      // Wire 2: Arduino GND -> Breadboard Blue Rail
      {
        id: "w-gnd",
        color: "#18181b",
        fromComponentId: "board-arduino",
        fromPinId: "gnd1",
        toComponentId: "board-breadboard",
        toPinId: "gnd_top",
        fromName: "Arduino GND",
        toName: "Breadboard - Rail",
        fromPos: [-8.3, 0.5, 2.35],
        toPos: [2.5, 0.86, -2.2],
        sagHeight: 2.5,
      },
      // Wire 3: Arduino D13 (Signal/Power Source) -> Resistor Lead 1
      {
        id: "w-d13",
        color: "#ef4444",
        fromComponentId: "board-arduino",
        fromPinId: "d13",
        toComponentId: "part-resistor",
        toPinId: "p1",
        fromName: "Arduino D13",
        toName: "Resistor Lead 1",
        fromPos: [-9.1, 0.5, -2.35],
        toPos: [1.3, 1.3, -0.5],
        sagHeight: 3.2,
      },
      // Wire 4: Resistor Lead 2 -> LED Anode (+)
      {
        id: "w-res-led",
        color: "#eab308",
        fromComponentId: "part-resistor",
        fromPinId: "p2",
        toComponentId: "part-led",
        toPinId: "anode",
        fromName: "Resistor Lead 2",
        toName: "LED Anode (+)",
        fromPos: [3.7, 1.3, -0.5],
        toPos: [5.35, 0.95, 0.5],
        sagHeight: 1.4,
      },
      // Wire 5: LED Cathode (-) -> Breadboard GND Rail
      {
        id: "w-led-gnd",
        color: "#18181b",
        fromComponentId: "part-led",
        fromPinId: "cathode",
        toComponentId: "board-breadboard",
        toPinId: "gnd_top",
        fromName: "LED Cathode (-)",
        toName: "Breadboard - Rail",
        fromPos: [5.65, 0.9, 0.5],
        toPos: [6.5, 0.86, -2.2],
        sagHeight: 1.6,
      },
    ],
  },
  {
    id: "servomotor-workout",
    name: "Servomotor Sweeper",
    tagline: "PWM Closed-Loop Actuator Assembly",
    description: "Arduino Uno supplying 5V, GND, and Digital Pin 9 PWM control to an SG90 micro servo.",
    objects: [
      {
        id: "board-arduino-2",
        name: "Arduino Uno R3",
        type: "arduino",
        position: [-6.5, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      {
        id: "board-breadboard-2",
        name: "Solderless Breadboard",
        type: "breadboard",
        position: [4.0, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      {
        id: "part-servo",
        name: "SG90 Micro Servo",
        type: "servo",
        position: [6.0, 0, 4.5],
        rotation: [0, Math.PI / 4, 0],
        scale: [1, 1, 1],
      },
    ],
    wires: [
      // Wire 1: Arduino 5V -> Servo VCC
      {
        id: "w-s-5v",
        color: "#ef4444",
        fromComponentId: "board-arduino-2",
        fromPinId: "5v",
        toComponentId: "part-servo",
        toPinId: "vcc",
        fromName: "Arduino 5V",
        toName: "Servo VCC (+5V)",
        fromPos: [-7.7, 0.5, 2.35],
        toPos: [4.85, 0.5, 4.5],
        sagHeight: 2.8,
      },
      // Wire 2: Arduino GND -> Servo GND
      {
        id: "w-s-gnd",
        color: "#18181b",
        fromComponentId: "board-arduino-2",
        fromPinId: "gnd1",
        toComponentId: "part-servo",
        toPinId: "gnd",
        fromName: "Arduino GND",
        toName: "Servo GND (0V)",
        fromPos: [-7.3, 0.5, 2.35],
        toPos: [4.85, 0.5, 4.3],
        sagHeight: 2.6,
      },
      // Wire 3: Arduino D9 PWM -> Servo Signal
      {
        id: "w-s-pwm",
        color: "#eab308",
        fromComponentId: "board-arduino-2",
        fromPinId: "d9_pwm",
        toComponentId: "part-servo",
        toPinId: "sig",
        fromName: "Arduino D9~ (PWM)",
        toName: "Servo Signal",
        fromPos: [-6.1, 0.5, -2.35],
        toPos: [4.85, 0.5, 4.7],
        sagHeight: 3.2,
      },
    ],
  },
  {
    id: "water-level-controller",
    name: "Automatic Water Level Controller",
    tagline: "Ultrasonic Echo Tank Level Monitor",
    description: "Arduino Uno paired with HC-SR04 ultrasonic transducer for automated liquid level threshold telemetry.",
    objects: [
      {
        id: "board-arduino",
        name: "Arduino Uno R3",
        type: "arduino",
        position: [-7.5, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      {
        id: "board-breadboard",
        name: "Solderless Breadboard",
        type: "breadboard",
        position: [4.5, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      {
        id: "part-ultrasonic",
        name: "HC-SR04 Ultrasonic Sensor",
        type: "ultrasonic",
        position: [4.5, 0.85, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
    ],
    wires: [
      {
        id: "w-wlc-vcc",
        color: "#ef4444",
        fromComponentId: "board-arduino",
        fromPinId: "5v",
        toComponentId: "part-ultrasonic",
        toPinId: "vcc",
        fromName: "Arduino 5V",
        toName: "HC-SR04 VCC (+5V)",
        fromPos: [-8.7, 0.5, 2.35],
        toPos: [3.9, 1.05, 0],
        sagHeight: 2.4,
      },
      {
        id: "w-wlc-gnd",
        color: "#18181b",
        fromComponentId: "board-arduino",
        fromPinId: "gnd1",
        toComponentId: "part-ultrasonic",
        toPinId: "gnd",
        fromName: "Arduino GND",
        toName: "HC-SR04 GND (0V)",
        fromPos: [-8.3, 0.5, 2.35],
        toPos: [5.1, 1.05, 0],
        sagHeight: 2.6,
      },
      {
        id: "w-wlc-trig",
        color: "#3b82f6",
        fromComponentId: "board-arduino",
        fromPinId: "d9_pwm",
        toComponentId: "part-ultrasonic",
        toPinId: "trig",
        fromName: "Arduino D9~ (Trigger)",
        toName: "HC-SR04 TRIG",
        fromPos: [-7.1, 0.5, -2.35],
        toPos: [4.3, 1.05, 0],
        sagHeight: 2.8,
      },
      {
        id: "w-wlc-echo",
        color: "#eab308",
        fromComponentId: "board-arduino",
        fromPinId: "a0",
        toComponentId: "part-ultrasonic",
        toPinId: "echo",
        fromName: "Arduino A0 (Echo Return)",
        toName: "HC-SR04 ECHO",
        fromPos: [-7.0, 0.5, 2.35],
        toPos: [4.7, 1.05, 0],
        sagHeight: 2.5,
      },
    ],
  },
  {
    id: "smart-irrigation",
    name: "Smart Irrigation System",
    tagline: "Automated Soil Moisture & Valve Actuation",
    description: "Microcontroller logic orchestrates positional servo valve actuation and automated hydration control.",
    objects: [
      {
        id: "board-arduino",
        name: "Arduino Uno R3",
        type: "arduino",
        position: [-7.0, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      {
        id: "board-breadboard",
        name: "Solderless Breadboard",
        type: "breadboard",
        position: [4.0, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      {
        id: "part-servo",
        name: "SG90 Micro Servo (Valve)",
        type: "servo",
        position: [6.0, 0, 4.5],
        rotation: [0, Math.PI / 4, 0],
        scale: [1, 1, 1],
      },
    ],
    wires: [
      {
        id: "w-si-vcc",
        color: "#ef4444",
        fromComponentId: "board-arduino",
        fromPinId: "5v",
        toComponentId: "part-servo",
        toPinId: "vcc",
        fromName: "Arduino 5V",
        toName: "Servo VCC (+5V)",
        fromPos: [-8.2, 0.5, 2.35],
        toPos: [4.85, 0.5, 4.5],
        sagHeight: 2.8,
      },
      {
        id: "w-si-gnd",
        color: "#18181b",
        fromComponentId: "board-arduino",
        fromPinId: "gnd1",
        toComponentId: "part-servo",
        toPinId: "gnd",
        fromName: "Arduino GND",
        toName: "Servo GND (0V)",
        fromPos: [-7.8, 0.5, 2.35],
        toPos: [4.85, 0.5, 4.3],
        sagHeight: 2.6,
      },
      {
        id: "w-si-pwm",
        color: "#eab308",
        fromComponentId: "board-arduino",
        fromPinId: "d9_pwm",
        toComponentId: "part-servo",
        toPinId: "sig",
        fromName: "Arduino D9~ (PWM Control)",
        toName: "Servo Signal",
        fromPos: [-6.6, 0.5, -2.35],
        toPos: [4.85, 0.5, 4.7],
        sagHeight: 3.2,
      },
    ],
  },
  {
    id: "line-follower",
    name: "Line Following Robot with PID Control",
    tagline: "Autonomous Obstacle & Steering Array",
    description: "Ultrasonic forward detection sensor coupled with precision steering servo actuator.",
    objects: [
      {
        id: "board-arduino",
        name: "Arduino Uno R3",
        type: "arduino",
        position: [-7.5, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      {
        id: "board-breadboard",
        name: "Solderless Breadboard",
        type: "breadboard",
        position: [4.5, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      {
        id: "part-ultrasonic",
        name: "HC-SR04 Obstacle Sonar",
        type: "ultrasonic",
        position: [4.5, 0.85, -1.2],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      {
        id: "part-servo",
        name: "SG90 Steering Actuator",
        type: "servo",
        position: [5.5, 0, 4.0],
        rotation: [0, Math.PI / 4, 0],
        scale: [1, 1, 1],
      },
    ],
    wires: [
      {
        id: "w-lf-vcc",
        color: "#ef4444",
        fromComponentId: "board-arduino",
        fromPinId: "5v",
        toComponentId: "part-ultrasonic",
        toPinId: "vcc",
        fromName: "Arduino 5V",
        toName: "HC-SR04 VCC (+5V)",
        fromPos: [-8.7, 0.5, 2.35],
        toPos: [3.9, 1.05, -1.2],
        sagHeight: 2.4,
      },
      {
        id: "w-lf-gnd",
        color: "#18181b",
        fromComponentId: "board-arduino",
        fromPinId: "gnd1",
        toComponentId: "part-ultrasonic",
        toPinId: "gnd",
        fromName: "Arduino GND",
        toName: "HC-SR04 GND (0V)",
        fromPos: [-8.3, 0.5, 2.35],
        toPos: [5.1, 1.05, -1.2],
        sagHeight: 2.6,
      },
      {
        id: "w-lf-trig",
        color: "#3b82f6",
        fromComponentId: "board-arduino",
        fromPinId: "d9_pwm",
        toComponentId: "part-ultrasonic",
        toPinId: "trig",
        fromName: "Arduino D9~",
        toName: "HC-SR04 TRIG",
        fromPos: [-7.1, 0.5, -2.35],
        toPos: [4.3, 1.05, -1.2],
        sagHeight: 2.8,
      },
      {
        id: "w-lf-srv-vcc",
        color: "#ef4444",
        fromComponentId: "board-arduino",
        fromPinId: "5v",
        toComponentId: "part-servo",
        toPinId: "vcc",
        fromName: "Arduino 5V",
        toName: "Servo VCC (+5V)",
        fromPos: [-8.7, 0.5, 2.35],
        toPos: [4.35, 0.5, 4.0],
        sagHeight: 2.8,
      },
      {
        id: "w-lf-srv-gnd",
        color: "#18181b",
        fromComponentId: "board-arduino",
        fromPinId: "gnd2",
        toComponentId: "part-servo",
        toPinId: "gnd",
        fromName: "Arduino GND",
        toName: "Servo GND (0V)",
        fromPos: [-7.9, 0.5, 2.35],
        toPos: [4.35, 0.5, 3.8],
        sagHeight: 2.6,
      },
    ],
  },
];

// =============================================================================
// ELECTRICAL NETLIST GENERATOR & SIMULATION SOLVER (STEPS 4, 5, 6)
// =============================================================================

function evaluate3DCircuit(
  objects: SceneObjectData[],
  wires: JumperWireData[],
  activeProjectId?: string | null
): SimulationDiagnostic {
  // 1. Convert 3D Scene Objects to CircuitComponent format for validateCircuit
  const circuitComponents: CircuitComponent[] = objects.map((obj) => {
    const partDef = PART_DEFINITIONS.find((p) => p.type === obj.type);
    const pins = (obj.pins || partDef?.pins || []).map((p) => ({
      id: p.id,
      name: p.name,
      type: p.type,
      x: 10,
      y: 10,
      voltage: p.voltage,
    }));

    return {
      instanceId: obj.id,
      catalogueId: obj.type,
      designator: obj.designator || obj.id,
      name: obj.name,
      category: partDef?.category || "Components",
      valueOrModel: partDef?.specsSummary || "Standard",
      x: obj.position[0],
      y: obj.position[2],
      width: 100,
      height: 100,
      pins,
      operatingVoltage: "5V DC",
    };
  });

  // 2. Convert 3D Jumper Wires to CircuitWire format
  const circuitWires: CircuitWire[] = wires.map((w) => ({
    id: w.id,
    fromComponentId: w.fromComponentId,
    fromPinId: w.fromPinId,
    toComponentId: w.toComponentId,
    toPinId: w.toPinId,
    color: w.color,
    label: `${w.fromName} -> ${w.toName}`,
  }));

  // 3. Run Circuit Studio ERC Engine (Step 5)
  const alerts = validateCircuit(circuitComponents, circuitWires);

  // 4. Construct Electrical Netlist & Adjacency Graph (Step 4)
  const pinKey = (compId: string, pinId: string) => `${compId}:${pinId}`;
  const graph = new Map<string, Set<string>>();

  const addEdge = (k1: string, k2: string) => {
    if (!graph.has(k1)) graph.set(k1, new Set());
    if (!graph.has(k2)) graph.set(k2, new Set());
    graph.get(k1)!.add(k2);
    graph.get(k2)!.add(k1);
  };

  // Internal breadboard conductivity: rails connect along their length
  const breadboard = objects.find((o) => o.type === "breadboard");
  if (breadboard) {
    addEdge(pinKey(breadboard.id, "pwr_top"), pinKey(breadboard.id, "pwr_bot"));
    addEdge(pinKey(breadboard.id, "gnd_top"), pinKey(breadboard.id, "gnd_bot"));
  }

  // Add wire connections to electrical graph
  wires.forEach((w) => {
    if (w.fromComponentId && w.toComponentId && w.fromPinId && w.toPinId) {
      addEdge(
        pinKey(w.fromComponentId, w.fromPinId),
        pinKey(w.toComponentId, w.toPinId)
      );
    }
  });

  // Helper to test electrical connectivity between any two pin endpoints (BFS)
  const areConnected = (k1: string, k2: string): boolean => {
    if (k1 === k2) return true;
    if (!graph.has(k1) || !graph.has(k2)) return false;
    const visited = new Set<string>();
    const queue = [k1];
    visited.add(k1);

    while (queue.length > 0) {
      const curr = queue.shift()!;
      if (curr === k2) return true;
      const neighbors = graph.get(curr) || new Set();
      for (const n of Array.from(neighbors)) {
        if (!visited.has(n)) {
          visited.add(n);
          queue.push(n);
        }
      }
    }
    return false;
  };

  // 4b. General power-distribution solve: tag every wire-connected net with the
  // supply rail it reaches and whether it returns to ground, then derive which
  // components are actually powered. The LED and servo solvers below cover those
  // two loads in detail; this pass is what lets the meter and the checks read an
  // OLED, sensor or driver from the real wiring instead of only LED/servo loops.
  const pinLookup = new Map<string, Component3DPin>();
  const pinOwner = new Map<string, SceneObjectData>();
  objects.forEach((obj) => {
    getComponentPins(obj).forEach((pin) => {
      const key = pinKey(obj.id, pin.id);
      pinLookup.set(key, pin);
      pinOwner.set(key, obj);
    });
  });

  // Boards that can source a rail, so a load's VCC pin on a dead net never
  // counts as a supply of its own.
  const SUPPLY_OWNER_TYPES = new Set<string>(["arduino", "battery", "l298n"]);
  const pinVolts = (key: string): number | null => {
    const pin = pinLookup.get(key);
    const owner = pinOwner.get(key);
    if (!pin || !owner || pin.type !== "power" || !pin.voltage) return null;
    if (!SUPPLY_OWNER_TYPES.has(owner.type)) return null;
    const match = pin.voltage.trim().match(/^(\d+(?:\.\d+)?)\s*V$/i);
    return match ? Number(match[1]) : null;
  };

  const pinNets: Record<string, PinNetState> = {};
  const netOf = new Map<string, string>();
  graph.forEach((_edges, start) => {
    if (netOf.has(start)) return;
    const members: string[] = [];
    const queue = [start];
    netOf.set(start, start);
    while (queue.length > 0) {
      const key = queue.shift()!;
      members.push(key);
      (graph.get(key) || new Set<string>()).forEach((neighbor) => {
        if (!netOf.has(neighbor)) {
          netOf.set(neighbor, start);
          queue.push(neighbor);
        }
      });
    }

    let railVolts: number | null = null;
    let grounded = false;
    members.forEach((key) => {
      if (pinLookup.get(key)?.type === "ground") grounded = true;
      const volts = pinVolts(key);
      if (volts != null && (railVolts == null || volts < railVolts)) railVolts = volts;
    });

    // A net clamped to ground sits at 0 V, never at the rail it also touches.
    const supply = grounded ? null : railVolts;
    members.forEach((key) => {
      pinNets[key] = { supplyVolts: supply, grounded };
    });
  });

  // One root key per electrical node, so the bench can colour wires by net.
  const pinNetRoots: Record<string, string> = {};
  netOf.forEach((root, key) => {
    pinNetRoots[key] = root;
  });

  const poweredParts: PoweredPartState[] = [];
  objects.forEach((obj) => {
    const pins = getComponentPins(obj);
    const supplyPin = pins.find(
      (pin) => pin.type === "power" && pinNets[pinKey(obj.id, pin.id)]?.supplyVolts != null
    );
    const groundPin = pins.find(
      (pin) => pin.type === "ground" && pinNets[pinKey(obj.id, pin.id)]?.grounded
    );
    if (supplyPin && groundPin) {
      poweredParts.push({
        partId: obj.id,
        partName: obj.name,
        supplyVolts: pinNets[pinKey(obj.id, supplyPin.id)].supplyVolts!,
        supplyPinName: supplyPin.name,
        groundPinName: groundPin.name,
      });
    }
  });

  // 5. Electrical Simulation Behaviour for LED (Step 6)
  let ledConducting = false;
  let ledDiagnostic = "No LED present in current workspace.";

  const led = objects.find((o) => o.type === "led");
  const arduino = objects.find((o) => o.type === "arduino");
  const resistor = objects.find((o) => o.type === "resistor");

  if (led && arduino) {
    const anodeKey = pinKey(led.id, "anode");
    const cathodeKey = pinKey(led.id, "cathode");

    const pwr5vKey = pinKey(arduino.id, "5v");
    const d13Key = pinKey(arduino.id, "d13");
    const gndKey = pinKey(arduino.id, "gnd1");
    const gndTopKey = pinKey(arduino.id, "gnd_top");

    // Check Ground return connection
    const hasGndReturn =
      areConnected(cathodeKey, gndKey) || areConnected(cathodeKey, gndTopKey);

    // Check Reversed Polarity
    const isReversed =
      (areConnected(anodeKey, gndKey) || areConnected(anodeKey, gndTopKey)) &&
      (areConnected(cathodeKey, pwr5vKey) || areConnected(cathodeKey, d13Key));

    if (isReversed) {
      ledConducting = false;
      ledDiagnostic = "LED Inactive: Reverse-biased. Anode is connected to GND and Cathode is connected to Power. P-N junction blocks current.";
    } else if (!hasGndReturn) {
      ledConducting = false;
      ledDiagnostic = "LED Inactive: Open Circuit. Cathode (-) has no closed conductive return path to Arduino GND.";
    } else {
      // Check Power Source path
      const hasDirectPower =
        areConnected(anodeKey, pwr5vKey) || areConnected(anodeKey, d13Key);

      // Check if resistor is in the loop
      let hasResistorInLoop = false;
      if (resistor) {
        const r1Key = pinKey(resistor.id, "p1");
        const r2Key = pinKey(resistor.id, "p2");
        const rConnectedToPwr =
          areConnected(r1Key, pwr5vKey) ||
          areConnected(r1Key, d13Key) ||
          areConnected(r2Key, pwr5vKey) ||
          areConnected(r2Key, d13Key);
        const rConnectedToAnode =
          areConnected(r1Key, anodeKey) || areConnected(r2Key, anodeKey);
        if (rConnectedToPwr && rConnectedToAnode) {
          hasResistorInLoop = true;
        }
      }

      if (hasDirectPower && !hasResistorInLoop) {
        ledConducting = false;
        ledDiagnostic = "Hazardous Condition: Direct 5V applied to LED without series current-limiting resistor! Forward current exceeds 100mA, destroying the diode.";
      } else if (hasResistorInLoop && hasGndReturn) {
        ledConducting = true;
        ledDiagnostic = "Conducting Normally: 5V supply dropped across 220Ω resistor (~13.6mA current). Forward bias verified.";
      } else {
        ledConducting = false;
        ledDiagnostic = "Open Circuit: No continuous conductive loop between Power source, Resistor, and LED Anode.";
      }
    }
  }

  // 6. Electrical Simulation Behaviour for SG90 Servo (Step 6)
  let servoActive = false;
  let servoDiagnostic = "No Servo motor placed in current assembly.";

  const servo = objects.find((o) => o.type === "servo");
  if (servo && arduino) {
    const vccKey = pinKey(servo.id, "vcc");
    const gndKey = pinKey(servo.id, "gnd");
    const sigKey = pinKey(servo.id, "sig");

    const pwr5vKey = pinKey(arduino.id, "5v");
    const gndKey1 = pinKey(arduino.id, "gnd1");
    const gndKey2 = pinKey(arduino.id, "gnd_top");
    const pwmKey = pinKey(arduino.id, "d9_pwm");

    const hasPower = areConnected(vccKey, pwr5vKey);
    const hasGround = areConnected(gndKey, gndKey1) || areConnected(gndKey, gndKey2);
    const hasPwmSignal = areConnected(sigKey, pwmKey);

    if (!hasPower) {
      servoActive = false;
      servoDiagnostic = "Servo Inactive: VCC (+5V red wire) is unconnected. Motor driver unpowered.";
    } else if (!hasGround) {
      servoActive = false;
      servoDiagnostic = "Servo Inactive: Ground reference (brown wire) is floating. Circuit return path open.";
    } else if (!hasPwmSignal) {
      servoActive = false;
      servoDiagnostic = "Servo Stationary: Power is connected (+5V/GND), but Signal (orange wire) has no PWM pulses from D9~.";
    } else {
      servoActive = true;
      servoDiagnostic = "Servo Active: Valid 5V power and 50 Hz PWM positional signal detected from Arduino Pin 9.";
    }
  }

  // 7. Project-Aware Dynamic Diagnostics (Stage 3C.6 Phase 1)
  const hasPinWire = (compId: string, pinId: string): boolean => {
    const k = pinKey(compId, pinId);
    const set = graph.get(k);
    return Boolean(set && set.size > 0);
  };

  const countWiredPins = (compId: string, pinIds: string[]): string[] =>
    pinIds.filter((pid) => hasPinWire(compId, pid));

  const checks: DiagnosticCheckItem[] = [];
  let projectContextLabel = "Custom 3D Workspace";

  const normalizedProjectId = (activeProjectId || "").toLowerCase();
  const isWaterLevel =
    normalizedProjectId === "water-level-controller" ||
    Boolean(objects.find((o) => o.id === "sen1_ultrasonic" || o.id === "m1_pump"));
  const isSmartIrrigation =
    normalizedProjectId === "smart-irrigation" ||
    Boolean(objects.find((o) => o.id === "sen1_soil" || o.id === "v1_valve" || o.id === "d1_flyback"));
  const isLineFollower =
    normalizedProjectId === "line-follower" ||
    normalizedProjectId === "line-follower-robot" ||
    Boolean(objects.find((o) => o.id === "drv1_l298n" || o.id === "sen1_tcrt5000"));

  if (isWaterLevel) {
    projectContextLabel = "Water Level Controller";
    const uno = objects.find((o) => o.id === "u1_uno" || o.type === "arduino");
    const ultrasonic = objects.find((o) => o.id === "sen1_ultrasonic" || o.type === "ultrasonic");
    const relay = objects.find((o) => o.id === "k1_relay" || o.name.toLowerCase().includes("relay"));
    const pump = objects.find((o) => o.id === "m1_pump" || o.name.toLowerCase().includes("pump Load".toLowerCase()) || (o.name.toLowerCase().includes("pump") && !o.name.toLowerCase().includes("supply")));
    const psu = objects.find((o) => o.id === "psu_pump" || o.name.toLowerCase().includes("power supply"));

    // 1. Ultrasonic sensor
    if (!ultrasonic) {
      checks.push({
        id: "wlc-ultrasonic",
        label: "Ultrasonic Sensor (HC-SR04)",
        state: "missing",
        detail: "Component not detected in workspace.",
      });
    } else {
      const wired = countWiredPins(ultrasonic.id, ["vcc", "gnd", "trig", "echo"]);
      if (wired.length === 4) {
        checks.push({
          id: "wlc-ultrasonic",
          label: "Ultrasonic Sensor (HC-SR04)",
          state: "connected",
          detail: "Detected • Electrically connected (VCC, GND, TRIG, ECHO). Live distance simulation unavailable.",
        });
      } else if (wired.length > 0) {
        checks.push({
          id: "wlc-ultrasonic",
          label: "Ultrasonic Sensor (HC-SR04)",
          state: "partial",
          detail: `Detected • Partial wiring (${wired.length}/4 pins connected: ${wired.join(", ")}).`,
        });
      } else {
        checks.push({
          id: "wlc-ultrasonic",
          label: "Ultrasonic Sensor (HC-SR04)",
          state: "disconnected",
          detail: "Detected • Not electrically connected.",
        });
      }
    }

    // 2. Relay module
    if (!relay) {
      checks.push({
        id: "wlc-relay",
        label: "5V Relay Module",
        state: "missing",
        detail: "Component not detected in workspace.",
      });
    } else {
      const logicWired = countWiredPins(relay.id, ["vcc", "gnd", "in"]);
      const loadWired = countWiredPins(relay.id, ["com", "no"]);
      if (logicWired.length === 3 && loadWired.length === 2) {
        checks.push({
          id: "wlc-relay",
          label: "5V Relay Module",
          state: "connected",
          detail: "Detected • Coil logic (VCC, GND, IN) and load contacts (COM, NO) wired. Switching not simulated.",
        });
      } else if (logicWired.length + loadWired.length > 0) {
        checks.push({
          id: "wlc-relay",
          label: "5V Relay Module",
          state: "partial",
          detail: `Detected • Partial wiring (${logicWired.length}/3 logic, ${loadWired.length}/2 load pins connected).`,
        });
      } else {
        checks.push({
          id: "wlc-relay",
          label: "5V Relay Module",
          state: "disconnected",
          detail: "Detected • Not electrically connected.",
        });
      }
    }

    // 3. Pump circuit
    if (!pump) {
      checks.push({
        id: "wlc-pump",
        label: "12V Water Pump Circuit",
        state: "missing",
        detail: "Pump component not detected in workspace.",
      });
    } else {
      const pumpPins = countWiredPins(pump.id, ["pos", "neg"]);
      const closedWithRelayAndPsu =
        Boolean(relay && psu) &&
        areConnected(pinKey(psu!.id, "vplus"), pinKey(relay!.id, "com")) &&
        areConnected(pinKey(relay!.id, "no"), pinKey(pump.id, "pos")) &&
        areConnected(pinKey(pump.id, "neg"), pinKey(psu!.id, "gnd"));
      if (closedWithRelayAndPsu) {
        checks.push({
          id: "wlc-pump",
          label: "12V Water Pump Circuit",
          state: "connected",
          detail: "Detected • Closed 12V pump loop wired via relay NO/COM. Physical pumping not simulated.",
        });
      } else if (pumpPins.length > 0) {
        checks.push({
          id: "wlc-pump",
          label: "12V Water Pump Circuit",
          state: "partial",
          detail: `Detected • Partial pump wiring (${pumpPins.length}/2 terminals connected; verify 12V PSU & relay loop).`,
        });
      } else {
        checks.push({
          id: "wlc-pump",
          label: "12V Water Pump Circuit",
          state: "disconnected",
          detail: "Detected • Pump terminals not connected.",
        });
      }
    }

    // 4. Power & ground checks
    const unoPwr = uno ? countWiredPins(uno.id, ["5v", "gnd1"]).length : 0;
    const psuPwr = psu ? countWiredPins(psu.id, ["vplus", "gnd"]).length : 0;
    if (!uno || !psu) {
      checks.push({
        id: "wlc-power",
        label: "Power & Ground Rails",
        state: "partial",
        detail: `Missing power source (${!uno ? "Arduino Uno" : ""}${!uno && !psu ? " & " : ""}${!psu ? "12V PSU" : ""}).`,
      });
    } else if (unoPwr === 2 && psuPwr === 2) {
      checks.push({
        id: "wlc-power",
        label: "Power & Ground Rails",
        state: "connected",
        detail: "Detected • 5V logic rails and isolated 12V pump supply wired with ground references.",
      });
    } else {
      checks.push({
        id: "wlc-power",
        label: "Power & Ground Rails",
        state: "partial",
        detail: `Detected • Incomplete power wiring (Uno 5V/GND: ${unoPwr}/2, 12V PSU: ${psuPwr}/2).`,
      });
    }
  } else if (isSmartIrrigation) {
    projectContextLabel = "Smart Irrigation";
    const esp32 = objects.find((o) => o.id === "u1_esp32" || o.name.toLowerCase().includes("esp32"));
    const soil = objects.find((o) => o.id === "sen1_soil" || o.name.toLowerCase().includes("soil"));
    const oled = objects.find((o) => o.id === "disp1_oled" || o.name.toLowerCase().includes("oled"));
    const relay = objects.find((o) => o.id === "k1_relay" || o.name.toLowerCase().includes("relay"));
    const valve = objects.find((o) => o.id === "v1_valve" || o.name.toLowerCase().includes("solenoid"));
    const diode = objects.find((o) => o.id === "d1_flyback" || o.name.toLowerCase().includes("diode"));
    const psu = objects.find((o) => o.id === "psu_valve" || o.name.toLowerCase().includes("adapter"));

    // 1. Soil moisture sensor
    if (!soil) {
      checks.push({
        id: "si-soil",
        label: "Soil Moisture Sensor",
        state: "missing",
        detail: "Component not detected in workspace.",
      });
    } else {
      const wired = countWiredPins(soil.id, ["vcc", "gnd", "aout"]);
      checks.push({
        id: "si-soil",
        label: "Soil Moisture Sensor",
        state: wired.length === 3 ? "connected" : wired.length > 0 ? "partial" : "disconnected",
        detail:
          wired.length === 3
            ? "Detected • Electrically connected (3.3V, GND, AOUT). Live moisture reading unavailable."
            : wired.length > 0
            ? `Detected • Partial wiring (${wired.length}/3 pins connected: ${wired.join(", ")}).`
            : "Detected • Not electrically connected.",
      });
    }

    // 2. Relay & solenoid connection
    if (!relay || !valve) {
      checks.push({
        id: "si-relay-valve",
        label: "Relay & Solenoid Valve",
        state: "missing",
        detail: `Missing ${!relay ? "Relay Module" : ""}${!relay && !valve ? " & " : ""}${!valve ? "Solenoid Valve" : ""}.`,
      });
    } else {
      const relayLogic = countWiredPins(relay.id, ["vcc", "gnd", "in"]);
      const valveLoop =
        Boolean(psu) &&
        areConnected(pinKey(psu!.id, "vplus"), pinKey(relay.id, "com")) &&
        areConnected(pinKey(relay.id, "no"), pinKey(valve.id, "coil_pos")) &&
        areConnected(pinKey(valve.id, "coil_neg"), pinKey(psu!.id, "gnd"));
      if (relayLogic.length === 3 && valveLoop) {
        checks.push({
          id: "si-relay-valve",
          label: "Relay & Solenoid Valve",
          state: "connected",
          detail: "Detected • Relay coil and 12V solenoid loop wired. Valve actuation not simulated.",
        });
      } else if (relayLogic.length > 0 || countWiredPins(valve.id, ["coil_pos", "coil_neg"]).length > 0) {
        checks.push({
          id: "si-relay-valve",
          label: "Relay & Solenoid Valve",
          state: "partial",
          detail: `Detected • Partial wiring (Relay logic ${relayLogic.length}/3, Valve loop ${valveLoop ? "closed" : "open"}).`,
        });
      } else {
        checks.push({
          id: "si-relay-valve",
          label: "Relay & Solenoid Valve",
          state: "disconnected",
          detail: "Detected • Relay and solenoid not electrically connected.",
        });
      }
    }

    // 3. Flyback diode
    if (!diode) {
      checks.push({
        id: "si-diode",
        label: "1N4007 Flyback Diode",
        state: "missing",
        detail: "Component not detected in workspace.",
      });
    } else {
      const wired = countWiredPins(diode.id, ["anode", "cathode"]);
      const correctReverseBias =
        Boolean(valve) &&
        areConnected(pinKey(diode.id, "cathode"), pinKey(valve!.id, "coil_pos")) &&
        areConnected(pinKey(diode.id, "anode"), pinKey(valve!.id, "coil_neg"));
      if (correctReverseBias) {
        checks.push({
          id: "si-diode",
          label: "1N4007 Flyback Diode",
          state: "connected",
          detail: "Detected • Reverse-bias flyback path wired across solenoid coil.",
        });
      } else if (wired.length > 0) {
        checks.push({
          id: "si-diode",
          label: "1N4007 Flyback Diode",
          state: "partial",
          detail: `Detected • Partial/unverified diode loop (${wired.length}/2 pins wired).`,
        });
      } else {
        checks.push({
          id: "si-diode",
          label: "1N4007 Flyback Diode",
          state: "disconnected",
          detail: "Detected • Not electrically connected.",
        });
      }
    }

    // 4. OLED Display
    if (!oled) {
      checks.push({
        id: "si-oled",
        label: "I2C OLED Display",
        state: "missing",
        detail: "Component not detected in workspace.",
      });
    } else {
      const wired = countWiredPins(oled.id, ["vcc", "gnd", "sda", "scl"]);
      checks.push({
        id: "si-oled",
        label: "I2C OLED Display",
        state: wired.length === 4 ? "connected" : wired.length > 0 ? "partial" : "disconnected",
        detail:
          wired.length === 4
            ? "Detected • I2C OLED wired (3.3V, GND, SDA, SCL). Display graphics unavailable."
            : wired.length > 0
            ? `Detected • Partial wiring (${wired.length}/4 pins connected: ${wired.join(", ")}).`
            : "Detected • Not electrically connected.",
      });
    }

    // 5. Power supply & ground
    const espPwr = esp32 ? countWiredPins(esp32.id, ["vin", "3v3", "gnd"]).length : 0;
    const psuPwr = psu ? countWiredPins(psu.id, ["vplus", "gnd"]).length : 0;
    if (!esp32 || !psu) {
      checks.push({
        id: "si-power",
        label: "Power Supply & Ground",
        state: "partial",
        detail: `Missing power unit (${!esp32 ? "ESP32" : ""}${!esp32 && !psu ? " & " : ""}${!psu ? "12V Supply" : ""}).`,
      });
    } else if (espPwr === 3 && psuPwr === 2) {
      checks.push({
        id: "si-power",
        label: "Power Supply & Ground",
        state: "connected",
        detail: "Detected • ESP32 3.3V/VIN/GND and 12V solenoid supply rails connected.",
      });
    } else {
      checks.push({
        id: "si-power",
        label: "Power Supply & Ground",
        state: "partial",
        detail: `Detected • Incomplete power wiring (ESP32: ${espPwr}/3, 12V PSU: ${psuPwr}/2).`,
      });
    }
  } else if (isLineFollower) {
    projectContextLabel = "Line Follower Robot";
    const uno = objects.find((o) => o.id === "u1_uno" || o.type === "arduino");
    const driver = objects.find((o) => o.id === "drv1_l298n" || o.name.toLowerCase().includes("l298n"));
    const irArray = objects.find((o) => o.id === "sen1_tcrt5000" || o.name.toLowerCase().includes("tcrt5000"));
    const leftMotor = objects.find((o) => o.id === "m1_left" || o.name.toLowerCase().includes("left dc"));
    const rightMotor = objects.find((o) => o.id === "m2_right" || o.name.toLowerCase().includes("right dc"));
    const battery = objects.find((o) => o.id === "bat1_2s" || o.name.toLowerCase().includes("battery"));

    // 1. IR sensor array
    if (!irArray) {
      checks.push({
        id: "lf-ir",
        label: "5-Ch IR Sensor Array",
        state: "missing",
        detail: "Component not detected in workspace.",
      });
    } else {
      const pwrWired = countWiredPins(irArray.id, ["vcc", "gnd"]);
      const outWired = countWiredPins(irArray.id, ["out1", "out2", "out3", "out4", "out5"]);
      if (pwrWired.length === 2 && outWired.length === 5) {
        checks.push({
          id: "lf-ir",
          label: "5-Ch IR Sensor Array",
          state: "connected",
          detail: "Detected • 5V/GND and all 5 IR channels wired to Uno. Track sensing unavailable.",
        });
      } else if (pwrWired.length + outWired.length > 0) {
        checks.push({
          id: "lf-ir",
          label: "5-Ch IR Sensor Array",
          state: "partial",
          detail: `Detected • Partial wiring (${pwrWired.length}/2 power, ${outWired.length}/5 IR channels).`,
        });
      } else {
        checks.push({
          id: "lf-ir",
          label: "5-Ch IR Sensor Array",
          state: "disconnected",
          detail: "Detected • Not electrically connected.",
        });
      }
    }

    // 2. L298N motor driver
    if (!driver) {
      checks.push({
        id: "lf-driver",
        label: "L298N Motor Driver",
        state: "missing",
        detail: "Component not detected in workspace.",
      });
    } else {
      const rails = countWiredPins(driver.id, ["vs", "vss_5v", "gnd"]);
      const dirs = countWiredPins(driver.id, ["in1", "in2", "in3", "in4"]);
      if (rails.length === 3 && dirs.length === 4) {
        checks.push({
          id: "lf-driver",
          label: "L298N Motor Driver",
          state: "connected",
          detail: "Detected • Dual power rails (VS, VSS_5V, GND) and IN1–IN4 wired. Driver output not simulated.",
        });
      } else if (rails.length + dirs.length > 0) {
        checks.push({
          id: "lf-driver",
          label: "L298N Motor Driver",
          state: "partial",
          detail: `Detected • Partial wiring (${rails.length}/3 power, ${dirs.length}/4 direction pins).`,
        });
      } else {
        checks.push({
          id: "lf-driver",
          label: "L298N Motor Driver",
          state: "disconnected",
          detail: "Detected • Not electrically connected.",
        });
      }
    }

    // 3. Left & right motors
    if (!leftMotor || !rightMotor) {
      checks.push({
        id: "lf-motors",
        label: "Left & Right Motors",
        state: "missing",
        detail: `Missing ${!leftMotor ? "Left Motor" : ""}${!leftMotor && !rightMotor ? " & " : ""}${!rightMotor ? "Right Motor" : ""}.`,
      });
    } else {
      const leftWired = countWiredPins(leftMotor.id, ["term_pos", "term_neg"]).length;
      const rightWired = countWiredPins(rightMotor.id, ["term_pos", "term_neg"]).length;
      if (leftWired === 2 && rightWired === 2) {
        checks.push({
          id: "lf-motors",
          label: "Left & Right Motors",
          state: "connected",
          detail: "Detected • Left & Right gearmotors wired to L298N outputs. Motor rotation not simulated.",
        });
      } else if (leftWired + rightWired > 0) {
        checks.push({
          id: "lf-motors",
          label: "Left & Right Motors",
          state: "partial",
          detail: `Detected • Partial motor wiring (Left: ${leftWired}/2, Right: ${rightWired}/2 terminals).`,
        });
      } else {
        checks.push({
          id: "lf-motors",
          label: "Left & Right Motors",
          state: "disconnected",
          detail: "Detected • Motor terminals not connected.",
        });
      }
    }

    // 4. ENA/ENB control
    if (!driver) {
      checks.push({
        id: "lf-en",
        label: "ENA / ENB PWM Control",
        state: "missing",
        detail: "L298N driver not detected in workspace.",
      });
    } else {
      const enWired = countWiredPins(driver.id, ["ena", "enb"]);
      checks.push({
        id: "lf-en",
        label: "ENA / ENB PWM Control",
        state: enWired.length === 2 ? "connected" : enWired.length > 0 ? "partial" : "disconnected",
        detail:
          enWired.length === 2
            ? "Detected • ENA & ENB wired to Uno PWM headers. Speed waveform not simulated."
            : enWired.length > 0
            ? `Detected • Partial enable wiring (${enWired.join(", ")} connected).`
            : "Detected • ENA and ENB pins unconnected.",
      });
    }

    // 5. Power supply & ground
    const batPwr = battery ? countWiredPins(battery.id, ["vbat", "gnd"]).length : 0;
    const unoPwr = uno ? countWiredPins(uno.id, ["vin", "5v", "gnd1"]).length : 0;
    if (!battery || !uno) {
      checks.push({
        id: "lf-power",
        label: "Power Supply & Ground",
        state: "partial",
        detail: `Missing power unit (${!battery ? "7.4V Battery" : ""}${!battery && !uno ? " & " : ""}${!uno ? "Arduino Uno" : ""}).`,
      });
    } else if (batPwr === 2 && unoPwr === 3) {
      checks.push({
        id: "lf-power",
        label: "Power Supply & Ground",
        state: "connected",
        detail: "Detected • 7.4V battery feeds VIN/VS and common ground; Uno 5V logic rail wired.",
      });
    } else {
      checks.push({
        id: "lf-power",
        label: "Power Supply & Ground",
        state: "partial",
        detail: `Detected • Incomplete power wiring (Battery: ${batPwr}/2, Uno rails: ${unoPwr}/3).`,
      });
    }
  } else {
    // Starter presets / custom assemblies: show only components actually present
    if (led) {
      checks.push({
        id: "gen-led",
        label: "LED Circuit Status",
        state: ledConducting ? "connected" : "partial",
        detail: ledDiagnostic,
      });
    }
    if (servo) {
      checks.push({
        id: "gen-servo",
        label: "Servo Actuator Status",
        state: servoActive ? "connected" : "partial",
        detail: servoDiagnostic,
      });
    }
    if (!led && !servo) {
      if (poweredParts.length > 0) {
        poweredParts.forEach((part) => {
          checks.push({
            id: `gen-power-${part.partId}`,
            label: `${part.partName} Power`,
            state: "connected",
            detail: `Detected • ${part.supplyPinName} on the ${part.supplyVolts} V rail and ${part.groundPinName} on ground: the module is powered by the solved netlist.`,
          });
        });
      } else {
        checks.push({
          id: "gen-workspace",
          label: "Workspace Connectivity",
          state: wires.length > 0 ? "connected" : "disconnected",
          detail: `${objects.length} component(s) and ${wires.length} wire(s) detected. No powered supply loop solved yet.`,
        });
      }
    }
  }

  const hasErrors = alerts.some((a) => a.severity === "error");
  const hasWarnings = alerts.some((a) => a.severity === "warning");
  const status = hasErrors ? "error" : hasWarnings ? "warning" : "normal";

  return {
    status,
    ledConducting,
    ledDiagnostic,
    servoActive,
    servoDiagnostic,
    projectContextLabel,
    checks,
    alerts,
    pinNets,
    pinNetRoots,
    poweredParts,
  };
}

// =============================================================================
// MAIN WORKBENCH EXPORT COMPONENT
// =============================================================================

export default function Workshop3DPage() {
  // Experience Mode
  const [workshopMode, setWorkshopMode] = useState<"simple" | "advanced">("simple");

  // Active Circuit Preset
  const [activePresetId, setActivePresetId] = useState<string>("arduino-led-toggler");
  const [activeProjectParam, setActiveProjectParam] = useState<string | null>(null);
  const [projectTitle, setProjectTitle] = useState<string>("Arduino LED Toggler");
  const [isCanonicalLoaded, setIsCanonicalLoaded] = useState<boolean>(false);
  const [benchPreset, setBenchPreset] = useState<BenchPreset | null>(null);

  // Scene Objects & Wires
  const [sceneObjects, setSceneObjects] = useState<SceneObjectData[]>(CIRCUIT_PRESETS[0].objects);
  const [jumperWires, setJumperWires] = useState<JumperWireData[]>(CIRCUIT_PRESETS[0].wires);

  // Circuit Validation & DMM Probe State
  const [validationAlerts, setValidationAlerts] = useState<CircuitValidationAlert[]>([]);
  const [dmmMode, setDmmMode] = useState<DmmReadingType>("voltage");
  const [showValidationDetailModal, setShowValidationDetailModal] = useState<boolean>(false);
  const [showDmmModal, setShowDmmModal] = useState<boolean>(false);
  // Autosave must not write before the first load has settled, or an empty
  // bench on mount would overwrite a good draft.
  const autosaveReadyRef = useRef<boolean>(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    // ?preset=<id> from the rover track or a lesson: lay its parts out and do
    // not restore a saved workspace over the top of them.
    const presetParam = params.get("preset");
    const preset = presetParam ? BENCH_PRESETS[presetParam] : undefined;
    const projectParam = params.get("project");

    // A reload must not lose the wiring: restore this circuit's autosaved
    // draft first. The pristine preset is only laid out when there is none.
    const draft = readAutosaveDraft();
    if (draft && draft.context === autosaveContextFor()) {
      setSceneObjects(draft.objects as SceneObjectData[]);
      setJumperWires(Array.isArray(draft.wires) ? (draft.wires as JumperWireData[]) : []);
      setProjectTitle(draft.name || preset?.label || projectParam || "Custom 3D Workspace");
      if (preset) {
        setActivePresetId(preset.id);
        setBenchPreset(preset);
      } else if (projectParam) {
        setActiveProjectParam(projectParam);
        setActivePresetId(projectParam);
      }
      return;
    }

    if (preset) {
      const presetObjects: SceneObjectData[] = layoutBenchParts(preset).map(
        (part, index): SceneObjectData => ({
          id: `bench-${preset.id}-${index}`,
          name:
            PART_DEFINITIONS.find((definition) => definition.type === part.type)?.name ??
            part.type,
          type: part.type,
          position: part.position,
          rotation: [0, 0, 0],
          scale: [1, 1, 1],
        })
      );
      setSceneObjects(presetObjects);
      setJumperWires(buildPresetWires(preset, presetObjects));
      setProjectTitle(preset.label);
      setActivePresetId(preset.id);
      setBenchPreset(preset);
      return;
    }

    if (projectParam) {
      setActiveProjectParam(projectParam);

      // 1. Check if user has saved edits for this specific 3D project
      const storageKey = `bb_3d_circuit_${projectParam}`;
      const savedData = localStorage.getItem(storageKey);
      if (savedData) {
        try {
          const parsed = JSON.parse(savedData);
          if (Array.isArray(parsed.objects) && parsed.objects.length > 0) {
            setSceneObjects(parsed.objects);
            setJumperWires(parsed.wires || []);
            setProjectTitle(parsed.name || projectParam);
            setActivePresetId(projectParam);
            setIsCanonicalLoaded(true);
            return;
          }
        } catch {}
      }

      // 2. Load canonical project using getAdapted3DProject
      const adapted = getAdapted3DProject(projectParam);
      if (adapted) {
        const loadedObjects: SceneObjectData[] = adapted.components.map((c) => ({
          id: c.id,
          name: c.name,
          type: (c.type === "generic_breakout" ? "generic_breakout" : c.type) as PartType,
          position: c.position,
          rotation: c.rotation,
          scale: c.scale,
          designator: c.designator,
          hardwareModel: c.hardwareModel,
          pins: c.pins,
          genericBreakout: c.genericBreakout,
        }));

        const loadedWires: JumperWireData[] = adapted.wires.map((w) => ({
          id: w.id,
          color: w.color,
          fromComponentId: w.fromComponentId,
          fromPinId: w.fromPinId,
          toComponentId: w.toComponentId,
          toPinId: w.toPinId,
          fromName: w.fromName,
          toName: w.toName,
          fromPos: w.fromPos,
          toPos: w.toPos,
          sagHeight: w.sagHeight,
        }));

        setSceneObjects(loadedObjects);
        setJumperWires(loadedWires);
        setProjectTitle(`${adapted.title} (3D)`);
        setActivePresetId(projectParam);
        setIsCanonicalLoaded(true);
        return;
      }

      // 3. Fallback for unknown project ID
    }

    // Default workspace without ?project=: check for saved 3D workspace
    const defaultSaved = localStorage.getItem("bb_saved_3d_workshop");
    if (defaultSaved) {
      try {
        const parsed = JSON.parse(defaultSaved);
        const isNamedProject =
          Boolean(parsed.id) &&
          (parsed.id === "water-level-controller" ||
            parsed.id === "smart-irrigation" ||
            parsed.id === "line-follower" ||
            Boolean(getAdapted3DProject(parsed.id)));

        if (!isNamedProject && Array.isArray(parsed.objects) && parsed.objects.length > 0) {
          setSceneObjects(parsed.objects);
          setJumperWires(parsed.wires || []);
          setProjectTitle(parsed.name || "Custom 3D Workspace");
          return;
        }
      } catch {}
    }
  }, []);

  // Let the first load settle before autosave may write.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      autosaveReadyRef.current = true;
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Keep this circuit's draft current, so a reload keeps the wiring.
  useEffect(() => {
    if (!autosaveReadyRef.current) return;
    const context = autosaveContextFor();
    const timer = window.setTimeout(() => {
      try {
        if (sceneObjects.length === 0 && jumperWires.length === 0) {
          // A cleared bench clears its own draft, and nothing else.
          const existing = readAutosaveDraft();
          if (existing && existing.context === context) localStorage.removeItem(AUTOSAVE_KEY);
          return;
        }
        localStorage.setItem(
          AUTOSAVE_KEY,
          JSON.stringify({
            context,
            name: projectTitle,
            objects: sceneObjects,
            wires: jumperWires,
            updatedAt: new Date().toISOString(),
          })
        );
      } catch {}
    }, AUTOSAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [sceneObjects, jumperWires, projectTitle]);

  // Pull the camera back far enough to frame a deep-linked preset
  useEffect(() => {
    if (!benchPreset) return;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;

    const rows = Math.ceil(benchPreset.parts.length / 3);
    const depth = (rows - 1) * 7;
    // Frame the whole row of parts, not a single close-up: boards are wide
    // enough that the old fixed distance cropped the Arduino at the frame edge.
    const span = Math.min(3, benchPreset.parts.length) * 9;
    const distance = Math.max(24, span * 1.2 + depth * 0.8);
    camera.position.set(0, distance * 0.6, distance * 0.95 + depth * 0.3);
    controls.target.set(0, 0.6, depth / 2 - 1);
    controls.update();
  }, [benchPreset]);

  // Save Workspace (Strict Namespaced Isolation)
  const handleSaveWorkspace = () => {
    const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    const projectParam = params?.get("project") || activeProjectParam;
    const payload = {
      id: projectParam || "default_workshop",
      name: projectTitle,
      updatedAt: new Date().toISOString(),
      objects: sceneObjects,
      wires: jumperWires,
    };
    if (projectParam) {
      localStorage.setItem(`bb_3d_circuit_${projectParam}`, JSON.stringify(payload));
    } else {
      localStorage.setItem("bb_saved_3d_workshop", JSON.stringify(payload));
    }
    notify("3D workspace state saved to browser storage");
  };

  // Reset to Canonical Baseline
  const handleResetToCanonical = () => {
    const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    const projectParam = params?.get("project") || activeProjectParam;
    if (!projectParam) return;

    localStorage.removeItem(`bb_3d_circuit_${projectParam}`);
    const adapted = getAdapted3DProject(projectParam);
    if (adapted) {
      const loadedObjects: SceneObjectData[] = adapted.components.map((c) => ({
        id: c.id,
        name: c.name,
        type: (c.type === "generic_breakout" ? "generic_breakout" : c.type) as PartType,
        position: c.position,
        rotation: c.rotation,
        scale: c.scale,
        designator: c.designator,
        hardwareModel: c.hardwareModel,
        pins: c.pins,
        genericBreakout: c.genericBreakout,
      }));

      const loadedWires: JumperWireData[] = adapted.wires.map((w) => ({
        id: w.id,
        color: w.color,
        fromComponentId: w.fromComponentId,
        fromPinId: w.fromPinId,
        toComponentId: w.toComponentId,
        toPinId: w.toPinId,
        fromName: w.fromName,
        toName: w.toName,
        fromPos: w.fromPos,
        toPos: w.toPos,
        sagHeight: w.sagHeight,
      }));

      setSceneObjects(loadedObjects);
      setJumperWires(loadedWires);
      setProjectTitle(`${adapted.title} (3D)`);
      notify("Reset 3D project to canonical baseline");
    }
  };

  // Move / Nudge Component and update connected wires dynamically
  const handleMoveComponent = (dx: number, dz: number) => {
    if (!selectedId) return;
    setSceneObjects((prev) => {
      const nextObjs = prev.map((o) =>
        o.id === selectedId
          ? { ...o, position: [Math.round((o.position[0] + dx) * 100) / 100, o.position[1], Math.round((o.position[2] + dz) * 100) / 100] as [number, number, number] }
          : o
      );
      const movedObj = nextObjs.find((o) => o.id === selectedId);
      if (movedObj) {
        setJumperWires((prevWires) =>
          prevWires.map((w) => {
            let fromPos = w.fromPos;
            let toPos = w.toPos;
            let changed = false;
            if (w.fromComponentId === selectedId) {
              const pinDef = findPinDef(movedObj, w.fromPinId);
              if (pinDef) {
                fromPos = getPinWorldPos(movedObj, pinDef);
                changed = true;
              }
            }
            if (w.toComponentId === selectedId) {
              const pinDef = findPinDef(movedObj, w.toPinId);
              if (pinDef) {
                toPos = getPinWorldPos(movedObj, pinDef);
                changed = true;
              }
            }
            if (changed) {
              return {
                ...w,
                fromPos,
                toPos,
                sagHeight: calculateSag(fromPos, toPos),
              };
            }
            return w;
          })
        );
      }
      return nextObjs;
    });
  };

  // Selection
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);

  // Pin-to-Pin Interactive Wiring State (Step 3)
  const [wiringStartPin, setWiringStartPin] = useState<{
    compId: string;
    pinId: string;
    pinName: string;
    compName: string;
    worldPos: [number, number, number];
  } | null>(null);

  // Simulation Engine State
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [simSeconds, setSimSeconds] = useState<number>(0);
  const [showPresetsModal, setShowPresetsModal] = useState<boolean>(false);
  const [showWireModal, setShowWireModal] = useState<boolean>(false);
  const [wireColorChoice, setWireColorChoice] = useState<string>("#ef4444");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [pendingWarningConnection, setPendingWarningConnection] = useState<{
    fromCompId: string;
    fromPinId: string;
    toCompId: string;
    toPinId: string;
    color: string;
    message: string;
    fromName: string;
    toName: string;
  } | null>(null);

  // =============================================================================
  // EDITOR CHROME — menu bar, undo/redo history, import/export, shortcuts
  // =============================================================================
  type BenchSnapshot = { objects: SceneObjectData[]; wires: JumperWireData[] };
  type BenchMenuItem = {
    label: string;
    action?: () => void;
    shortcut?: string;
    disabled?: boolean;
    separator?: boolean;
  };

  const [openMenu, setOpenMenu] = useState<"file" | "edit" | "export" | "help" | null>(null);
  const [showShortcutsModal, setShowShortcutsModal] = useState<boolean>(false);
  const [libraryQuery, setLibraryQuery] = useState<string>("");
  const [historyPast, setHistoryPast] = useState<BenchSnapshot[]>([]);
  const [historyFuture, setHistoryFuture] = useState<BenchSnapshot[]>([]);
  const historySnapshotRef = useRef<BenchSnapshot>({
    objects: CIRCUIT_PRESETS[0].objects,
    wires: CIRCUIT_PRESETS[0].wires,
  });
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const menuBarRef = useRef<HTMLDivElement | null>(null);
  // The list overlays the bench, so it starts collapsed: the W-tags on the wires
  // stay visible and the panel opens on demand without hiding equipment.
  const [showConnections, setShowConnections] = useState<boolean>(false);
  const [showSceneLabels, setShowSceneLabels] = useState<boolean>(false);
  const [showWireTags, setShowWireTags] = useState<boolean>(false);
  const [showDiagnosticsHud, setShowDiagnosticsHud] = useState<boolean>(false);
  const [showCameraControls, setShowCameraControls] = useState<boolean>(false);
  const [showLibrary, setShowLibrary] = useState<boolean>(true);
  // Remember how the bench was set up, so a reload brings back the same view.
  const [viewPrefsLoaded, setViewPrefsLoaded] = useState<boolean>(false);
  const sceneObjectsRef = useRef<SceneObjectData[]>(sceneObjects);
  const jumperWiresRef = useRef<JumperWireData[]>(jumperWires);
  const partLabelLayerRef = useRef<HTMLDivElement | null>(null);
  // The render loop lives outside React's closure, so track the selection in a ref.
  const selectedIdRef = useRef<string | null>(selectedId);
  // Hovering a pin name previews its wires; clicking pins the preview so it stays.
  const [hoveredPinTrace, setHoveredPinTrace] = useState<{ objectId: string; pinId: string } | null>(null);
  const [pinnedPinTrace, setPinnedPinTrace] = useState<{ objectId: string; pinId: string } | null>(null);
  const activePinTrace = hoveredPinTrace ?? pinnedPinTrace;
  const pinTraceKey = activePinTrace ? `${activePinTrace.objectId}::${activePinTrace.pinId}` : "";
  const pinTraceRef = useRef<{ objectId: string; pinId: string } | null>(activePinTrace);

  useEffect(() => {
    pinTraceRef.current = activePinTrace;
  }, [activePinTrace]);

  // The library is a whole-browser setting; the other overlays belong to one
  // circuit, so each circuit opens the way it was left.
  const circuitViewKey = activeProjectParam || activePresetId || "default_workshop";
  const circuitPrefsKey = `${CIRCUIT_VIEW_PREFS_PREFIX}${circuitViewKey}`;
  const circuitPrefsLoadedRef = useRef<string | null>(null);
  const skipCircuitPrefsWriteRef = useRef<boolean>(false);

  // Restore the shared library setting once, before anything writes over it.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(VIEW_PREFS_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Partial<ViewPrefs>;
        if (typeof saved.showLibrary === "boolean") setShowLibrary(saved.showLibrary);
      }
    } catch {}
    setViewPrefsLoaded(true);
  }, []);

  useEffect(() => {
    if (!viewPrefsLoaded) return;
    try {
      localStorage.setItem(VIEW_PREFS_KEY, JSON.stringify({ showLibrary }));
    } catch {}
  }, [viewPrefsLoaded, showLibrary]);

  // Load this circuit's overlays. A circuit with nothing saved starts clean.
  useEffect(() => {
    let saved: Partial<ViewPrefs> | null = null;
    try {
      const raw = localStorage.getItem(circuitPrefsKey);
      saved = raw ? (JSON.parse(raw) as Partial<ViewPrefs>) : null;
    } catch {}
    setShowSceneLabels(saved?.showSceneLabels === true);
    setShowWireTags(saved?.showWireTags === true);
    setShowDiagnosticsHud(saved?.showDiagnosticsHud === true);
    setShowCameraControls(saved?.showCameraControls === true);
    setShowConnections(saved?.showConnections === true);
    circuitPrefsLoadedRef.current = circuitPrefsKey;
    // The values it just set are not written back before they are applied.
    skipCircuitPrefsWriteRef.current = true;
  }, [circuitPrefsKey]);

  useEffect(() => {
    if (skipCircuitPrefsWriteRef.current) {
      skipCircuitPrefsWriteRef.current = false;
      return;
    }
    if (circuitPrefsLoadedRef.current !== circuitPrefsKey) return;
    try {
      localStorage.setItem(
        circuitPrefsKey,
        JSON.stringify({
          showSceneLabels,
          showWireTags,
          showDiagnosticsHud,
          showCameraControls,
          showConnections,
        })
      );
    } catch {}
  }, [
    circuitPrefsKey,
    showSceneLabels,
    showWireTags,
    showDiagnosticsHud,
    showCameraControls,
    showConnections,
  ]);

  useEffect(() => {
    selectedIdRef.current = selectedId;
    // A pinned trace belongs to one part: drop it when the selection moves away.
    setPinnedPinTrace((current) =>
      current && current.objectId === selectedId ? current : null
    );
    setHoveredPinTrace(null);
  }, [selectedId]);

  useEffect(() => {
    sceneObjectsRef.current = sceneObjects;
  }, [sceneObjects]);

  useEffect(() => {
    jumperWiresRef.current = jumperWires;
  }, [jumperWires]);


  // Record the previous bench state whenever parts or wires change on the bench.
  // Undo/redo restore a snapshot and point the ref at it, so the restore itself
  // is not mistaken for a new edit.
  useEffect(() => {
    const previous = historySnapshotRef.current;
    if (previous.objects === sceneObjects && previous.wires === jumperWires) return;
    setHistoryPast((past) => [...past, previous].slice(-50));
    setHistoryFuture([]);
    historySnapshotRef.current = { objects: sceneObjects, wires: jumperWires };
  }, [sceneObjects, jumperWires]);

  // Wire Modal Manual Selector
  const [selectedFromComp, setSelectedFromComp] = useState<string>("");
  const [selectedFromPin, setSelectedFromPin] = useState<string>("");
  const [selectedToComp, setSelectedToComp] = useState<string>("");
  const [selectedToPin, setSelectedToPin] = useState<string>("");

  // Three.js References
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const meshMapRef = useRef<Map<string, THREE.Group>>(new Map());
  const wireMeshMapRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const selectionHelperRef = useRef<THREE.BoxHelper | null>(null);
  const servoArmRef = useRef<THREE.Object3D | null>(null);
  const motorWheelRefs = useRef<THREE.Object3D[]>([]);
  const contactShadowTextureRef = useRef<THREE.CanvasTexture | null>(null);
  const ledMeshRef = useRef<THREE.Mesh | null>(null);
  const ledGlowLightRef = useRef<THREE.PointLight | null>(null);
  const arduinoOnLedRef = useRef<THREE.Mesh | null>(null);
  const arduinoL_LedRef = useRef<THREE.Mesh | null>(null);
  const simTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isSimulatingRef = useRef(isSimulating);
  const servoActiveRef = useRef(false);

  // Pin Hitbox & Hover Feedback References (Stage 3C.4B)
  const pinHitboxGroupRef = useRef<THREE.Group | null>(null);
  const hoverHighlightMeshRef = useRef<THREE.Mesh | null>(null);
  const [hoveredPinInfo, setHoveredPinInfo] = useState<{
    componentId: string;
    componentName: string;
    pinId: string;
    pinName: string;
    pinType?: string;
    x: number;
    y: number;
    validationStatus?: "ok" | "warning" | "error";
    validationMessage?: string;
    connectedBranches?: Array<{ compName: string; pinName: string }>;
  } | null>(null);

  // Wire Intelligence & In-Scene Connection Explanations (Stage 3C.9A)
  const [hoveredWireId, setHoveredWireId] = useState<string | null>(null);
  const [hoveredWireScreenPos, setHoveredWireScreenPos] = useState<{ x: number; y: number } | null>(null);
  const [isTraceModeActive, setIsTraceModeActive] = useState<boolean>(false);
  const [selectedTracePin, setSelectedTracePin] = useState<{
    compId: string;
    pinId: string;
    compName: string;
    pinName: string;
  } | null>(null);
  // Two leads. The red probe is the traced pin above; the black probe defaults
  // to the ground clip until a second pin name is clicked.
  const [dmmProbeB, setDmmProbeB] = useState<{
    compId: string;
    pinId: string;
    compName: string;
    pinName: string;
  } | null>(null);
  const [dmmNextProbe, setDmmNextProbe] = useState<"A" | "B">("A");
  const [showWireLegend, setShowWireLegend] = useState<boolean>(false);

  // The lead rings on the bench read this every frame, without a re-render.
  const dmmProbesRef = useRef<{
    red: { compId: string; pinId: string } | null;
    black: { compId: string; pinId: string } | null;
  }>({ red: null, black: null });

  useEffect(() => {
    dmmProbesRef.current = {
      red: selectedTracePin
        ? { compId: selectedTracePin.compId, pinId: selectedTracePin.pinId }
        : null,
      black: dmmProbeB ? { compId: dmmProbeB.compId, pinId: dmmProbeB.pinId } : null,
    };
  }, [selectedTracePin, dmmProbeB]);

  // References for live 3D screen projection without React re-renders
  const wireCardRef = useRef<HTMLDivElement | null>(null);
  const wireMidpoint3DRef = useRef<THREE.Vector3 | null>(null);

  // Pointer Drag Lifecycle & Live Wire Preview References (Stage 3C.4C / 3C.4D)
  const activeWireDragRef = useRef<{
    componentId: string;
    componentName: string;
    pinId: string;
    pinName: string;
    sourceWorldPos: THREE.Vector3;
    prevControlsEnabled: boolean;
    pointerId: number;
    hoveredTarget: {
      componentId: string;
      componentName: string;
      pinId: string;
      pinName: string;
      worldPos: THREE.Vector3;
      validation: PinConnectionValidationResult;
    } | null;
  } | null>(null);
  const previewWireMeshRef = useRef<THREE.Mesh | null>(null);
  const sourceHighlightMeshRef = useRef<THREE.Mesh | null>(null);
  const targetHighlightMeshRef = useRef<THREE.Mesh | null>(null);
  const suppressNextClickRef = useRef<boolean>(false);

  // Notification Toast Helper
  const notify = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // One pin-name click aims one lead: the first click goes to the red probe,
  // the next to the black probe, then it alternates.
  const assignDmmProbe = (target: {
    compId: string;
    pinId: string;
    compName: string;
    pinName: string;
  }) => {
    const lead = dmmNextProbe;
    if (lead === "A") setSelectedTracePin(target);
    else setDmmProbeB(target);
    setDmmNextProbe(lead === "A" ? "B" : "A");
    notify(`${lead === "A" ? "Red" : "Black"} probe → ${target.compName} · ${target.pinName}`);
  };

  // Evaluate Circuit Netlist & Simulation State (Step 4, 5, 6, 3C.6)
  const simulationDiagnostic = useMemo(() => {
    return evaluate3DCircuit(sceneObjects, jumperWires, activeProjectParam || activePresetId);
  }, [sceneObjects, jumperWires, activeProjectParam, activePresetId]);

  // Colour each jumper by its solved net instead of its own stored colour.
  // Nodes are coloured in the order they first appear, so the bench stays stable.
  const wireNetColors = useMemo(() => {
    const { pinNetRoots, pinNets } = simulationDiagnostic;
    const rootColors = new Map<string, string>();
    let paletteIndex = 0;
    const rootOf = (wire: JumperWireData) =>
      pinNetRoots[`${wire.fromComponentId}:${wire.fromPinId}`] ??
      pinNetRoots[`${wire.toComponentId}:${wire.toPinId}`];
    jumperWires.forEach((wire) => {
      const root = rootOf(wire);
      if (!root || rootColors.has(root)) return;
      const net = pinNets[`${wire.fromComponentId}:${wire.fromPinId}`] ??
        pinNets[`${wire.toComponentId}:${wire.toPinId}`];
      if (net?.grounded) {
        rootColors.set(root, NET_GROUND_COLOR);
      } else if (net?.supplyVolts != null) {
        rootColors.set(root, NET_SUPPLY_COLOR);
      } else {
        rootColors.set(root, NET_PALETTE[paletteIndex % NET_PALETTE.length]);
        paletteIndex += 1;
      }
    });
    const colors: Record<string, string> = {};
    jumperWires.forEach((wire) => {
      const root = rootOf(wire);
      colors[wire.id] = (root ? rootColors.get(root) : undefined) ?? wire.color;
    });
    return colors;
  }, [jumperWires, simulationDiagnostic]);

  const wireNetColorsRef = useRef<Record<string, string>>(wireNetColors);
  useEffect(() => {
    wireNetColorsRef.current = wireNetColors;
  }, [wireNetColors]);

  // Net legend: one row per electrical node, with its colour and the pins it reaches.
  const netLegend = useMemo(() => {
    const { pinNetRoots, pinNets } = simulationDiagnostic;
    const nameOf = (id: string) => sceneObjects.find((object) => object.id === id)?.name ?? id;
    const entries = new Map<
      string,
      { key: string; color: string; label: string; pins: string[]; wireNumbers: number[] }
    >();
    jumperWires.forEach((wire, index) => {
      const fromKey = `${wire.fromComponentId}:${wire.fromPinId}`;
      const toKey = `${wire.toComponentId}:${wire.toPinId}`;
      const root = pinNetRoots[fromKey] ?? pinNetRoots[toKey];
      if (!root) return;
      const net = pinNets[fromKey] ?? pinNets[toKey];
      const label = net?.grounded
        ? "Ground (0 V)"
        : net?.supplyVolts != null
          ? `${net.supplyVolts} V rail`
          : `Signal · ${wire.fromName}`;
      const entry =
        entries.get(root) ?? {
          key: root,
          color: wireNetColors[wire.id] ?? wire.color,
          label,
          pins: [] as string[],
          wireNumbers: [] as number[],
        };
      entries.set(root, entry);
      entry.wireNumbers.push(index + 1);
      const endpoints = [
        `${nameOf(wire.fromComponentId)} · ${wire.fromName}`,
        `${nameOf(wire.toComponentId)} · ${wire.toName}`,
      ];
      endpoints.forEach((pin) => {
        if (!entry.pins.includes(pin)) entry.pins.push(pin);
      });
    });
    return Array.from(entries.values());
  }, [jumperWires, simulationDiagnostic, wireNetColors, sceneObjects]);

  // Recolour existing tubes when the nets change, without rebuilding the wires.
  useEffect(() => {
    wireMeshMapRef.current.forEach((mesh, id) => {
      const color = wireNetColors[id];
      if (!color) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      const next = new THREE.Color(color);
      if (!mat.color.equals(next)) {
        mat.color.copy(next);
        mat.needsUpdate = true;
      }
    });
  }, [wireNetColors]);

  useEffect(() => {
    isSimulatingRef.current = isSimulating;
  }, [isSimulating]);

  useEffect(() => {
    servoActiveRef.current = simulationDiagnostic.servoActive;
  }, [simulationDiagnostic.servoActive]);

  // Propagate ERC alerts into React state (Step 5)
  useEffect(() => {
    setValidationAlerts(simulationDiagnostic.alerts);
  }, [simulationDiagnostic.alerts]);

  // Selected Object
  const selectedObj = useMemo(() => {
    return sceneObjects.find((o) => o.id === selectedId) || null;
  }, [sceneObjects, selectedId]);

  // Selected Part Definition
  const selectedPartDef = useMemo(() => {
    if (!selectedObj) return null;
    return PART_DEFINITIONS.find((p) => p.type === selectedObj.type) || null;
  }, [selectedObj]);

  // Lesson behind the selected part, when one explains it ("Why this part?")
  const partLesson = useMemo(() => {
    if (!selectedObj) return null;
    return PART_LESSONS[selectedObj.type] ?? null;
  }, [selectedObj]);

  // Selected Wire
  const selectedWire = useMemo(() => {
    return jumperWires.find((w) => w.id === selectedWireId) || null;
  }, [jumperWires, selectedWireId]);

  const hoveredWire = useMemo(() => {
    return jumperWires.find((w) => w.id === hoveredWireId) || null;
  }, [jumperWires, hoveredWireId]);

  const selectedWireExplanation = useMemo((): WireExplanationData | null => {
    if (!selectedWire) return null;
    return resolveWireExplanation(
      {
        id: selectedWire.id,
        fromComponent: selectedWire.fromComponentId,
        fromPin: selectedWire.fromPinId,
        toComponent: selectedWire.toComponentId,
        toPin: selectedWire.toPinId,
      },
      sceneObjects
    );
  }, [selectedWire, sceneObjects]);

  const selectedWireSignalTheme = useMemo(() => {
    if (!selectedWireExplanation) return null;
    return getSignalTheme(selectedWireExplanation.signalType);
  }, [selectedWireExplanation]);

  // Live DMM Readout
  // Readings are solved from the netlist rather than canned: the meter only
  // shows a supply value where the loop actually closes, and reports open leads
  // on an incomplete circuit. The probes follow the current selection (jumper,
  // traced pin, or part), falling back to the 5 V rail.
  const dmmReading = useMemo((): DmmReading => {
    const RAIL_V = 4.98;
    const BALLAST_OHMS = 221;
    const LED_DROP_V = 2.04;
    const BALLAST_DROP_V = 2.96;
    const LEAD_OHMS = 0.2;
    const CONTINUITY_OHMS = 50;
    // A bench DMM loads the node under test with about 10 MΩ in voltage mode.
    const METER_OHMS = 10_000_000;

    const pinKey = (compId: string, pinId: string) => `${compId}:${pinId}`;
    const componentName = (id: string) =>
      sceneObjects.find((o) => o.id === id)?.name ?? id;

    const shorted = simulationDiagnostic.alerts.some((a) => a.type === "short-circuit");
    const loopLive = simulationDiagnostic.ledConducting;

    // Bench supply as solved from the wiring: the lowest rail a net actually
    // reaches (5 V, 3.3 V or 9 V), or null when nothing is powered.
    const liveRails = Object.values(simulationDiagnostic.pinNets)
      .map((net) => net.supplyVolts)
      .filter((volts): volts is number => volts != null)
      .sort((a, b) => a - b);
    const railVolts = liveRails.length > 0 ? liveRails[0] : null;
    const formatVolts = (volts: number) =>
      `${(volts === 5 ? RAIL_V : volts).toFixed(2)} V`;
    const formatOhms = (ohms: number) => {
      if (ohms >= 1000) return `${(ohms / 1000).toFixed(1)} kΩ`;
      if (ohms >= 10) return `${Math.round(ohms)} Ω`;
      return `${ohms.toFixed(1)} Ω`;
    };

    // Ohmmeter model: solve the same wiring graph the validator uses, with each
    // jumper as a 0.2 Ω lead plus the module-internal resistances a real meter
    // sees at its test current. Resistance is the least-resistive path between
    // the probes, so series paths add up and pull-ups show their marking rather
    // than a made-up per-preset number.
    const megger = new Map<string, { to: string; ohms: number }[]>();
    const link = (a: string, b: string, ohms: number) => {
      if (!megger.has(a)) megger.set(a, []);
      if (!megger.has(b)) megger.set(b, []);
      megger.get(a)!.push({ to: b, ohms });
      megger.get(b)!.push({ to: a, ohms });
    };
    jumperWires.forEach((w) => {
      if (w.fromComponentId && w.toComponentId) {
        link(
          pinKey(w.fromComponentId, w.fromPinId),
          pinKey(w.toComponentId, w.toPinId),
          LEAD_OHMS
        );
      }
    });
    const probeBoard = sceneObjects.find((o) => o.type === "breadboard");
    if (probeBoard) {
      link(pinKey(probeBoard.id, "pwr_top"), pinKey(probeBoard.id, "pwr_bot"), LEAD_OHMS);
      link(pinKey(probeBoard.id, "gnd_top"), pinKey(probeBoard.id, "gnd_bot"), LEAD_OHMS);
    }
    // Parts that present a defined resistance across their own pins.
    const internalOhms: Record<string, [string, string, number][]> = {
      resistor: [["p1", "p2", BALLAST_OHMS]],
      potentiometer: [
        ["vcc", "gnd", 10000],
        ["vcc", "wiper", 5000],
        ["wiper", "gnd", 5000],
      ],
      // SSD1306 breakouts carry 10 kΩ pull-ups from SDA/SCL to VCC.
      oled: [
        ["sda", "vcc", 10000],
        ["scl", "vcc", 10000],
      ],
    };
    sceneObjects.forEach((obj) => {
      (internalOhms[obj.type] || []).forEach(([a, b, ohms]) =>
        link(pinKey(obj.id, a), pinKey(obj.id, b), ohms)
      );
    });

    const pathOhms = (from: string | null, to: string | null): number | null => {
      if (!from || !to) return null;
      if (from === to) return 0;
      const best = new Map<string, number>([[from, 0]]);
      const frontier: [string, number][] = [[from, 0]];
      while (frontier.length > 0) {
        frontier.sort((a, b) => a[1] - b[1]);
        const [node, dist] = frontier.shift()!;
        if (node === to) return dist;
        if (dist > (best.get(node) ?? Infinity)) continue;
        (megger.get(node) || []).forEach((edge) => {
          const next = dist + edge.ohms;
          if (next < (best.get(edge.to) ?? Infinity)) {
            best.set(edge.to, next);
            frontier.push([edge.to, next]);
          }
        });
      }
      return null;
    };
    const groundKeys = sceneObjects.flatMap((obj) =>
      getComponentPins(obj)
        .filter((pin) => pin.type === "ground")
        .map((pin) => pinKey(obj.id, pin.id))
    );
    const ohmsToGround = (from: string | null): number | null => {
      if (!from) return null;
      let best: number | null = null;
      groundKeys.forEach((ground) => {
        const ohms = pathOhms(from, ground);
        if (ohms != null && (best == null || ohms < best)) best = ohms;
      });
      return best;
    };

    // A pin held high by a pull-up still carries the rail: find the
    // least-resistive path from it to any pin whose net reaches a supply.
    const supplyPath = (from: string | null): { volts: number; ohms: number } | null => {
      if (!from) return null;
      const best = new Map<string, number>([[from, 0]]);
      const frontier: [string, number][] = [[from, 0]];
      while (frontier.length > 0) {
        frontier.sort((a, b) => a[1] - b[1]);
        const [node, dist] = frontier.shift()!;
        if (dist > (best.get(node) ?? Infinity)) continue;
        if (node !== from && dist > 0) {
          const volts = simulationDiagnostic.pinNets[node]?.supplyVolts;
          if (volts != null) return { volts, ohms: dist };
        }
        (megger.get(node) || []).forEach((edge) => {
          const next = dist + edge.ohms;
          if (next < (best.get(edge.to) ?? Infinity)) {
            best.set(edge.to, next);
            frontier.push([edge.to, next]);
          }
        });
      }
      return null;
    };

    // Potential on one probe, against the ground clip. An unpowered net sits at
    // 0 V, a rail reads the bench rail, and a pulled-up line reads the rail minus
    // the meter's own loading.
    const pinVolts = (key: string | null): number | null => {
      if (!key) return 0;
      const net = simulationDiagnostic.pinNets[key];
      if (!net) return null;
      if (net.grounded) return 0;
      if (net.supplyVolts != null) {
        return net.supplyVolts === 5 ? RAIL_V : net.supplyVolts;
      }
      const supply = supplyPath(key);
      if (supply) {
        const rail = supply.volts === 5 ? RAIL_V : supply.volts;
        return (rail * METER_OHMS) / (METER_OHMS + supply.ohms);
      }
      return 0;
    };

    // One probe at a time wins, from the finest to the coarsest: two named
    // pins, one named pin, a wire, the part, then the supply rail. A pin name
    // outranks its own part, because clicking a caption leaves that part
    // selected, and it outranks a wire selected before it.
    let probeLabel = "5 V rail ↔ GND";
    let probeSource: "pins" | "pin" | "wire" | "part" | "rail" = "rail";
    let leadA = "";
    let leadB = "";
    let partType: string | null = null;
    let partName = "";
    let partWired = false;
    let probeFrom: string | null = null;
    let probeTo: string | null = null;
    let partSupplyVolts: number | null = null;
    let partReturnsToGround = false;

    const namedPin = selectedTracePin ?? dmmProbeB;

    if (dmmProbeB && selectedTracePin) {
      // Both leads on named pins: measure between them, not to ground.
      probeSource = "pins";
      probeFrom = pinKey(selectedTracePin.compId, selectedTracePin.pinId);
      probeTo = pinKey(dmmProbeB.compId, dmmProbeB.pinId);
      leadA = `${selectedTracePin.compName} ${selectedTracePin.pinName}`;
      leadB = `${dmmProbeB.compName} ${dmmProbeB.pinName}`;
      probeLabel = `${leadA} ↔ ${leadB}`;
    } else if (namedPin) {
      // Either lead can be the one named pin: the black probe counts too, so a
      // pin still outranks the part and a wire on that lead.
      probeSource = "pin";
      probeFrom = pinKey(namedPin.compId, namedPin.pinId);
      leadA = `${namedPin.compName} ${namedPin.pinName}`;
      probeLabel = `${leadA} ↔ GND`;
    } else if (selectedWire) {
      probeSource = "wire";
      probeFrom = pinKey(selectedWire.fromComponentId, selectedWire.fromPinId);
      probeTo = pinKey(selectedWire.toComponentId, selectedWire.toPinId);
      probeLabel = `${componentName(selectedWire.fromComponentId)} ${selectedWire.fromPinId} → ${componentName(selectedWire.toComponentId)} ${selectedWire.toPinId}`;
    } else if (selectedObj) {
      probeSource = "part";
      partType = selectedObj.type;
      partName = selectedObj.name;
      probeLabel = partName;
      partWired = jumperWires.some(
        (w) => w.fromComponentId === selectedObj.id || w.toComponentId === selectedObj.id
      );
      const pins = getComponentPins(selectedObj);
      const supplyPin =
        pins.find((pin) => {
          const net = simulationDiagnostic.pinNets[pinKey(selectedObj.id, pin.id)];
          return pin.type === "power" && net?.supplyVolts != null;
        }) ?? pins.find((pin) => pin.type === "power");
      const groundPin = pins.find((pin) => pin.type === "ground");
      probeFrom = supplyPin ? pinKey(selectedObj.id, supplyPin.id) : null;
      probeTo = groundPin ? pinKey(selectedObj.id, groundPin.id) : null;
      partSupplyVolts = probeFrom
        ? simulationDiagnostic.pinNets[probeFrom]?.supplyVolts ?? null
        : null;
      partReturnsToGround = probeTo
        ? simulationDiagnostic.pinNets[probeTo]?.grounded ?? false
        : false;
    } else {
      const railKey = Object.keys(simulationDiagnostic.pinNets).find(
        (key) => simulationDiagnostic.pinNets[key].supplyVolts === railVolts
      );
      probeFrom = railKey ?? null;
      probeTo = null;
      probeLabel = railVolts != null ? `${railVolts} V rail ↔ GND` : "5 V rail ↔ GND";
    }
    const wireProbe = probeSource === "wire";
    const partProbe = probeSource === "part";

    // Two pins on one solved net are the same node: the meter only sees the lead
    // resistance, not an open circuit.
    const probesShareNet =
      probeFrom != null &&
      probeTo != null &&
      simulationDiagnostic.pinNetRoots[probeFrom] != null &&
      simulationDiagnostic.pinNetRoots[probeFrom] === simulationDiagnostic.pinNetRoots[probeTo];
    const resistanceOhms =
      probeTo != null
        ? probesShareNet
          ? LEAD_OHMS
          : pathOhms(probeFrom, probeTo)
        : ohmsToGround(probeFrom);
    const pullUpPath = resistanceOhms == null ? supplyPath(probeFrom) : null;

    let value = "0.00 V";
    let description = "";

    if (shorted) {
      value = dmmMode === "voltage" ? "0.04 V" : "0.1 Ω";
      description =
        "Dead short across the supply: the rail has collapsed and the probes are reading the fault itself. Clear the 5 V → GND bridge before trusting any other measurement.";
    } else if (dmmMode === "voltage") {
      if (probeSource === "pins") {
        const voltsA = pinVolts(probeFrom);
        const voltsB = pinVolts(probeTo);
        if (voltsA == null || voltsB == null) {
          value = "0.00 V";
          description =
            "One probe is not on a solved net, so the meter has no reference to measure against. Wire that pin into the circuit first.";
        } else if (probesShareNet) {
          value = "0.00 V";
          description = `Both probes sit on the same net, so there is no potential difference between ${leadA} and ${leadB}.`;
        } else {
          const difference = Math.abs(voltsA - voltsB);
          value = `${difference.toFixed(2)} V`;
          description = `Red probe on ${leadA} reads ${voltsA.toFixed(2)} V against the ground clip, and black probe on ${leadB} reads ${voltsB.toFixed(2)} V, so the meter shows the ${difference.toFixed(2)} V between the two pins.`;
        }
      } else if (wireProbe) {
        value = "0.00 V";
        description = railVolts != null
          ? "Both probes sit on the same conductor, so there is no potential difference: a jumper is an equipotential. Put one probe on the far side of a component to see a drop."
          : "0.00 V either way: the loop is open, so no current flows and nothing is dropped along the jumper.";
      } else if (probeSource === "pin") {
        const net = probeFrom ? simulationDiagnostic.pinNets[probeFrom] : undefined;
        if (net?.grounded) {
          value = "0.00 V";
          description = `${leadA} is tied to the ground net, so it sits at the meter's own reference: 0 V.`;
        } else if (net?.supplyVolts != null) {
          value = formatVolts(net.supplyVolts);
          description = `The pin's net reaches the ${formatVolts(net.supplyVolts)} supply rail through the wired path, so it reads that rail against ground.`;
        } else if (net) {
          if (pullUpPath) {
            // Pull-ups hold an idle bus line at the bench rail (4.98 V for a 5 V
            // supply); the 10 MΩ meter then loads it by a few millivolts.
            const railVolts = pullUpPath.volts === 5 ? RAIL_V : pullUpPath.volts;
            const meterVolts = (railVolts * METER_OHMS) / (METER_OHMS + pullUpPath.ohms);
            value = `${meterVolts.toFixed(2)} V`;
            description = `${leadA} is held at the ${formatVolts(pullUpPath.volts)} rail through a ${formatOhms(pullUpPath.ohms)} pull-up, so the idle line reads the rail minus the meter's own loading.`;
          } else {
            value = "0.00 V";
            description = "The pin is wired, but its net reaches neither a supply rail nor ground, so it floats and the meter reads 0 V against the ground clip.";
          }
        } else {
          value = "0.00 V";
          description = "No jumper reaches this pin, so it is not part of any solved net and there is nothing to measure against ground.";
        }
      } else if (partProbe && partType === "led") {
        if (loopLive) {
          value = `${LED_DROP_V} V`;
          description =
            "Forward drop across the junction: 5 V supply, ~13.6 mA through the 220 Ω ballast, junction forward-biased. The rest of the supply is dropped by the resistor.";
        } else if (partWired) {
          value = "5.00 V";
          description =
            "The LED is the only break in the loop: with no current flowing the ballast drops nothing, so the whole supply sits across the open junction and the LED stays dark.";
        } else {
          value = "0.00 V";
          description = "The LED is not wired into the loop at all — no supply reaches either lead.";
        }
      } else if (partProbe && partType === "resistor") {
        value = loopLive ? `${BALLAST_DROP_V} V` : "0.00 V";
        description = loopLive
          ? "IR drop across the 220 Ω ballast at 13.6 mA ≈ 2.96 V — the drop that keeps the LED under 20 mA."
          : "No current through the ballast, so there is no IR drop across it. An open path further down the loop shows 0 V here.";
      } else if (partProbe) {
        if (partSupplyVolts != null && partReturnsToGround) {
          value = formatVolts(partSupplyVolts);
          description = `Probed across ${partName}: its supply pin sits on the ${formatVolts(partSupplyVolts)} rail and its ground pin returns to ground, so the module sees the full supply.`;
        } else if (partSupplyVolts != null) {
          value = "0.00 V";
          description = `${partName} reaches the ${formatVolts(partSupplyVolts)} rail, but its ground pin has no return path, so there is no potential across the module.`;
        } else if (partReturnsToGround) {
          value = "0.00 V";
          description = `${partName} has a ground return but no supply pin on a live rail, so the probes read 0 V.`;
        } else {
          value = "0.00 V";
          description = `${partName} is not wired into a live net — no supply rail or ground reaches its pins.`;
        }
      } else {
        if (railVolts != null) {
          value = formatVolts(railVolts);
          description = `${probeLabel} measured against common ground: ${formatVolts(railVolts)}, a live rail across the probes. Select a wire or part to move them onto a specific node.`;
        } else if (jumperWires.length > 0) {
          value = "0.00 V";
          description = "The rail reads 0 V: the solved netlist reaches no supply pin, so no potential arrives at this node. Close a supply pin to the load and its ground return.";
        } else {
          value = "0.00 V";
          description = "Nothing is wired to the bench yet, so there is no supply to measure. Build the loop, or select a part to probe it.";
        }
      }
    } else if (dmmMode === "resistance") {
      if (wireProbe) {
        value = `${LEAD_OHMS} Ω`;
        description =
          "Jumper lead resistance: 0.2 Ω, a near-perfect short — far below the 50 Ω continuity threshold.";
      } else if (partProbe && partType === "resistor") {
        value = `${BALLAST_OHMS} Ω`;
        description = "Ballast measured cold: 221 Ω, inside the ±5% band around its 220 Ω marking.";
      } else if (partProbe && partType === "led") {
        value = "OL";
        description =
          "Diode junction: on this polarity the ohmmeter sees the reverse-biased barrier and reports an open circuit.";
      } else if (resistanceOhms != null) {
        const ohms = formatOhms(resistanceOhms);
        const threshold =
          resistanceOhms <= CONTINUITY_OHMS
            ? ", under the 50 Ω continuity threshold."
            : ", above the 50 Ω continuity threshold.";
        value = ohms;
        description =
          probeSource === "pins"
            ? `The probes find a ${ohms} path between ${leadA} and ${leadB}${probesShareNet ? ": both are on the same net, so only the lead resistance shows" : ""}${threshold}`
            : probeSource === "pin"
              ? `The probes find a ${ohms} path from ${leadA} to the nearest ground${threshold}`
              : partProbe
                ? `Measured across ${partName}'s supply and ground pins: ${ohms} of series path through the wiring and the part's own internals.`
                : `Loop resistance from the supply rail to ground through the solved path: ${ohms}.`;
      } else if (probeSource === "pin" || probeSource === "pins") {
        value = "OL";
        description =
          probeSource === "pins"
            ? `No conductor or resistive element bridges ${leadA} and ${leadB}, so the meter holds OL.`
            : pullUpPath
              ? `Only the ${formatOhms(pullUpPath.ohms)} pull-up to the ${formatVolts(pullUpPath.volts)} rail bridges this pin. That is not a path to ground, so the meter holds OL.`
              : "No conductor or resistive element reaches from this pin to ground, so the meter holds OL.";
      } else if (partProbe) {
        value = "OL";
        description = `No resistive path bridges ${partName}'s pins in the solved netlist — the meter sees an open circuit.`;
      } else {
        value = loopLive ? `${BALLAST_OHMS} Ω` : "OL";
        description = loopLive
          ? "Loop resistance 5 V → ballast → LED → GND, measured unpowered: 221 Ω of series path."
          : "The path between the probes is open — no continuous 5 V → GND loop for the ohmmeter to measure.";
      }
    } else {
      // Continuity, 50 Ω threshold
      if (wireProbe) {
        value = `${LEAD_OHMS} Ω`;
        description = "Closed: 0.2 Ω across the jumper, under the 50 Ω threshold — the meter beeps.";
      } else if (partProbe && partType === "resistor") {
        value = `${BALLAST_OHMS} Ω`;
        description =
          "No beep: 221 Ω through the ballast is above the 50 Ω threshold, so continuity reports an open at this setting.";
      } else if (resistanceOhms != null && resistanceOhms <= CONTINUITY_OHMS) {
        value = formatOhms(resistanceOhms);
        description = `Closed: ${formatOhms(resistanceOhms)} between the probes, under the 50 Ω threshold — the meter beeps.`;
      } else if (resistanceOhms != null) {
        value = formatOhms(resistanceOhms);
        description = `No beep: ${formatOhms(resistanceOhms)} is above the 50 Ω threshold, so continuity reports an open at this setting.`;
      } else if (probeSource === "pin" || probeSource === "pins") {
        value = "OL";
        description =
          probeSource === "pins"
            ? `Open: no conductor under 50 Ω bridges ${leadA} and ${leadB}, so the meter holds OL.`
            : pullUpPath
              ? `No beep: the only path from this pin is the ${formatOhms(pullUpPath.ohms)} pull-up to the rail, which is far above the 50 Ω threshold and does not reach ground.`
              : "Open: no conductor reaches from this pin to ground, so the meter holds OL.";
      } else if (partProbe) {
        value = "OL";
        description = `Open: nothing under 50 Ω bridges the probes on ${probeLabel}.`;
      } else {
        value = loopLive ? `${BALLAST_OHMS} Ω` : "OL";
        description = loopLive
          ? "The 5 V → GND loop does conduct, but through 221 Ω of ballast — above the 50 Ω beep threshold."
          : "Open loop: no conductor under 50 Ω between the probes, so the meter holds OL until the circuit is closed.";
      }
    }

    return { type: dmmMode, value, description, probe: probeLabel };
  }, [
    dmmMode,
    dmmProbeB,
    jumperWires,
    sceneObjects,
    selectedObj,
    selectedTracePin,
    selectedWire,
    simulationDiagnostic,
  ]);

  const tracedEndpoints = useMemo((): TracedEndpoint[] => {
    if (!selectedTracePin) return [];
    return tracePinConnections(
      selectedTracePin.compId,
      selectedTracePin.pinId,
      jumperWires,
      sceneObjects
    );
  }, [selectedTracePin, jumperWires, sceneObjects]);

  useEffect(() => {
    if (selectedWire) {
      const p0 = new THREE.Vector3(...selectedWire.fromPos);
      const p3 = new THREE.Vector3(...selectedWire.toPos);
      const mid = new THREE.Vector3(
        (p0.x + p3.x) / 2,
        Math.max(p0.y, p3.y) + (selectedWire.sagHeight || 1.2) * 0.7,
        (p0.z + p3.z) / 2
      );
      wireMidpoint3DRef.current = mid;
    } else {
      wireMidpoint3DRef.current = null;
    }
  }, [selectedWire]);

  // Load Project preset from URL query parameter (?project=<id>)
  useEffect(() => {
    if (typeof window === "undefined") return;

    let lastLoadedProject = "";

    const checkAndLoadPreset = () => {
      const params = new URLSearchParams(window.location.search);
      const projectId = params.get("project");
      if (projectId && projectId !== lastLoadedProject) {
        lastLoadedProject = projectId;
        // Canonical projects are managed by getAdapted3DProject loader
        if (getAdapted3DProject(projectId)) {
          return;
        }
        const matched = CIRCUIT_PRESETS.find(
          (p) => p.id === projectId || p.id.toLowerCase() === projectId.toLowerCase()
        );
        if (matched) {
          setSceneObjects(matched.objects);
          setJumperWires(matched.wires);
          setActivePresetId(matched.id);
          if (matched.objects.length > 0) {
            setSelectedId(matched.objects[matched.objects.length - 1].id);
          }
          notify(`Loaded Project: ${matched.name}`);
        }
      }
    };

    checkAndLoadPreset();
    const interval = setInterval(checkAndLoadPreset, 250);
    return () => clearInterval(interval);
  }, []);

  // =============================================================================
  // SIMULATION CLOCK & AUTHENTIC HARDWARE EMULATION (STEP 6)
  // =============================================================================

  useEffect(() => {
    if (isSimulating) {
      simTimerRef.current = setInterval(() => {
        setSimSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      if (simTimerRef.current) clearInterval(simTimerRef.current);
      setSimSeconds(0);
    }
    return () => {
      if (simTimerRef.current) clearInterval(simTimerRef.current);
    };
  }, [isSimulating]);

  // Update dynamic component states based on AUTHENTIC SIMULATION RESULTS
  useEffect(() => {
    // 1. Arduino ON & L LED status (powers on when simulation runs, unless dead short circuit exists)
    const hasShortCircuit = simulationDiagnostic.alerts.some((a) => a.type === "short-circuit");
    if (arduinoOnLedRef.current) {
      const mat = arduinoOnLedRef.current.material as THREE.MeshStandardMaterial;
      if (isSimulating && !hasShortCircuit) {
        mat.emissive.setHex(0x22c55e); // Green glow
      } else {
        mat.emissive.setHex(0x000000);
      }
    }

    if (arduinoL_LedRef.current) {
      const mat = arduinoL_LedRef.current.material as THREE.MeshStandardMaterial;
      if (isSimulating && !hasShortCircuit) {
        mat.emissive.setHex(0xf59e0b); // Amber Pin 13 glow
      } else {
        mat.emissive.setHex(0x000000);
      }
    }

    // 2. Red Breadboard LED illumination (ONLY lights up if netlist closed loop is verified!)
    const shouldLedLight = isSimulating && simulationDiagnostic.ledConducting && !hasShortCircuit;
    if (ledMeshRef.current) {
      const mat = ledMeshRef.current.material as THREE.MeshStandardMaterial;
      if (shouldLedLight) {
        mat.emissive.setHex(0xff1111);
        mat.color.setHex(0xff3333);
        if (ledGlowLightRef.current) ledGlowLightRef.current.intensity = 1.8;
      } else {
        mat.emissive.setHex(0x000000);
        mat.color.setHex(0xcc2222);
        if (ledGlowLightRef.current) ledGlowLightRef.current.intensity = 0;
      }
    }
  }, [isSimulating, simulationDiagnostic]);

  // Studio backdrop: soft radial falloff so the room has depth instead of one flat grey
  const getBackdropTexture = useCallback((): THREE.CanvasTexture | null => {
    if (typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    const vertical = ctx.createLinearGradient(0, 0, 0, canvas.height);
    vertical.addColorStop(0, "#2f3846");
    vertical.addColorStop(0.55, "#1b2028");
    vertical.addColorStop(1, "#0e1116");
    ctx.fillStyle = vertical;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.globalCompositeOperation = "lighter";
    const glow = ctx.createRadialGradient(512, 250, 20, 512, 250, 470);
    glow.addColorStop(0, "rgba(150, 175, 210, 0.30)");
    glow.addColorStop(0.45, "rgba(96, 118, 150, 0.12)");
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = "source-over";

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }, []);

  const getContactShadowTexture = useCallback((): THREE.CanvasTexture | null => {
    if (contactShadowTextureRef.current) return contactShadowTextureRef.current;
    if (typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const grad = ctx.createRadialGradient(128, 128, 6, 128, 128, 128);
    grad.addColorStop(0, "rgba(0,0,0,0.55)");
    grad.addColorStop(0.45, "rgba(0,0,0,0.28)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    contactShadowTextureRef.current = texture;
    return texture;
  }, []);

  const getEsdMatTexture = useCallback((): THREE.CanvasTexture | null => {
    if (typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    canvas.width = 1536;
    canvas.height = 960;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // ESD anti-static matte rubber base (charcoal-green)
    ctx.fillStyle = "#232e28";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle surface grain
    ctx.fillStyle = "rgba(255,255,255,0.015)";
    for (let y = 0; y < canvas.height; y += 8) {
      for (let x = (y % 16 === 0 ? 0 : 4); x < canvas.width; x += 8) {
        ctx.fillRect(x, y, 2, 2);
      }
    }

    // Fine rubber speckle: reads as real mat texture under a raking key light
    for (let i = 0; i < 26000; i++) {
      const gx = (i * 7919) % canvas.width;
      const gy = (i * 104729) % canvas.height;
      ctx.fillStyle = i % 3 === 0 ? "rgba(0,0,0,0.10)" : "rgba(255,255,255,0.045)";
      ctx.fillRect(gx, gy, 1, 1);
    }

    // Precision metric grid (minor & major lines)
    const cols = 30;
    const rows = 18;
    const cellW = canvas.width / cols;
    const cellH = canvas.height / rows;

    ctx.strokeStyle = "rgba(134, 239, 172, 0.045)";
    ctx.lineWidth = 1;
    for (let c = 1; c < cols; c++) {
      const x = c * cellW;
      ctx.beginPath();
      ctx.moveTo(x, 24);
      ctx.lineTo(x, canvas.height - 24);
      ctx.stroke();
    }
    for (let r = 1; r < rows; r++) {
      const y = r * cellH;
      ctx.beginPath();
      ctx.moveTo(24, y);
      ctx.lineTo(canvas.width - 24, y);
      ctx.stroke();
    }

    // Major 5cm grid accents
    ctx.strokeStyle = "rgba(134, 239, 172, 0.10)";
    ctx.lineWidth = 1.5;
    for (let c = 5; c < cols; c += 5) {
      const x = c * cellW;
      ctx.beginPath();
      ctx.moveTo(x, 24);
      ctx.lineTo(x, canvas.height - 24);
      ctx.stroke();
    }
    for (let r = 5; r < rows; r += 5) {
      const y = r * cellH;
      ctx.beginPath();
      ctx.moveTo(24, y);
      ctx.lineTo(canvas.width - 24, y);
      ctx.stroke();
    }

    // Large-scale mottling: a uniform mat reads as a flat colour fill on screen
    for (let i = 0; i < 16; i++) {
      const mx = ((i * 613) % canvas.width);
      const my = ((i * 947) % canvas.height);
      const mr = 120 + ((i * 53) % 160);
      const blotch = ctx.createRadialGradient(mx, my, 0, mx, my, mr);
      blotch.addColorStop(0, i % 2 === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.05)");
      blotch.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = blotch;
      ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
    }

    // Outer technical border
    ctx.strokeStyle = "rgba(167, 243, 208, 0.14)";
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

    // ESD Corner Label & Ground Snap Icon
    ctx.fillStyle = "rgba(167, 243, 208, 0.20)";
    ctx.font = "bold 13px monospace";
    ctx.fillText("ESD SAFE  •  10⁶–10⁹ Ω/sq", 42, canvas.height - 26);

    // Ground snap circle (top-left)
    ctx.strokeStyle = "rgba(250, 204, 21, 0.45)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(64, 60, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(250, 204, 21, 0.55)";
    ctx.font = "bold 14px monospace";
    ctx.fillText("ESD GND", 86, 65);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }, []);

  // =============================================================================
  // PROCEDURAL THREE.JS 3D MODELS
  // =============================================================================

  // =============================================================================
  // PROCEDURAL HIGH-RESOLUTION TEXTURES (CACHED FOR 60FPS)
  // =============================================================================

  // Real silkscreen artwork for the Arduino Uno R3 top face.
  // The GLB only carries plain white bars, so this decal supplies the writing
  // that makes a board legible: pin names, DIGITAL/POWER/ANALOG IN legends,
  // the infinity mark, IC labels and component outlines.
  // Small reusable silkscreen generator for procedural parts
  const makeSilkTexture = useCallback(
    (
      widthCm: number,
      heightCm: number,
      draw: (ctx: CanvasRenderingContext2D, W: number, H: number) => void,
      pxPerCm = 220
    ): THREE.CanvasTexture | null => {
      if (typeof document === "undefined") return null;
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(128, Math.round(widthCm * pxPerCm));
      canvas.height = Math.max(128, Math.round(heightCm * pxPerCm));
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      draw(ctx, canvas.width, canvas.height);
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      // Mipmaps + high anisotropy keep small silk from shimmering when foreshortened
      texture.anisotropy = 16;
      texture.generateMipmaps = true;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      return texture;
    },
    []
  );

  const getArduinoSilkscreenTexture = useCallback((): THREE.CanvasTexture | null => {
    // 6.86 cm board at 298 px/cm, so the glyph sizes below map to real silk
    return makeSilkTexture(6.86, 5.34, (ctx, W, H) => {
      const PX_PER_CM = W / 6.86;
      const toX = (cm: number) => (cm + 3.43) * PX_PER_CM;
      const toY = (cm: number) => (cm + 2.67) * PX_PER_CM;

        const ink = "rgba(238, 246, 242, 0.95)";
        const dim = "rgba(226, 240, 235, 0.55)";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        // --- copper traces under the mask (subtle) ---
        ctx.strokeStyle = "rgba(0, 255, 220, 0.10)";
        ctx.lineWidth = 4;
        for (let i = 0; i < 16; i++) {
          ctx.beginPath();
          ctx.moveTo(toX(-3.1 + i * 0.4), toY(-2.1));
          ctx.lineTo(toX(-2.9 + i * 0.4), toY(1.9));
          ctx.stroke();
        }
        ctx.strokeStyle = "rgba(0, 0, 0, 0.16)";
        ctx.lineWidth = 5;
        for (let i = 0; i < 22; i++) {
          ctx.beginPath();
          ctx.moveTo(toX(-2.6 + i * 0.24), toY(1.9));
          ctx.lineTo(toX(-2.4 + i * 0.24), toY(0.2));
          ctx.stroke();
        }

        // --- board border ---
        ctx.strokeStyle = dim;
        ctx.lineWidth = 4;
        ctx.strokeRect(toX(-3.25), toY(-2.55), 6.5 * PX_PER_CM, 5.1 * PX_PER_CM);

        // --- infinity mark + ARDUINO ---
        ctx.strokeStyle = ink;
        ctx.lineWidth = 10;
        const logoX = toX(-0.6);
        const logoY = toY(2.32);
        const r = 0.20 * PX_PER_CM;
        ctx.beginPath();
        ctx.arc(logoX - r * 0.8, logoY, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(logoX + r * 0.8, logoY, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = ink;
        // Real Uno silk is roughly 0.9–1.2 mm for pin text and ~2.5 mm for the wordmark
        ctx.font = "bold 62px Helvetica, Arial, sans-serif";
        ctx.textAlign = "left";
        ctx.fillText("ARDUINO", toX(-0.05), toY(2.32));
        ctx.font = "bold 34px Helvetica, Arial, sans-serif";
        ctx.fillText("UNO", toX(-0.05), toY(1.86));
        ctx.textAlign = "center";
        ctx.font = "bold 26px Helvetica, Arial, sans-serif";
        ctx.fillText("R3", toX(2.55), toY(1.95));

        // --- header legends ---
        ctx.fillStyle = ink;
        ctx.font = "bold 24px Helvetica, Arial, sans-serif";
        ctx.fillText("DIGITAL (PWM~)", toX(0.5), toY(-2.58));
        ctx.fillText("POWER", toX(-1.05), toY(2.58));
        ctx.fillText("ANALOG IN", toX(1.15), toY(2.58));
        ctx.font = "bold 17px Helvetica, Arial, sans-serif";
        ctx.fillText("ICSP", toX(2.80), toY(-0.42));
        ctx.fillText("ICSP2", toX(-2.60), toY(-0.72));
        ctx.fillText("RESET", toX(-2.30), toY(-2.05));

        // --- digital pin numbers (header at z=-2.35, labels toward the edge) ---
        const digitalPins = [
          { label: "D13", x: -1.60 }, { label: "D12", x: -1.35 }, { label: "D11", x: -1.09 },
          { label: "D10", x: -0.84 }, { label: "D9", x: -0.59 }, { label: "D8", x: -0.33 },
          { label: "D7", x: 0.90 }, { label: "D6", x: 1.15 }, { label: "D5", x: 1.41 },
          { label: "D4", x: 1.66 }, { label: "D3", x: 1.92 }, { label: "D2", x: 2.17 },
        ];
        ctx.font = "bold 22px Helvetica, Arial, sans-serif";
        digitalPins.forEach(({ label, x }) => {
          ctx.fillText(label, toX(x), toY(-2.02));
        });
        ctx.fillText("TX", toX(-1.20), toY(-1.98));
        ctx.fillText("RX", toX(-0.95), toY(-1.98));

        // --- power + analog pin labels (header at z=+2.35) ---
        const powerPins = [
          { label: "3.3V", x: -1.60 }, { label: "5V", x: -1.09 }, { label: "GND", x: -0.59 },
          { label: "VIN", x: -0.08 }, { label: "A0", x: 0.50 }, { label: "A1", x: 0.76 },
          { label: "A2", x: 1.02 }, { label: "A3", x: 1.27 }, { label: "A4", x: 1.53 },
          { label: "A5", x: 1.79 },
        ];
        ctx.font = "bold 22px Helvetica, Arial, sans-serif";
        powerPins.forEach(({ label, x }) => {
          ctx.fillText(label, toX(x), toY(2.00));
        });

        // --- component outlines & part labels ---
        ctx.strokeStyle = dim;
        ctx.lineWidth = 4;
        ctx.strokeRect(toX(-1.20), toY(0.42), 3.6 * PX_PER_CM, 0.96 * PX_PER_CM);
        ctx.fillStyle = ink;
        ctx.font = "bold 21px Helvetica, Arial, sans-serif";
        ctx.fillText("ATmega328P", toX(0.60), toY(1.62));
        ctx.font = "bold 14px Helvetica, Arial, sans-serif";
        ctx.fillText("16.000 MHz", toX(-0.80), toY(0.62));
        ctx.fillText("AMS1117 5.0", toX(-1.80), toY(1.28));
        ctx.fillText("ATmega16U2", toX(-1.40), toY(-0.35));
        ctx.fillText("L", toX(-0.55), toY(-1.55));
        ctx.fillText("ON", toX(2.55), toY(0.62));
        ctx.fillText("AREF", toX(-1.98), toY(1.60));
        ctx.fillText("USB", toX(-2.55), toY(-1.05));

    });
  }, [makeSilkTexture]);

const getBreadboardTexture = useCallback((): THREE.CanvasTexture | null => {
    if (typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 760;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    // Cream-white body background
    ctx.fillStyle = "#e6e2d4";
    ctx.fillRect(0, 0, 1200, 760);
    // Red + Rail Top (22px: 4px mapped to ~0.3mm on the board and vanished)
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(80, 50);
    ctx.lineTo(1120, 50);
    ctx.stroke();
    ctx.fillStyle = "#ef4444";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText("+", 50, 58);
    ctx.fillText("+", 1135, 58);
    // Blue - Rail Top
    ctx.strokeStyle = "#3b82f6";
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(80, 95);
    ctx.lineTo(1120, 95);
    ctx.stroke();
    ctx.fillStyle = "#3b82f6";
    ctx.fillText("-", 54, 102);
    ctx.fillText("-", 1138, 102);
    // Blue - Rail Bottom
    ctx.strokeStyle = "#3b82f6";
    ctx.beginPath();
    ctx.moveTo(80, 665);
    ctx.lineTo(1120, 665);
    ctx.stroke();
    ctx.fillStyle = "#3b82f6";
    ctx.fillText("-", 54, 672);
    ctx.fillText("-", 1138, 672);
    // Red + Rail Bottom
    ctx.strokeStyle = "#ef4444";
    ctx.beginPath();
    ctx.moveTo(80, 710);
    ctx.lineTo(1120, 710);
    ctx.stroke();
    ctx.fillStyle = "#ef4444";
    ctx.fillText("+", 50, 718);
    ctx.fillText("+", 1135, 718);
    // Center divider trough (DIP channel)
    ctx.fillStyle = "#e2e2d8";
    ctx.fillRect(70, 365, 1060, 30);
    ctx.strokeStyle = "#d4d4cb";
    ctx.lineWidth = 2;
    ctx.strokeRect(70, 365, 1060, 30);
    // Socket hole drawing helper
    const drawSocket = (x: number, y: number) => {
        ctx.fillStyle = "#dfdfd5";
        ctx.fillRect(x - 6, y - 6, 12, 12);
        ctx.fillStyle = "#1e1e24";
        ctx.fillRect(x - 4, y - 4, 8, 8);
        ctx.fillStyle = "#52525b";
        ctx.fillRect(x - 2, y - 2, 4, 4);
    };
    const colSpacing = 34;
    const startX = 105;
    // Power rail sockets (groups of 5)
    for(let c = 0; c < 30; c++){
        const gap = Math.floor(c / 5) * 8;
        const x = startX + c * colSpacing + gap;
        drawSocket(x, 50);
        drawSocket(x, 95);
        drawSocket(x, 665);
        drawSocket(x, 710);
    }
    // Row numbers & Column letters
    ctx.fillStyle = "#71717a";
    ctx.font = "bold 16px monospace";
    for(let c = 0; c < 30; c++){
        const colNum = c + 1;
        const gap = Math.floor(c / 5) * 8;
        const x = startX + c * colSpacing + gap;
        if (colNum === 1 || colNum % 5 === 0) {
            const numStr = colNum.toString();
            ctx.fillText(numStr, x - numStr.length * 4, 135);
            ctx.fillText(numStr, x - numStr.length * 4, 630);
        }
        // Terminal tie points: Top block (a-e)
        const topY = [
            165,
            205,
            245,
            285,
            325
        ];
        topY.forEach((y) => drawSocket(x, y));
        // Terminal tie points: Bottom block (f-j)
        const botY = [
            435,
            475,
            515,
            555,
            595
        ];
        botY.forEach((y) => drawSocket(x, y));
    }
    // Row letters on edges
    const lettersTop = [
        "a",
        "b",
        "c",
        "d",
        "e"
    ];
    const topY = [
        170,
        210,
        250,
        290,
        330
    ];
    lettersTop.forEach((ltr, i) => {
        ctx.fillText(ltr, 75, topY[i]);
        ctx.fillText(ltr, 1140, topY[i]);
    });
    const lettersBot = [
        "f",
        "g",
        "h",
        "i",
        "j"
    ];
    const botY = [
        440,
        480,
        520,
        560,
        600
    ];
    lettersBot.forEach((ltr, i) => {
        ctx.fillText(ltr, 75, botY[i]);
        ctx.fillText(ltr, 1140, botY[i]);
    });
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = 8;
    return texture;
  }, []);

  // Helper to construct realistic female header strip with pin sockets
  const createHeaderStrip = (pinCount: number, x: number, z: number): THREE.Group => {
    const headerGroup = new THREE.Group();
    const pitch = 0.28;
    const totalLength = pinCount * pitch;

    const bodyGeo = new THREE.BoxGeometry(totalLength, 0.55, 0.32);
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.8 });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 0.45;
    body.castShadow = true;
    headerGroup.add(body);

    const holeGeo = new THREE.BoxGeometry(0.14, 0.05, 0.14);
    const holeMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.5 });
    const pinMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.9, roughness: 0.2 });

    for (let i = 0; i < pinCount; i++) {
      const pinX = -totalLength / 2 + pitch * (i + 0.5);
      const hole = new THREE.Mesh(holeGeo, holeMat);
      hole.position.set(pinX, 0.73, 0);
      headerGroup.add(hole);

      const contact = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.06), pinMat);
      contact.position.set(pinX, 0.72, 0);
      headerGroup.add(contact);
    }

    headerGroup.position.set(x, 0, z);
    return headerGroup;
  };

  // =============================================================================
  // PROCEDURAL THREE.JS 3D MODELS
  // =============================================================================

  const create3DModel = useCallback((obj: SceneObjectData): THREE.Group => {
    const group = new THREE.Group();
    group.name = obj.id;

    switch (obj.type) {
      case "generic_breakout": {
        const breakout = obj.genericBreakout || {
          isGenericBreakout: true,
          width: 2.6,
          height: 0.3,
          depth: 2.6,
          pinPitch: 0.6,
          colorHex: "#1e293b",
          headers: [],
        };

        const w = breakout.width || 2.6;
        const h = breakout.height || 0.3;
        const d = breakout.depth || 2.6;

        // 1. Dark Blue / Navy PCB Substrate
        const pcbGeo = new THREE.BoxGeometry(w, h, d);
        const pcbMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(breakout.colorHex || "#0f172a"),
          roughness: 0.4,
          metalness: 0.1,
        });

        // Top silkscreen label texture
        const labelTex = createBreakoutLabelTexture(obj.name, obj.designator);
        const topMat = labelTex
          ? new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.4 })
          : pcbMat;

        const pcbMaterials = [pcbMat, pcbMat, topMat, pcbMat, pcbMat, pcbMat];
        const pcb = new THREE.Mesh(pcbGeo, pcbMaterials);
        pcb.position.y = h / 2;
        pcb.castShadow = true;
        group.add(pcb);

        // 2. Physical Metallic Pin Terminals
        const pinMat = new THREE.MeshStandardMaterial({
          color: 0xeab308, // Gold metallic header pins
          metalness: 0.9,
          roughness: 0.2,
        });
        const collarMat = new THREE.MeshStandardMaterial({
          color: 0x18181b, // Black plastic insulator collar
          roughness: 0.8,
        });

        const pinList = obj.pins || [];
        for (const p of pinList) {
          // Black square plastic insulator collar
          const collar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.22), collarMat);
          collar.position.set(p.relPos[0], h + 0.06, p.relPos[2]);
          group.add(collar);

          // Metallic square pin terminal protruding upward
          const pinStud = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.08), pinMat);
          pinStud.position.set(p.relPos[0], h + 0.20, p.relPos[2]);
          pinStud.castShadow = true;
          group.add(pinStud);
        }

        // 3. Small green power indicator LED dot
        const ledGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.04, 12);
        const ledMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x15803d });
        const pwrLed = new THREE.Mesh(ledGeo, ledMat);
        pwrLed.position.set(-w / 2 + 0.25, h + 0.02, -d / 2 + 0.25);
        group.add(pwrLed);

        break;
      }

      case "arduino": {
        const realisticModel = instantiateModel("arduino");
        if (realisticModel) {
          realisticModel.traverse((child) => {
            const mesh = child as THREE.Mesh;
            if (!mesh.isMesh) return;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
          });
          // Real boards read glossy: solder mask and header pins catch the room
          forEachStandardMaterial(realisticModel, (mat) => {
            mat.envMapIntensity = 1.6;
            if (mat.metalness !== undefined && mat.metalness < 0.2) {
              mat.roughness = Math.min(mat.roughness ?? 0.5, 0.42);
            }
          });

          group.add(realisticModel);
          group.userData.isRealisticModel = true;

          // The GLB carries no printed text, so stamp the artwork on the PCB top
          addSilkDecal(group, getArduinoSilkscreenTexture(), 6.86, 5.34, [0, 0.2035, 0], true);

          // Wire up LED references for simulator indicator feedback
          const onLedGroup = realisticModel.getObjectByName("LED_ON_Power");
          if (onLedGroup) {
            const lens = onLedGroup.children.find((c) => (c as THREE.Mesh).isMesh);
            if (lens) arduinoOnLedRef.current = lens as THREE.Mesh;
          }
          const lLedGroup = realisticModel.getObjectByName("LED_L_Pin13");
          if (lLedGroup) {
            const lens = lLedGroup.children.find((c) => (c as THREE.Mesh).isMesh);
            if (lens) arduinoL_LedRef.current = lens as THREE.Mesh;
          }
          break;
        }

        // Fallback only if the GLB is missing: a plain PCB that still carries silk
        const pcb = new THREE.Mesh(
          new THREE.BoxGeometry(6.86, 0.2, 5.34),
          new THREE.MeshStandardMaterial({ color: 0x00878a, roughness: 0.35 })
        );
        pcb.position.y = 0.1;
        pcb.castShadow = true;
        group.add(pcb);
        group.add(
          createHeaderStrip(10, -0.98, -2.35),
          createHeaderStrip(8, 1.7, -2.35),
          createHeaderStrip(8, -0.98, 2.35),
          createHeaderStrip(6, 1.42, 2.35)
        );
        addSilkDecal(group, getArduinoSilkscreenTexture(), 6.86, 5.34, [0, 0.202, 0], true);
        break;
      }

      case "breadboard": {
        // Multi-material Solderless Breadboard with detailed tie-point grid
        const chassisGeo = new RoundedBoxGeometry(9.2, 0.85, 5.8, 3, 0.14);
        const chassisBaseMat = new THREE.MeshStandardMaterial({
          color: 0xdedac9,
          roughness: 0.42,
          metalness: 0.03,
          envMapIntensity: 1.2,
        });
        const bbTex = getBreadboardTexture();
        const chassisTopMat = bbTex
          ? new THREE.MeshStandardMaterial({ map: bbTex, roughness: 0.4, envMapIntensity: 1.25 })
          : chassisBaseMat;

        const chassisMaterials = [
          chassisBaseMat,
          chassisBaseMat,
          chassisTopMat, // Top face with tie points & silk
          chassisBaseMat,
          chassisBaseMat,
          chassisBaseMat,
        ];

        const chassis = new THREE.Mesh(chassisGeo, chassisMaterials);
        chassis.position.y = 0.42;
        chassis.castShadow = true;
        group.add(chassis);

        // Side interlocking puzzle tabs
        const tabGeo = new THREE.BoxGeometry(0.3, 0.6, 0.8);
        const tab1 = new THREE.Mesh(tabGeo, chassisBaseMat);
        tab1.position.set(4.75, 0.35, -1.5);
        group.add(tab1);
        const tab2 = new THREE.Mesh(tabGeo, chassisBaseMat);
        tab2.position.set(4.75, 0.35, 1.5);
        group.add(tab2);

        // Recessed centre trough between the two hole fields
        const trough = new THREE.Mesh(
          new RoundedBoxGeometry(8.4, 0.12, 0.42, 2, 0.05),
          new THREE.MeshStandardMaterial({ color: 0x4b473c, roughness: 0.8 })
        );
        trough.position.set(0, 0.82, 0);
        trough.receiveShadow = true;
        group.add(trough);

        break;
      }

      case "button": {
        // Realistic DIP-4 Tactile Pushbutton
        const bodyGeo = new RoundedBoxGeometry(1.2, 0.45, 1.2, 2, 0.07);
        const bodyMat = new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.62, envMapIntensity: 1.3 });
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.y = 0.22;
        body.castShadow = true;
        group.add(body);

        // Stainless steel metal top cover with rolled edge
        const topCover = new THREE.Mesh(
          new RoundedBoxGeometry(1.18, 0.06, 1.18, 2, 0.05),
          new THREE.MeshStandardMaterial({ color: 0xd7d9de, metalness: 0.92, roughness: 0.22, envMapIntensity: 1.6 })
        );
        topCover.position.y = 0.46;
        topCover.castShadow = true;
        group.add(topCover);

        // Tactile snap dome button plunger
        const capGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.30, 24);
        const capMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.4 });
        const cap = new THREE.Mesh(capGeo, capMat);
        cap.position.y = 0.62;
        group.add(cap);

        // 4 Gull-wing metallic contact pins inserting into breadboard
        const pinMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.95, roughness: 0.15 });
        const pinGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.40, 8);
        const pinPositions = [
          [-0.5, 0.1, -0.4],
          [0.5, 0.1, -0.4],
          [-0.5, 0.1, 0.4],
          [0.5, 0.1, 0.4],
        ];
        pinPositions.forEach(([px, py, pz]) => {
          const pin = new THREE.Mesh(pinGeo, pinMat);
          pin.position.set(px, py, pz);
          group.add(pin);
        });

        break;
      }

      case "led": {
        // Realistic 5mm Indicator LED with translucent dome, internal lead frame, and metal legs
        const domeMat = new THREE.MeshPhysicalMaterial({
          color: 0xb91c1c,
          emissive: 0x3b0a0a,
          emissiveIntensity: 0.35,
          roughness: 0.12,
          metalness: 0,
          transmission: 0.35,
          thickness: 0.8,
          ior: 1.49,
          clearcoat: 1,
          clearcoatRoughness: 0.06,
          transparent: true,
          opacity: 0.92,
          envMapIntensity: 1.6,
        });

        // 1. Flanged base rim with flat notch on cathode side
        const baseGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.14, 24);
        const baseMesh = new THREE.Mesh(baseGeo, domeMat);
        baseMesh.position.y = 0.55;
        group.add(baseMesh);

        // 2. Main cylindrical body
        const cylGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.55, 24);
        const cyl = new THREE.Mesh(cylGeo, domeMat);
        cyl.position.y = 0.85;
        group.add(cyl);

        // 3. Top hemisphere dome
        const domeGeo = new THREE.SphereGeometry(0.48, 24, 24, 0, Math.PI * 2, 0, Math.PI / 2);
        const dome = new THREE.Mesh(domeGeo, domeMat);
        dome.position.y = 1.12;
        group.add(dome);
        ledMeshRef.current = dome;

        // 4. Internal lead frame (Visible inside the translucent resin)
        const frameMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.9, roughness: 0.2 });

        // Anvil (Cathode wedge cup)
        const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.25, 0.06), frameMat);
        anvil.position.set(0.12, 0.95, 0);
        group.add(anvil);

        // Post (Anode slender column)
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.06), frameMat);
        post.position.set(-0.12, 0.93, 0);
        group.add(post);

        // Miniature semiconductor die on anvil cup
        const die = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.06, 0.08),
          new THREE.MeshStandardMaterial({ color: 0xfef08a })
        );
        die.position.set(0.10, 1.05, 0);
        group.add(die);

        // Dynamic radiant point light
        const glowLight = new THREE.PointLight(0xff2222, 0, 4);
        glowLight.position.set(0, 1.25, 0);
        group.add(glowLight);
        ledGlowLightRef.current = glowLight;

        // 5. Metallic silver leads extending down into breadboard
        const leadMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.95, roughness: 0.15 });

        // Anode lead (+) - longer lead
        const lAnode = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 8), leadMat);
        lAnode.position.set(-0.15, 0.05, 0);
        group.add(lAnode);

        // Cathode lead (-) - shorter lead with flat flange notch
        const lCathode = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.95, 8), leadMat);
        lCathode.position.set(0.15, 0.12, 0);
        group.add(lCathode);

        break;
      }

      case "resistor": {
        // Realistic Contoured Metal-Film Resistor (220Ω: Red-Red-Brown-Gold)
        const bodyMat = new THREE.MeshStandardMaterial({ color: 0xd8b888, roughness: 0.35 });

        // Central cylinder
        const centerGeo = new THREE.CylinderGeometry(0.25, 0.25, 1.1, 24);
        const centerMesh = new THREE.Mesh(centerGeo, bodyMat);
        centerMesh.rotation.z = Math.PI / 2;
        centerMesh.position.y = 0.55;
        centerMesh.castShadow = true;
        group.add(centerMesh);

        // Bulbous contoured end lobes
        const lobeGeo = new THREE.SphereGeometry(0.29, 20, 20);
        const leftLobe = new THREE.Mesh(lobeGeo, bodyMat);
        leftLobe.position.set(-0.55, 0.55, 0);
        leftLobe.scale.set(0.65, 1, 1);
        group.add(leftLobe);

        const rightLobe = new THREE.Mesh(lobeGeo, bodyMat);
        rightLobe.position.set(0.55, 0.55, 0);
        rightLobe.scale.set(0.65, 1, 1);
        group.add(rightLobe);

        // 4 Color Code Bands (220Ω ±5%)
        const bandMatRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 });
        const bandMatBrown = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.3 });
        const bandMatGold = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85, roughness: 0.25 });

        const bands = [
          { x: -0.40, mat: bandMatRed },   // Band 1: 2
          { x: -0.16, mat: bandMatRed },   // Band 2: 2
          { x: 0.08, mat: bandMatBrown },  // Multiplier: ×10
          { x: 0.42, mat: bandMatGold },   // Tolerance: ±5%
        ];

        bands.forEach(({ x, mat }) => {
          const bandGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.10, 24);
          const bMesh = new THREE.Mesh(bandGeo, mat);
          bMesh.rotation.z = Math.PI / 2;
          bMesh.position.set(x, 0.55, 0);
          group.add(bMesh);
        });

        // Realistic axial metallic leads that emerge and bend downward 90° into breadboard
        const leadMat = new THREE.MeshStandardMaterial({ color: 0xe4e4e7, metalness: 0.95, roughness: 0.15 });

        // Left lead (emerges from resistor and bends downward into breadboard row)
        const leftCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.6, 0.55, 0),
          new THREE.Vector3(-1.2, 0.55, 0),
          new THREE.Vector3(-1.2, 0.05, 0),
        ]);
        const leftLead = new THREE.Mesh(new THREE.TubeGeometry(leftCurve, 16, 0.035, 8, false), leadMat);
        group.add(leftLead);

        // Right lead
        const rightCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.6, 0.55, 0),
          new THREE.Vector3(1.2, 0.55, 0),
          new THREE.Vector3(1.2, 0.05, 0),
        ]);
        const rightLead = new THREE.Mesh(new THREE.TubeGeometry(rightCurve, 16, 0.035, 8, false), leadMat);
        group.add(rightLead);

        break;
      }

      case "servo": {
        // SG90 Micro Servo
        const bodyGeo = new RoundedBoxGeometry(2.3, 2.2, 1.2, 3, 0.14);
        const bodyMat = new THREE.MeshPhysicalMaterial({
          color: 0x1e4fd8,
          roughness: 0.28,
          metalness: 0.04,
          clearcoat: 0.5,
          clearcoatRoughness: 0.25,
          transparent: true,
          opacity: 0.9,
          envMapIntensity: 1.7,
        });
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.y = 1.1;
        body.castShadow = true;
        group.add(body);

        // Gear train visible through the translucent case
        const gearMat = new THREE.MeshStandardMaterial({ color: 0xe8e6df, roughness: 0.55 });
        [
          [-0.55, 1.15, 0, 0.42],
          [0.05, 0.95, 0, 0.3],
          [0.55, 1.35, 0, 0.34],
        ].forEach(([gx, gy, gz, gr]) => {
          const gear = new THREE.Mesh(new THREE.CylinderGeometry(gr, gr, 0.16, 14), gearMat);
          gear.rotation.x = Math.PI / 2;
          gear.position.set(gx, gy, gz);
          group.add(gear);
        });

        // Case screws
        const screwMat = new THREE.MeshStandardMaterial({ color: 0xc7ccd4, metalness: 0.9, roughness: 0.28 });
        [-2.55, 2.55].forEach((sx) => {
          const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 12), screwMat);
          screw.position.set(sx, 1.62, 0);
          group.add(screw);
        });

        // Mounting tabs
        const tabGeo = new THREE.BoxGeometry(3.2, 0.15, 1.18);
        const tab = new THREE.Mesh(tabGeo, bodyMat);
        tab.position.y = 1.6;
        group.add(tab);

        // Output Gear Tower & Rotating Horn
        const hornGroup = new THREE.Group();
        hornGroup.position.set(0.6, 2.55, 0);

        const shaftGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.4, 16);
        const shaftMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
        const shaft = new THREE.Mesh(shaftGeo, shaftMat);
        hornGroup.add(shaft);

        const armGeo = new THREE.BoxGeometry(2.0, 0.12, 0.38);
        const arm = new THREE.Mesh(armGeo, shaftMat);
        arm.position.y = 0.2;
        hornGroup.add(arm);

        group.add(hornGroup);
        servoArmRef.current = hornGroup;

        // Printed case label on the front face
        const servoSilk = makeSilkTexture(2.2, 1.8, (ctx, W, H) => {
          ctx.fillStyle = "rgba(245,248,255,0.96)";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = `bold ${Math.round(H * 0.26)}px Helvetica, Arial, sans-serif`;
          ctx.fillText("SG90", W * 0.5, H * 0.32);
          ctx.font = `bold ${Math.round(H * 0.12)}px Helvetica, Arial, sans-serif`;
          ctx.fillText("MICRO SERVO", W * 0.5, H * 0.55);
          ctx.fillText("4.8V - 6V", W * 0.5, H * 0.73);
        });
        addSilkDecal(group, servoSilk, 2.0, 1.7, [0, 1.15, 0.605]);

        break;
      }

      case "ultrasonic": {
        // HC-SR04 Ultrasonic Distance Sensor
        const pcbGeo = new THREE.BoxGeometry(4.5, 2.0, 0.15);
        const pcbMat = new THREE.MeshStandardMaterial({ color: 0x0284c7 });
        const pcb = new THREE.Mesh(pcbGeo, pcbMat);
        pcb.position.y = 1.0;
        group.add(pcb);

        // Dual Aluminum Acoustic Transducers (Transmitter & Receiver)
        const transMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.85, roughness: 0.25 });
        const meshMat = new THREE.MeshStandardMaterial({ color: 0x52525b, roughness: 0.9 });

        [-1.1, 1.1].forEach((tx) => {
          const trans = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.8, 24), transMat);
          trans.rotation.x = Math.PI / 2;
          trans.position.set(tx, 1.0, 0.45);
          group.add(trans);

          const screen = new THREE.Mesh(new THREE.CircleGeometry(0.70, 24), meshMat);
          screen.position.set(tx, 1.0, 0.86);
          group.add(screen);
        });

        // 4 Pin Header at bottom
        const pinMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.95 });
        for (let i = 0; i < 4; i++) {
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8), pinMat);
          p.position.set(-0.6 + i * 0.4, 0.1, 0);
          group.add(p);
        }

        // Front silkscreen: part name on the top edge, pin names below the cans
        const sonarSilk = makeSilkTexture(4.4, 1.9, (ctx, W, H) => {
          ctx.fillStyle = "rgba(255,255,255,0.95)";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = `bold ${Math.round(H * 0.115)}px Helvetica, Arial, sans-serif`;
          ctx.fillText("HC-SR04", W * 0.5, H * 0.075);
          ctx.font = `bold ${Math.round(H * 0.08)}px Helvetica, Arial, sans-serif`;
          ["VCC", "TRIG", "ECHO", "GND"].forEach((label, i) => {
            ctx.fillText(label, W * (0.36 + i * 0.093), H * 0.945);
          });
        });
        addSilkDecal(group, sonarSilk, 4.4, 1.9, [0, 1.0, 0.082]);

        break;
      }

      case "potentiometer": {
        // Rotary Potentiometer
        const potBody = new THREE.Mesh(
          new THREE.CylinderGeometry(0.8, 0.8, 0.5, 24),
          new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 })
        );
        potBody.position.y = 0.35;
        group.add(potBody);

        // Metal knurled shaft
        const shaft = new THREE.Mesh(
          new THREE.CylinderGeometry(0.25, 0.25, 0.9, 16),
          new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.95, roughness: 0.2 })
        );
        shaft.position.y = 0.85;
        group.add(shaft);

        // Value printed on the front of the blue body
        const potSilk = makeSilkTexture(0.8, 0.3, (ctx, W, H) => {
          ctx.fillStyle = "rgba(255,255,255,0.95)";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = `bold ${Math.round(H * 0.6)}px Helvetica, Arial, sans-serif`;
          ctx.fillText("10kΩ", W * 0.5, H * 0.54);
        });
        // z must clear the r = 0.8 body, otherwise the decal sits inside the mesh
        addSilkDecal(group, potSilk, 0.72, 0.28, [0, 0.40, 0.815]);

        break;
      }

      case "battery": {
        // 9V PP3 Heavy Duty Battery
        const batBody = new THREE.Mesh(
          new THREE.BoxGeometry(2.6, 4.8, 1.7),
          new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.5 })
        );
        batBody.position.y = 2.4;
        group.add(batBody);

        // Gold brand header band
        const goldBand = new THREE.Mesh(
          new THREE.BoxGeometry(2.62, 1.2, 1.72),
          new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.8, roughness: 0.3 })
        );
        goldBand.position.y = 3.8;
        group.add(goldBand);

        // Terminals
        const termMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.95 });
        const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.3, 16), termMat);
        stud.position.set(-0.6, 4.9, 0);
        group.add(stud);

        const snap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.3, 8), termMat);
        snap.position.set(0.6, 4.9, 0);
        group.add(snap);

        break;
      }

      case "oled": {
        // 0.96" SSD1306 I2C display module
        const GW = 2.7;
        const GD = 2.7;
        const GH = 0.16;

        const pcbMat = new THREE.MeshStandardMaterial({
          color: 0x0f172a,
          roughness: 0.42,
          metalness: 0.08,
          envMapIntensity: 1.45,
        });
        const pcb = new THREE.Mesh(new RoundedBoxGeometry(GW, GH, GD, 2, 0.05), pcbMat);
        pcb.position.y = GH / 2;
        pcb.castShadow = true;
        pcb.receiveShadow = true;
        group.add(pcb);

        // Glass panel with a glossy black reflection
        const glassMat = new THREE.MeshPhysicalMaterial({
          color: 0x05070a,
          roughness: 0.06,
          metalness: 0.15,
          clearcoat: 1,
          clearcoatRoughness: 0.04,
          envMapIntensity: 1.9,
        });
        const glass = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.07, 1.15), glassMat);
        glass.position.set(0, GH + 0.035, -0.42);
        glass.castShadow = true;
        group.add(glass);

        // Thin metal bezel behind the glass
        const bezel = new THREE.Mesh(
          new THREE.BoxGeometry(2.34, 0.03, 1.24),
          new THREE.MeshStandardMaterial({ color: 0x8a8f98, metalness: 0.85, roughness: 0.35 })
        );
        bezel.position.set(0, GH + 0.005, -0.42);
        group.add(bezel);

        // SSD1306 controller and passives
        const chip = new THREE.Mesh(
          new THREE.BoxGeometry(0.7, 0.10, 0.5),
          new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.45 })
        );
        chip.position.set(-0.55, GH + 0.05, 0.62);
        group.add(chip);

        // Pin header collars and gold posts
        const collarMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.7 });
        const postMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.9, roughness: 0.22 });
        (obj.pins || []).forEach((p) => {
          const collar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.24), collarMat);
          collar.position.set(p.relPos[0], GH + 0.08, p.relPos[2] - 0.1);
          group.add(collar);
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.08), postMat);
          post.position.set(p.relPos[0], GH + 0.24, p.relPos[2] - 0.1);
          post.castShadow = true;
          group.add(post);
        });

        // Silkscreen on the exposed PCB around the glass
        const oledSilk = makeSilkTexture(2.6, 2.6, (ctx, W, H) => {
          ctx.fillStyle = "rgba(235,242,255,0.95)";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = `bold ${Math.round(H * 0.062)}px Helvetica, Arial, sans-serif`;
          ctx.fillText("0.96\" OLED", W * 0.5, H * 0.72);
          ctx.font = `bold ${Math.round(H * 0.042)}px Helvetica, Arial, sans-serif`;
          ctx.fillText("SSD1306  128x64  I2C 0x3C", W * 0.5, H * 0.805);
          ctx.font = `bold ${Math.round(H * 0.04)}px Helvetica, Arial, sans-serif`;
          ["GND", "VCC", "SCL", "SDA"].forEach((label, i) => {
            ctx.fillText(label, W * (0.154 + i * 0.2307), H * 0.93);
          });
        });
        addSilkDecal(group, oledSilk, 2.6, 2.6, [0, GH + 0.006, 0], true);

        break;
      }

      case "l298n": {
        const boardW = 5.6;
        const boardD = 4.4;
        const boardH = 0.18;

        const pcbMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45, metalness: 0.06 });
        const pcb = new THREE.Mesh(new RoundedBoxGeometry(boardW, boardH, boardD, 2, 0.07), pcbMat);
        pcb.position.y = boardH / 2;
        pcb.castShadow = true;
        pcb.receiveShadow = true;
        group.add(pcb);

        // Extruded aluminium heatsink over the L298N die
        const hsMat = new THREE.MeshStandardMaterial({ color: 0x232a35, metalness: 0.78, roughness: 0.32 });
        const hsBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 2.9), hsMat);
        hsBase.position.set(0, boardH + 0.08, 0.1);
        hsBase.castShadow = true;
        group.add(hsBase);
        for (let i = 0; i < 8; i++) {
          const fin = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.95, 0.1), hsMat);
          fin.position.set(0, boardH + 0.55, -1.15 + i * 0.35);
          fin.castShadow = true;
          group.add(fin);
        }

        // Green screw terminal blocks: logic side and motor output side
        const termMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.55 });
        const termLogic = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.62, 0.7), termMat);
        termLogic.position.set(0, boardH + 0.31, -1.9);
        termLogic.castShadow = true;
        group.add(termLogic);
        [-1.35, 1.35].forEach((tx) => {
          const termOut = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.62, 0.7), termMat);
          termOut.position.set(tx, boardH + 0.31, 1.9);
          termOut.castShadow = true;
          group.add(termOut);
        });

        // Brass screw heads in the terminals
        const screwMat = new THREE.MeshStandardMaterial({ color: 0xc8a24a, metalness: 0.9, roughness: 0.3 });
        [-1.8, -1.35, -0.9, 0.9, 1.35, 1.8].forEach((sx) => {
          const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 14), screwMat);
          screw.position.set(sx, boardH + 0.64, 1.9);
          group.add(screw);
        });

        // Printed legends on the blue PCB
        const l298Silk = makeSilkTexture(boardW, boardD, (ctx, W, H) => {
          ctx.fillStyle = "rgba(240,248,255,0.94)";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = `bold ${Math.round(H * 0.1)}px Helvetica, Arial, sans-serif`;
          ctx.fillText("L298N", W * 0.5, H * 0.52);
          ctx.font = `bold ${Math.round(H * 0.045)}px Helvetica, Arial, sans-serif`;
          ctx.fillText("DUAL H-BRIDGE  •  2A PER CHANNEL", W * 0.5, H * 0.62);
          ctx.font = `bold ${Math.round(H * 0.04)}px Helvetica, Arial, sans-serif`;
          ["VCC", "GND", "5V", "IN1", "IN2", "IN3", "IN4", "ENA", "ENB"].forEach((label, i) => {
            ctx.fillText(label, W * (0.09 + i * 0.1025), H * 0.085);
          });
          ["OUT1", "OUT2", "OUT3", "OUT4"].forEach((label, i) => {
            ctx.fillText(label, W * (0.3 + i * 0.135), H * 0.92);
          });
        });
        addSilkDecal(group, l298Silk, boardW - 0.1, boardD - 0.1, [0, boardH + 0.004, 0], true);

        // Header pins with black plastic collars
        const pinMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.9, roughness: 0.22 });
        const collarMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.7 });
        (obj.pins || []).forEach((p) => {
          const collar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.22), collarMat);
          collar.position.set(p.relPos[0], boardH + 0.07, p.relPos[2]);
          group.add(collar);
          const stud = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.08), pinMat);
          stud.position.set(p.relPos[0], boardH + 0.22, p.relPos[2]);
          stud.castShadow = true;
          group.add(stud);
        });
        break;
      }

      case "gear_motor": {
        // TT gearmotor: yellow gearbox, silver can, wheel on a keyed shaft
        const gearboxMat = new THREE.MeshStandardMaterial({ color: 0xd4bb45, roughness: 0.62 });
        const gearbox = new THREE.Mesh(new RoundedBoxGeometry(3.4, 2.2, 3.0, 3, 0.18), gearboxMat);
        gearbox.position.set(0, 2.2, 0);
        gearbox.castShadow = true;
        group.add(gearbox);

        // Ribbed detail on the gearbox
        for (let i = 0; i < 3; i++) {
          const rib = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.9, 2.7), gearboxMat);
          rib.position.set(-1.2 + i * 1.2, 2.2, 0);
          group.add(rib);
        }

        const metalMat = new THREE.MeshStandardMaterial({ color: 0xc9ced6, metalness: 0.92, roughness: 0.24 });
        const can = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 2.0, 22), metalMat);
        can.rotation.z = Math.PI / 2;
        can.position.set(-2.3, 2.2, 0);
        can.castShadow = true;
        group.add(can);

        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.99, 0.99, 0.12, 22), metalMat);
        cap.rotation.z = Math.PI / 2;
        cap.position.set(-3.3, 2.2, 0);
        group.add(cap);

        // Keyed output shaft
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.3, 16), metalMat);
        shaft.rotation.z = Math.PI / 2;
        shaft.position.set(2.2, 2.2, 0);
        group.add(shaft);

        // Wheel assembly (rotates during simulation)
        const wheelGroup = new THREE.Group();
        const tyre = new THREE.Mesh(
          new THREE.CylinderGeometry(2.2, 2.2, 0.75, 36),
          new THREE.MeshStandardMaterial({ color: 0x1c1f24, roughness: 0.85, metalness: 0.02 })
        );
        tyre.rotation.z = Math.PI / 2;
        tyre.castShadow = true;
        wheelGroup.add(tyre);

        // Tread blocks so rotation is readable
        for (let i = 0; i < 16; i++) {
          const angle = (i / 16) * Math.PI * 2;
          const tread = new THREE.Mesh(
            new THREE.BoxGeometry(0.78, 0.22, 0.5),
            new THREE.MeshStandardMaterial({ color: 0x2b3038, roughness: 0.9 })
          );
          tread.position.set(0, Math.cos(angle) * 2.15, Math.sin(angle) * 2.15);
          tread.rotation.x = -angle;
          wheelGroup.add(tread);
        }

        const hub = new THREE.Mesh(
          new THREE.CylinderGeometry(0.62, 0.62, 0.82, 24),
          new THREE.MeshStandardMaterial({ color: 0xe8eaed, roughness: 0.5 })
        );
        hub.rotation.z = Math.PI / 2;
        wheelGroup.add(hub);

        // Spoke marker: makes the wheel's rotation obvious
        const marker = new THREE.Mesh(
          new THREE.BoxGeometry(0.84, 0.16, 1.5),
          new THREE.MeshStandardMaterial({ color: 0xccff00, roughness: 0.5 })
        );
        marker.position.set(0, 0.9, 0);
        wheelGroup.add(marker);

        wheelGroup.position.set(2.9, 2.2, 0);
        group.add(wheelGroup);
        motorWheelRefs.current.push(wheelGroup);

        // Solder tabs / leads at the back
        const leadMat = new THREE.MeshStandardMaterial({ color: 0xa1a1aa, metalness: 0.6, roughness: 0.5 });
        [-0.4, 0.4].forEach((lx) => {
          const lead = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.1), leadMat);
          lead.position.set(lx, 3.25, 1.55);
          group.add(lead);
        });
        break;
      }

      default: {
        const geo = new THREE.BoxGeometry(2, 2, 2);
        const mat = new THREE.MeshStandardMaterial({ color: 0x84cc16 });
        const m = new THREE.Mesh(geo, mat);
        m.position.y = 1.0;
        group.add(m);
        break;
      }
    }

    // Give every part the same specular response so nothing reads as flat clay
    forEachStandardMaterial(group, (mat) => {
      if (mat.envMapIntensity === 1) mat.envMapIntensity = 1.35;
    });

    // Soft contact shadow so every part sits on the bench instead of floating.
    // Sized and centred from the part's own bounds: a fixed 9x9 blob drifts away
    // from models whose origin is not their visual centre (the Arduino GLB does).
    const shadowTexture = getContactShadowTexture();
    if (shadowTexture) {
      const bounds = new THREE.Box3().setFromObject(group);
      if (!bounds.isEmpty()) {
        const size = new THREE.Vector3();
        bounds.getSize(size);
        const center = new THREE.Vector3();
        bounds.getCenter(center);
        const shadow = new THREE.Mesh(
          new THREE.PlaneGeometry(1, 1),
          new THREE.MeshBasicMaterial({
            map: shadowTexture,
            transparent: true,
            depthWrite: false,
            opacity: 0.42,
          })
        );
        shadow.rotation.x = -Math.PI / 2;
        shadow.scale.set(Math.max(size.x * 1.35, 2.5), Math.max(size.z * 1.35, 2.5), 1);
        shadow.position.set(center.x, 0.004, center.z);
        shadow.renderOrder = 1;
        group.add(shadow);
      }
    }

    group.position.set(obj.position[0], obj.position[1], obj.position[2]);
    group.rotation.set(obj.rotation[0], obj.rotation[1], obj.rotation[2]);
    group.scale.set(obj.scale[0], obj.scale[1], obj.scale[2]);

    return group;
  }, [getArduinoSilkscreenTexture, getBreadboardTexture, getContactShadowTexture, makeSilkTexture]);

  // 3D Curved Jumper Wire Mesh with Molded Dupont Connector Heads
  const create3DWire = useCallback((wire: JumperWireData): THREE.Mesh => {
    const p0 = new THREE.Vector3(...wire.fromPos);
    const p3 = new THREE.Vector3(...wire.toPos);

    const midZ = (p0.z + p3.z) / 2;
    const peakY = Math.max(p0.y, p3.y) + wire.sagHeight;

    const p1 = new THREE.Vector3(p0.x, peakY, p0.z + (midZ - p0.z) * 0.4);
    const p2 = new THREE.Vector3(p3.x, peakY, p3.z + (midZ - p3.z) * 0.4);

    const curve = new THREE.CubicBezierCurve3(p0, p1, p2, p3);
    const tubeGeo = new THREE.TubeGeometry(curve, 48, 0.095, 12, false);
    // The net colour wins; the jumper's own colour is only a fallback.
    const tubeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(wireNetColorsRef.current[wire.id] ?? wire.color),
      roughness: 0.35,
    });

    const mesh = new THREE.Mesh(tubeGeo, tubeMat);
    mesh.name = wire.id;
    mesh.castShadow = true;
    mesh.userData.midpoint = curve.getPoint(0.5);
    mesh.userData.curve = curve;

    // Molded Dupont Heads: plastic housing + square contact pin tip
    const dupontGeo = new THREE.BoxGeometry(0.30, 0.65, 0.30);
    const dupontMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.65 });
    const pinTipGeo = new THREE.BoxGeometry(0.08, 0.22, 0.08);
    const pinTipMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.95, roughness: 0.15 });

    // Start Connector
    const startHead = new THREE.Group();
    const startBody = new THREE.Mesh(dupontGeo, dupontMat);
    startBody.position.y = 0.15;
    startHead.add(startBody);
    const startPin = new THREE.Mesh(pinTipGeo, pinTipMat);
    startPin.position.y = -0.22;
    startHead.add(startPin);
    startHead.position.set(p0.x, p0.y, p0.z);
    mesh.add(startHead);

    // End Connector
    const endHead = new THREE.Group();
    const endBody = new THREE.Mesh(dupontGeo, dupontMat);
    endBody.position.y = 0.15;
    endHead.add(endBody);
    const endPin = new THREE.Mesh(pinTipGeo, pinTipMat);
    endPin.position.y = -0.22;
    endHead.add(endPin);
    endHead.position.set(p3.x, p3.y, p3.z);
    mesh.add(endHead);

    return mesh;
  }, []);

  // =============================================================================
  // THREE.JS VIEWPORT SETUP & RENDER LOOP
  // =============================================================================

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Use available client dimensions or fallback safely
    const width = container.clientWidth > 0 ? container.clientWidth : 800;
    const height = container.clientHeight > 0 ? container.clientHeight : 600;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x14181f);
    scene.fog = new THREE.Fog(0x14181f, 50, 115);
    sceneRef.current = scene;

    // Reset mesh maps to guarantee fresh bindings for current scene
    meshMapRef.current.clear();
    wireMeshMapRef.current.clear();

    const camera =       new THREE.PerspectiveCamera(
      40,
      width / height,
      0.1,
      1000
    );
    camera.position.set(13.5, 10.5, 17);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(typeof window !== "undefined" ? window.devicePixelRatio : 1, 2));
    renderer.shadowMap.enabled = true;
    // r187 removed PCFSoftShadowMap; VSM is the soft-shadow path that still works
    renderer.shadowMap.type = THREE.VSMShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // PBR Environment Reflections (Stage 3C.8B)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRenderTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRenderTarget.texture;
    scene.environmentIntensity = 0.72;
    roomEnv.dispose();
    pmremGenerator.dispose();

    if (typeof window !== "undefined") {
      (window as any).__scene = scene;
      (window as any).__camera = camera;
      (window as any).__renderer = renderer;
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 5;
    controls.maxDistance = 34;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.target.set(0, 0.9, -0.3);
    controlsRef.current = controls;
    if (typeof window !== "undefined") {
      (window as any).__controls = controls;
    }

    // Laboratory Lighting Rig (Stage 3C.8B)
    const hemiLight = new THREE.HemisphereLight(0xe8f1ff, 0x1b1f26, 0.2);
    scene.add(hemiLight);

    // Key light: the bench lamp. Tighter, higher-resolution cascade + soft radius
    const dirLight = new THREE.DirectionalLight(0xfff7ea, 2.35);
    dirLight.position.set(11, 19, 12);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 60;
    dirLight.shadow.camera.left = -12;
    dirLight.shadow.camera.right = 12;
    dirLight.shadow.camera.top = 12;
    dirLight.shadow.camera.bottom = -12;
    dirLight.shadow.bias = -0.0001;
    dirLight.shadow.radius = 1.0;
    dirLight.shadow.blurSamples = 4;
    scene.add(dirLight);

    // Cool fill from the opposite side keeps the shadow side readable
    const fillLight = new THREE.DirectionalLight(0xc4d8f2, 0.38);
    fillLight.position.set(-14, 10, 9);
    scene.add(fillLight);

    // Warm rim light that traces the back edges of boards and wires
    const rimLight = new THREE.DirectionalLight(0xffe6c2, 0.55);
    rimLight.position.set(-6, 8, -14);
    scene.add(rimLight);

    // =========================================================================
    // POST STACK: ambient occlusion + tone-mapped output
    // Without AO every surface is lit evenly, which is what makes a real-time
    // scene read as "flat". AO darkens the contact areas between parts.
    // =========================================================================
    let composer: EffectComposer | null = null;
    try {
      const effectComposer = new EffectComposer(renderer);
      effectComposer.setSize(width, height);
      effectComposer.setPixelRatio(renderer.getPixelRatio());
      effectComposer.addPass(new RenderPass(scene, camera));

      const ssaoPass = new SSAOPass(scene, camera, width, height);
      ssaoPass.kernelRadius = 2.4;
      ssaoPass.minDistance = 0.0015;
      ssaoPass.maxDistance = 0.09;
      ssaoPass.output = SSAOPass.OUTPUT.Default;
      effectComposer.addPass(ssaoPass);

      effectComposer.addPass(new OutputPass());
      composer = effectComposer;
    } catch (err) {
      console.warn("Post-processing unavailable, falling back to direct render", err);
      composer = null;
    }

    const renderFrame = () => {
      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    };

    // =========================================================================
    // REALISTIC ELECTRONICS LABORATORY WORKBENCH & ROOM (STAGE 3C.8B)
    // All environment meshes sit at y <= 0 or behind z < -9, never obstructing
    // component selection or pin raycasting.
    // =========================================================================
    const labEnvironmentGroup = new THREE.Group();
    labEnvironmentGroup.name = "labEnvironmentGroup";

    const esdMatTexture = getEsdMatTexture();
    const esdMatGeo = new THREE.BoxGeometry(26, 0.06, 16);
    const esdMatMaterial = new THREE.MeshStandardMaterial({
      map: esdMatTexture || undefined,
      color: esdMatTexture ? 0xffffff : 0x22302a,
      roughness: 0.58,
      metalness: 0.06,
      envMapIntensity: 1.15,
    });
    const esdMatMesh = new THREE.Mesh(esdMatGeo, esdMatMaterial);
    esdMatMesh.position.set(0, -0.03, -0.5); // Top surface exactly at y = 0.0
    esdMatMesh.receiveShadow = true;
    labEnvironmentGroup.add(esdMatMesh);

    // ESD Grounding Snap Stud (back-left corner of ESD mat)
    const snapMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.25 });
    const snapStud = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.08, 16), snapMat);
    snapStud.position.set(-13.7, 0.04, -8.3);
    snapStud.castShadow = true;
    labEnvironmentGroup.add(snapStud);

    // Heavy Laminate Workbench Top (y = -0.06 down to -0.96)
    const benchTopMat = new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.55, metalness: 0.08 });
    const benchTop = new THREE.Mesh(new THREE.BoxGeometry(34, 0.9, 22), benchTopMat);
    benchTop.position.set(0, -0.51, -1.2);
    benchTop.receiveShadow = true;
    benchTop.castShadow = true;
    labEnvironmentGroup.add(benchTop);

    // Brushed Aluminum Edge Trim around Workbench
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x525866, metalness: 0.7, roughness: 0.32 });
    const frontTrim = new THREE.Mesh(new THREE.BoxGeometry(34.1, 0.92, 0.14), trimMat);
    frontTrim.position.set(0, -0.51, 9.82);
    labEnvironmentGroup.add(frontTrim);

    // Powder-coated Steel Bench Frame & 4 Legs
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x1e2229, metalness: 0.6, roughness: 0.42 });
    const legGeo = new THREE.BoxGeometry(0.9, 10.6, 0.9);
    const legPositions: [number, number, number][] = [
      [-15.6, -6.25, 8.6],
      [15.6, -6.25, 8.6],
      [-15.6, -6.25, -10.8],
      [15.6, -6.25, -10.8],
    ];
    legPositions.forEach(([lx, ly, lz]) => {
      const leg = new THREE.Mesh(legGeo, steelMat);
      leg.position.set(lx, ly, lz);
      leg.castShadow = true;
      leg.receiveShadow = true;
      labEnvironmentGroup.add(leg);
    });

    // Under-bench Crossbars
    const crossBarGeo = new THREE.BoxGeometry(31.2, 0.45, 0.45);
    const frontCross = new THREE.Mesh(crossBarGeo, steelMat);
    frontCross.position.set(0, -9.2, 8.6);
    labEnvironmentGroup.add(frontCross);
    const backCross = new THREE.Mesh(crossBarGeo, steelMat);
    backCross.position.set(0, -9.2, -10.8);
    labEnvironmentGroup.add(backCross);

    // Rear Instrument Shelf / Riser (strictly behind z = -9.5 so central ESD mat stays clear)
    const riserPostGeo = new THREE.BoxGeometry(0.45, 9.8, 0.45);
    [-14.5, 14.5].forEach((rx) => {
      const post = new THREE.Mesh(riserPostGeo, trimMat);
      post.position.set(rx, 4.84, -10.6);
      post.castShadow = true;
      labEnvironmentGroup.add(post);
    });

    const shelfDeck = new THREE.Mesh(new THREE.BoxGeometry(31.5, 0.35, 3.0), benchTopMat);
    shelfDeck.position.set(0, 3.6, -10.4);
    shelfDeck.castShadow = true;
    shelfDeck.receiveShadow = true;
    labEnvironmentGroup.add(shelfDeck);

    // Overhead LED Task Light Bar above Riser
    const lightHousing = new THREE.Mesh(new THREE.BoxGeometry(28, 0.35, 0.9), steelMat);
    lightHousing.position.set(0, 9.6, -10.2);
    labEnvironmentGroup.add(lightHousing);

    const diffuserMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xe6f2ff,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    });
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(27, 0.08, 0.65), diffuserMat);
    diffuser.position.set(0, 9.4, -10.2);
    labEnvironmentGroup.add(diffuser);

    // Subtle Component Organizer Tray on Rear Shelf (left side)
    const trayMat = new THREE.MeshStandardMaterial({ color: 0x333a45, roughness: 0.6, metalness: 0.15 });
    const trayBase = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.55, 2.0), trayMat);
    trayBase.position.set(-10.5, 4.05, -10.4);
    trayBase.castShadow = true;
    labEnvironmentGroup.add(trayBase);

    // Laboratory Epoxy Floor & Acoustic Back Wall
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x14181e, roughness: 0.88, metalness: 0.05 });
    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(130, 130), floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -11.55;
    floorMesh.receiveShadow = true;
    labEnvironmentGroup.add(floorMesh);

    const backdropTexture = getBackdropTexture();
    const wallMat = new THREE.MeshStandardMaterial({
      map: backdropTexture || undefined,
      color: backdropTexture ? 0xffffff : 0x222730,
      roughness: 0.9,
      metalness: 0.02,
    });
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(130, 46), wallMat);
    backWall.position.set(0, 11.4, -13.5);
    backWall.receiveShadow = true;
    labEnvironmentGroup.add(backWall);

    // Subtle Wall Rail Accent
    const wallRail = new THREE.Mesh(new THREE.BoxGeometry(50, 0.3, 0.25), trimMat);
    wallRail.position.set(0, 6.2, -13.38);
    labEnvironmentGroup.add(wallRail);

    scene.add(labEnvironmentGroup);

    // Dedicated Pin Hitbox Group (Stage 3C.4B)
    const pinHitboxGroup = new THREE.Group();
    pinHitboxGroup.name = "pinHitboxGroup";
    scene.add(pinHitboxGroup);
    pinHitboxGroupRef.current = pinHitboxGroup;

    // Dedicated Hover Highlight Halo Mesh (Stage 3C.4B)
    const haloGeo = new THREE.TorusGeometry(0.14, 0.035, 8, 24);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xccff00,
      transparent: true,
      opacity: 0.95,
      depthTest: false,
    });
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.rotation.x = Math.PI / 2;
    haloMesh.visible = false;
    haloMesh.renderOrder = 999;
    scene.add(haloMesh);
    hoverHighlightMeshRef.current = haloMesh;

    // Dedicated Source Pin Highlight Mesh during Drag (Stage 3C.4C)
    const srcHaloGeo = new THREE.TorusGeometry(0.18, 0.045, 8, 24);
    const srcHaloMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.95,
      depthTest: false,
    });
    const srcHaloMesh = new THREE.Mesh(srcHaloGeo, srcHaloMat);
    srcHaloMesh.rotation.x = Math.PI / 2;
    srcHaloMesh.visible = false;
    srcHaloMesh.renderOrder = 1000;
    scene.add(srcHaloMesh);
    sourceHighlightMeshRef.current = srcHaloMesh;

    // Dedicated Target Pin Highlight Mesh during Drag (Stage 3C.4D)
    const tgtHaloGeo = new THREE.TorusGeometry(0.18, 0.045, 8, 24);
    const tgtHaloMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.95,
      depthTest: false,
    });
    const tgtHaloMesh = new THREE.Mesh(tgtHaloGeo, tgtHaloMat);
    tgtHaloMesh.rotation.x = Math.PI / 2;
    tgtHaloMesh.visible = false;
    tgtHaloMesh.renderOrder = 1001;
    scene.add(tgtHaloMesh);
    targetHighlightMeshRef.current = tgtHaloMesh;

    let animationId: number;
    let clock = new THREE.Clock();
    let labelTick = 0;

    const animate = () => {
      animationId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // AUTHENTIC SERVO RESPONSE TO VALID PWM (STEP 6)
      // Servo only sweeps if VCC, GND, and PWM Signal are genuinely connected in the netlist!
      if (servoArmRef.current) {
        if (isSimulatingRef.current && servoActiveRef.current) {
          servoArmRef.current.rotation.y = Math.sin(elapsedTime * 3) * (Math.PI / 2.2);
        } else {
          servoArmRef.current.rotation.y = 0; // Parked at rest
        }
      }

      // GEARMOTORS: wheels turn while the simulation runs, parked otherwise
      if (motorWheelRefs.current.length > 0) {
        const wheelAngle = isSimulatingRef.current ? elapsedTime * 9 : 0;
        motorWheelRefs.current.forEach((wheel) => {
          wheel.rotation.x = wheelAngle;
        });
      }

      controls.update();

      // Floating part names and wire tags projected onto the 3D bench, so every
      // component and every jumper is identifiable without hovering it.
      const labelLayer = partLabelLayerRef.current;
      if (labelLayer && container && labelTick++ % 2 === 0) {
        const width = container.clientWidth;
        const height = container.clientHeight;
        const projectPoint = (x: number, y: number, z: number, lift: number) => {
          const projected = new THREE.Vector3(x, y + lift, z).project(camera);
          const onScreen =
            projected.z <= 1 &&
            projected.x >= -1.05 &&
            projected.x <= 1.05 &&
            projected.y >= -1.05 &&
            projected.y <= 1.05;
          if (!onScreen) return null;
          return {
            x: (projected.x * 0.5 + 0.5) * width,
            y: (-projected.y * 0.5 + 0.5) * height,
          };
        };
        const place = (el: HTMLElement, x: number, y: number, z: number, lift: number) => {
          const screen = projectPoint(x, y, z, lift);
          if (!screen) {
            el.style.display = "none";
            return;
          }
          el.style.display = "block";
          el.style.transform = `translate3d(${screen.x}px, ${screen.y}px, 0) translate(-50%, -100%)`;
        };

        sceneObjectsRef.current.forEach((object, index) => {
          const el = labelLayer.querySelector<HTMLElement>(`[data-part-label="${object.id}"]`);
          if (!el) return;
          place(
            el,
            object.position[0],
            object.position[1],
            object.position[2],
            (PART_LABEL_HEIGHT[object.type] ?? 1.6) + (index % 3) * 0.7
          );
        });

        jumperWiresRef.current.forEach((wire, index) => {
          const el = labelLayer.querySelector<HTMLElement>(`[data-wire-label="${wire.id}"]`);
          if (!el) return;
          place(
            el,
            (wire.fromPos[0] + wire.toPos[0]) / 2,
            Math.min(wire.fromPos[1], wire.toPos[1]) - (wire.sagHeight ?? 0) * 0.45,
            (wire.fromPos[2] + wire.toPos[2]) / 2,
            0.25 + (index % 3) * 0.45
          );
        });

        // Pin names on the selected part: wired pins are placed first and always
        // kept; the remaining pins only draw where their caption fits without
        // overlapping, so a 26-pin header stays readable.
        const activeSelectedId = selectedIdRef.current;
        const selectedObject = activeSelectedId
          ? sceneObjectsRef.current.find((object) => object.id === activeSelectedId)
          : null;
        if (selectedObject) {
          const connectedPinIds = new Set<string>();
          jumperWiresRef.current.forEach((wire) => {
            if (wire.fromComponentId === selectedObject.id) connectedPinIds.add(wire.fromPinId);
            if (wire.toComponentId === selectedObject.id) connectedPinIds.add(wire.toPinId);
          });
          const pins = [...getComponentPins(selectedObject)].sort(
            (a, b) => Number(connectedPinIds.has(b.id)) - Number(connectedPinIds.has(a.id))
          );
          const taken: { left: number; right: number; top: number; bottom: number }[] = [];
          pins.forEach((pin) => {
            const el = labelLayer.querySelector<HTMLElement>(
              `[data-pin-label="${selectedObject.id}::${pin.id}"]`
            );
            if (!el) return;
            const world = getPinWorldPos(selectedObject, pin);
            const screen = projectPoint(world[0], world[1], world[2], 0.14);
            if (!screen) {
              el.style.display = "none";
              return;
            }
            const boxWidth = (el.textContent?.trim().length ?? 6) * 5.2 + 12;
            const boxFor = (liftPixels: number) => ({
              left: screen.x - boxWidth / 2,
              right: screen.x + boxWidth / 2,
              top: screen.y - 20 - liftPixels,
              bottom: screen.y - 2 - liftPixels,
            });
            const overlapsAt = (box: { left: number; right: number; top: number; bottom: number }) =>
              taken.some(
                (rect) =>
                  box.left < rect.right &&
                  box.right > rect.left &&
                  box.top < rect.bottom &&
                  box.bottom > rect.top
              );
            const isWired = connectedPinIds.has(pin.id);
            let liftPixels = 0;
            let box = boxFor(liftPixels);
            if (overlapsAt(box) && !isWired) {
              el.style.display = "none";
              return;
            }
            // Wired pins always keep a caption: stack it up instead of hiding it.
            while (overlapsAt(box) && liftPixels < 54) {
              liftPixels += 18;
              box = boxFor(liftPixels);
            }
            taken.push(box);
            el.style.display = "block";
            el.style.transform = `translate3d(${screen.x}px, ${screen.y - liftPixels}px, 0) translate(-50%, -100%)`;
            // The dot keeps its place on the pin even when the caption stacks upward.
            const pinDot = el.querySelector<HTMLElement>("[data-pin-dot-core]");
            if (pinDot) {
              pinDot.style.transform = `translate(-50%, ${liftPixels + 4}px)`;
            }
          });
        }

        // Pin trace: ring the traced pin and tag the far end of every wire on it,
      // so a click on a pin name shows where each wire really lands.
      const pinTraceMarker = labelLayer.querySelector<HTMLElement>("[data-pin-trace-marker]");
      const traceTarget = pinTraceRef.current;
      const findPinWorld = (objectId: string, pinId: string) => {
        const object = sceneObjectsRef.current.find((entry) => entry.id === objectId);
        if (!object) return null;
        const pin = getComponentPins(object).find((entry) => entry.id === pinId);
        if (!pin) return null;
        return getPinWorldPos(object, pin);
      };
      if (pinTraceMarker) {
        const world = traceTarget ? findPinWorld(traceTarget.objectId, traceTarget.pinId) : null;
        const screen = world ? projectPoint(world[0], world[1], world[2], 0.14) : null;
        if (!screen) {
          pinTraceMarker.style.display = "none";
        } else {
          pinTraceMarker.style.display = "block";
          pinTraceMarker.style.transform = `translate3d(${screen.x}px, ${screen.y}px, 0) translate(-50%, -50%)`;
        }
      }
      // Meter leads: a red ring and a black ring sit on the pins the probes
      // hold, so the bench shows what is being measured.
      (["red", "black"] as const).forEach((lead) => {
        const el = labelLayer.querySelector<HTMLElement>(`[data-dmm-probe="${lead}"]`);
        if (!el) return;
        const probePin = dmmProbesRef.current[lead];
        const world = probePin ? findPinWorld(probePin.compId, probePin.pinId) : null;
        const screen = world ? projectPoint(world[0], world[1], world[2], 0.35) : null;
        if (!screen) {
          el.style.display = "none";
          return;
        }
        el.style.display = "block";
        el.style.transform = `translate3d(${screen.x}px, ${screen.y}px, 0) translate(-50%, -50%)`;
      });

      // Far-end tags are collected first, then stacked upward so two wires that
      // land on neighbouring pins still get a readable tag each.
      const traceTags: { el: HTMLElement; x: number; y: number; width: number; height: number }[] = [];
      jumperWiresRef.current.forEach((wire) => {
        const el = labelLayer.querySelector<HTMLElement>(`[data-pin-trace-end="${wire.id}"]`);
        if (!el) return;
        if (!traceTarget) {
          el.style.display = "none";
          return;
        }
        const landsOnTracedPin = (componentId: string, pinId: string) =>
          componentId === traceTarget.objectId && pinId === traceTarget.pinId;
        const fromIsTraced = landsOnTracedPin(wire.fromComponentId, wire.fromPinId);
        const toIsTraced = landsOnTracedPin(wire.toComponentId, wire.toPinId);
        if (!fromIsTraced && !toIsTraced) {
          el.style.display = "none";
          return;
        }
        const farWorld = fromIsTraced
          ? findPinWorld(wire.toComponentId, wire.toPinId)
          : findPinWorld(wire.fromComponentId, wire.fromPinId);
        const screen = farWorld ? projectPoint(farWorld[0], farWorld[1], farWorld[2], 0.2) : null;
        if (!screen) {
          el.style.display = "none";
          return;
        }
        el.style.display = "block";
        traceTags.push({
          el,
          x: screen.x,
          y: screen.y,
          width: el.offsetWidth || 96,
          height: el.offsetHeight || 18,
        });
      });
      const placedTags: { left: number; right: number; top: number; bottom: number }[] = [];
      traceTags.sort((a, b) => b.y - a.y || a.x - b.x);
      traceTags.forEach((tag) => {
        const boxFor = (lift: number) => ({
          left: tag.x - tag.width / 2,
          right: tag.x + tag.width / 2,
          top: tag.y - tag.height - lift,
          bottom: tag.y - lift,
        });
        let lift = 0;
        let box = boxFor(lift);
        const overlaps = () =>
          placedTags.some(
            (rect) =>
              box.left < rect.right &&
              box.right > rect.left &&
              box.top < rect.bottom &&
              box.bottom > rect.top
          );
        while (overlaps() && lift < 160) {
          lift += tag.height + 4;
          box = boxFor(lift);
        }
        placedTags.push(box);
        tag.el.style.transform = `translate3d(${tag.x}px, ${tag.y - lift}px, 0) translate(-50%, -100%)`;
        // Same trick as the pin names: the dot keeps its place on the far pin.
        const endDot = tag.el.querySelector<HTMLElement>("[data-pin-trace-end-dot]");
        if (endDot) {
          endDot.style.transform = `translate(-50%, ${lift + 4}px)`;
        }
      });
      }

      // Live In-Scene 3D Projection for Wire Information Card (Stage 3C.9A)
      if (wireMidpoint3DRef.current && camera && container && wireCardRef.current) {
        const v = wireMidpoint3DRef.current.clone();
        v.project(camera);
        if (v.z <= 1) {
          const sx = (v.x * 0.5 + 0.5) * container.clientWidth;
          const sy = (-(v.y) * 0.5 + 0.5) * container.clientHeight;
          const clampedX = Math.max(180, Math.min(container.clientWidth - 180, sx));
          const clampedY = Math.max(170, Math.min(container.clientHeight - 170, sy));
          wireCardRef.current.style.transform = `translate3d(${clampedX}px, ${clampedY}px, 0) translate(-50%, -50%)`;
          wireCardRef.current.style.display = "block";
        } else {
          wireCardRef.current.style.display = "none";
        }
      }

      renderFrame();
    };
    animate();

    // Use ResizeObserver to maintain accurate canvas dimensions across layout passes and resizes
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const entryWidth = Math.floor(entry.contentRect.width);
        const entryHeight = Math.floor(entry.contentRect.height);
        if (entryWidth > 0 && entryHeight > 0) {
          camera.aspect = entryWidth / entryHeight;
          camera.updateProjectionMatrix();
          renderer.setSize(entryWidth, entryHeight);
          if (composer) composer.setSize(entryWidth, entryHeight);
          renderFrame();
        }
      }
    });
    resizeObserver.observe(container);

    const handleResize = () => {
      if (!container || !renderer || !camera) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        if (composer) composer.setSize(w, h);
      }
    };
    window.addEventListener("resize", handleResize);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(animationId);
      if (composer) composer.dispose();
      if (haloMesh) {
        haloMesh.geometry.dispose();
        (haloMesh.material as THREE.Material).dispose();
      }
      if (srcHaloMesh) {
        srcHaloMesh.geometry.dispose();
        (srcHaloMesh.material as THREE.Material).dispose();
      }
      if (tgtHaloMesh) {
        tgtHaloMesh.geometry.dispose();
        (tgtHaloMesh.material as THREE.Material).dispose();
      }
      if (pinHitboxGroup) {
        scene.remove(pinHitboxGroup);
      }
      labEnvironmentGroup.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => m.dispose());
          } else {
            child.material.dispose();
          }
        }
      });
      if (esdMatTexture) esdMatTexture.dispose();
      envRenderTarget.dispose();
      renderer.dispose();
      controls.dispose();
    };
  }, [getBackdropTexture, getEsdMatTexture]);

  // Synchronize Scene Objects
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    meshMapRef.current.forEach((mesh, id) => {
      if (!sceneObjects.some((o) => o.id === id)) {
        scene.remove(mesh);
        mesh.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.geometry.dispose();
            if (Array.isArray(child.material)) {
              child.material.forEach((m) => m.dispose());
            } else {
              child.material.dispose();
            }
          }
        });
        meshMapRef.current.delete(id);
      }
    });

    sceneObjects.forEach((obj) => {
      let mesh = meshMapRef.current.get(obj.id);
      if (!mesh) {
        mesh = create3DModel(obj);
        scene.add(mesh);
        meshMapRef.current.set(obj.id, mesh);
      } else if (mesh.parent !== scene) {
        scene.add(mesh);
      }
      mesh.position.set(obj.position[0], obj.position[1], obj.position[2]);
      mesh.rotation.set(obj.rotation[0], obj.rotation[1], obj.rotation[2]);
      mesh.scale.set(obj.scale[0], obj.scale[1], obj.scale[2]);
      ensurePartClickProxy(mesh);
    });
  }, [sceneObjects, create3DModel]);

  // Preload the realistic Arduino GLB. When it arrives, rebuild the placeholder
  // part in place so it keeps its decal, contact shadow and material polish —
  // swapping in a bare mesh here is what used to strip them off.
  useEffect(() => {
    let active = true;
    loadModelTemplate("arduino").then((cached) => {
      if (!active || !cached) return;
      const scene = sceneRef.current;
      if (!scene) return;
      sceneObjects.forEach((obj) => {
        if (obj.type !== "arduino") return;
        const group = meshMapRef.current.get(obj.id);
        if (!group || group.userData.isRealisticModel) return;
        scene.remove(group);
        group.traverse((child) => {
          if (child instanceof THREE.Mesh) child.geometry?.dispose?.();
        });
        const rebuilt = create3DModel(obj);
        meshMapRef.current.set(obj.id, rebuilt);
        scene.add(rebuilt);
        rebuilt.position.set(obj.position[0], obj.position[1], obj.position[2]);
        ensurePartClickProxy(rebuilt);
      });
    });

    return () => {
      active = false;
    };
  }, [sceneObjects, create3DModel]);

  // Synchronize 3D Jumper Wires
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    wireMeshMapRef.current.forEach((mesh, id) => {
      if (!jumperWires.some((w) => w.id === id)) {
        scene.remove(mesh);
        mesh.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.geometry.dispose();
            if (Array.isArray(child.material)) {
              child.material.forEach((m) => m.dispose());
            } else {
              child.material.dispose();
            }
          }
        });
        wireMeshMapRef.current.delete(id);
      }
    });

    jumperWires.forEach((wire) => {
      let mesh = wireMeshMapRef.current.get(wire.id);
      if (mesh) {
        scene.remove(mesh);
        mesh.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.geometry.dispose();
            if (Array.isArray(child.material)) {
              child.material.forEach((m) => m.dispose());
            } else {
              child.material.dispose();
            }
          }
        });
        wireMeshMapRef.current.delete(wire.id);
      }
      mesh = create3DWire(wire);
      scene.add(mesh);
      wireMeshMapRef.current.set(wire.id, mesh);
    });
  }, [jumperWires, create3DWire]);

  // Synchronize Wire Visual Highlights & Emissive Glow (Stage 3C.9A)
  useEffect(() => {
    wireMeshMapRef.current.forEach((mesh, wid) => {
      const mat = mesh.material as THREE.MeshStandardMaterial;
      const isSelected = wid === selectedWireId;
      const isHovered = wid === hoveredWireId;
      const isTraced = tracedEndpoints.some((ep) => ep.wireId === wid);
      const isPinTraced =
        activePinTrace !== null &&
        jumperWires.some(
          (wire) =>
            wire.id === wid &&
            ((wire.fromComponentId === activePinTrace.objectId &&
              wire.fromPinId === activePinTrace.pinId) ||
              (wire.toComponentId === activePinTrace.objectId &&
                wire.toPinId === activePinTrace.pinId))
        );

      if (isPinTraced) {
        // Tracing a pin: every wire that lands on it glows lime green.
        mat.emissive.setHex(0xccff00);
        mat.emissiveIntensity = 1.1;
        mesh.scale.set(1.4, 1.4, 1.4);
      } else if (isSelected) {
        mat.emissive.setHex(0xfacc15); // Vibrant amber/gold glow
        mat.emissiveIntensity = 0.95;
        mesh.scale.set(1.35, 1.35, 1.35);
      } else if (isTraced) {
        mat.emissive.setHex(0x38bdf8); // Vivid electric blue glow
        mat.emissiveIntensity = 0.9;
        mesh.scale.set(1.25, 1.25, 1.25);
      } else if (isHovered) {
        mat.emissive.setHex(0x38bdf8); // Sky blue hover
        mat.emissiveIntensity = 0.7;
        mesh.scale.set(1.2, 1.2, 1.2);
      } else if (isTraceModeActive && selectedTracePin) {
        // Dim non-connected wires during trace mode for maximum visual distinction
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
        mesh.scale.set(0.9, 0.9, 0.9);
      } else {
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
        mesh.scale.set(1.0, 1.0, 1.0);
      }
    });
  }, [selectedWireId, hoveredWireId, tracedEndpoints, isTraceModeActive, selectedTracePin, activePinTrace, jumperWires]);

  // Synchronize Pin Highlights in Trace Mode & Pin Selection (Stage 3C.9A)
  useEffect(() => {
    const hitboxGroup = pinHitboxGroupRef.current;
    if (!hitboxGroup) return;

    hitboxGroup.children.forEach((child) => {
      const mesh = child as THREE.Mesh;
      const data = mesh.userData;
      if (!data) return;

      const isSourcePin = selectedTracePin && data.componentId === selectedTracePin.compId && data.pinId === selectedTracePin.pinId;
      const isDestPin = tracedEndpoints.some((ep) => ep.destCompId === data.componentId && ep.destPinId === data.pinId);

      if (mesh.material) {
        const mat = mesh.material as THREE.MeshBasicMaterial;
        if (isSourcePin) {
          mat.color.setHex(0xfacc15); // Gold
          mesh.scale.set(2.4, 2.4, 2.4);
        } else if (isDestPin) {
          mat.color.setHex(0x22c55e); // Emerald Green
          mesh.scale.set(2.0, 2.0, 2.0);
        } else {
          mat.color.setHex(0x84cc16); // Normal lime
          mesh.scale.set(1.0, 1.0, 1.0);
        }
      }
    });
  }, [selectedTracePin, tracedEndpoints]);

  // Synchronize Selection Box
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (selectionHelperRef.current) {
      scene.remove(selectionHelperRef.current);
      selectionHelperRef.current.dispose();
      selectionHelperRef.current = null;
    }

    if (selectedId) {
      const selectedMesh = meshMapRef.current.get(selectedId);
      if (selectedMesh) {
        const helper = new THREE.BoxHelper(selectedMesh, 0x84cc16);
        scene.add(helper);
        selectionHelperRef.current = helper;
      }
    }
  }, [selectedId, sceneObjects]);

  // Synchronize Pin Hitboxes (Stage 3C.4B)
  useEffect(() => {
    const hitboxGroup = pinHitboxGroupRef.current;
    if (!hitboxGroup) return;

    // Dispose old hitboxes
    while (hitboxGroup.children.length > 0) {
      const child = hitboxGroup.children[0];
      hitboxGroup.remove(child);
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        if (Array.isArray(child.material)) {
          child.material.forEach((m) => m.dispose());
        } else {
          child.material.dispose();
        }
      }
    }

    // Shared geometry and invisible material for raycasting
    // Radius: 0.09 (diameter 0.18 < 0.25 pitch guarantees non-overlapping adjacent hitboxes)
    const hitboxGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.45, 8);
    const hitboxMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });

    sceneObjects.forEach((obj) => {
      const pins = getComponentPins(obj);

      pins.forEach((pin) => {
        const worldPos = getPinWorldPos(obj, pin);
        const hitbox = new THREE.Mesh(hitboxGeo, hitboxMat);
        hitbox.position.set(worldPos[0], worldPos[1], worldPos[2]);
        hitbox.userData = {
          componentId: obj.id,
          componentName: obj.name,
          pinId: pin.id,
          pinName: pin.name,
          pinType: pin.type,
          worldPos,
        };
        hitboxGroup.add(hitbox);
      });
    });

    if (typeof window !== "undefined") {
      (window as any).__buildbench_pin_hitbox_count = hitboxGroup.children.length;
      (window as any).__buildbench_pin_hitbox_group = hitboxGroup;
    }
  }, [sceneObjects]);

  // Expose scene objects and jumper wires for browser-based verification (Stage 3C.4D / 3C.9A)
  useEffect(() => {
    if (typeof window !== "undefined") {
      (window as any).__buildbench_scene_objects = sceneObjects;
      (window as any).__buildbench_jumper_wires = jumperWires;
      (window as any).__buildbench_mesh_map = meshMapRef.current;
      (window as any).__buildbench_wire_mesh_map = wireMeshMapRef.current;
      (window as any).__buildbench_selected_wire_id = selectedWireId;
      (window as any).__buildbench_selected_trace_pin = selectedTracePin;
      (window as any).__buildbench_traced_endpoints = tracedEndpoints;
      (window as any).__buildbench_wire_explanation = selectedWireExplanation;
      (window as any).__buildbench_is_trace_mode = isTraceModeActive;
    }
  }, [sceneObjects, jumperWires, selectedWireId, selectedTracePin, tracedEndpoints, selectedWireExplanation, isTraceModeActive]);

  // =============================================================================
  // POINTER DRAG LIFECYCLE & LIVE WIRE PREVIEW (STAGE 3C.4C)
  // =============================================================================

  const cleanupWireDrag = useCallback(() => {
    const drag = activeWireDragRef.current;
    if (drag) {
      if (controlsRef.current) {
        controlsRef.current.enabled = drag.prevControlsEnabled;
      }
      activeWireDragRef.current = null;
    }
    if (sourceHighlightMeshRef.current) {
      sourceHighlightMeshRef.current.visible = false;
    }
    if (targetHighlightMeshRef.current) {
      targetHighlightMeshRef.current.visible = false;
    }
    if (previewWireMeshRef.current) {
      const scene = sceneRef.current;
      if (scene) {
        scene.remove(previewWireMeshRef.current);
      }
      previewWireMeshRef.current.geometry.dispose();
      if (Array.isArray(previewWireMeshRef.current.material)) {
        previewWireMeshRef.current.material.forEach((m) => m.dispose());
      } else {
        previewWireMeshRef.current.material.dispose();
      }
      previewWireMeshRef.current = null;
    }
    setHoveredPinInfo(null);
    if (typeof window !== "undefined") {
      (window as any).__buildbench_is_dragging_wire = false;
      (window as any).__buildbench_preview_wire_active = false;
    }
  }, []);

  // Cancel active drag on window blur, component unmount, or sceneObjects change
  useEffect(() => {
    const handleWindowBlur = () => {
      cleanupWireDrag();
    };
    window.addEventListener("blur", handleWindowBlur);
    return () => {
      window.removeEventListener("blur", handleWindowBlur);
      cleanupWireDrag();
    };
  }, [cleanupWireDrag]);

  useEffect(() => {
    cleanupWireDrag();
  }, [sceneObjects, cleanupWireDrag]);

  const updatePreviewWire = (startVec: THREE.Vector3, endVec: THREE.Vector3) => {
    const scene = sceneRef.current;
    if (!scene) return;

    const sag = calculateSag([startVec.x, startVec.y, startVec.z], [endVec.x, endVec.y, endVec.z]);
    const midVec = startVec.clone().lerp(endVec, 0.5);
    midVec.y += sag;

    const curve = new THREE.QuadraticBezierCurve3(startVec, midVec, endVec);
    const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.045, 8, false);

    if (previewWireMeshRef.current) {
      previewWireMeshRef.current.geometry.dispose();
      previewWireMeshRef.current.geometry = tubeGeo;
      previewWireMeshRef.current.visible = true;
    } else {
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(wireColorChoice || "#ef4444"),
        transparent: true,
        opacity: 0.85,
        roughness: 0.3,
      });
      const mesh = new THREE.Mesh(tubeGeo, mat);
      mesh.name = "__preview_wire__";
      mesh.renderOrder = 950;
      scene.add(mesh);
      previewWireMeshRef.current = mesh;
    }

    if (typeof window !== "undefined") {
      (window as any).__buildbench_preview_wire_active = true;
    }
  };

  const resolveNearestPinHit = (raycaster: THREE.Raycaster, hitboxGroup: THREE.Group) => {
    const intersects = raycaster.intersectObjects(hitboxGroup.children, false);
    if (intersects.length === 0) return null;

    let closestHit = intersects[0];
    let minRayDist = Infinity;
    for (const hit of intersects) {
      const dist = raycaster.ray.distanceToPoint(hit.object.position);
      if (dist < minRayDist) {
        minRayDist = dist;
        closestHit = hit;
      }
    }
    return closestHit;
  };

  const resolveNearestWireHit = (raycaster: THREE.Raycaster, wireMeshes: THREE.Mesh[]): THREE.Mesh | null => {
    const directHits = raycaster.intersectObjects(wireMeshes, false);
    if (directHits.length > 0) {
      return directHits[0].object as THREE.Mesh;
    }
    // Forgiving proximity ray-to-curve check (0.30cm tolerance) for sleek 0.075cm wires
    let bestWire: THREE.Mesh | null = null;
    let minRayDist = 0.30;
    const pt = new THREE.Vector3();
    for (const mesh of wireMeshes) {
      const curve = mesh.userData?.curve as THREE.CubicBezierCurve3 | undefined;
      if (!curve) continue;
      for (let t = 0.1; t <= 0.9; t += 0.1) {
        curve.getPoint(t, pt);
        const dist = raycaster.ray.distanceToPoint(pt);
        if (dist < minRayDist) {
          minRayDist = dist;
          bestWire = mesh;
        }
      }
    }
    return bestWire;
  };

  const projectPointerToHorizontalPlane = (
    raycaster: THREE.Raycaster,
    planeY: number
  ): THREE.Vector3 | null => {
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -planeY);
    const target = new THREE.Vector3();
    const hit = raycaster.ray.intersectPlane(plane, target);
    if (!hit) return null;
    target.x = Math.max(-22, Math.min(22, target.x));
    target.z = Math.max(-22, Math.min(22, target.z));
    return target;
  };

  // =============================================================================
  // RAYCAST SELECTION & PIN-TO-PIN CONNECTION (STEPS 3 & 4)
  // =============================================================================

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return; // Primary button only
    const container = containerRef.current;
    const camera = cameraRef.current;
    const hitboxGroup = pinHitboxGroupRef.current;
    if (!container || !camera || !hitboxGroup) return;

    const rect = container.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((e.clientX - rect.left) / container.clientWidth) * 2 - 1,
      -((e.clientY - rect.top) / container.clientHeight) * 2 + 1
    );

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, camera);

    const closestHit = resolveNearestPinHit(raycaster, hitboxGroup);
    if (!closestHit) return;

    // In Trace Mode, clicking a pin immediately isolates and traces its electrical net
    if (isTraceModeActive) {
      e.stopPropagation();
      suppressNextClickRef.current = true;
      const data = closestHit.object.userData;
      setSelectedTracePin({
        compId: data.componentId,
        pinId: data.pinId,
        compName: data.componentName,
        pinName: data.pinName,
      });
      setSelectedWireId(null);
      setSelectedId(null);
      return;
    }

    // Hit a valid pin: start temporary wire-drawing session
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}

    const data = closestHit.object.userData;
    const sourcePos = closestHit.object.position.clone();
    const prevControlsEnabled = controlsRef.current ? controlsRef.current.enabled : true;
    if (controlsRef.current) {
      controlsRef.current.enabled = false;
    }

    suppressNextClickRef.current = true;
    activeWireDragRef.current = {
      componentId: data.componentId,
      componentName: data.componentName,
      pinId: data.pinId,
      pinName: data.pinName,
      sourceWorldPos: sourcePos,
      prevControlsEnabled,
      pointerId: e.pointerId,
      hoveredTarget: null,
    };

    if (sourceHighlightMeshRef.current) {
      sourceHighlightMeshRef.current.position.copy(sourcePos);
      sourceHighlightMeshRef.current.visible = true;
    }

    updatePreviewWire(sourcePos, sourcePos.clone().add(new THREE.Vector3(0.01, 0.2, 0.01)));

    if (typeof window !== "undefined") {
      (window as any).__buildbench_is_dragging_wire = true;
    }
  };

  // PIN HOVER RAYCASTING & LIVE DRAG UPDATE (STAGE 3C.4B + 3C.4C)
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const container = containerRef.current;
    const camera = cameraRef.current;
    const hitboxGroup = pinHitboxGroupRef.current;
    const halo = hoverHighlightMeshRef.current;
    if (!container || !camera || !hitboxGroup) return;

    const rect = container.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((e.clientX - rect.left) / container.clientWidth) * 2 - 1,
      -((e.clientY - rect.top) / container.clientHeight) * 2 + 1
    );

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, camera);

    // If dragging a wire preview, check for target pin snapping first
    if (activeWireDragRef.current) {
      const drag = activeWireDragRef.current;
      const targetHit = resolveNearestPinHit(raycaster, hitboxGroup);

      if (
        targetHit &&
        targetHit.object.userData.componentId !== undefined
      ) {
        const tData = targetHit.object.userData;
        // Must be a different pin (not the source pin itself)
        const isSelfPin =
          tData.componentId === drag.componentId &&
          tData.pinId === drag.pinId;

        if (!isSelfPin) {
          // Validate the connection
          const validation = validatePinConnection(
            drag.componentId,
            drag.pinId,
            tData.componentId,
            tData.pinId,
            sceneObjects,
            jumperWires
          );

          const targetWorldPos = targetHit.object.position.clone();

          // Update target highlight (green = valid, red = invalid)
          if (targetHighlightMeshRef.current) {
            targetHighlightMeshRef.current.position.copy(targetWorldPos);
            (targetHighlightMeshRef.current.material as THREE.MeshBasicMaterial).color.set(
              validation.valid ? (validation.severity === "warning" ? 0xffaa00 : 0x00ff44) : 0xff2222
            );
            targetHighlightMeshRef.current.visible = true;
          }

          // Snap preview wire endpoint to target pin world pos
          updatePreviewWire(drag.sourceWorldPos, targetWorldPos);

          // Store hovered target for commit
          drag.hoveredTarget = {
            componentId: tData.componentId,
            componentName: tData.componentName,
            pinId: tData.pinId,
            pinName: tData.pinName,
            worldPos: targetWorldPos,
            validation,
          };

          // Show validation status in tooltip
          setHoveredPinInfo({
            componentId: tData.componentId,
            componentName: tData.componentName,
            pinId: tData.pinId,
            pinName: tData.pinName,
            pinType: tData.pinType,
            x: e.clientX,
            y: e.clientY,
            validationStatus: validation.severity,
            validationMessage: validation.message,
          });

          return;
        }
      }

      // No target pin hit — clear target highlight and use ground-plane projection
      if (targetHighlightMeshRef.current) {
        targetHighlightMeshRef.current.visible = false;
      }
      drag.hoveredTarget = null;
      setHoveredPinInfo(null);

      const targetPos = projectPointerToHorizontalPlane(
        raycaster,
        drag.sourceWorldPos.y
      );
      if (targetPos) {
        updatePreviewWire(drag.sourceWorldPos, targetPos);
      }
      return;
    }

    // Otherwise, run hover detection
    const closestHit = resolveNearestPinHit(raycaster, hitboxGroup);
    if (closestHit) {
      const data = closestHit.object.userData;
      if (halo) {
        halo.position.copy(closestHit.object.position);
        halo.visible = true;
      }

      // Gather connected branches for Pin Intelligence (Stage 3C.9A)
      const connectedBranches: Array<{ compName: string; pinName: string }> = [];
      jumperWires.forEach((w) => {
        if (w.fromComponentId === data.componentId && w.fromPinId === data.pinId) {
          const targetComp = sceneObjects.find((o) => o.id === w.toComponentId);
          const targetPin = targetComp ? findPinDef(targetComp, w.toPinId) : undefined;
          connectedBranches.push({
            compName: targetComp?.name || w.toComponentId,
            pinName: targetPin?.name || w.toPinId.toUpperCase(),
          });
        } else if (w.toComponentId === data.componentId && w.toPinId === data.pinId) {
          const targetComp = sceneObjects.find((o) => o.id === w.fromComponentId);
          const targetPin = targetComp ? findPinDef(targetComp, w.fromPinId) : undefined;
          connectedBranches.push({
            compName: targetComp?.name || w.fromComponentId,
            pinName: targetPin?.name || w.fromPinId.toUpperCase(),
          });
        }
      });

      setHoveredPinInfo({
        componentId: data.componentId,
        componentName: data.componentName,
        pinId: data.pinId,
        pinName: data.pinName,
        pinType: data.pinType,
        x: e.clientX,
        y: e.clientY,
        connectedBranches,
      });

      if (hoveredWireId !== null) {
        setHoveredWireId(null);
        setHoveredWireScreenPos(null);
      }
    } else {
      if (halo) halo.visible = false;
      if (hoveredPinInfo !== null) {
        setHoveredPinInfo(null);
      }

      // Wire Hover Detection (Stage 3C.9A)
      const wireMeshes = Array.from(wireMeshMapRef.current.values());
      const wireHitMesh = resolveNearestWireHit(raycaster, wireMeshes);
      if (wireHitMesh) {
        const hitWireId = wireHitMesh.name;
        if (hoveredWireId !== hitWireId) {
          setHoveredWireId(hitWireId);
        }
        setHoveredWireScreenPos({ x: e.clientX, y: e.clientY });
      } else {
        if (hoveredWireId !== null) {
          setHoveredWireId(null);
          setHoveredWireScreenPos(null);
        }
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activeWireDragRef.current) return;

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {}

    const drag = activeWireDragRef.current;
    const target = drag.hoveredTarget;

    if (target && target.validation.valid) {
      const fromComp = sceneObjects.find((o) => o.id === drag.componentId);
      const toComp = sceneObjects.find((o) => o.id === target.componentId);
      if (fromComp && toComp) {
        const fromPinDef = findPinDef(fromComp, drag.pinId);
        const toPinDef = findPinDef(toComp, target.pinId);
        const fromName = `${fromComp.name} ${fromPinDef?.name ?? drag.pinId}`;
        const toName = `${toComp.name} ${toPinDef?.name ?? target.pinId}`;

        if (target.validation.severity === "warning") {
          // Stage 3C.6 Phase 3: Warning-level connections require explicit user confirmation
          setPendingWarningConnection({
            fromCompId: drag.componentId,
            fromPinId: drag.pinId,
            toCompId: target.componentId,
            toPinId: target.pinId,
            color: wireColorChoice || "#ef4444",
            message: target.validation.message,
            fromName,
            toName,
          });
        } else {
          // ---- COMMIT THE VALID CONNECTION ----
          const fromWorldPos = fromPinDef
            ? getPinWorldPos(fromComp, fromPinDef)
            : [drag.sourceWorldPos.x, drag.sourceWorldPos.y, drag.sourceWorldPos.z] as [number, number, number];
          const toWorldPos = toPinDef
            ? getPinWorldPos(toComp, toPinDef)
            : [target.worldPos.x, target.worldPos.y, target.worldPos.z] as [number, number, number];

          const newWire: JumperWireData = {
            id: `user-wire-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
            color: wireColorChoice || "#ef4444",
            fromComponentId: drag.componentId,
            fromPinId: drag.pinId,
            toComponentId: target.componentId,
            toPinId: target.pinId,
            fromName,
            toName,
            fromPos: fromWorldPos,
            toPos: toWorldPos,
            sagHeight: calculateSag(fromWorldPos, toWorldPos),
            isUserCreated: true,
          };

          setJumperWires((prev) => {
            const dup = prev.some(
              (w) =>
                (w.fromComponentId === newWire.fromComponentId && w.fromPinId === newWire.fromPinId && w.toComponentId === newWire.toComponentId && w.toPinId === newWire.toPinId) ||
                (w.fromComponentId === newWire.toComponentId && w.fromPinId === newWire.toPinId && w.toComponentId === newWire.fromComponentId && w.toPinId === newWire.fromPinId)
            );
            return dup ? prev : [...prev, newWire];
          });
          notify(`🔗 Connected: ${newWire.fromName} → ${newWire.toName}`);
        }
      }
    } else if (target && !target.validation.valid) {
      // Invalid target — show rejection message, don't commit
      notify(`❌ ${target.validation.message}`);
    }
    // else: released in open space — silent cancel

    cleanupWireDrag();
    setTimeout(() => {
      suppressNextClickRef.current = false;
    }, 50);
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {}
    suppressNextClickRef.current = false;
    cleanupWireDrag();
  };

  const handlePointerLeave = () => {
    if (!activeWireDragRef.current) {
      if (hoverHighlightMeshRef.current) {
        hoverHighlightMeshRef.current.visible = false;
      }
      setHoveredPinInfo(null);
    }
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    const container = containerRef.current;
    const camera = cameraRef.current;
    const scene = sceneRef.current;
    const hitboxGroup = pinHitboxGroupRef.current;
    if (!container || !camera || !scene) return;

    const rect = container.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((e.clientX - rect.left) / container.clientWidth) * 2 - 1,
      -((e.clientY - rect.top) / container.clientHeight) * 2 + 1
    );

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, camera);

    // 1. Check Wire Click
    const wireMeshes = Array.from(wireMeshMapRef.current.values());
    const wireHitMesh = resolveNearestWireHit(raycaster, wireMeshes);
    if (wireHitMesh) {
      setSelectedWireId(wireHitMesh.name);
      setSelectedId(null);
      setSelectedTracePin(null);
      return;
    }

    // 2. Check Pin Click (Pin Intelligence & Trace Mode)
    if (hitboxGroup) {
      const pinHit = resolveNearestPinHit(raycaster, hitboxGroup);
      if (pinHit) {
        const data = pinHit.object.userData;
        // Same lead rule as a pin-name click, so the 3D pin and its caption
        // aim the meter the same way.
        assignDmmProbe({
          compId: data.componentId,
          pinId: data.pinId,
          compName: data.componentName,
          pinName: data.pinName,
        });
        setSelectedWireId(null);
        // Keep the pin's part selected: its captions stay on the bench, so the
        // lead badge is visible right away.
        setSelectedId(data.componentId);
        return;
      }
    }

    // 3. Check Component Meshes
    const meshes = Array.from(meshMapRef.current.values());
    const intersects = raycaster.intersectObjects(meshes, true);
    if (intersects.length > 0) {
      let hit: THREE.Object3D | null = intersects[0].object;
      while (hit && hit.parent && hit.parent !== scene) {
        if (meshMapRef.current.has(hit.name)) break;
        hit = hit.parent;
      }
      if (hit && meshMapRef.current.has(hit.name)) {
        setSelectedId(hit.name);
        setSelectedWireId(null);
        // Keep the red probe where it is: the next pin name you click belongs to
        // this part, and dropping the probe would lose the first lead.
        return;
      }
    }

    setSelectedId(null);
    setSelectedWireId(null);
    setSelectedTracePin(null);
  };

  // Create Jumper Wire between two specific pins (Step 3 / Stage 3C.6)
  const handleCreatePinConnection = (
    fromCompId: string,
    fromPinId: string,
    toCompId: string,
    toPinId: string,
    color: string
  ) => {
    const validation = validatePinConnection(
      fromCompId,
      fromPinId,
      toCompId,
      toPinId,
      sceneObjects,
      jumperWires
    );

    if (!validation.valid) {
      notify(`❌ ${validation.message}`);
      return;
    }

    const fromComp = sceneObjects.find((o) => o.id === fromCompId);
    const toComp = sceneObjects.find((o) => o.id === toCompId);
    if (!fromComp || !toComp) return;

    const fromPin = findPinDef(fromComp, fromPinId);
    const toPin = findPinDef(toComp, toPinId);
    if (!fromPin || !toPin) return;

    if (validation.severity === "warning") {
      setShowWireModal(false);
      setWiringStartPin(null);
      setPendingWarningConnection({
        fromCompId: fromComp.id,
        fromPinId: fromPin.id,
        toCompId: toComp.id,
        toPinId: toPin.id,
        color,
        message: validation.message,
        fromName: `${fromComp.name} ${fromPin.name}`,
        toName: `${toComp.name} ${toPin.name}`,
      });
      return;
    }

    const fromWorld = getPinWorldPos(fromComp, fromPin);
    const toWorld = getPinWorldPos(toComp, toPin);

    const newId = `user-wire-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const newWire: JumperWireData = {
      id: newId,
      color,
      fromComponentId: fromComp.id,
      fromPinId: fromPin.id,
      toComponentId: toComp.id,
      toPinId: toPin.id,
      fromName: `${fromComp.name} ${fromPin.name}`,
      toName: `${toComp.name} ${toPin.name}`,
      fromPos: fromWorld,
      toPos: toWorld,
      sagHeight: calculateSag(fromWorld, toWorld),
      isUserCreated: true,
    };

    setJumperWires((prev) => {
      const dup = prev.some(
        (w) =>
          (w.fromComponentId === newWire.fromComponentId && w.fromPinId === newWire.fromPinId && w.toComponentId === newWire.toComponentId && w.toPinId === newWire.toPinId) ||
          (w.fromComponentId === newWire.toComponentId && w.fromPinId === newWire.toPinId && w.toComponentId === newWire.fromComponentId && w.toPinId === newWire.fromPinId)
      );
      return dup ? prev : [...prev, newWire];
    });
    setSelectedWireId(newId);
    setWiringStartPin(null);
    setShowWireModal(false);
    notify(`Connected ${newWire.fromName} → ${newWire.toName}`);
  };

  // Confirm Warning-Level Connection (Stage 3C.6 Phase 3)
  const handleConfirmWarningConnection = () => {
    if (!pendingWarningConnection) return;
    const pending = pendingWarningConnection;

    // Re-run full validation including duplicate check before committing
    const recheck = validatePinConnection(
      pending.fromCompId,
      pending.fromPinId,
      pending.toCompId,
      pending.toPinId,
      sceneObjects,
      jumperWires
    );

    if (!recheck.valid) {
      setPendingWarningConnection(null);
      notify(`❌ ${recheck.message}`);
      return;
    }

    const fromComp = sceneObjects.find((o) => o.id === pending.fromCompId);
    const toComp = sceneObjects.find((o) => o.id === pending.toCompId);
    if (!fromComp || !toComp) {
      setPendingWarningConnection(null);
      notify("❌ Source or target component no longer exists.");
      return;
    }

    const fromPin = findPinDef(fromComp, pending.fromPinId);
    const toPin = findPinDef(toComp, pending.toPinId);
    if (!fromPin || !toPin) {
      setPendingWarningConnection(null);
      notify("❌ Source or target pin no longer exists.");
      return;
    }

    const fromWorld = getPinWorldPos(fromComp, fromPin);
    const toWorld = getPinWorldPos(toComp, toPin);
    const newId = `user-wire-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const newWire: JumperWireData = {
      id: newId,
      color: pending.color,
      fromComponentId: fromComp.id,
      fromPinId: fromPin.id,
      toComponentId: toComp.id,
      toPinId: toPin.id,
      fromName: pending.fromName,
      toName: pending.toName,
      fromPos: fromWorld,
      toPos: toWorld,
      sagHeight: calculateSag(fromWorld, toWorld),
      isUserCreated: true,
    };

    setJumperWires((prev) => {
      const dup = prev.some(
        (w) =>
          (w.fromComponentId === newWire.fromComponentId && w.fromPinId === newWire.fromPinId && w.toComponentId === newWire.toComponentId && w.toPinId === newWire.toPinId) ||
          (w.fromComponentId === newWire.toComponentId && w.fromPinId === newWire.toPinId && w.toComponentId === newWire.fromComponentId && w.toPinId === newWire.fromPinId)
      );
      return dup ? prev : [...prev, newWire];
    });
    setPendingWarningConnection(null);
    notify(`⚠️ Confirmed & connected: ${newWire.fromName} → ${newWire.toName}`);
  };

  // Add Part to Workspace
  const handleAddPart = (type: PartType) => {
    const partDef = PART_DEFINITIONS.find((p) => p.type === type);
    const newId = `comp-${type}-${Date.now().toString().slice(-6)}`;
    const offset = (sceneObjects.length % 4) * 2 - 3;
    const newObj: SceneObjectData = {
      id: newId,
      name: partDef ? partDef.name : type,
      type,
      position: [offset, 0, offset],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
    };
    setSceneObjects((prev) => [...prev, newObj]);
    setSelectedId(newId);
    notify(`Added ${newObj.name}`);
  };

  // Empty the bench, dropping a preset that was deep-linked from the track
  const clearBenchPreset = () => {
    setSceneObjects([]);
    setJumperWires([]);
    setSelectedId("");
    setBenchPreset(null);
    notify("Bench cleared");
  };

  // Load Preset Circuit
  const handleLoadPreset = (preset: CircuitPreset) => {
    setSceneObjects(preset.objects);
    setJumperWires(preset.wires);
    setActivePresetId(preset.id);
    setProjectTitle(preset.name);
    setSelectedId(preset.objects[preset.objects.length - 1].id);
    setShowPresetsModal(false);
    setIsSimulating(false);
    notify(`Loaded Preset: ${preset.name}`);
  };

  // Delete Wire
  const handleDeleteWire = (wireId: string) => {
    setJumperWires((prev) => prev.filter((w) => w.id !== wireId));
    setSelectedWireId(null);
    notify("Removed wire (Netlist updated)");
  };

  // ---------------------------------------------------------------------------
  // Bench file actions (the File / Edit / Export menus and their shortcuts)
  // ---------------------------------------------------------------------------
  const componentNameById = (id: string) =>
    sceneObjects.find((object) => object.id === id)?.name ?? id;

  const benchSnapshot = (): BenchSnapshot => ({ objects: sceneObjects, wires: jumperWires });

  const downloadTextFile = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const workspaceFileBase = () =>
    projectTitle
      .trim()
      .replace(/[^a-z0-9-_]+/gi, "-")
      .replace(/^-+|-+$/g, "")
      .toLowerCase() || "buildbench-workspace";

  const handleLoadSnapshot = (snapshot: BenchSnapshot) => {
    historySnapshotRef.current = snapshot;
    setSceneObjects(snapshot.objects);
    setJumperWires(snapshot.wires);
    setSelectedId(null);
    setSelectedWireId(null);
  };

  const handleUndo = () => {
    if (historyPast.length === 0) return;
    const previous = historyPast[historyPast.length - 1];
    setHistoryPast((past) => past.slice(0, -1));
    setHistoryFuture((future) => [benchSnapshot(), ...future].slice(0, 50));
    handleLoadSnapshot(previous);
    notify("Undo");
  };

  const handleRedo = () => {
    if (historyFuture.length === 0) return;
    const next = historyFuture[0];
    setHistoryFuture((future) => future.slice(1));
    setHistoryPast((past) => [...past, benchSnapshot()].slice(-50));
    handleLoadSnapshot(next);
    notify("Redo");
  };

  const removeSelectedPart = () => {
    if (!selectedId) return;
    setSceneObjects((prev) => prev.filter((object) => object.id !== selectedId));
    setJumperWires((prev) =>
      prev.filter((wire) => wire.fromComponentId !== selectedId && wire.toComponentId !== selectedId)
    );
    setSelectedId(null);
    notify("Removed part and associated wires");
  };

  const handleNewWorkspace = () => {
    setSceneObjects([]);
    setJumperWires([]);
    setSelectedId(null);
    setSelectedWireId(null);
    setProjectTitle("Untitled circuit");
    notify("New blank workspace");
  };

  const handleMakeCopy = () => {
    const copyId = `copy_${Date.now()}`;
    localStorage.setItem(
      `bb_3d_circuit_${copyId}`,
      JSON.stringify({ ...benchSnapshot(), id: copyId, name: `${projectTitle} copy`, updatedAt: new Date().toISOString() })
    );
    notify(`Duplicated in browser storage as ${copyId}`);
  };

  const handleExportWorkspaceJson = () => {
    downloadTextFile(
      `${workspaceFileBase()}.json`,
      JSON.stringify(
        { ...benchSnapshot(), name: projectTitle, updatedAt: new Date().toISOString() },
        null,
        2
      ),
      "application/json"
    );
    notify("Exported workspace JSON");
  };

  const handleSaveLocalCopy = () => {
    downloadTextFile(
      `${workspaceFileBase()}-copy.json`,
      JSON.stringify(
        { ...benchSnapshot(), name: `${projectTitle} copy`, updatedAt: new Date().toISOString() },
        null,
        2
      ),
      "application/json"
    );
    notify("Saved a local copy of this workspace");
  };

  const csvCell = (value: string) => `"${value.replace(/"/g, '""')}"`;

  const handleExportBom = () => {
    const grouped = new Map<string, { name: string; type: string; designators: string[] }>();
    sceneObjects.forEach((object) => {
      const entry = grouped.get(object.type) ?? {
        name: object.name,
        type: object.type,
        designators: [],
      };
      entry.designators.push(object.designator || object.id);
      grouped.set(object.type, entry);
    });
    const rows = ["Quantity,Part,Type,Designators"];
    grouped.forEach((entry) => {
      rows.push(
        [
          String(entry.designators.length),
          csvCell(entry.name),
          csvCell(entry.type),
          csvCell(entry.designators.join(" ")),
        ].join(",")
      );
    });
    if (sceneObjects.length === 0) rows.push("0,No parts placed,,,");
    downloadTextFile(`${workspaceFileBase()}-bom.csv`, rows.join("\n"), "text/csv");
    notify("Exported bill of materials");
  };

  const handleExportNetlist = () => {
    const rows = ["From component,From pin,To component,To pin,Color"];
    jumperWires.forEach((wire) => {
      rows.push(
        [
          csvCell(componentNameById(wire.fromComponentId)),
          csvCell(wire.fromName),
          csvCell(componentNameById(wire.toComponentId)),
          csvCell(wire.toName),
          csvCell(wire.color),
        ].join(",")
      );
    });
    downloadTextFile(`${workspaceFileBase()}-netlist.csv`, rows.join("\n"), "text/csv");
    notify(`Exported ${jumperWires.length} netlist connection(s)`);
  };

  const handleCopyNetlist = async () => {
    const text = jumperWires
      .map(
        (wire) =>
          `${componentNameById(wire.fromComponentId)} ${wire.fromName} -> ${componentNameById(
            wire.toComponentId
          )} ${wire.toName}`
      )
      .join("\n");
    try {
      await navigator.clipboard.writeText(text || "No wires placed");
      notify("Netlist copied to clipboard");
    } catch {
      notify("Clipboard unavailable in this browser");
    }
  };

  const handleImportWorkspaceFile = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as {
        objects?: SceneObjectData[];
        wires?: JumperWireData[];
        name?: string;
      };
      if (!Array.isArray(parsed.objects) || !Array.isArray(parsed.wires)) {
        throw new Error("invalid workspace");
      }
      setSceneObjects(parsed.objects);
      setJumperWires(parsed.wires);
      if (typeof parsed.name === "string" && parsed.name.trim()) setProjectTitle(parsed.name);
      setSelectedId(null);
      setSelectedWireId(null);
      notify(`Imported ${file.name}`);
    } catch {
      notify("Import failed — choose a BuildBench workspace JSON file");
    }
  };

  const benchMenus: {
    id: "file" | "edit" | "export" | "help";
    label: string;
    items: BenchMenuItem[];
  }[] = [
    {
      id: "file",
      label: "File",
      items: [
        { label: "New", action: handleNewWorkspace },
        { label: "Open…", shortcut: "Ctrl+O", action: () => fileInputRef.current?.click() },
        { label: "Save", shortcut: "Ctrl+S", action: handleSaveWorkspace },
        { label: "Make a copy", action: handleMakeCopy },
        { separator: true, label: "" },
        { label: "Import JSON…", action: () => fileInputRef.current?.click() },
        { label: "Save local copy", shortcut: "Ctrl+Shift+S", action: handleSaveLocalCopy },
      ],
    },
    {
      id: "edit",
      label: "Edit",
      items: [
        { label: "Undo", shortcut: "Ctrl+Z", action: handleUndo, disabled: historyPast.length === 0 },
        { label: "Redo", shortcut: "Ctrl+Shift+Z", action: handleRedo, disabled: historyFuture.length === 0 },
        { separator: true, label: "" },
        { label: "Delete selected part", shortcut: "Del", action: removeSelectedPart, disabled: !selectedObj },
        {
          label: "Remove selected wire",
          action: () => selectedWire && handleDeleteWire(selectedWire.id),
          disabled: !selectedWire,
        },
        { label: "Clear bench", action: clearBenchPreset },
      ],
    },
    {
      id: "export",
      label: "Export",
      items: [
        { label: "Workspace JSON", action: handleExportWorkspaceJson },
        { label: "Bill of materials (CSV)", action: handleExportBom },
        { label: "Netlist (CSV)", action: handleExportNetlist },
        { separator: true, label: "" },
        { label: "Copy netlist", action: handleCopyNetlist },
      ],
    },
    {
      id: "help",
      label: "Help",
      items: [
        { label: "Keyboard shortcuts", shortcut: "?", action: () => setShowShortcutsModal(true) },
        { label: "Circuit validation details", action: () => setShowValidationDetailModal(true) },
      ],
    },
  ];

  // Close the menu on an outside click or Escape
  useEffect(() => {
    if (!openMenu) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (menuBarRef.current && !menuBarRef.current.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [openMenu]);

  // Editor-wide keyboard shortcuts (save/open/undo/redo/delete/shortcut sheet)
  useEffect(() => {
    const handleEditorKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        !!target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (event.key === "Escape") {
        setOpenMenu(null);
        setShowShortcutsModal(false);
        return;
      }
      if (!isTyping && event.key === "?") {
        event.preventDefault();
        setShowShortcutsModal(true);
        return;
      }

      const modifier = event.metaKey || event.ctrlKey;
      const key = event.key.toLowerCase();

      if (!modifier && !isTyping && (key === "delete" || key === "backspace")) {
        if (selectedId) {
          event.preventDefault();
          removeSelectedPart();
        }
        return;
      }
      if (!modifier) return;

      if (key === "s") {
        event.preventDefault();
        if (event.shiftKey) handleSaveLocalCopy();
        else handleSaveWorkspace();
      } else if (key === "o") {
        event.preventDefault();
        fileInputRef.current?.click();
      } else if (key === "z") {
        event.preventDefault();
        if (event.shiftKey) handleRedo();
        else handleUndo();
      } else if (key === "y") {
        event.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener("keydown", handleEditorKeyDown);
    return () => window.removeEventListener("keydown", handleEditorKeyDown);
  });

  // Library filter for the parts search box
  const normalizedLibraryQuery = libraryQuery.trim().toLowerCase();
  const filteredLibraryCategories = EQUIPMENT_LIBRARY_CATEGORIES.map((category) => ({
    ...category,
    items: category.items.filter((item) =>
      `${item.name} ${item.subtitle} ${item.iconLabel}`.toLowerCase().includes(normalizedLibraryQuery)
    ),
  })).filter((category) => category.items.length > 0);

  // Camera Presets
  const handleCameraPreset = (view: "iso" | "top" | "front" | "side" | "focus") => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;

    if (view === "iso") {
      camera.position.set(13.5, 10.5, 17);
      controls.target.set(0, 0.9, -0.3);
    } else if (view === "top") {
      camera.position.set(0, 26, 0.01);
      controls.target.set(0, 0, 0);
    } else if (view === "front") {
      camera.position.set(0, 4, 24);
      controls.target.set(0, 1, 0);
    } else if (view === "side") {
      camera.position.set(24, 6, 0);
      controls.target.set(0, 1, 0);
    } else if (view === "focus" && selectedObj) {
      camera.position.set(selectedObj.position[0] + 5, selectedObj.position[1] + 5, selectedObj.position[2] + 6);
      controls.target.set(selectedObj.position[0], selectedObj.position[1], selectedObj.position[2]);
    }
    controls.update();
  };

  // Frame the whole bench, or a single jumper, in the viewport
  const handleFitBench = () => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    if (sceneObjects.length === 0) {
      camera.position.set(13.5, 10.5, 17);
      controls.target.set(0, 0.9, -0.3);
      controls.update();
      return;
    }
    const xs = sceneObjects.map((object) => object.position[0]);
    const zs = sceneObjects.map((object) => object.position[2]);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minZ = Math.min(...zs);
    const maxZ = Math.max(...zs);
    const centerX = (minX + maxX) / 2;
    const centerZ = (minZ + maxZ) / 2;
    const spanX = maxX - minX + 12;
    const spanZ = maxZ - minZ + 12;
    const distance = Math.max(24, Math.max(spanX, spanZ) * 1.2);
    camera.position.set(centerX, distance * 0.62, centerZ + distance * 0.95);
    controls.target.set(centerX, 0.6, centerZ);
    controls.update();
    notify("Camera framed to the whole bench");
  };

  const handleFocusWire = (wire: JumperWireData) => {
    setSelectedWireId(wire.id);
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    const midX = (wire.fromPos[0] + wire.toPos[0]) / 2;
    const midY = Math.max(wire.fromPos[1], wire.toPos[1]);
    const midZ = (wire.fromPos[2] + wire.toPos[2]) / 2;
    camera.position.set(midX + 5, midY + 5, midZ + 7);
    controls.target.set(midX, midY, midZ);
    controls.update();
  };

  // Circuit Validation Banner
  const validationClassMap: Record<string, string> = {
    "short-circuit": "border-red-500 bg-red-100/20",
    "voltage-hazard": "border-orange-500 bg-orange-100/20",
    "missing-power": "border-yellow-500 bg-yellow-100/20",
    "missing-ground": "border-yellow-500 bg-yellow-100/20",
    "floating-pin": "border-blue-500 bg-blue-100/20",
  };

  const getSeverityLabel = (severity: "error" | "warning" | "info"): string => {
    switch (severity) {
      case "error":
        return "Error";
      case "warning":
        return "Warning";
      case "info":
        return "Info";
    }
  };

  // =============================================================================
  // RENDER INTERFACE
  // =============================================================================

  return (
    <div className="h-screen bg-[#f8faf7] text-black flex flex-col font-sans select-none overflow-hidden">
      <Navbar />

      {/* Floating Notification Toast */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-black text-[#ccff00] border-2 border-black px-4 py-2 rounded-xl text-xs font-mono font-bold shadow-brutal flex items-center space-x-2 animate-in fade-in">
          <Sparkles className="w-4 h-4 text-[#ccff00]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Workspace Frame */}
      <main className="flex-1 flex flex-col pt-16 min-h-0 h-full overflow-hidden">
        {/* FILE / EDIT / EXPORT / HELP MENU BAR */}
        <div
          ref={menuBarRef}
          className="bg-[#f8faf7] border-b-2 border-black px-2 sm:px-3 h-9 flex items-center gap-0.5 text-[11px] font-mono shrink-0 z-30 relative"
        >
          {benchMenus.map((menu) => (
            <div key={menu.id} className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu((current) => (current === menu.id ? null : menu.id))}
                aria-haspopup="menu"
                aria-expanded={openMenu === menu.id}
                className={`px-2.5 py-1 rounded-md font-bold transition-colors ${
                  openMenu === menu.id ? "bg-black text-[#ccff00]" : "hover:bg-black/5"
                }`}
              >
                {menu.label}
              </button>
              {openMenu === menu.id && (
                <div
                  role="menu"
                  className="absolute left-0 top-full mt-1 w-60 bg-white border-2 border-black rounded-xl shadow-brutal py-1 z-50"
                >
                  {menu.items.map((item, index) =>
                    item.separator ? (
                      <div key={`sep-${index}`} className="my-1 border-t border-zinc-200" />
                    ) : (
                      <button
                        key={item.label}
                        type="button"
                        role="menuitem"
                        disabled={item.disabled}
                        onClick={() => {
                          setOpenMenu(null);
                          item.action?.();
                        }}
                        className="w-full text-left px-3 py-1.5 flex items-center justify-between gap-3 hover:bg-[#ccff00] disabled:opacity-40 disabled:hover:bg-transparent disabled:cursor-not-allowed"
                      >
                        <span>{item.label}</span>
                        {item.shortcut && (
                          <kbd className="text-[9px] text-zinc-500 font-mono">{item.shortcut}</kbd>
                        )}
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          ))}
          <span className="ml-auto hidden sm:flex items-center gap-2 text-[10px] text-zinc-500">
            <span>{sceneObjects.length} part{sceneObjects.length === 1 ? "" : "s"}</span>
            <span>·</span>
            <span>{jumperWires.length} wire{jumperWires.length === 1 ? "" : "s"}</span>
          </span>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void handleImportWorkspaceFile(file);
              event.target.value = "";
            }}
          />
        </div>

        {/* Deep-linked bench preset banner */}
        {benchPreset && (
          <div className="h-9 shrink-0 border-b-2 border-black bg-[#ccff00] px-4 flex items-center justify-between gap-3 z-20">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 min-w-0">
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Bench preset · {benchPreset.label}</span>
            </span>
            <button
              type="button"
              onClick={clearBenchPreset}
              className="shrink-0 text-[10px] font-mono font-bold px-2.5 py-1 rounded-full border border-black bg-black text-[#ccff00] hover:bg-zinc-800 transition-colors"
            >
              Clear bench
            </button>
          </div>
        )}

        {/* Circuit Validation Banner (ERC) */}
        <div className="bg-white border-b-2 border-black px-4 py-2 z-20 flex flex-wrap items-center justify-between gap-3 text-xs font-mono shrink-0">
          <div className="flex items-center space-x-3">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider flex items-center gap-1.5">
              {validationAlerts.length === 0 ? (
                <>
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span className="text-emerald-700">Circuit Valid</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4 text-red-600" />
                  <span className="text-red-600">Errors: {validationAlerts.length}</span>
                </>
              )}
            </span>
            {validationAlerts.length > 0 && (
              <button
                type="button"
                onClick={() => setShowValidationDetailModal(true)}
                className="text-[10px] font-mono font-bold px-2 py-1 rounded border border-black bg-black text-[#ccff00] hover:bg-zinc-800 transition-colors"
              >
                Details
              </button>
            )}
          </div>
          {validationAlerts.length > 0 && (
            <div className="text-[10px] font-mono text-zinc-600 max-w-md truncate">
              {validationAlerts.map((alert) => (
                <span key={alert.id} className="mr-3">
                  <span className="font-medium">{alert.title}</span>: {alert.description}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* ===================================================================== */}
        {/* WORKSPACE TOOLBAR */}
        {/* ===================================================================== */}
        <header className="bg-white border-b-2 border-black px-4 py-2.5 z-20 flex items-center justify-between gap-3 text-xs font-mono shrink-0">
          <div className="flex items-center space-x-3">
            {/* Circuit name + preset dropdown */}
            <div className="flex items-center rounded-xl border-2 border-black bg-[#f8faf7] overflow-hidden">
              <Cpu className="w-4 h-4 mx-2 text-black shrink-0" />
              <input
                value={projectTitle}
                onChange={(event) => setProjectTitle(event.target.value)}
                aria-label="Circuit name"
                spellCheck={false}
                className="w-40 sm:w-52 bg-transparent py-1.5 text-sm font-black tracking-tight focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPresetsModal(true)}
                title="Open circuit presets"
                className="h-full px-2 py-1.5 border-l-2 border-black hover:bg-[#ccff00] transition-colors"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* DMM Probe Toggle */}
            <button
              type="button"
              onClick={() => setShowDmmModal((prev) => !prev)}
              className="px-2 py-1 rounded border border-black bg-black text-white text-xs font-mono font-bold hover:bg-zinc-800 transition-colors"
            >
              DMM
            </button>
          </div>

          {/* Center Simulation Status & Timer */}
          <div className="flex items-center space-x-3">
            {isSimulating ? (
              <div className="flex items-center space-x-2 bg-emerald-50 border-2 border-emerald-600 text-emerald-800 px-3 py-1 rounded-xl font-mono text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="hidden md:inline">Simulation Clock:</span>
                <span>
                  {Math.floor(simSeconds / 60)
                    .toString()
                    .padStart(2, "0")}
                  :{(simSeconds % 60).toString().padStart(2, "0")}
                </span>
              </div>
            ) : simulationDiagnostic.alerts.some((a) => a.severity === "error") ? (
              <div className="hidden lg:flex items-center space-x-1 text-xs font-mono text-red-600 font-bold">
                <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                <span>Circuit Error ({simulationDiagnostic.alerts.filter((a) => a.severity === "error").length})</span>
              </div>
            ) : (
              <div className="hidden lg:flex items-center space-x-1 text-xs font-mono text-emerald-700 font-bold">
                <ShieldAlert className="w-3.5 h-3.5 text-emerald-600" />
                <span>Simulation Ready</span>
              </div>
            )}

            {/* START / STOP SIMULATION BUTTON */}
            <button
              type="button"
              onClick={() => {
                setIsSimulating((prev) => !prev);
                notify(isSimulating ? "Simulation stopped" : "Started real-time circuit simulation");
              }}
              className={`px-4 py-1.5 rounded-xl border-2 border-black font-mono font-black text-xs flex items-center space-x-2 shadow-brutal-sm transition-all ${
                isSimulating
                  ? "bg-red-500 text-white hover:bg-red-600"
                  : "bg-[#ccff00] text-black hover:bg-[#b8e600]"
              }`}
            >
              {isSimulating ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Stop Simulation</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Start Simulation</span>
                </>
              )}
            </button>
          </div>

          {/* Right Action Buttons */}
          <div className="flex items-center space-x-2">
            {activeProjectParam && (
              <button
                type="button"
                onClick={handleResetToCanonical}
                className="px-2.5 py-1.5 rounded-xl border-2 border-black bg-zinc-100 hover:bg-zinc-200 text-black font-mono font-bold text-xs flex items-center space-x-1.5 shadow-brutal-sm"
                title="Reset to canonical baseline"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Reset</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSaveWorkspace}
              className="px-3 py-1.5 rounded-xl border-2 border-black bg-[#ccff00] hover:bg-[#b8e600] text-black font-mono font-bold text-xs flex items-center space-x-1.5 shadow-brutal-sm"
              title="Save 3D workspace state to browser storage"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save 3D</span>
            </button>

            <button
              type="button"
              onClick={() => setShowWireModal(true)}
              className="px-3 py-1.5 rounded-xl border-2 border-black bg-black text-[#ccff00] hover:bg-zinc-800 font-mono font-bold text-xs flex items-center space-x-1.5 shadow-brutal-sm"
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>+ Connect Wire</span>
            </button>
          </div>
        </header>

        {/* ===================================================================== */}
        {/* TOPOLOGY & CONNECTIVITY STATUS BANNER (STAGE 3C.6 PHASE 2) */}
        {/* ===================================================================== */}
        <div className="bg-white border-b-2 border-black px-4 py-2 z-20 flex flex-wrap items-center justify-between gap-3 text-xs font-mono shrink-0">
          <div className="flex items-center space-x-2">
            {simulationDiagnostic.alerts.length === 0 ? (
              <span className="flex items-center space-x-1.5 text-emerald-700 font-bold">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Topology Checks Passed</span>
                <span className="text-[10px] font-normal text-zinc-500">
                  (Heuristic connectivity checks only — not full ERC or numerical simulation)
                </span>
              </span>
            ) : simulationDiagnostic.status === "error" ? (
              <span className="flex items-center space-x-1.5 text-red-700 font-black">
                <AlertTriangle className="w-4 h-4 text-red-600 animate-bounce" />
                <span>Connection Errors Detected: {simulationDiagnostic.alerts[0].title}</span>
              </span>
            ) : (
              <span className="flex items-center space-x-1.5 text-amber-700 font-bold">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>Topology Warnings Detected: {simulationDiagnostic.alerts[0].title}</span>
              </span>
            )}
          </div>

          {/* Netlist Counts */}
          <div className="flex items-center space-x-3 text-zinc-500 text-[11px]">
            <span>Components: <strong>{sceneObjects.length}</strong></span>
            <span>•</span>
            <span>3D Wires: <strong>{jumperWires.length}</strong></span>
            <span>•</span>
            <span>Alerts: <strong className={simulationDiagnostic.alerts.length > 0 ? "text-red-600" : ""}>{simulationDiagnostic.alerts.length}</strong></span>
          </div>
        </div>

        {/* ===================================================================== */}
        {/* WORKBENCH BODY: 3D CANVAS + INSERT PART SIDEBAR */}
        {/* ===================================================================== */}
        <div className="flex-1 flex overflow-hidden relative min-h-0">
          {/* =================================================================== */}
          {/* LEFT: CATEGORIZED EQUIPMENT LIBRARY (STAGE 3C.8B) */}
          {/* =================================================================== */}
          {showLibrary && (
          <aside
            data-testid="equipment-library-panel"
            className="w-64 sm:w-72 border-r-2 border-black bg-white flex flex-col z-10 shrink-0"
          >
            <div className="p-3 border-b-2 border-black bg-[#f8faf7] space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold uppercase tracking-tight flex items-center space-x-1">
                  <Layers className="w-3.5 h-3.5" />
                  <span>Equipment Library</span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[10px] font-mono text-zinc-500">Click to place</span>
                  <button
                    type="button"
                    onClick={() => setShowLibrary(false)}
                    aria-label="Hide equipment library"
                    title="Hide equipment library — full-width bench"
                    className="p-0.5 rounded border border-transparent hover:border-black hover:bg-white"
                  >
                    <ArrowLeft className="w-3 h-3" />
                  </button>
                </span>
              </div>
              <p className="text-[10px] font-mono text-zinc-500 leading-tight">
                Supported parts insert onto ESD bench; instruments marked Coming Soon.
              </p>
              <div className="relative pt-1">
                <Search className="w-3.5 h-3.5 absolute left-2 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
                <input
                  value={libraryQuery}
                  onChange={(event) => setLibraryQuery(event.target.value)}
                  placeholder="Search parts"
                  aria-label="Search parts"
                  className="w-full pl-7 pr-7 py-1.5 rounded-lg border-2 border-black bg-white text-[11px] font-mono focus:outline-none focus:border-[#84cc16]"
                />
                {libraryQuery && (
                  <button
                    type="button"
                    onClick={() => setLibraryQuery("")}
                    aria-label="Clear part search"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 p-0.5 rounded hover:bg-zinc-100"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Categorized Equipment List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              {filteredLibraryCategories.map((cat) => (
                <div key={cat.id} className="space-y-1.5">
                  <div className="text-[10px] font-mono font-black uppercase tracking-wider text-zinc-500 border-b border-zinc-200 pb-0.5 flex items-center justify-between">
                    <span>{cat.label}</span>
                    <span className="text-zinc-400">{cat.items.length}</span>
                  </div>
                  <div className="space-y-1.5">
                    {cat.items.map((item) => {
                      const isAvailable = Boolean(item.partType) && !item.comingSoon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          disabled={!isAvailable}
                          onClick={() => {
                            if (item.partType && !item.comingSoon) {
                              handleAddPart(item.partType);
                            }
                          }}
                          className={`w-full text-left p-2 rounded-xl border-2 transition-all flex items-center justify-between ${
                            isAvailable
                              ? "border-black bg-white hover:bg-[#f8faf7] hover:shadow-brutal-sm cursor-pointer group"
                              : "border-zinc-200 bg-zinc-50/80 opacity-65 cursor-not-allowed"
                          }`}
                        >
                          <div className="flex items-center space-x-2 min-w-0">
                            <span
                              className={`w-7 h-7 rounded-lg font-mono font-bold text-[10px] flex items-center justify-center shrink-0 ${
                                isAvailable
                                  ? "bg-black text-[#ccff00]"
                                  : "bg-zinc-200 text-zinc-500"
                              }`}
                            >
                              {item.iconLabel}
                            </span>
                            <div className="min-w-0">
                              <span
                                className={`text-xs font-black block truncate ${
                                  isAvailable ? "text-black group-hover:text-blue-600" : "text-zinc-600"
                                }`}
                              >
                                {item.name}
                              </span>
                              <span className="text-[10px] font-mono text-zinc-500 block truncate">
                                {item.subtitle}
                              </span>
                            </div>
                          </div>

                          {isAvailable ? (
                            <Plus className="w-3.5 h-3.5 text-zinc-400 group-hover:text-black shrink-0 ml-1" />
                          ) : (
                            <span className="px-1.5 py-0.5 rounded bg-zinc-200 text-zinc-600 font-mono font-bold text-[8px] uppercase shrink-0 ml-1">
                              Soon
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
              {filteredLibraryCategories.length === 0 && (
                <p className="text-[11px] font-mono text-zinc-500 leading-snug py-2">
                  No parts match “{libraryQuery}”. Try “resistor”, “OLED” or “servo”.
                </p>
              )}
            </div>
          </aside>
          )}

          {/* =================================================================== */}
          {/* CENTER: THREE.JS 3D WORKBENCH VIEWPORT */}
          {/* =================================================================== */}
          <div className="flex-1 relative h-full min-h-0 bg-[#14181f] overflow-hidden">
            <div
              ref={containerRef}
              onClick={handleCanvasClick}
              onPointerDownCapture={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerCancel}
              onPointerLeave={handlePointerLeave}
              className="absolute inset-0 w-full h-full cursor-crosshair"
            />

            {/* Photographic vignette: darkens the frame edges like a real bench photo */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(125% 95% at 50% 42%, rgba(0,0,0,0) 38%, rgba(0,0,0,0.36) 76%, rgba(0,0,0,0.62) 100%)",
              }}
            />

            {/* Reopen the equipment library once it is collapsed */}
            {!showLibrary && (
              <button
                type="button"
                onClick={() => setShowLibrary(true)}
                data-testid="show-library-button"
                aria-label="Show equipment library"
                title="Show equipment library"
                className="absolute bottom-4 left-4 z-10 px-2.5 py-1.5 rounded-xl border-2 border-black bg-white/95 backdrop-blur text-[10px] font-mono font-bold flex items-center gap-1.5 shadow-brutal-sm hover:bg-[#ccff00]"
              >
                <Layers className="w-3.5 h-3.5" /> Equipment <ChevronRight className="w-3 h-3" />
              </button>
            )}

            {/* IN-SCENE PART NAMES & WIRE TAGS */}
            <div
              ref={partLabelLayerRef}
              className="pointer-events-none absolute inset-0 z-[5] overflow-hidden"
              aria-hidden={!showSceneLabels}
            >
              {showSceneLabels &&
                sceneObjects.map((object) => (
                  <div
                    key={`part-label-${object.id}`}
                    data-part-label={object.id}
                    className="absolute left-0 top-0 hidden max-w-[170px]"
                  >
                    <div
                      className={`px-1.5 py-0.5 rounded-md border border-black text-[10px] font-mono font-bold shadow-sm truncate ${
                        selectedId === object.id ? "bg-black text-[#ccff00]" : "bg-white/95 text-black"
                      }`}
                    >
                      {object.name}
                    </div>
                  </div>
                ))}
              {showSceneLabels &&
                showWireTags &&
                jumperWires.map((wire, index) => (
                  <div
                    key={`wire-label-${wire.id}`}
                    data-wire-label={wire.id}
                    className="absolute left-0 top-0 hidden"
                  >
                    <button
                      type="button"
                      onClick={() => handleFocusWire(wire)}
                      className="pointer-events-auto px-2 py-0.5 rounded-full border-2 bg-white text-[10px] font-mono font-black shadow-sm hover:bg-[#ccff00]"
                      style={{ borderColor: wireNetColors[wire.id] ?? wire.color, color: "#111" }}
                      title={`${componentNameById(wire.fromComponentId)} ${wire.fromName} → ${componentNameById(wire.toComponentId)} ${wire.toName}`}
                    >
                      W{index + 1}
                    </button>
                  </div>
                ))}
              {/* PIN NAMES — the selected part's pins, tagged with the wires that land on them */}
              {selectedObj &&
                getComponentPins(selectedObj).map((pin) => {
                  const wireNumbers = jumperWires.reduce<number[]>((numbers, wire, index) => {
                    const landsHere =
                      (wire.fromComponentId === selectedObj.id && wire.fromPinId === pin.id) ||
                      (wire.toComponentId === selectedObj.id && wire.toPinId === pin.id);
                    if (landsHere) numbers.push(index + 1);
                    return numbers;
                  }, []);
                  const isWired = wireNumbers.length > 0;
                  const isTracedPin =
                    activePinTrace !== null &&
                    activePinTrace.objectId === selectedObj.id &&
                    activePinTrace.pinId === pin.id;
                  // Which meter lead sits on this pin, if any.
                  const probeLead =
                    selectedTracePin?.compId === selectedObj.id && selectedTracePin.pinId === pin.id
                      ? "red"
                      : dmmProbeB?.compId === selectedObj.id && dmmProbeB.pinId === pin.id
                        ? "black"
                        : null;
                  return (
                    <div
                      key={`pin-label-${pin.id}`}
                      data-pin-label={`${selectedObj.id}::${pin.id}`}
                      className="absolute left-0 top-0 hidden"
                    >
                      {/* A small dot sits on the pin, so the caption above it has a clear anchor. */}
                      <span
                        data-pin-dot-core
                        aria-hidden
                        className={`pointer-events-none absolute left-1/2 bottom-0 block w-2 h-2 rounded-full border shadow-sm ${
                          probeLead === "red"
                            ? "border-red-700 bg-red-500 ring-2 ring-white"
                            : probeLead === "black"
                              ? "border-black bg-zinc-900 ring-2 ring-white"
                              : isTracedPin
                                ? "border-black bg-black ring-2 ring-[#ccff00]"
                                : isWired
                                  ? "border-black bg-[#ccff00]"
                                  : "border-zinc-500 bg-white/90"
                        }`}
                      />
                      <div
                        onMouseEnter={() =>
                          setHoveredPinTrace({ objectId: selectedObj.id, pinId: pin.id })
                        }
                        onMouseLeave={() => setHoveredPinTrace(null)}
                        onClick={() => {
                          // A pin name is the reliable way to aim the meter: the 3D
                          // pin hitboxes are small, the caption is a big target.
                          setPinnedPinTrace((current) =>
                            current &&
                            current.objectId === selectedObj.id &&
                            current.pinId === pin.id
                              ? null
                              : { objectId: selectedObj.id, pinId: pin.id }
                          );
                          assignDmmProbe({
                            compId: selectedObj.id,
                            pinId: pin.id,
                            compName: selectedObj.name,
                            pinName: pin.name,
                          });
                        }}
                        className={`relative pointer-events-auto cursor-pointer px-1 py-0.5 rounded border whitespace-nowrap text-[9px] leading-[1.15] font-mono font-bold shadow-sm transition-colors ${
                          probeLead === "red"
                            ? "border-red-600 bg-red-50 text-red-700 ring-2 ring-red-500"
                            : probeLead === "black"
                              ? "border-black bg-zinc-900 text-white ring-2 ring-zinc-500"
                              : isTracedPin
                                ? "border-black bg-black text-[#ccff00] ring-2 ring-[#ccff00]"
                                : isWired
                                  ? "border-black bg-[#ccff00] text-black hover:bg-[#e4ff7a]"
                                  : "border-zinc-400 bg-white/95 text-zinc-700 hover:border-black hover:bg-white"
                        }`}
                        title={`${pin.name}${isWired ? ` — ${wireNumbers.map((n) => `W${n}`).join(", ")}` : ""}${
                          probeLead ? ` · ${probeLead === "red" ? "red" : "black"} probe` : ""
                        } · click to trace its wires and move the DMM probe onto it`}
                      >
                        {probeLead && (
                          <span
                            aria-hidden
                            className={`mr-1 inline-block w-1.5 h-1.5 rounded-full align-middle ${
                              probeLead === "red" ? "bg-red-500" : "bg-zinc-900 ring-1 ring-white"
                            }`}
                          />
                        )}
                        {compactPinLabel(pin)}
                        {/* An invisible ring makes the caption easier to hit
                            without changing how it looks. */}
                        <span aria-hidden className="pointer-events-auto absolute -inset-x-1.5 -inset-y-1" />
                        {isWired && (
                          <span
                            className={`ml-1 text-[8px] font-black ${
                              isTracedPin ? "text-[#ccff00]/80" : "text-black/70"
                            }`}
                          >
                            {wireNumbers.map((n) => `W${n}`).join("/")}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              {/* PIN TRACE — ring on the traced pin, tag on the far end of each wire */}
              <div data-pin-trace-marker className="absolute left-0 top-0 hidden">
                <span className="block w-3 h-3 rounded-full border-2 border-black bg-[#ccff00] shadow-[0_0_0_4px_rgba(204,255,0,0.4)]" />
              </div>
              {/* DMM PROBES — one ring per lead sits on the pin that probe holds */}
              <div data-dmm-probe="red" className="pointer-events-none absolute left-0 top-0 hidden">
                <span className="block w-4 h-4 rounded-full border-[3px] border-red-500 bg-white/60 shadow-[0_0_0_3px_rgba(239,68,68,0.3)]" />
              </div>
              <div data-dmm-probe="black" className="pointer-events-none absolute left-0 top-0 hidden">
                <span className="block w-4 h-4 rounded-full border-[3px] border-zinc-900 bg-white/60 shadow-[0_0_0_3px_rgba(0,0,0,0.25)]" />
              </div>
              {activePinTrace &&
                jumperWires.map((wire, index) => {
                  const fromIsTraced =
                    wire.fromComponentId === activePinTrace.objectId &&
                    wire.fromPinId === activePinTrace.pinId;
                  const toIsTraced =
                    wire.toComponentId === activePinTrace.objectId &&
                    wire.toPinId === activePinTrace.pinId;
                  if (!fromIsTraced && !toIsTraced) return null;
                  const farName = fromIsTraced
                    ? `${componentNameById(wire.toComponentId)} · ${wire.toName}`
                    : `${componentNameById(wire.fromComponentId)} · ${wire.fromName}`;
                  return (
                    <div
                      key={`pin-trace-end-${wire.id}`}
                      data-pin-trace-end={wire.id}
                      className="absolute left-0 top-0 hidden"
                    >
                      {/* The dot stays on the far pin while the tag stacks above it. */}
                      <span
                        data-pin-trace-end-dot
                        aria-hidden
                        className="pointer-events-none absolute left-1/2 bottom-0 block w-2 h-2 rounded-full border border-black bg-[#ccff00]"
                      />
                      <div
                        className="px-1.5 py-0.5 rounded-full border-2 border-black bg-[#ccff00] text-[9px] font-mono font-black text-black whitespace-nowrap shadow-sm"
                        title={`Wire W${index + 1} ends at ${farName}`}
                      >
                        W{index + 1} → {farName}
                      </div>
                    </div>
                  );
                })}
            </div>

            {/* CONNECTIONS OVERVIEW — every jumper with both endpoints */}
            {showConnections ? (
              <div
                data-testid="connections-panel"
                className="absolute top-16 right-3 z-10 w-72 max-w-[calc(100%-1.5rem)] bg-white/95 backdrop-blur border-2 border-black rounded-xl shadow-brutal-sm text-xs font-mono overflow-hidden"
              >
                <div className="flex items-center justify-between px-2.5 py-1.5 bg-[#f8faf7] border-b border-black">
                  <span className="text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5" />
                    <span>Connections</span>
                    <span className="text-zinc-400">{jumperWires.length}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowConnections(false)}
                    aria-label="Hide connections"
                    className="p-0.5 rounded hover:bg-zinc-200"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
                <div className="max-h-56 overflow-y-auto divide-y divide-zinc-200">
                  {jumperWires.length === 0 ? (
                    <p className="p-2.5 text-[10px] text-zinc-500 leading-snug">
                      No jumpers yet. Use <strong>+ Connect Wire</strong> to run one; every wire then
                      appears here with both endpoints and a W-number on the bench.
                    </p>
                  ) : (
                    jumperWires.map((wire, index) => (
                      <div
                        key={wire.id}
                        className={`flex items-start gap-2 p-2 ${
                          selectedWireId === wire.id ? "bg-[#ccff00]/25" : "hover:bg-[#ccff00]/15"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleFocusWire(wire)}
                          className="flex-1 text-left min-w-0"
                          title="Select this wire and frame it"
                        >
                          <span className="flex items-center gap-1.5 font-black text-[10px]">
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-black shrink-0"
                              style={{ backgroundColor: wireNetColors[wire.id] ?? wire.color }}
                            />
                            W{index + 1}
                          </span>
                          <span className="block truncate text-[10px] text-zinc-700 mt-0.5">
                            {componentNameById(wire.fromComponentId)} · {wire.fromName}
                          </span>
                          <span className="block truncate text-[10px] text-zinc-500">
                            → {componentNameById(wire.toComponentId)} · {wire.toName}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteWire(wire.id)}
                          aria-label={`Delete wire W${index + 1}`}
                          className="p-1 rounded hover:bg-red-100 text-red-600 shrink-0"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowConnections(true)}
                className="absolute top-16 right-3 z-10 px-2 py-1 rounded-lg border-2 border-black bg-white/95 backdrop-blur text-[10px] font-mono font-bold flex items-center gap-1 shadow-brutal-sm"
              >
                <Link2 className="w-3 h-3" /> Connections
                <span className="text-zinc-500">{jumperWires.length}</span>
              </button>
            )}

            {/* PIN HOVER TOOLTIP (STAGE 3C.4B / 3C.4D / 3C.9A) */}
            {hoveredPinInfo && (
              <div
                className="fixed pointer-events-none z-50 px-3 py-2 rounded-xl bg-[#10141c]/95 text-white border text-xs font-mono shadow-2xl backdrop-blur-md -translate-x-1/2 -translate-y-full mb-3 min-w-[210px] max-w-[280px]"
                style={{
                  left: hoveredPinInfo.x,
                  top: hoveredPinInfo.y - 12,
                  borderColor:
                    hoveredPinInfo.validationStatus === "error"
                      ? "#ff4444"
                      : hoveredPinInfo.validationStatus === "warning"
                      ? "#ffaa00"
                      : "#ccff00",
                }}
              >
                <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider truncate">
                  {hoveredPinInfo.componentName}
                </div>
                <div
                  className="font-bold flex items-center space-x-1.5 mt-0.5"
                  style={{
                    color:
                      hoveredPinInfo.validationStatus === "error"
                        ? "#ff6666"
                        : hoveredPinInfo.validationStatus === "warning"
                        ? "#ffcc44"
                        : "#ccff00",
                  }}
                >
                  <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{
                    backgroundColor:
                      hoveredPinInfo.validationStatus === "error"
                        ? "#ff4444"
                        : hoveredPinInfo.validationStatus === "warning"
                        ? "#ffaa00"
                        : "#ccff00",
                  }} />
                  <span>{hoveredPinInfo.pinName}</span>
                </div>
                <div className="text-[10px] text-zinc-400 flex items-center space-x-2 mt-0.5">
                  <span>ID: <strong className="text-zinc-200">{hoveredPinInfo.pinId}</strong></span>
                  {hoveredPinInfo.pinType && (
                    <span className="capitalize">• Type: <strong className="text-zinc-200">{hoveredPinInfo.pinType}</strong></span>
                  )}
                </div>

                {/* Connected Status (Stage 3C.9A) */}
                {hoveredPinInfo.connectedBranches && (
                  <div className="mt-1.5 pt-1.5 border-t border-zinc-800 text-[10px]">
                    {hoveredPinInfo.connectedBranches.length > 0 ? (
                      <div>
                        <span className="text-emerald-400 font-bold block mb-0.5">
                          Connected to ({hoveredPinInfo.connectedBranches.length}):
                        </span>
                        <ul className="space-y-0.5 text-zinc-300">
                          {hoveredPinInfo.connectedBranches.slice(0, 4).map((b, i) => (
                            <li key={i} className="truncate">
                              • {b.compName} / <span className="text-sky-300">{b.pinName}</span>
                            </li>
                          ))}
                          {hoveredPinInfo.connectedBranches.length > 4 && (
                            <li className="text-zinc-500">
                              + {hoveredPinInfo.connectedBranches.length - 4} more...
                            </li>
                          )}
                        </ul>
                      </div>
                    ) : (
                      <span className="text-zinc-500 italic">Status: Unconnected</span>
                    )}
                  </div>
                )}

                {hoveredPinInfo.validationMessage && (
                  <div
                    className="text-[10px] mt-1 pt-1 border-t border-zinc-800 truncate"
                    style={{
                      color:
                        hoveredPinInfo.validationStatus === "error"
                          ? "#ff8888"
                          : hoveredPinInfo.validationStatus === "warning"
                          ? "#ffcc66"
                          : "#aaffaa",
                    }}
                  >
                    {hoveredPinInfo.validationStatus === "error" ? "✗ " : hoveredPinInfo.validationStatus === "warning" ? "⚠ " : "✓ "}
                    {hoveredPinInfo.validationMessage}
                  </div>
                )}
              </div>
            )}

            {/* WIRE HOVER LABEL (STAGE 3C.9A) */}
            {hoveredWire && !selectedWire && hoveredWireScreenPos && (
              <div
                className="fixed pointer-events-none z-40 px-3 py-1.5 rounded-xl bg-black/95 text-white border border-sky-400 text-xs font-mono shadow-2xl backdrop-blur-md -translate-x-1/2 -translate-y-full mb-3"
                style={{ left: hoveredWireScreenPos.x, top: hoveredWireScreenPos.y - 10 }}
              >
                <div className="flex items-center space-x-1.5 font-bold text-sky-400">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: hoveredWire.color }} />
                  <span>{hoveredWire.fromName} → {hoveredWire.toName}</span>
                </div>
                <div className="text-[10px] text-zinc-400 mt-0.5">Click wire to inspect connection intelligence</div>
              </div>
            )}

            {/* Camera & overlay controls, collapsed to one pill so the bench stays clear */}
            {!showCameraControls && (
              <button
                type="button"
                onClick={() => setShowCameraControls(true)}
                className="absolute top-3 left-3 z-10 px-2.5 py-1.5 rounded-xl border-2 border-black bg-white/95 backdrop-blur text-[10px] font-mono font-bold flex items-center gap-1.5 shadow-brutal-sm"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                View
              </button>
            )}
            {showCameraControls && (
            <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-y-1 space-x-1 max-w-[calc(100%-1.5rem)] bg-white/95 backdrop-blur border-2 border-black rounded-xl p-1 shadow-brutal-sm text-xs font-mono font-bold">
              <span className="px-2 text-zinc-400 text-[10px] uppercase">Camera</span>
              <button
                type="button"
                onClick={() => handleCameraPreset("iso")}
                className="px-2 py-1 hover:bg-zinc-100 rounded"
              >
                3D Iso
              </button>
              <button
                type="button"
                onClick={() => handleCameraPreset("top")}
                className="px-2 py-1 hover:bg-zinc-100 rounded"
              >
                Top
              </button>
              <button
                type="button"
                onClick={() => handleCameraPreset("front")}
                className="px-2 py-1 hover:bg-zinc-100 rounded"
              >
                Front
              </button>
              <button
                type="button"
                onClick={() => handleCameraPreset("side")}
                className="px-2 py-1 hover:bg-zinc-100 rounded"
              >
                Side
              </button>
              <button
                type="button"
                onClick={handleFitBench}
                className="px-2 py-1 hover:bg-zinc-100 rounded flex items-center space-x-1"
                title="Frame every part and wire"
              >
                <Maximize2 className="w-3 h-3" />
                <span>Fit</span>
              </button>
              <button
                type="button"
                onClick={() => setShowSceneLabels((previous) => !previous)}
                className={`px-2 py-1 rounded flex items-center space-x-1 ${
                  showSceneLabels ? "bg-black text-[#ccff00]" : "hover:bg-zinc-100"
                }`}
                title="Show or hide part names and wire tags"
              >
                <Grid className="w-3 h-3" />
                <span>Labels</span>
              </button>
              {selectedObj && (
                <button
                  type="button"
                  onClick={() => handleCameraPreset("focus")}
                  className="px-2 py-1 bg-black text-[#ccff00] rounded flex items-center space-x-1"
                >
                  <Focus className="w-3 h-3" />
                  <span>Focus</span>
                </button>
              )}

              <div className="h-4 w-px bg-zinc-300 mx-1" />

              {/* TRACE CONNECTION MODE BUTTON (STAGE 3C.9A) */}
              <button
                type="button"
                data-testid="trace-connection-btn"
                onClick={() => {
                  setIsTraceModeActive((prev) => {
                    const next = !prev;
                    if (!next) setSelectedTracePin(null);
                    return next;
                  });
                }}
                className={`px-2.5 py-1 rounded flex items-center space-x-1.5 transition-all ${
                  isTraceModeActive
                    ? "bg-amber-400 text-black border border-black shadow-[0_0_12px_rgba(251,191,36,0.5)]"
                    : "hover:bg-zinc-100 text-zinc-800"
                }`}
                title="Trace electrical connections from any pin"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Trace</span>
              </button>

              <button
                type="button"
                data-testid="wire-legend-btn"
                onClick={() => setShowWireLegend((prev) => !prev)}
                className={`px-2 py-1 rounded flex items-center space-x-1 transition-all ${
                  showWireLegend ? "bg-black text-[#ccff00]" : "hover:bg-zinc-100 text-zinc-800"
                }`}
                title="Show or hide the net legend: each net, its colour and the pins it reaches"
              >
                <Sliders className="w-3 h-3" />
                <span>Legend</span>
              </button>

              <div className="h-4 w-px bg-zinc-300 mx-1" />

              <button
                type="button"
                onClick={() => setShowWireTags((previous) => !previous)}
                className={`px-2 py-1 rounded flex items-center space-x-1 ${
                  showWireTags ? "bg-black text-[#ccff00]" : "hover:bg-zinc-100"
                }`}
                title="Show or hide the W-number tags on wires"
              >
                <Link2 className="w-3 h-3" />
                <span>Tags</span>
              </button>
              <button
                type="button"
                onClick={() => setShowDiagnosticsHud((previous) => !previous)}
                className={`px-2 py-1 rounded flex items-center space-x-1 ${
                  showDiagnosticsHud ? "bg-black text-[#ccff00]" : "hover:bg-zinc-100"
                }`}
                title="Show or hide the circuit diagnostics card"
              >
                <Zap className="w-3 h-3" />
                <span>HUD</span>
              </button>
              <button
                type="button"
                onClick={() => setShowCameraControls(false)}
                aria-label="Hide view controls"
                className="px-1 py-1 rounded hover:bg-zinc-100"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            )}

            {/* TRACE MODE ACTIVE BANNER (STAGE 3C.9A) */}
            {(isTraceModeActive || selectedTracePin) && (
              <div
                data-testid="trace-mode-banner"
                className="absolute top-14 left-1/2 -translate-x-1/2 z-20 bg-[#10141c]/95 text-white border-2 border-amber-400 rounded-2xl px-4 py-2.5 shadow-2xl backdrop-blur-md font-mono text-xs max-w-[680px]"
              >
                <div className="flex items-center justify-between space-x-4">
                  <div className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping" />
                    <span className="font-bold text-amber-400">
                      {selectedTracePin
                        ? `TRACE: ${selectedTracePin.compName} / ${selectedTracePin.pinName} (${tracedEndpoints.length} connections)`
                        : "TRACE MODE ACTIVE: Click any pin to highlight its electrical paths"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsTraceModeActive(false);
                      setSelectedTracePin(null);
                    }}
                    className="px-2 py-0.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded border border-zinc-600 text-[11px]"
                  >
                    Exit Trace
                  </button>
                </div>

                {selectedTracePin && tracedEndpoints.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-zinc-800 space-y-1 max-h-36 overflow-y-auto">
                    {tracedEndpoints.map((ep, idx) => (
                      <div key={ep.wireId + idx} className="text-[11px] flex items-center space-x-2 bg-black/40 px-2 py-1 rounded-lg border border-zinc-800">
                        <span className="text-amber-300 font-bold">{ep.sourceCompName}</span>
                        <span className="text-zinc-500">→</span>
                        <span className="text-white">{ep.sourcePinName}</span>
                        <span className="text-zinc-500">→</span>
                        <span className="text-emerald-400 font-bold">{ep.destCompName}</span>
                        <span className="text-zinc-500">→</span>
                        <span className="text-sky-300">{ep.destPinName}</span>
                      </div>
                    ))}
                  </div>
                )}
                {selectedTracePin && tracedEndpoints.length === 0 && (
                  <div className="mt-1.5 text-[11px] text-zinc-400 italic">
                    No wires connected to this pin.
                  </div>
                )}
              </div>
            )}

            {/* LIVE PROJECT-AWARE DIAGNOSTIC HUD (STAGE 3C.6 PHASE 1) */}
            {showDiagnosticsHud && (
            <div
              data-testid="dynamic-electrical-hud"
              className={`absolute top-16 left-3 z-10 bg-white/95 backdrop-blur border-2 border-black rounded-2xl shadow-brutal text-xs font-mono max-w-sm ${
                showDiagnosticsHud ? "p-3 space-y-2 max-h-[60vh] overflow-y-auto" : "px-3 py-2"
              }`}
            >
              <div
                className={`flex items-center justify-between gap-2 ${
                  showDiagnosticsHud ? "border-b border-zinc-200 pb-1.5" : ""
                }`}
              >
                <button
                  type="button"
                  onClick={() => setShowDiagnosticsHud((previous) => !previous)}
                  aria-expanded={showDiagnosticsHud}
                  title={showDiagnosticsHud ? "Collapse diagnostics" : "Expand diagnostics"}
                  className="text-left"
                >
                  <span className="font-bold text-black uppercase flex items-center space-x-1.5">
                    <Zap className="w-3.5 h-3.5 text-amber-500" />
                    <span>Circuit Diagnostics HUD</span>
                    {showDiagnosticsHud ? (
                      <ChevronDown className="w-3 h-3 text-zinc-500" />
                    ) : (
                      <ChevronRight className="w-3 h-3 text-zinc-500" />
                    )}
                  </span>
                  <span className="text-[9px] text-zinc-500 block">
                    {simulationDiagnostic.projectContextLabel} • Heuristic Connectivity
                  </span>
                </button>
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase shrink-0 ${
                    simulationDiagnostic.status === "error"
                      ? "bg-red-500 text-white"
                      : simulationDiagnostic.status === "warning"
                      ? "bg-amber-400 text-black"
                      : "bg-[#ccff00] text-black"
                  }`}
                >
                  {simulationDiagnostic.status === "normal"
                    ? "Checks Passed"
                    : simulationDiagnostic.status === "warning"
                    ? "Warnings"
                    : simulationDiagnostic.status === "error"
                    ? "Errors"
                    : simulationDiagnostic.status}
                </span>
              </div>

              {showDiagnosticsHud && simulationDiagnostic.checks.map((chk, idx) => (
                <div
                  key={chk.id}
                  className={`space-y-0.5 ${idx > 0 ? "pt-1.5 border-t border-zinc-100" : ""}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] text-zinc-600 uppercase font-bold">
                      {chk.label}
                    </span>
                    <span
                      className={`px-1.5 py-0.2 rounded text-[9px] font-bold uppercase shrink-0 ${
                        chk.state === "connected"
                          ? "bg-emerald-100 text-emerald-800"
                          : chk.state === "partial"
                          ? "bg-amber-100 text-amber-800"
                          : chk.state === "missing" || chk.state === "disconnected"
                          ? "bg-red-100 text-red-800"
                          : "bg-zinc-100 text-zinc-600"
                      }`}
                    >
                      {chk.state === "connected"
                        ? "Connected"
                        : chk.state === "partial"
                        ? "Partial"
                        : chk.state === "disconnected"
                        ? "Disconnected"
                        : chk.state === "missing"
                        ? "Missing"
                        : "Unavailable"}
                    </span>
                  </div>
                  <p
                    className={`text-[11px] leading-tight ${
                      chk.state === "connected"
                        ? "text-emerald-800"
                        : chk.state === "partial"
                        ? "text-amber-800"
                        : chk.state === "missing" || chk.state === "disconnected"
                        ? "text-red-700"
                        : "text-zinc-600"
                    }`}
                  >
                    {chk.detail}
                  </p>
                </div>
              ))}
            </div>
            )}

            {/* ================================================================= */}
            {/* FLOATING ACTION PILL FOR SELECTED PART */}
            {/* ================================================================= */}
            {selectedObj && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 bg-white border-2 border-black rounded-2xl p-2 shadow-brutal flex items-center space-x-2">
                <div className="px-2 border-r border-zinc-200">
                  <span className="text-xs font-black text-black block truncate max-w-[150px]">
                    {selectedObj.name}
                  </span>
                  <span className="text-[10px] font-mono text-zinc-500 uppercase">
                    {selectedObj.type}
                  </span>
                </div>

                {/* Move / Nudge Controls */}
                <div className="flex items-center space-x-1 border-r border-zinc-200 pr-2">
                  <button
                    type="button"
                    onClick={() => handleMoveComponent(-1.0, 0)}
                    className="p-1.5 rounded-lg border border-black bg-[#f8faf7] hover:bg-zinc-200 text-black text-xs font-mono font-bold"
                    title="Move Left (-X)"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveComponent(1.0, 0)}
                    className="p-1.5 rounded-lg border border-black bg-[#f8faf7] hover:bg-zinc-200 text-black text-xs font-mono font-bold"
                    title="Move Right (+X)"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveComponent(0, -1.0)}
                    className="p-1.5 rounded-lg border border-black bg-[#f8faf7] hover:bg-zinc-200 text-black text-xs font-mono font-bold"
                    title="Move Up (-Z)"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveComponent(0, 1.0)}
                    className="p-1.5 rounded-lg border border-black bg-[#f8faf7] hover:bg-zinc-200 text-black text-xs font-mono font-bold"
                    title="Move Down (+Z)"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Connect Wire from this part */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFromComp(selectedObj.id);
                    setShowWireModal(true);
                  }}
                  className="px-2.5 py-1 rounded-lg border border-black bg-[#ccff00] hover:bg-[#b8e600] text-black text-xs font-mono font-bold flex items-center space-x-1"
                  title="Connect wire to a pin on this component"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Wire Pin</span>
                </button>

                {/* Rotate 90 CW */}
                <button
                  type="button"
                  onClick={() => {
                    setSceneObjects((prev) => {
                      const nextObjs = prev.map((o) =>
                        o.id === selectedId
                          ? { ...o, rotation: [o.rotation[0], (o.rotation[1] + Math.PI / 2) % (Math.PI * 2), o.rotation[2]] as [number, number, number] }
                          : o
                      );
                      const rotatedObj = nextObjs.find((o) => o.id === selectedId);
                      if (rotatedObj) {
                        setJumperWires((prevWires) =>
                          prevWires.map((w) => {
                            let fromPos = w.fromPos;
                            let toPos = w.toPos;
                            let changed = false;
                            if (w.fromComponentId === selectedId) {
                              const pinDef = findPinDef(rotatedObj, w.fromPinId);
                              if (pinDef) {
                                fromPos = getPinWorldPos(rotatedObj, pinDef);
                                changed = true;
                              }
                            }
                            if (w.toComponentId === selectedId) {
                              const pinDef = findPinDef(rotatedObj, w.toPinId);
                              if (pinDef) {
                                toPos = getPinWorldPos(rotatedObj, pinDef);
                                changed = true;
                              }
                            }
                            if (changed) {
                              return {
                                ...w,
                                fromPos,
                                toPos,
                                sagHeight: calculateSag(fromPos, toPos),
                              };
                            }
                            return w;
                          })
                        );
                      }
                      return nextObjs;
                    });
                  }}
                  className="p-1.5 rounded-lg border border-black bg-[#f8faf7] hover:bg-zinc-200 text-black"
                  title="Rotate 90 degrees"
                >
                  <RotateCw className="w-4 h-4" />
                </button>

                {/* Delete */}
                <button
                  type="button"
                  onClick={() => {
                    setSceneObjects((prev) => prev.filter((o) => o.id !== selectedId));
                    setJumperWires((prev) =>
                      prev.filter((w) => w.fromComponentId !== selectedId && w.toComponentId !== selectedId)
                    );
                    setSelectedId(null);
                    notify("Removed part and associated wires");
                  }}
                  className="p-1.5 rounded-lg border border-black bg-red-100 hover:bg-red-200 text-red-700"
                  title="Remove part"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* WHY THIS PART? — the lesson that explains the selected component */}
            {selectedObj && partLesson && (
              <div
                data-testid="part-why-card"
                className="absolute bottom-[74px] left-1/2 -translate-x-1/2 z-20 w-[min(92vw,520px)] bg-white border-2 border-black rounded-2xl px-3 py-2 shadow-brutal"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="block font-mono text-[9px] font-black uppercase tracking-widest text-zinc-500">
                      Why this part
                    </span>
                    <p className="text-[11px] leading-snug text-zinc-700">{partLesson.why}</p>
                    <code className="mt-1 block font-mono text-[11px] font-bold text-black break-words">
                      {partLesson.formula.expression}
                    </code>
                    <p className="text-[10px] leading-snug text-zinc-500">{partLesson.formula.note}</p>
                  </div>

                  <Link
                    href={partLessonHref(partLesson)}
                    title={`${partLesson.lessonTitle} — ${partLesson.moduleTitle}`}
                    className="shrink-0 inline-flex items-center gap-1 border-2 border-black bg-[#ccff00] px-2 py-1 rounded-lg font-mono text-[10px] font-bold uppercase tracking-wide hover:bg-black hover:text-[#ccff00] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                  >
                    <BookOpen className="w-3 h-3" aria-hidden="true" />
                    Why this part?
                  </Link>
                </div>
              </div>
            )}

            {/* IN-SCENE 3D FLOATING CONNECTION CARD (STAGE 3C.9A) */}
            {selectedWire && selectedWireExplanation && selectedWireSignalTheme && (
              <div
                ref={wireCardRef}
                data-testid="in-scene-wire-card"
                className="absolute top-0 left-0 z-30 pointer-events-auto w-84 max-w-[340px] bg-[#141820]/95 text-zinc-100 border-2 border-amber-400/90 rounded-2xl p-4 shadow-[0_16px_48px_rgba(0,0,0,0.65)] backdrop-blur-md"
                style={{
                  transform: "translate3d(50vw, 45vh, 0) translate(-50%, -50%)",
                }}
              >
                {/* Card Header */}
                <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-zinc-700/60">
                  <div className="flex items-center space-x-2">
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/40 shadow-sm"
                      style={{ backgroundColor: selectedWire.color }}
                    />
                    <span className="text-xs font-black tracking-wider text-amber-400 uppercase font-mono">
                      Wire Connection
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span
                      className={`px-2 py-0.5 text-[10px] font-mono font-bold rounded-full border ${selectedWireSignalTheme.badgeBg} ${selectedWireSignalTheme.badgeBorder} ${selectedWireSignalTheme.badgeText}`}
                    >
                      {selectedWireExplanation.signalLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedWireId(null)}
                      className="text-zinc-400 hover:text-white p-0.5"
                      title="Dismiss"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Route Overview: Source -> Destination */}
                <div className="bg-black/40 rounded-xl p-2.5 mb-3 border border-zinc-800 font-mono text-xs">
                  <div className="text-zinc-400 text-[10px] uppercase font-bold tracking-wider">Source</div>
                  <div className="font-bold text-white flex items-center justify-between">
                    <span className="truncate max-w-[160px]">{selectedWireExplanation.sourceCompName}</span>
                    <span className="text-amber-300 font-semibold">{selectedWireExplanation.sourcePinName}</span>
                  </div>
                  <div className="my-1.5 flex items-center justify-center text-zinc-500">
                    <ArrowDown className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-zinc-400 text-[10px] uppercase font-bold tracking-wider">Destination</div>
                  <div className="font-bold text-white flex items-center justify-between">
                    <span className="truncate max-w-[160px]">{selectedWireExplanation.destCompName}</span>
                    <span className="text-emerald-400 font-semibold">{selectedWireExplanation.destPinName}</span>
                  </div>
                </div>

                {/* Details Grid */}
                <div className="space-y-2 text-xs font-mono">
                  <div>
                    <span className="text-[10px] uppercase text-zinc-400 font-bold block mb-0.5">Purpose</span>
                    <p className="text-zinc-200 text-[11px] leading-relaxed bg-zinc-900/60 p-2 rounded-lg border border-zinc-800">
                      {selectedWireExplanation.purpose}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="bg-zinc-900/60 p-2 rounded-lg border border-zinc-800">
                      <span className="text-[9px] uppercase text-zinc-400 font-bold block">Status</span>
                      <span className="text-emerald-400 font-bold flex items-center space-x-1 mt-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        <span>{selectedWireExplanation.status}</span>
                      </span>
                    </div>
                    <div className="bg-zinc-900/60 p-2 rounded-lg border border-zinc-800">
                      <span className="text-[9px] uppercase text-zinc-400 font-bold block">Voltage</span>
                      <span className="text-zinc-300 font-semibold mt-0.5 block">{selectedWireExplanation.voltageRating}</span>
                    </div>
                  </div>

                  <div>
                    <span className="text-[10px] uppercase text-zinc-400 font-bold block mb-0.5">Disconnect Effect</span>
                    <p className="text-amber-200/90 text-[11px] leading-relaxed bg-amber-950/20 p-2 rounded-lg border border-amber-800/40">
                      {selectedWireExplanation.disconnectEffect}
                    </p>
                  </div>
                </div>

                {/* Wire Control Actions */}
                <div className="flex items-center justify-between pt-3 mt-3 border-t border-zinc-800">
                  <div className="flex items-center space-x-1.5">
                    <span className="text-[10px] text-zinc-400 font-mono">Color:</span>
                    {["#ef4444", "#18181b", "#eab308", "#3b82f6", "#22c55e", "#a855f7"].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => {
                          setJumperWires((prev) =>
                            prev.map((w) => (w.id === selectedWire.id ? { ...w, color: c } : w))
                          );
                        }}
                        className={`w-3.5 h-3.5 rounded-full border ${
                          selectedWire.color === c ? "ring-2 ring-amber-400 border-white" : "border-black"
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteWire(selectedWire.id)}
                    className="px-2.5 py-1 rounded-lg bg-red-950/80 hover:bg-red-900 text-red-300 border border-red-700/50 text-[11px] font-mono flex items-center space-x-1 transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            )}

            {/* WIRE SIGNAL LEGEND (STAGE 3C.9A) */}
            {showWireLegend && (
              <div
                data-testid="wire-signal-legend"
                className="absolute bottom-4 right-4 z-20 w-64 bg-[#10141c]/95 text-white border-2 border-zinc-700 rounded-2xl p-3 shadow-2xl backdrop-blur-md font-mono text-xs"
              >
                <div className="flex items-center justify-between pb-1.5 mb-2 border-b border-zinc-800">
                  <span className="font-bold text-zinc-200">Net legend</span>
                  <button
                    type="button"
                    onClick={() => setShowWireLegend(false)}
                    aria-label="Hide net legend"
                    className="text-zinc-400 hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
                {netLegend.length === 0 ? (
                  <p className="text-[11px] text-zinc-400 leading-snug">
                    No wires yet. Every jumper takes the colour of its net, and each net is listed
                    here.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto text-[11px]">
                    {netLegend.map((net) => (
                      <div key={net.key} className="flex items-start gap-2">
                        <span
                          className="mt-0.5 w-3 h-3 rounded-full border border-black shrink-0"
                          style={{ backgroundColor: net.color }}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-zinc-200 font-semibold truncate">{net.label}</span>
                            <span className="text-[9px] text-zinc-500">
                              {net.wireNumbers.map((n) => `W${n}`).join(" ")}
                            </span>
                          </div>
                          {net.pins.map((pin) => (
                            <div key={pin} className="text-[10px] text-zinc-400 truncate">
                              {pin}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* ======================================================================= */}
      {/* CIRCUIT VALIDATION DETAILS MODAL */}
      {/* ======================================================================= */}
      {showValidationDetailModal && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setShowValidationDetailModal(false)}
        >
          <div
            className="w-full max-w-lg bg-white border-2 border-black rounded-3xl shadow-brutal-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b-2 border-black bg-[#f8faf7] flex items-start justify-between">
              <div>
                <span className="text-xs font-mono font-bold uppercase text-[#84cc16]">
                  {"// ELECTRICAL RULE CHECK"}
                </span>
                <h3 className="text-xl font-black text-black">Circuit Validation</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowValidationDetailModal(false)}
                className="p-1 rounded-full border border-black hover:bg-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-2 max-h-[60vh] overflow-y-auto">
              {validationAlerts.length === 0 ? (
                <p className="text-sm font-mono text-emerald-700 font-bold">
                  All ERC checks passed for this circuit.
                </p>
              ) : (
                validationAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={`p-3 rounded-2xl border-2 ${validationClassMap[alert.type] ?? "border-black bg-[#f8faf7]"}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-black text-black">{alert.title}</h4>
                      <span
                        className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full border border-black ${
                          alert.severity === "error"
                            ? "bg-red-500 text-white"
                            : alert.severity === "warning"
                              ? "bg-amber-400 text-black"
                              : "bg-zinc-200 text-black"
                        }`}
                      >
                        {getSeverityLabel(alert.severity)}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-600 mt-1">{alert.description}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================= */}
      {/* SIMULATED DMM PROBE MODAL */}
      {/* ======================================================================= */}
      {showDmmModal && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setShowDmmModal(false)}
        >
          <div
            className="w-full max-w-sm bg-white border-2 border-black rounded-3xl shadow-brutal-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b-2 border-black bg-[#f8faf7] flex items-start justify-between">
              <div>
                <span className="text-xs font-mono font-bold uppercase text-[#84cc16]">
                  {"// SIMULATED INSTRUMENT"}
                </span>
                <h3 className="text-xl font-black text-black">Digital Multimeter</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowDmmModal(false)}
                className="p-1 rounded-full border border-black hover:bg-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 font-mono">
              <div className="grid grid-cols-3 gap-2">
                {([
                  { key: "voltage", label: "V" },
                  { key: "resistance", label: "Ω" },
                  { key: "continuity", label: "Cont." },
                ] as const).map(({ key, label }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setDmmMode(key)}
                    className={`px-2 py-1.5 rounded-xl border-2 border-black font-mono font-bold text-xs ${
                      dmmMode === key
                        ? "bg-[#ccff00] text-black"
                        : "bg-white text-black hover:bg-zinc-100"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2 text-[10px]">
                <div className="rounded-xl border-2 border-black p-2">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 font-bold uppercase">
                      <span className="inline-block w-2 h-2 rounded-full bg-red-500" /> Red
                    </span>
                    {selectedTracePin && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTracePin(null);
                          setDmmNextProbe("A");
                        }}
                        className="text-[9px] font-bold underline"
                      >
                        5V
                      </button>
                    )}
                  </div>
                  <div className="text-zinc-600 leading-tight break-words">
                    {selectedTracePin
                      ? `${selectedTracePin.compName} · ${selectedTracePin.pinName}`
                      : "5 V rail"}
                  </div>
                </div>
                <div className="rounded-xl border-2 border-black p-2">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 font-bold uppercase">
                      <span className="inline-block w-2 h-2 rounded-full bg-zinc-900" /> Black
                    </span>
                    {dmmProbeB && (
                      <button
                        type="button"
                        onClick={() => {
                          setDmmProbeB(null);
                          setDmmNextProbe("B");
                        }}
                        className="text-[9px] font-bold underline"
                      >
                        GND
                      </button>
                    )}
                  </div>
                  <div className="text-zinc-600 leading-tight break-words">
                    {dmmProbeB
                      ? `${dmmProbeB.compName} · ${dmmProbeB.pinName}`
                      : "Ground clip"}
                  </div>
                </div>
              </div>

              <div className="text-[10px] text-zinc-500 leading-snug">
                Click a pin name on a selected part to set the {dmmNextProbe === "A" ? "red" : "black"} probe. Click another pin name to set the other one.
              </div>

              <div className="rounded-2xl border-2 border-black bg-black text-[#ccff00] p-4 text-right">
                <div className="text-[10px] uppercase tracking-widest text-zinc-400">
                  {dmmMode}
                </div>
                <div className="text-3xl font-black">{dmmReading.value}</div>
              </div>

              <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                Probe: {dmmReading.probe}
              </div>

              <p className="text-[11px] text-zinc-600 leading-relaxed">{dmmReading.description}</p>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================= */}
      {/* PIN-TO-PIN WIRE CONNECTION MODAL (STEP 3) */}
      {/* ======================================================================= */}
      {showWireModal && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setShowWireModal(false)}
        >
          <div
            className="w-full max-w-xl bg-white border-2 border-black rounded-3xl shadow-brutal-lg overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b-2 border-black bg-[#f8faf7] flex items-start justify-between">
              <div>
                <span className="text-xs font-mono font-bold uppercase text-[#84cc16]">
                  {"// ELECTRICAL NETLIST CONNECTION"}
                </span>
                <h3 className="text-xl font-black text-black">
                  Create 3D Jumper Wire
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowWireModal(false)}
                className="p-1 rounded-full border border-black hover:bg-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs font-mono">
              {/* FROM PIN SELECTOR */}
              <div className="space-y-1.5">
                <label className="font-bold text-black uppercase block">
                  1. From Component & Pin
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={selectedFromComp}
                    onChange={(e) => {
                      setSelectedFromComp(e.target.value);
                      setSelectedFromPin("");
                    }}
                    className="p-2 border-2 border-black rounded-xl bg-white text-xs font-mono"
                  >
                    <option value="">Select Component...</option>
                    {sceneObjects.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={selectedFromPin}
                    onChange={(e) => setSelectedFromPin(e.target.value)}
                    disabled={!selectedFromComp}
                    className="p-2 border-2 border-black rounded-xl bg-white text-xs font-mono disabled:opacity-40"
                  >
                    <option value="">Select Pin...</option>
                    {getComponentPins(
                      sceneObjects.find((o) => o.id === selectedFromComp)
                    ).map((pin) => (
                      <option key={pin.id} value={pin.id}>
                        {pin.name} ({pin.type})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* TO PIN SELECTOR */}
              <div className="space-y-1.5">
                <label className="font-bold text-black uppercase block">
                  2. To Destination Component & Pin
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={selectedToComp}
                    onChange={(e) => {
                      setSelectedToComp(e.target.value);
                      setSelectedToPin("");
                    }}
                    className="p-2 border-2 border-black rounded-xl bg-white text-xs font-mono"
                  >
                    <option value="">Select Destination...</option>
                    {sceneObjects
                      .filter((o) => o.id !== selectedFromComp)
                      .map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.name}
                        </option>
                      ))}
                  </select>

                  <select
                    value={selectedToPin}
                    onChange={(e) => setSelectedToPin(e.target.value)}
                    disabled={!selectedToComp}
                    className="p-2 border-2 border-black rounded-xl bg-white text-xs font-mono disabled:opacity-40"
                  >
                    <option value="">Select Pin...</option>
                    {getComponentPins(
                      sceneObjects.find((o) => o.id === selectedToComp)
                    ).map((pin) => (
                      <option key={pin.id} value={pin.id}>
                        {pin.name} ({pin.type})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* WIRE COLOR */}
              <div className="space-y-1.5">
                <label className="font-bold text-black uppercase block">
                  3. Wire Insulation Color
                </label>
                <div className="flex items-center space-x-2">
                  {[
                    { hex: "#ef4444", name: "Red (+5V Power)" },
                    { hex: "#18181b", name: "Black (0V Ground)" },
                    { hex: "#eab308", name: "Yellow (PWM / Signal)" },
                    { hex: "#3b82f6", name: "Blue (Data)" },
                    { hex: "#22c55e", name: "Green (Control)" },
                  ].map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setWireColorChoice(c.hex)}
                      className={`px-2.5 py-1 rounded-lg border border-black flex items-center space-x-1.5 ${
                        wireColorChoice === c.hex ? "bg-black text-[#ccff00] font-bold" : "bg-white"
                      }`}
                    >
                      <span className="w-3 h-3 rounded-full" style={{ backgroundColor: c.hex }} />
                      <span className="text-[10px]">{c.name.split(" ")[0]}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 border-t-2 border-black bg-[#f8faf7] flex items-center justify-between">
              <button
                type="button"
                onClick={() => setShowWireModal(false)}
                className="px-3 py-1.5 rounded-xl border border-black bg-white text-xs font-mono font-bold"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={!selectedFromComp || !selectedFromPin || !selectedToComp || !selectedToPin}
                onClick={() => {
                  handleCreatePinConnection(
                    selectedFromComp,
                    selectedFromPin,
                    selectedToComp,
                    selectedToPin,
                    wireColorChoice
                  );
                }}
                className="px-4 py-2 rounded-xl bg-black text-[#ccff00] hover:bg-zinc-800 text-xs font-mono font-bold flex items-center space-x-1.5 disabled:opacity-40"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>Connect Jumper Wire</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================= */}
      {/* WARNING-LEVEL CONNECTION CONFIRMATION MODAL (STAGE 3C.6 PHASE 3) */}
      {/* ======================================================================= */}
      {pendingWarningConnection && (
        <div
          data-testid="warning-confirmation-modal"
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => {
            setPendingWarningConnection(null);
            notify("Cancelled warning-level connection. Circuit unchanged.");
          }}
        >
          <div
            className="w-full max-w-md bg-white border-2 border-black rounded-3xl shadow-brutal-lg overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b-2 border-black bg-amber-50 flex items-start justify-between">
              <div className="flex items-start space-x-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="text-[10px] font-mono font-bold uppercase text-amber-700">
                    {"// CONNECTION SAFETY WARNING"}
                  </span>
                  <h3 className="text-lg font-black text-black">
                    Confirm Warning-Level Wire
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPendingWarningConnection(null);
                  notify("Cancelled warning-level connection. Circuit unchanged.");
                }}
                className="p-1 rounded-full border border-black hover:bg-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs font-mono">
              <div className="p-3 rounded-xl border border-amber-300 bg-amber-50/70 text-amber-900 leading-relaxed">
                {pendingWarningConnection.message}
              </div>
              <div className="p-3 rounded-xl border border-zinc-200 bg-zinc-50 space-y-1">
                <div>
                  <span className="text-zinc-500">From: </span>
                  <strong className="text-black">{pendingWarningConnection.fromName}</strong>
                </div>
                <div>
                  <span className="text-zinc-500">To: </span>
                  <strong className="text-black">{pendingWarningConnection.toName}</strong>
                </div>
              </div>
              <p className="text-[11px] text-zinc-600">
                This connection triggered a safety or classification warning. Confirm only if you have verified pin compatibility.
              </p>
            </div>

            <div className="p-4 border-t-2 border-black bg-[#f8faf7] flex items-center justify-end space-x-2">
              <button
                type="button"
                data-testid="warning-cancel-btn"
                onClick={() => {
                  setPendingWarningConnection(null);
                  notify("Cancelled warning-level connection. Circuit unchanged.");
                }}
                className="px-3.5 py-2 rounded-xl border-2 border-black bg-white hover:bg-zinc-100 text-xs font-mono font-bold text-black"
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="warning-confirm-btn"
                onClick={handleConfirmWarningConnection}
                className="px-4 py-2 rounded-xl border-2 border-black bg-amber-400 hover:bg-amber-300 text-xs font-mono font-black text-black"
              >
                Confirm &amp; Connect
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================= */}
      {/* CIRCUIT PRESET SELECTOR MODAL */}
      {/* ======================================================================= */}
      {showPresetsModal && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setShowPresetsModal(false)}
        >
          <div
            className="w-full max-w-2xl bg-white border-2 border-black rounded-3xl shadow-brutal-lg overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b-2 border-black bg-[#f8faf7] flex items-start justify-between">
              <div>
                <span className="text-xs font-mono font-bold uppercase text-[#84cc16]">
                  {"// INTERACTIVE 3D CIRCUITS"}
                </span>
                <h3 className="text-xl font-black text-black">
                  Choose a Pre-Assembled 3D Circuit
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPresetsModal(false)}
                className="p-1 rounded-full border border-black hover:bg-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              {CIRCUIT_PRESETS.map((preset) => (
                <div
                  key={preset.id}
                  onClick={() => handleLoadPreset(preset)}
                  className={`p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                    activePresetId === preset.id
                      ? "border-black bg-[#ccff00]/15 shadow-brutal-sm"
                      : "border-black bg-white hover:bg-[#f8faf7]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-black text-black">{preset.name}</h4>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-black text-[#ccff00] font-bold">
                      {preset.wires.length} Connected Wires
                    </span>
                  </div>
                  <p className="text-xs text-zinc-600 mt-1">{preset.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* KEYBOARD SHORTCUTS SHEET */}
      {showShortcutsModal && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setShowShortcutsModal(false)}
        >
          <div
            className="w-full max-w-md bg-white border-2 border-black rounded-3xl shadow-brutal-lg overflow-hidden"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="p-4 border-b-2 border-black bg-[#f8faf7] flex items-center justify-between">
              <h3 className="text-lg font-black">Keyboard shortcuts</h3>
              <button
                type="button"
                onClick={() => setShowShortcutsModal(false)}
                aria-label="Close shortcuts"
                className="p-1 rounded-full border border-black hover:bg-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <dl className="p-4 space-y-1.5 text-xs font-mono">
              {[
                ["Ctrl + S", "Save workspace"],
                ["Ctrl + Shift + S", "Save a local JSON copy"],
                ["Ctrl + O", "Open / import a workspace"],
                ["Ctrl + Z", "Undo"],
                ["Ctrl + Shift + Z / Ctrl + Y", "Redo"],
                ["Delete", "Remove the selected part"],
                ["Esc", "Close menus and dialogs"],
                ["?", "Open this shortcut sheet"],
              ].map(([keys, description]) => (
                <div key={keys} className="flex items-center justify-between gap-4">
                  <dt className="text-zinc-600">{description}</dt>
                  <dd className="px-2 py-0.5 rounded border border-black bg-[#f8faf7] font-bold whitespace-nowrap">
                    {keys}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
