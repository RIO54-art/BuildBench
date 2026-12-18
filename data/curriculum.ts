// =============================================================================
// CURRICULUM — lesson content behind the Learning Hub modules.
// Each module is a self-contained course: ordered lessons with a worked
// checkpoint, so "Open Module" leads somewhere instead of a placeholder.
// =============================================================================

export interface CurriculumSection {
  heading: string;
  body: string[];
  bullets?: string[];
  formula?: { expression: string; note: string };
}

export interface Checkpoint {
  /** Short prompt with a checkable answer. */
  question: string;
  /** Accepted answers, compared after normalisation by lib/checkpoint.ts. */
  accepts: string[];
  /** Placeholder showing the expected shape, e.g. "mA, e.g. 13.6". */
  hint?: string;
  /** Reasoning, shown once the checkpoint is answered or revealed. */
  answer: string;
}

export interface CurriculumLesson {
  title: string;
  summary: string;
  minutes: number;
  sections: CurriculumSection[];
  checkpoint: Checkpoint;
  /** Bench preset id (data/benchPresets.ts) when the lesson maps to 3D parts. */
  bench?: string;
}

export interface CurriculumModule {
  slug: string;
  title: string;
  category: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  description: string;
  outcomes: string[];
  lessons: CurriculumLesson[];
}

/** Total reading time for a module, in minutes. Derived, never stored. */
export const lessonMinutes = (module: CurriculumModule): number =>
  module.lessons.reduce((total, lesson) => total + lesson.minutes, 0);

/** 140 -> "2 h 20 min", used by the hub card and the module header. */
export const formatMinutes = (total: number): string => {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  if (hours === 0) return `${minutes} min`;
  return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`;
};

export const CURRICULUM: CurriculumModule[] = [
  {
    slug: "embedded-hardware-fundamentals",
    title: "Embedded Hardware Fundamentals",
    category: "Electronics",
    level: "Beginner",
    description:
      "Learn microcontroller GPIO architecture, pull-up resistors, ADC quantization, and PWM generation.",
    outcomes: [
      "Microcontroller Architecture",
      "ADC Sampling & Noise",
      "PWM Duty Cycles",
      "Logic Level Shifting",
    ],
    lessons: [
      {
        title: "GPIO as a switch",
        summary: "What a pin can source and sink before it stops being a pin.",
        bench: "lesson-gpio-led",
        minutes: 35,
        sections: [
          {
            heading: "A pin is a transistor to a rail",
            body: [
              "Configured as an output, a GPIO pin connects itself to either 5 V or ground through an internal MOSFET. In one state it sources current into your load; in the other it sinks current out of it.",
              "The ATmega328P is rated for 40 mA per pin absolute maximum, 20 mA continuous recommended, and 200 mA across the whole chip. Those are damage thresholds for the driver, not suggestions — a pin asked for 60 mA still works, and stops working six weeks later.",
            ],
            bullets: [
              "A 5 mm red LED has a forward voltage of roughly 1.8 V and runs happily at 10 mA",
              "Sinking current — LED anode to +5 V, cathode to the pin — uses the stronger low-side driver",
              "Never drive a motor, relay coil or speaker directly from a pin; put a transistor in the path",
              "Budget the 200 mA chip total: eight LEDs at 20 mA each already consumes it",
            ],
            formula: {
              expression: "R = (V_supply - V_forward) / I_target",
              note: "Pick the next E12 value upward. The LED tolerates a range of currents; the pin does not.",
            },
          },
        ],
        checkpoint: {
          question:
            "An LED with V_forward = 2.0 V sits on a 5 V pin through a 220 ohm resistor. How much current flows, in mA?",
          accepts: ["13.6", "14"],
          hint: "mA, e.g. 13.6",
          answer:
            "I = (5 - 2.0) / 220 = 13.6 mA. Acceptable: under the 20 mA recommended limit, but close enough that a second identical LED on the same port should be counted against the chip's 200 mA total.",
        },
      },
      {
        title: "Buttons: floating inputs and pull-ups",
        summary: "Why an unconnected input reads noise, and how to make a press clean.",
        bench: "lesson-buttons",
        minutes: 30,
        sections: [
          {
            heading: "An open pin is an antenna",
            body: [
              "A mechanical switch is either 0 ohm or an open circuit. When it is open, a pin with nothing else attached has no defined voltage — it drifts with nearby charge, and the reading changes when you move your hand near the board.",
              "The fix is a resistor from the pin to a rail. The ATmega328P has internal pull-ups of 20-50 k ohm, enabled with pinMode(pin, INPUT_PULLUP). The switch then shorts the pin to ground when pressed, which inverts the logic: released reads HIGH, pressed reads LOW.",
            ],
            bullets: [
              "An external 10 k ohm pull-up is stiffer, and ignores more induced noise than the internal one",
              "Contact bounce lasts 1-20 ms: one press can appear as dozens of edges to a fast loop",
              "Debounce in software with a 20 ms lock-out after the first edge, or in hardware with 10 k ohm plus 100 nF",
              "Debounce any input that triggers an action; a level you merely display can go raw",
            ],
          },
        ],
        checkpoint: {
          question:
            "With INPUT_PULLUP enabled, what does the pin read while the button is held down?",
          accepts: ["low", "0", "gnd", "ground", "zero"],
          hint: "HIGH or LOW",
          answer:
            "LOW. The internal resistor ties the pin to VCC, so with the switch open there is no path to ground and the pin sits at the supply rail. Pressing the switch shorts the pin to ground, which is why the pressed state reads LOW.",
        },
      },
      {
        title: "ADC: quantization and input impedance",
        summary: "What 10 bits actually buy you, and what quietly destroys accuracy.",
        bench: "lesson-adc",
        minutes: 40,
        sections: [
          {
            heading: "The code is an index, not a voltage",
            body: [
              "The Uno's ADC compares the input against VCC and returns a 10-bit code from 0 to 1023. The step size is the reference divided by 1024, because 1024 is the number of intervals between the endpoints.",
              "At a 5 V reference that is 4.88 mV per count, and a real conversion carries plus or minus half a count of quantization error on top of the reference's own tolerance. Anything you amplify after that is amplifying noise.",
            ],
            formula: {
              expression: "V_in = code x V_ref / 1024",
              note: "1024 intervals, not 1023 — the code counts intervals, not tick marks.",
            },
            bullets: [
              "Keep the source impedance below 10 k ohm or the sample-and-hold capacitor will not settle in time",
              "Average 16 readings in software for roughly two extra bits of effective resolution",
              "A 100 nF capacitor from the analog pin to ground removes most switching noise for free",
              "Never measure above VCC or below GND: the input clamp diode conducts and distorts the neighbour channels",
            ],
          },
        ],
        checkpoint: {
          question:
            "A0 returns 512 with a 5 V reference. What input voltage does that represent, in volts?",
          accepts: ["2.5", "2.50"],
          hint: "volts, e.g. 2.5",
          answer: "512 x 5 / 1024 = 2.50 V, exactly half scale.",
        },
      },
      {
        title: "PWM: average voltage and duty cycle",
        summary: "How a digital pin fakes an analog level, and where that fake shows.",
        bench: "lesson-pwm",
        minutes: 35,
        sections: [
          {
            heading: "Switching faster than the load can follow",
            body: [
              "Pulse-width modulation holds a pin at one frequency and varies how long it stays high. A load with enough inertia — an LED's phosphor, a motor's rotor, a filtered RC — responds to the average rather than the edges.",
              "analogWrite() takes 0-255, so the duty resolution is 1/255, about 0.4%. The Uno's default PWM frequency is roughly 490 Hz, with pins 5 and 6 running near 980 Hz.",
            ],
            formula: {
              expression: "V_avg = D x V_supply,  where D = duty / 255",
              note: "Filter to a real analog level with an RC whose time constant is far longer than one PWM period.",
            },
            bullets: [
              "analogWrite(pin, 0) and (pin, 255) bypass PWM entirely and hold the pin low or high",
              "LED brightness is roughly linear in duty, but perceived brightness is not — use a gamma table for smooth fades",
              "Brushless ESCs expect 1-2 ms servo pulses, not analogWrite's 490 Hz framing",
              "A motor whines at the PWM frequency; raising it above hearing range reduces the noise but increases switching loss",
            ],
          },
        ],
        checkpoint: {
          question:
            "analogWrite(pin, 64) on a 5 V pin. What average voltage appears at the pin, in volts?",
          accepts: ["1.26", "1.3", "1.25"],
          hint: "volts, e.g. 1.26",
          answer: "Duty is 64/255 = 25.1%, so the average is 0.251 x 5 = 1.26 V.",
        },
      },
    ],
  },
  {
    slug: "interfacing-protocols",
    title: "Interfacing Protocols: I2C, SPI & UART",
    category: "Communications",
    level: "Intermediate",
    description:
      "Deep dive into synchronous and asynchronous serial buses, bus arbitration, pull-up sizing, and clock stretching.",
    outcomes: [
      "I2C Bus Capacitance",
      "SPI Clock Polarities",
      "UART Framing & Baud",
      "Logic Analyzer Debugging",
    ],
    lessons: [
      {
        title: "UART framing and baud error",
        summary: "Two wires with no clock, and the 2% budget that makes it work.",
        minutes: 45,
        sections: [
          {
            heading: "Both ends count the same bits",
            body: [
              "UART sends a start bit, then data least-significant bit first, then an optional parity bit and one or more stop bits. There is no clock line, so each side times the bits from its own oscillator and samples in the middle of each bit period.",
              "A ten-bit frame tolerates roughly 2% total mismatch before the last bit is sampled in the wrong cell. That budget is the whole protocol: cross TX to RX, share a ground, and agree on the rate.",
            ],
            formula: {
              expression: "baud_error = (actual - nominal) / nominal x 100",
              note: "Keep the magnitude under 2%. Split the budget between both ends, not one.",
            },
            bullets: [
              "TX of one board goes to RX of the other — the most common wiring mistake is TX to TX",
              "115200 baud on a 16 MHz Uno lands about 2.1% fast; 57600 is exact and worth using for long cables",
              "A shared ground is part of the signal path, not an optional third wire",
              "For debugging, decode bytes as hex first: a framing error shows as consistent 0xFF or 0x00, not plausible data",
            ],
          },
        ],
        checkpoint: {
          question:
            "Your link prints clean text at 9600 but garbage at 115200. Which timing setting is wrong?",
          accepts: ["baud", "baudrate", "baudrateerror", "mismatch"],
          hint: "one or two words",
          answer:
            "The baud rate. 9600 divides cleanly from 16 MHz while 115200 carries about 2.1% error, so a marginal second clock or a long cable pushes the sample point off the bit and every byte decodes wrong.",
        },
      },
      {
        title: "I2C: open-drain and pull-up sizing",
        summary: "Two wires, many devices, and why the resistors are not optional.",
        bench: "lesson-i2c-oled",
        minutes: 50,
        sections: [
          {
            heading: "Wired-AND by construction",
            body: [
              "I2C uses two open-drain lines: devices can pull SDA or SCL low but can never drive them high. The high state comes from the pull-up resistors, which is what allows several devices to share the bus without shorting each other.",
              "That makes the rise time the real design constraint. Resistance too large and the bus never reaches a valid high before the next clock edge; too small and a device's low-side driver exceeds its sink rating.",
            ],
            formula: {
              expression: "t_rise = 0.8473 x R_pullup x C_bus",
              note: "Must stay under 1000 ns at 100 kHz and 300 ns at 400 kHz. 4.7 k ohm suits most short buses; 2.2 k ohm for fast mode.",
            },
            bullets: [
              "7-bit addresses give 112 usable devices; several chips let you strap two or three address bits with pins",
              "Clock stretching is legal: a slow slave holds SCL low and the master must wait, so do not bit-bang around it",
              "Bus capacitance is the limit — 400 pF total, which is roughly a metre of typical cable",
              "Run an I2C scanner before anything else: no address found is a wiring problem, not a code problem",
            ],
          },
        ],
        checkpoint: {
          question:
            "A 400 kHz bus carries 300 pF and must reach a valid high in 300 ns. What is the largest pull-up, in kOhm?",
          accepts: ["1.2", "1.18", "1k"],
          hint: "kOhm, e.g. 1.2",
          answer:
            "Solve for 300 ns: R = t_rise / (0.8473 x C) = 300e-9 / (0.8473 x 300e-12) = about 1.18 kOhm. Use 1 kOhm, then confirm the sink current stays within the devices' rating.",
        },
      },
      {
        title: "SPI: modes and chip selects",
        summary: "Four push-pull lines and the highest throughput on the board.",
        minutes: 45,
        sections: [
          {
            heading: "Four modes, one that almost always applies",
            body: [
              "SPI uses a clock, two data lines and a chip select per device. Because the lines are push-pull rather than open-drain, there are no pull-ups to size and no capacitance ceiling — just short traces and the clock rate.",
              "CPOL sets the idle clock level and CPHA sets which edge samples, giving four modes. Mode 0 — clock idles low, sample on the rising edge — covers the majority of parts.",
            ],
            bullets: [
              "One chip select per device, driven high when idle; an unused CS floating low will corrupt the bus",
              "Full duplex: the master receives while it transmits, so a read and a write are the same transaction",
              "8 MHz is a normal ceiling on a 16 MHz AVR; the peripheral divides the system clock",
              "Keep stubs short — at 8 MHz a 10 cm flying lead is already a transmission line problem",
            ],
          },
        ],
        checkpoint: {
          question:
            "A sensor returns half-shifted data at every clock rate. Which pair of clock settings do you check first?",
          accepts: ["cpol and cpha", "cpol & cpha", "cpol/cpha", "cpha/cpol", "cpolcpha"],
          hint: "two acronyms",
          answer:
            "CPOL and CPHA — the SPI mode — against the datasheet's timing diagram. Then the bit order (MSB or LSB first) and whether the chip select is asserted for the entire transaction rather than toggling mid-frame.",
        },
      },
      {
        title: "Choosing a bus",
        summary: "The decision is about distance, device count and pins — not speed.",
        minutes: 40,
        sections: [
          {
            heading: "Three buses, three shapes of problem",
            body: [
              "UART is point to point and forgiving of distance, which makes it right for a GPS module or a debug console. I2C is multi-drop on two pins, which makes it right for a handful of slow sensors inside one enclosure. SPI is fast and pin-hungry, which makes it right for a display, an SD card or anything transferring blocks.",
              "Reach for the bus that fits the topology before the one that fits the bandwidth. Most failed sensor integrations are a bus mismatch — an I2C device on a two-metre cable — rather than a driver bug.",
            ],
            bullets: [
              "I2C: short runs, several devices, 100-400 kHz, two pins plus pull-ups",
              "SPI: short runs, few devices, multiple MHz, four pins per device",
              "UART: two devices, long runs, tens of kB/s, two pins plus a common ground",
              "When in doubt, put a logic analyser on it before rewriting the driver",
            ],
          },
        ],
        checkpoint: {
          question:
            "Four slow temperature sensors on one 2 m cable. Which bus is the poor fit at that length?",
          accepts: ["i2c", "iic", "i2cbus"],
          hint: "UART, I2C or SPI",
          answer:
            "I2C. It is the natural fit for four low-rate devices, but 2 m exceeds the 400 pF budget. Either lower the clock to 100 kHz and use short pull-ups, add a bus extender or buffer, or split the sensors across two UART channels instead.",
        },
      },
    ],
  },
  {
    slug: "closed-loop-pid",
    title: "Closed-Loop PID Control Systems",
    category: "Robotics & Controls",
    level: "Advanced",
    description:
      "Mathematical modeling of proportional, integral, and derivative loops for precision motor speed and position.",
    outcomes: [
      "Transfer Functions",
      "Anti-Windup Protection",
      "Discrete Sample Time (dt)",
      "Ziegler-Nichols Tuning",
    ],
    lessons: [
      {
        title: "Open loop, closed loop, and the error signal",
        summary: "Why feedback is the whole idea, and what the controller actually sees.",
        minutes: 55,
        sections: [
          {
            heading: "Command in, measurement back",
            body: [
              "An open-loop system applies an input and hopes. A closed-loop system measures the result, subtracts it from the target to form an error, and acts on that error instead of on a fixed guess.",
              "Everything in PID is a shaping of that one signal. P reacts to the error now, I reacts to the error accumulated so far, and D reacts to where the error is heading. If your sensor is noisy or slow, no amount of tuning fixes it — a control loop is only as good as its measurement.",
            ],
            formula: {
              expression: "e(t) = setpoint - measurement",
              note: "Sign matters. A flipped error sign turns negative feedback into positive feedback, and the system runs away.",
            },
            bullets: [
              "Sample time must be short relative to how fast the plant moves, and it must be consistent",
              "A 100 ms loop on a motor that responds in 20 ms is a poorly sampled loop, not a tuning problem",
              "Measure the quantity you care about — wheel speed for a drivetrain, not motor voltage",
            ],
          },
        ],
        checkpoint: {
          question:
            "A rover holds a constant PWM and drifts left on a flat floor. Is that open-loop or closed-loop behaviour?",
          accepts: ["openloop", "open", "openloopcontrol"],
          hint: "open or closed",
          answer:
            "Open loop: with no measurement of heading or wheel speed there is nothing to correct the drift. Closed-loop control would compare the measured heading against the target and apply a differential correction.",
        },
      },
      {
        title: "Proportional gain and steady-state error",
        summary: "The term that does most of the work, and the offset it cannot remove.",
        minutes: 70,
        sections: [
          {
            heading: "More error, more correction",
            body: [
              "The proportional term multiplies the error by a gain. Raise the gain and the system reacts harder and faster, until it starts overshooting and then oscillating around the target.",
              "With P alone, a system that needs a nonzero effort to hold position settles with a permanent offset. A rover climbing a slight slope needs continuous correction; if the correction is proportional to error, it can only produce that effort while an error exists. That is steady-state error, and it is not tunable away.",
            ],
            formula: {
              expression: "u = Kp x e",
              note: "Start low and double until it oscillates, then halve. That is the practical ceiling for P alone.",
            },
            bullets: [
              "Too little gain: sluggish, drops out of the target band on disturbances",
              "Too much gain: overshoot, then sustained oscillation at the loop frequency",
              "Kp has units — output counts per unit of error — so it does not transfer between robots",
              "If the actuator saturates before the gain is high enough, no tuning will fix it; the plant is underpowered",
            ],
          },
        ],
        checkpoint: {
          question:
            "A P-only line follower settles permanently off-centre while moving. What is that offset called?",
          accepts: ["steadystateerror", "steadystate", "offset"],
          hint: "three words",
          answer:
            "Steady-state error. Holding the rover on a curve needs a constant steering effort, and a proportional controller can only supply effort while an error exists, so it tracks offset from the line by exactly the amount that produces the needed correction.",
        },
      },
      {
        title: "Integral, derivative, and their failure modes",
        summary: "Killing the offset and damping the overshoot — with two traps.",
        minutes: 75,
        sections: [
          {
            heading: "Accumulate slowly, damp carefully",
            body: [
              "The integral term sums error over time, so even a small persistent offset eventually produces a large correction — that is what eliminates steady-state error. The cost is windup: while the actuator is saturated (a motor at full PWM), the sum keeps growing and the system overshoots badly when it finally comes unstuck.",
              "The derivative term reacts to the rate of change of error, opposing fast movement before it becomes overshoot. It also amplifies sensor noise, because differentiating a noisy signal multiplies the noise by 1/dt.",
            ],
            formula: {
              expression: "u = Kp e + Ki integral(e dt) + Kd (de/dt)",
              note: "Clamp the integral term to the actuator's range and skip the derivative on the first sample after a setpoint change.",
            },
            bullets: [
              "Anti-windup: stop integrating, or clamp the sum, whenever the output is saturated",
              "Derivative on measurement rather than on error avoids a spike every time the setpoint moves",
              "Low-pass filter the derivative — a first-order filter at 10-20 Hz is usually enough",
              "Ki and Kd are usually one to three orders of magnitude from Kp; if you need wild values, the sample time is wrong",
            ],
          },
        ],
        checkpoint: {
          question:
            "A motor overshoots after saturating, then creeps back. Which term caused the overshoot?",
          accepts: ["integral", "i", "integralwindup", "windup"],
          hint: "P, I or D",
          answer:
            "Integral windup. While the motor was saturated trying to reach the target, the integral kept accumulating; the fix is to clamp or freeze the integral sum whenever the output is at its limit.",
        },
      },
      {
        title: "Discrete implementation and tuning",
        summary: "The code you actually write, and a repeatable way to find gains.",
        minutes: 80,
        sections: [
          {
            heading: "Same maths, fixed time steps",
            body: [
              "Firmware does not integrate, it sums. Convert the continuous form by multiplying the integral by dt and the derivative by 1/dt, and hold dt constant — a jittery sample time is a gain change you did not ask for.",
              "Tune in the order P, then D, then I. Raise Kp until the response is fast but marginally oscillating, add Kd until the overshoot is gone, then add Ki only as much as it takes to remove the remaining offset.",
            ],
            formula: {
              expression:
                "u[k] = Kp e[k] + Ki dt sum(e) + (Kd/dt)(e[k] - e[k-1])",
              note: "Compute dt from a millis() timestamp every pass; if dt varies by more than 20%, measure and divide by the real interval.",
            },
            bullets: [
              "Clamp the final output to the actuator range — analogWrite would do it silently, which hides the saturation",
              "Log setpoint, measurement and output at 20-50 Hz and read the plot; tuning by feel takes three times as long",
              "Worked example: 20 mm error, Kp 1.2 counts/mm gives 24 counts of correction; with a 150 count base that is 174 and 126 on the two wheels",
              "Retune whenever you change a wheel, a weight or a battery chemistry — the plant changed, so the gains did too",
            ],
          },
        ],
        checkpoint: {
          question:
            "The same gains are stable at 50 Hz and oscillate at 10 Hz. What did you change?",
          accepts: ["sampletime", "dt", "looprate", "samplerate", "samplingrate", "looptime"],
          hint: "one or two words",
          answer:
            "The sample time changed, and with it the effective gains. A slower loop means a larger dt in the integral and a smaller divisor in the derivative, so the same constants produce much stronger action per second. Scale Ki and Kd by the new dt, or fix the loop rate.",
        },
      },
    ],
  },
  {
    slug: "power-supply-design",
    title: "Power Supply Design & Battery Management",
    category: "Electrical Engineering",
    level: "Intermediate",
    description:
      "Designing efficient switching buck/boost converters, LDO heat dissipation, and Li-ion protection circuits.",
    outcomes: [
      "Switching Frequency Selection",
      "Inductor Ripple Current",
      "Thermal Resistance (RthJA)",
      "BMS Cell Balancing",
    ],
    lessons: [
      {
        title: "LDO or switcher",
        summary: "The choice is heat versus noise, and the maths is one division.",
        minutes: 40,
        sections: [
          {
            heading: "A linear regulator burns the difference",
            body: [
              "A low-dropout regulator is a variable resistor in series with the load. It is quiet, needs almost no external parts, and dissipates every volt it drops multiplied by the current through it.",
              "A buck converter switches instead, so its efficiency depends mostly on the ratio of output to input rather than on the drop across it. The trade is switching noise and a handful of external components.",
            ],
            formula: {
              expression: "efficiency (LDO) = V_out / V_in",
              note: "12 V to 5 V is 42% efficient before quiescent current; 7.4 V to 5 V is 68%.",
            },
            bullets: [
              "LDO dropout matters: an AMS1117 needs about 1.1 V of headroom to regulate",
              "Below roughly 1 W of dissipation, an LDO is simpler and quieter than a switcher",
              "Above that, move to a buck before you reach for a heatsink",
              "Analog sensors prefer an LDO rail; motors and LEDs do not care about switching noise",
            ],
          },
        ],
        checkpoint: {
          question: "5 V at 800 mA from a 12 V pack: LDO or buck?",
          accepts: ["buck", "buckconverter", "switcher"],
          hint: "LDO or buck",
          answer:
            "Buck. An LDO would drop 7 V at 0.8 A, dissipating 5.6 W at 42% efficiency, which no TO-220 package survives without forced air. A buck at 85% dissipates under 1 W.",
        },
      },
      {
        title: "Thermal design in one line",
        summary: "Junction temperature is the constraint, not the datasheet's current rating.",
        minutes: 45,
        sections: [
          {
            heading: "Watts become degrees",
            body: [
              "Every regulator has a thermal resistance from junction to ambient, quoted in degrees Celsius per watt. Multiply the power dissipated by that number and add the ambient temperature to get the junction temperature, which must stay below the part's limit — 125 C for most of these.",
              "A TO-220 part with no heatsink sits around 50 C/W. An SOT-223 sits near 60 C/W on a small copper pad, and worse without one.",
            ],
            formula: {
              expression: "T_junction = T_ambient + P x R_thJA",
              note: "At 40 C ambient with 50 C/W you have 1.7 W before the part reaches its 125 C limit.",
            },
            bullets: [
              "An AMS1117 dropping 12 V to 5 V at 0.5 A dissipates 3.5 W — a 175 C rise, so it thermally shuts down",
              "Copper area is the heatsink on SMD parts; a larger pad can halve the thermal resistance",
              "A hot regulator is not a bad regulator, it is a badly specified one",
            ],
          },
        ],
        checkpoint: {
          question:
            "An LDO dissipates 1.2 W with R_thJA = 60 C/W at 35 C ambient. What is the junction temperature, in C?",
          accepts: ["107", "107c"],
          hint: "degrees C, e.g. 107",
          answer:
            "T_junction = 35 + 1.2 x 60 = 107 C. Safe but close: 18 C of margin under the 125 C limit, and that margin disappears inside a warm enclosure.",
        },
      },
      {
        title: "Buck converters: duty, ripple and inductor choice",
        summary: "The two equations that decide whether the converter behaves.",
        minutes: 55,
        sections: [
          {
            heading: "Duty cycle sets the ratio",
            body: [
              "A buck converter chops the input at a duty cycle and filters the result. In continuous conduction the duty is set almost entirely by the voltage ratio, not by the load.",
              "The inductor carries a triangular ripple around the load current. Too much ripple and the current reverses; too little inductance and the ripple becomes noise you cannot filter out later.",
            ],
            formula: {
              expression: "D = V_out / V_in    and    delta_I = (V_in - V_out) x D / (L x f_sw)",
              note: "Aim for ripple of 20-40% of load current. Higher f_sw shrinks the inductor but costs switching loss.",
            },
            bullets: [
              "12 V to 5 V at 500 kHz with 10 uH gives delta_I = 0.58 A — most of a 1 A load, so choose 22 uH",
              "Input capacitors carry the pulsed current; keep the loop from input cap to switch to ground tight",
              "Layout beats schematic: a bad ground return turns a good design into a 200 mV ripple supply",
              "A buck cannot boost — if the pack sags below the target, the output follows it down",
            ],
          },
        ],
        checkpoint: {
          question:
            "A 7.4 V pack feeds a 5 V buck at 400 kHz through a 22 uH inductor. What is the ripple current, in A?",
          accepts: ["0.18", "0.184", "0.2"],
          hint: "amps, e.g. 0.18",
          answer:
            "D = 5/7.4 = 0.676, so delta_I = (7.4 - 5) x 0.676 / (22e-6 x 400e3) = 0.18 A, comfortable for a 1-2 A load.",
        },
      },
      {
        title: "Batteries, protection and charging",
        summary: "Capacity, C-rate, and the two voltages that decide whether a cell survives.",
        minutes: 50,
        sections: [
          {
            heading: "Capacity is not current",
            body: [
              "A 2000 mAh cell can deliver 2000 mA for an hour in theory, but practical cells lose capacity at high discharge rates. The C-rate expresses that: 1C on a 2 Ah cell is 2 A, and a rover pulling 4 A is running at 2C.",
              "Li-ion cells are damaged below about 2.5 V and dangerous if charged above 4.2 V per cell. A protection board is not optional on a pack that a robot will run flat.",
            ],
            formula: {
              expression: "runtime (h) = capacity (Ah) / average_current (A)",
              note: "Derate by 20% for cold, age and converter losses — a 2 Ah pack is realistically 1.5 Ah at the wheels.",
            },
            bullets: [
              "Series adds voltage, parallel adds capacity; never parallel cells at different states of charge",
              "Balance cells before the first series assembly, and use a BMS that monitors each cell",
              "Charging is constant-current then constant-voltage: 1C to 4.2 V, then hold until current tapers",
              "A TP4056 module charges at 1 A maximum and gets warm; it is not a 2 A charger no matter what the listing says",
            ],
          },
        ],
        checkpoint: {
          question:
            "A 2000 mAh pack feeds a 1.6 A average load. Ignoring derating, how many hours does it last?",
          accepts: ["1.25", "1.2", "1.3", "75min", "75minutes"],
          hint: "hours, e.g. 1.25",
          answer:
            "Nominal 2 Ah at 0.8C gives 2 / 1.6 = 1.25 h, derated about 20% for losses and ageing, so plan on roughly an hour of real run time.",
        },
      },
    ],
  },
];
