// =============================================================================
// BENCH PRESETS — the parts a rover step or a lesson wants on the 3D bench.
// The learning pages link to /workshop-3d?preset=<id>; the workshop lays these
// parts out on load. Kept free of Three.js and JSX so it can be imported by
// both the curriculum data and the workshop page.
// =============================================================================

export type BenchPartType =
  | "arduino"
  | "breadboard"
  | "servo"
  | "ultrasonic"
  | "resistor"
  | "led"
  | "button"
  | "battery"
  | "potentiometer"
  | "l298n"
  | "gear_motor"
  | "oled"
  | "generic_breakout";

export interface BenchPresetWire {
  /** [index into `parts`, pin id on that part]. */
  from: [number, string];
  to: [number, string];
  color?: string;
}

export interface BenchPreset {
  id: string;
  /** Shown on the workshop banner. */
  label: string;
  /** Parts placed on the bench, in order. */
  parts: BenchPartType[];
  /** Jumper wires the lesson circuit needs, so the bench opens ready to measure. */
  wires?: BenchPresetWire[];
}

export const BENCH_PRESETS: Record<string, BenchPreset> = {
  // Rover build track, one preset per step (step 3 stacks bare decks, so it has
  // no preset). The kit ships an L9110S; the bench's closest model is the L298N.
  "rover-01": {
    id: "rover-01",
    label: "Rover step 1 · Gather the parts",
    parts: ["arduino", "l298n", "gear_motor", "gear_motor", "ultrasonic", "servo", "battery"],
  },
  "rover-02": {
    id: "rover-02",
    label: "Rover step 2 · Motors & wheels",
    parts: ["gear_motor", "gear_motor", "gear_motor", "gear_motor"],
  },
  "rover-04": {
    id: "rover-04",
    label: "Rover step 4 · Fit the motor driver",
    parts: ["l298n"],
  },
  "rover-05": {
    id: "rover-05",
    label: "Rover step 5 · Mount the Arduino UNO",
    parts: ["arduino"],
  },
  "rover-06": {
    id: "rover-06",
    label: "Rover step 6 · Sensor head",
    parts: ["ultrasonic", "servo"],
  },
  "rover-07": {
    id: "rover-07",
    label: "Rover step 7 · Power",
    parts: ["battery", "led", "resistor"],
  },
  "rover-08": {
    id: "rover-08",
    label: "Rover step 8 · Wire it up",
    parts: ["arduino", "l298n"],
  },
  "rover-09": {
    id: "rover-09",
    label: "Rover step 9 · Upload the code",
    parts: ["arduino"],
  },
  "rover-10": {
    id: "rover-10",
    label: "Rover step 10 · Drive it",
    parts: ["arduino", "l298n", "gear_motor", "gear_motor", "ultrasonic", "servo", "battery"],
  },

  // Lessons whose hardware exists in the workshop. Each one opens with its
  // lesson circuit already wired, so a reading is one click away.
  "lesson-gpio-led": {
    id: "lesson-gpio-led",
    label: "GPIO as a switch · pin, resistor, LED",
    parts: ["arduino", "resistor", "led"],
    wires: [
      // D13 → ballast → LED anode, cathode back to GND.
      { from: [0, "d13"], to: [1, "p1"], color: "#22c55e" },
      { from: [1, "p2"], to: [2, "anode"], color: "#eab308" },
      { from: [2, "cathode"], to: [0, "gnd1"], color: "#18181b" },
    ],
  },
  "lesson-buttons": {
    id: "lesson-buttons",
    label: "Buttons and pull-ups",
    parts: ["arduino", "button", "resistor"],
    wires: [
      // Switch from 5V to D2, with the resistor as a pull-down on the D2 node.
      { from: [0, "5v"], to: [1, "t1"], color: "#ef4444" },
      { from: [1, "t2"], to: [0, "d2"], color: "#22c55e" },
      { from: [1, "t2"], to: [2, "p1"], color: "#22c55e" },
      { from: [2, "p2"], to: [0, "gnd1"], color: "#18181b" },
    ],
  },
  "lesson-adc": {
    id: "lesson-adc",
    label: "ADC quantization · potentiometer on A0",
    parts: ["arduino", "potentiometer"],
    wires: [
      // Pot ends on 5V and GND, wiper into A0.
      { from: [0, "5v"], to: [1, "vcc"], color: "#ef4444" },
      { from: [0, "gnd1"], to: [1, "gnd"], color: "#18181b" },
      { from: [1, "wiper"], to: [0, "a0"], color: "#3b82f6" },
    ],
  },
  "lesson-pwm": {
    id: "lesson-pwm",
    label: "PWM duty cycle · LED on a PWM pin",
    // The ballast belongs in this circuit: a bare LED on a pin would teach the
    // wrong thing, and the meter's 221 Ω loop expects it.
    parts: ["arduino", "resistor", "led"],
    wires: [
      { from: [0, "d9_pwm"], to: [1, "p1"], color: "#22c55e" },
      { from: [1, "p2"], to: [2, "anode"], color: "#eab308" },
      { from: [2, "cathode"], to: [0, "gnd1"], color: "#18181b" },
    ],
  },
  "lesson-i2c-oled": {
    id: "lesson-i2c-oled",
    label: "I2C pull-ups · OLED on SDA/SCL",
    parts: ["arduino", "oled"],
    wires: [
      // Power first, then the two bus lines on the Uno's hardware I2C pins.
      { from: [1, "vcc"], to: [0, "5v"], color: "#ef4444" },
      { from: [1, "gnd"], to: [0, "gnd1"], color: "#18181b" },
      { from: [1, "sda"], to: [0, "a4_sda"], color: "#22c55e" },
      { from: [1, "scl"], to: [0, "a5_scl"], color: "#3b82f6" },
    ],
  },
};

/** Sorts parts into three columns wide enough that the models never overlap. */
export const layoutBenchParts = (
  preset: BenchPreset
): { type: BenchPartType; position: [number, number, number] }[] => {
  const columns = Math.min(3, preset.parts.length);
  const spread = ((columns - 1) * 9) / 2;

  return preset.parts.map((type, index) => ({
    type,
    position: [
      (index % columns) * 9 - spread,
      0,
      Math.floor(index / columns) * 7 - 2,
    ],
  }));
};

export const benchPresetHref = (id: string) => `/workshop-3d?preset=${id}`;
