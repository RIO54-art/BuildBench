// =============================================================================
// PART LESSONS — "Why this part?" links from a 3D bench part to the lesson that
// explains it, plus the formula that lesson uses.
// The workshop shows this beside the selected part; the link opens the lesson
// section (the module page anchors each lesson at #lesson-<index + 1>).
// =============================================================================

import type { BenchPartType } from "@/data/benchPresets";

export interface PartLesson {
  /** One line on why the part is on the bench at all. */
  why: string;
  moduleSlug: string;
  moduleTitle: string;
  lessonTitle: string;
  /** Zero-based lesson index; the anchor is #lesson-<lessonIndex + 1>. */
  lessonIndex: number;
  formula: { expression: string; note: string };
}

export const PART_LESSONS: Partial<Record<BenchPartType, PartLesson>> = {
  arduino: {
    why: "Every other part hangs off its pins, and each pin has a current budget.",
    moduleSlug: "embedded-hardware-fundamentals",
    moduleTitle: "Embedded Hardware Fundamentals",
    lessonTitle: "GPIO as a switch",
    lessonIndex: 0,
    formula: {
      expression: "R = (V_supply - V_forward) / I_target",
      note: "40 mA per pin absolute, 20 mA recommended, 200 mA for the whole chip — the series resistor is what keeps the LED inside it.",
    },
  },
  l298n: {
    why: "A pin cannot carry a motor: the H-bridge carries the current and eats the heat.",
    moduleSlug: "power-supply-design",
    moduleTitle: "Power Supply Design & Battery Management",
    lessonTitle: "Thermal design in one line",
    lessonIndex: 1,
    formula: {
      expression: "T_junction = T_ambient + P x R_thJA",
      note: "The L298N drops about 1.8 V per bridge, so 1 A becomes 1.8 W of heat. Heatsink it, or derate it.",
    },
  },
  oled: {
    why: "Two wires carry a whole display — as long as the pull-ups are sized for the bus.",
    moduleSlug: "interfacing-protocols",
    moduleTitle: "Interfacing Protocols: I2C, SPI & UART",
    lessonTitle: "I2C: open-drain and pull-up sizing",
    lessonIndex: 1,
    formula: {
      expression: "t_rise = 0.8473 x R_pullup x C_bus",
      note: "Stay under 1000 ns at 100 kHz and 300 ns at 400 kHz. 4.7 k ohm suits most short buses.",
    },
  },
  servo: {
    why: "A motor with its own feedback loop: you command an angle, not a duty cycle.",
    moduleSlug: "closed-loop-pid",
    moduleTitle: "Closed-Loop PID Control Systems",
    lessonTitle: "Open loop, closed loop, and the error signal",
    lessonIndex: 0,
    formula: {
      expression: "e(t) = setpoint - measurement",
      note: "The potentiometer inside the servo is the measurement — that internal loop is why it holds an angle under load.",
    },
  },
  ultrasonic: {
    why: "Distance is a pulse width: fire a burst, time how long the echo takes to return.",
    moduleSlug: "embedded-hardware-fundamentals",
    moduleTitle: "Embedded Hardware Fundamentals",
    lessonTitle: "Buttons: floating inputs and pull-ups",
    lessonIndex: 1,
    formula: {
      expression: "d = (v_sound x t_echo) / 2",
      note: "v_sound is about 343 m/s at 20 C. TRIG takes a 10 us pulse and ECHO stays high for the round trip, hence the divide by two.",
    },
  },
  potentiometer: {
    why: "A voltage divider you can turn: the ADC reads a position, never the resistance.",
    moduleSlug: "embedded-hardware-fundamentals",
    moduleTitle: "Embedded Hardware Fundamentals",
    lessonTitle: "ADC: quantization and input impedance",
    lessonIndex: 2,
    formula: {
      expression: "V_in = code x V_ref / 1024",
      note: "At a 5 V reference each count is 4.88 mV, so a 10 k ohm pot gives 1024 usable positions.",
    },
  },
};

/** Lesson anchor for the module page, e.g. /learning/closed-loop-pid#lesson-1. */
export function partLessonHref(lesson: PartLesson): string {
  return `/learning/${lesson.moduleSlug}#lesson-${lesson.lessonIndex + 1}`;
}
