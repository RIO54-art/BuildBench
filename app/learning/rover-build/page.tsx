"use client";

import { useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import GlobalSearchModal from "@/components/GlobalSearchModal";
import { benchPresetHref } from "@/data/benchPresets";
import { useStoredState } from "@/lib/useStoredState";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Cpu,
  Lightbulb,
  ListChecks,
  Package,
  RotateCcw,
  Timer,
  Flag,
} from "lucide-react";

// =============================================================================
// GUIDED ROVER BUILD — 10 ordered steps, each with the parts it consumes, the
// actions that prove it is done, and the reason the step exists at all.
// =============================================================================

interface RoverPart {
  name: string;
  qty: string;
}

interface RoverStep {
  title: string;
  summary: string;
  minutes: number;
  /** Bench preset id (data/benchPresets.ts), when the step has 3D parts. */
  bench?: string;
  parts: RoverPart[];
  actions: string[];
  why: string;
}

const ROVER_STEPS: RoverStep[] = [
  {
    title: "Gather the parts",
    bench: "rover-01",
    summary: "Lay the kit out and tick every row off before a screwdriver comes out.",
    minutes: 15,
    parts: [
      { name: "Acrylic chassis: bottom, middle and top deck", qty: "1" },
      { name: "TT gear motors, 3-6 V 1:48", qty: "4" },
      { name: "T-shaped acrylic motor brackets", qty: "8" },
      { name: "M3 × 30 bolts and nuts", qty: "8" },
      { name: "Wheels, 65 mm", qty: "4" },
      { name: "L9110S dual motor driver module", qty: "1" },
      { name: "Arduino UNO R3 + Sensor Shield V5 + USB cable", qty: "1" },
      { name: "HC-SR04 + servo bracket and screws", qty: "1" },
      { name: "SG90 micro servo with horns and screws", qty: "1" },
      { name: "18650 cells + 2-slot series holder", qty: "2" },
      { name: "Slide switch, 10 mm red LED, 220 Ω resistor, 5 V buzzer", qty: "1" },
      { name: "DC barrel plug, 5.5 × 2.1 mm", qty: "1" },
      { name: "Female-female jumper wires, 15 cm", qty: "20" },
      { name: "M3 brass standoffs: 8 × 25 mm, 4 × 15 mm, 4 × 10 mm", qty: "16" },
      { name: "M3 × 6 mm screws", qty: "32" },
    ],
    actions: [
      "Lay every part out and match it to the list, deck by deck",
      "Charge both 18650 cells in a Li-ion charger — use protected cells",
      "Check the tools: soldering iron, cross-head screwdrivers, cutters, multimeter",
      "Tick each row off — a missing bracket stops the build at step 3",
    ],
    why: "The kit is a checklist, not a shelf. A missing bracket or an unprotected cell is cheap to fix now and expensive once the decks are bolted together.",
  },
  {
    title: "Motors & wheels",
    bench: "rover-02",
    summary: "Four motors on the bottom deck, paired left and right like a tank.",
    minutes: 30,
    parts: [
      { name: "Bottom deck", qty: "1" },
      { name: "TT gear motors", qty: "4" },
      { name: "T-shaped acrylic motor brackets", qty: "8" },
      { name: "M3 × 30 bolts and nuts", qty: "8" },
      { name: "Wheels, 65 mm", qty: "4" },
    ],
    actions: [
      "Stand the four motors on the bottom deck: shafts outwards, motor ends towards the middle",
      "Solder a 15 cm lead pair to each — red on the inner tab, black on the wheel-side tab",
      "Push a bracket up through each motor and another into the deck's edge notch, then bolt through with M3 × 30",
      "Press a 65 mm wheel onto each shaft; the flats key into the hub",
    ],
    why: "Four motors on one deck: any that sits twisted points its wheel off-line, and no amount of code trim fixes a bent drivetrain. The two left and two right motors only ever turn together.",
  },
  {
    title: "Stack the decks",
    summary: "Brass standoffs lift the middle deck clear of the gearboxes and give the electronics a floor.",
    minutes: 25,
    parts: [
      { name: "Middle deck", qty: "1" },
      { name: "M3 × 25 mm brass standoffs", qty: "8" },
      { name: "M3 × 10 mm brass standoffs (controller)", qty: "4" },
      { name: "M3 × 15 mm brass standoffs (top deck)", qty: "4" },
      { name: "M3 × 6 mm screws", qty: "24" },
    ],
    actions: [
      "Screw eight 25 mm standoffs to the bottom deck, four a side, screws from underneath",
      "Fix the four 10 mm standoffs under the controller's holes and the four 15 mm at the rear corners",
      "Lower the middle deck on, feeding the eight motor leads up through its long slot",
      "Screw the middle deck down",
    ],
    why: "The 25 mm standoffs are what keep the 22 mm gearboxes clear of the middle deck; a short standoff presses the deck down onto the gears and the drivetrain stalls.",
  },
  {
    title: "Fit the motor driver",
    bench: "rover-04",
    summary: "The L9110S carries the motor current the UNO cannot, and reverses it.",
    minutes: 15,
    parts: [
      { name: "L9110S dual motor driver module", qty: "1" },
      { name: "Pad of double-sided foam tape", qty: "1" },
    ],
    actions: [
      "Stick the driver to the middle deck: 6-pin header to the left, screw terminals inboard",
      "Bend the motor leads forward along the deck and round into the terminals",
      "Twist the left pair's reds and blacks together into MOTOR-A, the right pair into MOTOR-B",
      "Tug each lead to confirm the screw has it",
    ],
    why: "Left pair to MOTOR-A, right pair to MOTOR-B. Split a pair across the channels and the rover pirouettes instead of driving; twisting each pair cancels the PWM noise that shows up later as phantom distance readings.",
  },
  {
    title: "Mount the Arduino UNO",
    bench: "rover-05",
    summary: "UNO on the 10 mm standoffs, Sensor Shield V5 on top for a header per pin.",
    minutes: 15,
    parts: [
      { name: "Arduino UNO R3", qty: "1" },
      { name: "Sensor Shield V5", qty: "1" },
      { name: "USB cable", qty: "1" },
      { name: "M3 × 10 mm standoffs and screws", qty: "4" },
    ],
    actions: [
      "Press the Sensor Shield V5 onto the UNO's headers",
      "Set the board on the four 10 mm standoffs and screw it down",
      "Keep the USB socket reachable from the car's edge",
      "Check every pin now has its own G / V / S header",
    ],
    why: "The shield is what makes the wiring possible: the UNO has one 5 V pin to share, and the servo plus the sensor both want it. The shield also gives every part its own ground.",
  },
  {
    title: "Sensor head",
    bench: "rover-06",
    summary: "HC-SR04 on an SG90 horn, so the car can look before it turns.",
    minutes: 25,
    parts: [
      { name: "SG90 micro servo, single-arm horn and screws", qty: "1" },
      { name: "Servo bracket for the HC-SR04", qty: "1" },
      { name: "HC-SR04 ultrasonic sensor", qty: "1" },
    ],
    actions: [
      "Feed the servo's plug down through the front cut-out and up through the slot behind it",
      "Lower the servo into the cut-out, cable down its notch, and screw it in",
      "Centre the servo, press the horn on pointing forward, fix the horn screw",
      "Screw the bracket to the horn and the HC-SR04 to the bracket, pins up",
    ],
    why: "The HC-SR04 reads inside a roughly 15° cone, so mounting height decides what it sees — too low and it measures the floor, too high and it sails over chair legs. A stalled SG90 pulls about 700 mA, which is why it never shares the UNO's regulator.",
  },
  {
    title: "Power",
    bench: "rover-07",
    summary: "Top deck, 18650 holder, switch and barrel plug — everything meets at the plug.",
    minutes: 35,
    parts: [
      { name: "Top deck + M3 × 6 mm screws", qty: "1" },
      { name: "2-cell 18650 holder with leads, cells fitted", qty: "1" },
      { name: "Slide switch", qty: "1" },
      { name: "DC barrel plug, centre positive", qty: "1" },
      { name: "10 mm red LED + 220 Ω resistor", qty: "1" },
      { name: "5 V active buzzer", qty: "1" },
      { name: "Foam tape, heat-shrink, 4 jumpers to cut", qty: "1" },
    ],
    actions: [
      "Screw the top deck onto the four 15 mm standoffs",
      "Cut the holder's red lead: holder end to the switch's outer pin, the offcut to the middle pin",
      "Solder the 220 Ω resistor to the LED's long leg, half jumpers to each free end",
      "Battery and switch leads into the plug terminals, then check the power LEDs with the switch on",
    ],
    why: "Everything meets at the DC plug: the UNO's regulator makes the 5 V for logic, and the driver takes battery voltage. Four motors on the shield's 5 V rail would overload that regulator, and reversed polarity kills the driver the instant the switch closes.",
  },
  {
    title: "Wire it up",
    bench: "rover-08",
    summary: "Every part into a G / V / S header, one jumper end at a time.",
    minutes: 30,
    parts: [
      { name: "Female-female jumper wires, 15 cm", qty: "20" },
      { name: "Driver signal and ground runs", qty: "3" },
    ],
    actions: [
      "Switch off, then plug the LED into a G / V / S header first, low at the left end",
      "Run the driver's signal and ground to the shield's headers",
      "Add the servo's three wires, then the sensor's four, arching over everything else",
      "Push each socket fully home and tug it — a half-seated jumper reads as a dead part",
    ],
    why: "Every part shares the UNO's ground through the shield, so the driver's ground and the logic's ground are the same net. Run the LED first and the sensor's four wires last, or you will be fishing a jumper out from under an arch.",
  },
  {
    title: "Upload the code",
    bench: "rover-09",
    summary: "Two sketches: a wiring test, then the obstacle avoider.",
    minutes: 25,
    parts: [
      { name: "USB cable", qty: "1" },
      { name: "Wiring test + obstacle avoider sketches", qty: "2" },
    ],
    actions: [
      "Upload the wiring test sketch and step through every part in turn",
      "Fix anything that turns the wrong way by swapping that motor's pair",
      "Upload the avoider: stop under 22 cm, look right and left, turn to the roomier side",
      "Watch the serial output while the head scans",
    ],
    why: "The wiring test separates wiring faults from control faults: a wheel that fights the command is a swapped pair, not a tuning problem, and you want to know that before touching any threshold.",
  },
  {
    title: "Drive it",
    bench: "rover-10",
    summary: "Manual on the simulator, then Auto, then the floor.",
    minutes: 15,
    parts: [{ name: "The car you just built", qty: "1" }],
    actions: [
      "Drive the simulated car round the arena on Manual",
      "Switch to Auto: it stops, looks both ways, turns and reverses out when stuck",
      "Compare the simulated head sweep with the real one before trusting the tuning",
      "Only then run it on the floor, with a hand near the switch",
    ],
    why: "The simulated car carries the same parts as yours and runs the same routine, so the behaviour you see there is the code's, not the model's — the last place to catch a turn that always goes the same way.",
  },
];

// v2: the steps were realigned to RoverKit's track, so old tick keys no longer
// map to the same actions.
const STORAGE_KEY = "buildbench.rover-track.v2";
const TOTAL_ACTIONS = ROVER_STEPS.reduce((n, s) => n + s.actions.length, 0);
const TOTAL_MINUTES = ROVER_STEPS.reduce((n, s) => n + s.minutes, 0);
const TOTAL_PARTS = ROVER_STEPS[0].parts.reduce(
  (n, p) => n + (Number.parseInt(p.qty, 10) || 1),
  0
);

// Only ticked actions are stored: an untick removes the key rather than leaving
// a false behind, so the map size is the progress count.
type TickedMap = Record<string, true>;
const actionKey = (step: number, action: number) => `${step}:${action}`;

export default function RoverBuildPage() {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [ticked, setTicked] = useStoredState<TickedMap>(STORAGE_KEY, {});
  // filter(Boolean) also absorbs `false` entries written before ticks were
  // stored as keys only.
  const doneCount = Object.values(ticked).filter(Boolean).length;
  const percent = Math.round((doneCount / TOTAL_ACTIONS) * 100);
  const completedSteps = ROVER_STEPS.filter((step, i) =>
    step.actions.every((_, a) => ticked[actionKey(i, a)])
  ).length;
  const isComplete = doneCount === TOTAL_ACTIONS;

  const toggle = (step: number, action: number) => {
    const key = actionKey(step, action);
    setTicked((prev) => {
      if (!prev[key]) return { ...prev, [key]: true };
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const reset = () => setTicked({});

  const step = ROVER_STEPS[active];
  const stepTicked = step.actions.filter((_, a) => ticked[actionKey(active, a)]).length;
  const isLast = active === ROVER_STEPS.length - 1;

  return (
    <div className="min-h-screen bg-[#f8faf7] text-black flex flex-col font-sans">
      <Navbar onOpenSearch={() => setIsSearchOpen(true)} />

      <main className="flex-1 pt-24 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <Link
          href="/learning"
          className="inline-flex items-center space-x-1.5 text-xs font-mono text-zinc-600 hover:text-black mb-3 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Learning Hub</span>
        </Link>

        {/* Header */}
        <div className="pb-5 border-b border-black/15 mb-6">
          <div className="flex items-center space-x-1.5 mb-1">
            <span className="text-[#84cc16] font-black text-lg tracking-tighter">||</span>
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-black">
              GUIDED BUILD
            </span>
            <span className="text-[#a3e635] font-black text-xs">{"///////"}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
            Rover Build Track
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-zinc-600 max-w-2xl">
            Ten steps from a flat-pack to a four-wheel rover that drives, looks around and
            stops before the wall. Tick each action as you finish it — progress is saved in this browser.
          </p>

          <div className="flex flex-wrap items-center gap-2 mt-4">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-white border border-black shadow-brutal-sm">
              <ListChecks className="w-3 h-3" aria-hidden="true" />
              {ROVER_STEPS.length} STEPS
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-white border border-black shadow-brutal-sm">
              <Timer className="w-3 h-3" />
              {TOTAL_MINUTES} MIN
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-white border border-black shadow-brutal-sm">
              <Package className="w-3 h-3" />
              {TOTAL_PARTS} PIECES
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-[#ccff00] border border-black shadow-brutal-sm">
              <Cpu className="w-3 h-3" />
              ARDUINO UNO + L9110S
            </span>
          </div>
        </div>

        {/* Progress */}
        <div className="bg-white border-2 border-black rounded-2xl p-4 sm:p-5 shadow-brutal mb-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 font-bold">
                Build progress
              </p>
              <p className="text-sm font-black">
                {doneCount} of {TOTAL_ACTIONS} actions ·{" "}
                <span className="text-zinc-600 font-semibold">
                  {completedSteps}/{ROVER_STEPS.length} steps finished
                </span>
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xl font-black tabular-nums">{percent}%</span>
              {doneCount > 0 && (
                <button
                  type="button"
                  onClick={reset}
                  className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold px-2.5 py-1.5 rounded-full border border-black hover:bg-zinc-100 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  Reset progress
                </button>
              )}
            </div>
          </div>

          <div
            role="progressbar"
            aria-label="Build progress"
            aria-valuemin={0}
            aria-valuemax={TOTAL_ACTIONS}
            aria-valuenow={doneCount}
            aria-valuetext={`${doneCount} of ${TOTAL_ACTIONS} actions, ${percent} percent`}
            className="mt-3 h-3 w-full rounded-full bg-zinc-100 border border-black overflow-hidden"
          >
            <div
              className="h-full bg-[#ccff00] border-r border-black transition-[width] duration-300"
              style={{ width: `${percent}%` }}
            />
          </div>

          {isComplete && (
            <p
              role="status"
              className="mt-3 inline-flex items-center gap-2 text-xs font-mono font-bold text-black bg-[#ccff00] border border-black rounded-lg px-3 py-1.5"
            >
              <Flag className="w-3.5 h-3.5" aria-hidden="true" />
              Track complete — update the trim values whenever you change a wheel or motor.
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-6 items-start">
          {/* Step rail */}
          <ol className="space-y-1.5">
            {ROVER_STEPS.map((s, i) => {
              const tickCount = s.actions.filter((_, a) => ticked[actionKey(i, a)]).length;
              const finished = tickCount === s.actions.length;
              const isActive = i === active;

              return (
                <li key={s.title}>
                  <button
                    type="button"
                    onClick={() => setActive(i)}
                    aria-current={isActive ? "step" : undefined}
                    className={`w-full text-left flex items-start gap-2.5 rounded-xl border px-3 py-2.5 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
                      isActive
                        ? "bg-black text-white border-black shadow-brutal focus-visible:outline-[#ccff00]"
                        : "bg-white border-black/30 hover:border-black hover:bg-[#f4f6f0] focus-visible:outline-black"
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-6 h-6 flex-shrink-0 flex items-center justify-center rounded-md border text-[11px] font-mono font-black ${
                        finished
                          ? "bg-[#ccff00] border-black text-black"
                          : isActive
                          ? "bg-white border-white text-black"
                          : "bg-zinc-100 border-zinc-300 text-zinc-700"
                      }`}
                    >
                      {finished ? (
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        String(i + 1).padStart(2, "0")
                      )}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-bold leading-snug">{s.title}</span>
                      <span
                        className={`block text-[10px] font-mono mt-0.5 ${
                          isActive ? "text-zinc-300" : "text-zinc-500"
                        }`}
                      >
                        {tickCount}/{s.actions.length} · {s.minutes} min
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          {/* Active step */}
          <section className="bg-white border-2 border-black rounded-2xl shadow-brutal overflow-hidden">
            <header className="p-5 border-b-2 border-black bg-[#f4f6f0]">
              <div className="flex items-center justify-between gap-3 mb-1">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-600">
                  Step {String(active + 1).padStart(2, "0")} / {ROVER_STEPS.length}
                </span>
                <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-600">
                  <Timer className="w-3 h-3" />
                  {step.minutes} min · {stepTicked}/{step.actions.length} done
                </span>
              </div>
              <h2 className="text-xl font-black tracking-tight">{step.title}</h2>
              <p className="text-xs text-zinc-600 mt-1">{step.summary}</p>
            </header>

            <div className="p-5 space-y-5">
              {/* Parts needed */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <h3 className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-500">
                    <Package className="w-3.5 h-3.5 text-black" />
                    Parts needed
                  </h3>
                  {step.bench && (
                    <Link
                      href={benchPresetHref(step.bench)}
                      className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2.5 py-1 rounded-full border border-black bg-[#ccff00] hover:bg-[#b8e600] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                    >
                      Open on the bench
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  )}
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {step.parts.map((part) => (
                    <li
                      key={part.name}
                      className="flex items-center justify-between gap-2 rounded-lg border border-zinc-300 bg-[#f8faf7] px-2.5 py-1.5"
                    >
                      <span className="text-[11px] font-medium text-zinc-800 truncate">
                        {part.name}
                      </span>
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-black text-[#ccff00] flex-shrink-0">
                        ×{part.qty}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Tickable actions */}
              <div>
                <h3 className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-500 mb-2">
                  <Check className="w-3.5 h-3.5 text-black" />
                  Do this
                </h3>
                <ul className="space-y-1.5">
                  {step.actions.map((action, a) => {
                    const checked = Boolean(ticked[actionKey(active, a)]);
                    return (
                      <li key={action}>
                        <button
                          type="button"
                          onClick={() => toggle(active, a)}
                          aria-pressed={checked}
                          className={`w-full text-left flex items-start gap-2.5 rounded-lg border px-3 py-2.5 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${
                            checked
                              ? "border-black bg-[#ccff00]/25"
                              : "border-zinc-300 bg-white hover:border-black hover:bg-[#f4f6f0]"
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`mt-0.5 w-4 h-4 flex-shrink-0 flex items-center justify-center rounded border ${
                              checked ? "bg-black border-black" : "bg-white border-zinc-400"
                            }`}
                          >
                            {checked && <Check className="w-3 h-3 text-[#ccff00]" />}
                          </span>
                          <span
                            className={`text-xs leading-relaxed ${
                              checked ? "text-zinc-500 line-through" : "text-zinc-800"
                            }`}
                          >
                            {action}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Why it matters */}
              <div className="rounded-xl border border-black bg-[#f2fce2] p-3.5">
                <h3 className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-[#4d7c0f] mb-1.5">
                  <Lightbulb className="w-3.5 h-3.5" />
                  Why this step matters
                </h3>
                <p className="text-xs text-zinc-800 leading-relaxed">{step.why}</p>
              </div>
            </div>

            {/* Step navigation */}
            <footer className="px-5 py-3.5 border-t-2 border-black bg-[#f4f6f0] flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setActive((i) => Math.max(0, i - 1))}
                disabled={active === 0}
                className="inline-flex items-center gap-1.5 text-xs font-mono font-bold px-3 py-1.5 rounded-full border border-black bg-white hover:bg-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Previous
              </button>

              <button
                type="button"
                onClick={() => setActive((i) => Math.min(ROVER_STEPS.length - 1, i + 1))}
                disabled={isLast}
                className="inline-flex items-center gap-1.5 text-xs font-mono font-bold px-3 py-1.5 rounded-full border border-black bg-black text-[#ccff00] hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ccff00]"
              >
                {isLast ? "Last step" : "Next step"}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </footer>
          </section>
        </div>
      </main>

      <Footer />

      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectProject={() => {}}
      />
    </div>
  );
}
