import * as THREE from 'three';

export type SignalClassification =
  | 'power'
  | 'ground'
  | 'digital'
  | 'analog'
  | 'pwm'
  | 'i2c'
  | 'motor'
  | 'unknown';

export interface WireExplanationData {
  id: string;
  sourceCompName: string;
  sourcePinName: string;
  destCompName: string;
  destPinName: string;
  sourcePinId: string;
  destPinId: string;
  signalType: SignalClassification;
  signalLabel: string;
  purpose: string;
  status: 'Connected' | 'Open' | 'Unconnected';
  voltageRating: string;
  dependency: string;
  disconnectEffect: string;
}

export interface TracedEndpoint {
  wireId: string;
  sourceCompId: string;
  sourceCompName: string;
  sourcePinId: string;
  sourcePinName: string;
  destCompId: string;
  destCompName: string;
  destPinId: string;
  destPinName: string;
  destWorldPos: [number, number, number];
  signalType: SignalClassification;
  purpose: string;
}

// Canonical database of explanations for known wire IDs and endpoint pairs
const CANONICAL_WIRE_EXPLANATIONS: Record<string, {
  purpose: string;
  signalType: SignalClassification;
  signalLabel: string;
  voltageRating: string;
  dependency: string;
  disconnectEffect: string;
}> = {
  // --- WATER LEVEL CONTROLLER (14 WIRES) ---
  w_pwr_5v_sen: {
    purpose: 'Supplies regulated +5V DC power to the HC-SR04 ultrasonic sensor logic and transducer circuits.',
    signalType: 'power',
    signalLabel: '5V Power Rail',
    voltageRating: 'Nominal 5.0V (Not measured)',
    dependency: 'Ultrasonic range-finding time-of-flight measurements.',
    disconnectEffect: 'Ultrasonic sensor loses power; distance readings freeze or report 0cm.'
  },
  w_pwr_5v_relay: {
    purpose: 'Supplies regulated +5V DC power to the relay module optocoupler and switching coil circuit.',
    signalType: 'power',
    signalLabel: '5V Power Rail',
    voltageRating: 'Nominal 5.0V (Not measured)',
    dependency: 'Relay coil energization and high-voltage pump switching.',
    disconnectEffect: 'Relay module will fail to trigger; water pump cannot be actuated.'
  },
  w_pwr_5v_lcd: {
    purpose: 'Supplies +5V DC power to the I2C LCD 1602 display logic and LED backlight.',
    signalType: 'power',
    signalLabel: '5V Power Rail',
    voltageRating: 'Nominal 5.0V (Not measured)',
    dependency: 'Workshop visual status telemetry and water level percentage readout.',
    disconnectEffect: 'LCD screen remains completely blank; no in-scene visual readout.'
  },
  w_gnd_sen: {
    purpose: 'Provides common 0V ground reference return path for the ultrasonic sensor.',
    signalType: 'ground',
    signalLabel: '0V Ground Return',
    voltageRating: '0V Reference (Not measured)',
    dependency: 'Closed-loop electrical circuit for ultrasonic sensor.',
    disconnectEffect: 'Sensor loses electrical reference; erroneous distance telemetry.'
  },
  w_gnd_relay: {
    purpose: 'Provides common 0V ground reference return path for the relay control circuit.',
    signalType: 'ground',
    signalLabel: '0V Ground Return',
    voltageRating: '0V Reference (Not measured)',
    dependency: 'Relay switching coil current return.',
    disconnectEffect: 'Relay driver transistor cannot conduct; coil cannot energize.'
  },
  w_gnd_lcd: {
    purpose: 'Provides common 0V ground reference return path for the LCD display module.',
    signalType: 'ground',
    signalLabel: '0V Ground Return',
    voltageRating: '0V Reference (Not measured)',
    dependency: 'I2C signal ground reference and backlight current loop.',
    disconnectEffect: 'Display shuts down; I2C communication fails.'
  },
  w_sig_trig: {
    purpose: 'Transmits a 10µs ultrasonic trigger pulse from Arduino D2 to initiate sonar ping burst.',
    signalType: 'digital',
    signalLabel: 'Digital Trigger Pulse',
    voltageRating: '0V / 5V Logic (Not measured)',
    dependency: 'Transducer 40 kHz acoustic ping emission.',
    disconnectEffect: 'Ultrasonic sensor will never emit sound waves; distance measurements halt.'
  },
  w_sig_echo: {
    purpose: 'Transmits TTL high return pulse from HC-SR04 Echo to Arduino D3 proportional to distance.',
    signalType: 'digital',
    signalLabel: 'Digital Echo Return',
    voltageRating: '0V / 5V Logic (Not measured)',
    dependency: 'Microcontroller time-of-flight acoustic round-trip calculation.',
    disconnectEffect: 'Microcontroller never detects echo return; reports continuous timeout.'
  },
  w_sig_relay: {
    purpose: 'Carries digital control command from Arduino D4 to drive the relay transistor switch.',
    signalType: 'digital',
    signalLabel: 'Digital Control Signal',
    voltageRating: '0V / 5V Logic (Not measured)',
    dependency: 'Automated pump activation when water level breaches setpoint.',
    disconnectEffect: 'Pump will never turn on, leading to potential tank overflow or depletion.'
  },
  w_i2c_sda: {
    purpose: 'Transmits bidirectional serial data between microcontroller and I2C peripheral devices.',
    signalType: 'i2c',
    signalLabel: 'I2C Serial Data (SDA)',
    voltageRating: '5V Pull-up Logic (Not measured)',
    dependency: 'Text packet transmission to character display.',
    disconnectEffect: 'I2C bus halts; display hangs with stale data or fails initialization.'
  },
  w_i2c_scl: {
    purpose: 'Carries serial clock timing pulses from microcontroller to synchronize I2C transactions.',
    signalType: 'i2c',
    signalLabel: 'I2C Serial Clock (SCL)',
    voltageRating: '5V Pull-up Logic (Not measured)',
    dependency: 'Synchronous clocking of peripheral registers.',
    disconnectEffect: 'I2C bus communication freezes entirely.'
  },
  w_pump_supply: {
    purpose: 'Routes high-current +12V DC power from external PSU to relay Normally-Open (NO) or Common contact.',
    signalType: 'power',
    signalLabel: 'Isolated Pump Power',
    voltageRating: 'Nominal 12.0V DC (Not measured)',
    dependency: 'Independent isolated motor power stage.',
    disconnectEffect: 'Relay clicks mechanically but no power is delivered to the pump motor.'
  },
  w_pump_switched: {
    purpose: 'Delivers switched +12V DC power from relay contact to the positive terminal of the water pump.',
    signalType: 'motor',
    signalLabel: 'Switched Actuator Line',
    voltageRating: '12V Switched (Not measured)',
    dependency: 'Water pump impeller motor actuation.',
    disconnectEffect: 'Pump motor will not spin when relay closes.'
  },
  w_pump_return: {
    purpose: 'Completes the high-current DC circuit from pump negative terminal back to the 12V PSU negative rail.',
    signalType: 'ground',
    signalLabel: 'Isolated DC Return',
    voltageRating: '0V PSU Ground (Not measured)',
    dependency: 'Closed DC circuit loop for pump motor.',
    disconnectEffect: 'Open circuit; pump motor cannot run.'
  },

  // --- SMART IRRIGATION (15 WIRES) ---
  w_5v_relay: {
    purpose: 'Taps +5V USB power to energize the 5V relay switching coil on the irrigation module.',
    signalType: 'power',
    signalLabel: '5V Relay Supply',
    voltageRating: 'Nominal 5.0V (Not measured)',
    dependency: 'Irrigation solenoid valve switching.',
    disconnectEffect: 'Relay coil remains de-energized; irrigation valve cannot open.'
  },
  w_3v3_soil: {
    purpose: 'Supplies regulated +3.3V DC power to the capacitive/resistive soil moisture sensor.',
    signalType: 'power',
    signalLabel: '3.3V Sensor Rail',
    voltageRating: 'Nominal 3.3V (Not measured)',
    dependency: 'Continuous soil moisture conductivity reading.',
    disconnectEffect: 'Soil sensor loses power; reports dry soil false positive.'
  },
  w_3v3_oled: {
    purpose: 'Supplies regulated +3.3V DC logic and panel power to the SSD1306 OLED display.',
    signalType: 'power',
    signalLabel: '3.3V Logic Rail',
    voltageRating: 'Nominal 3.3V (Not measured)',
    dependency: 'OLED visual interface rendering.',
    disconnectEffect: 'OLED display shuts down.'
  },
  w_gnd_soil: {
    purpose: 'Ground return path for soil moisture sensor analog reference.',
    signalType: 'ground',
    signalLabel: '0V Ground Return',
    voltageRating: '0V Reference (Not measured)',
    dependency: 'Analog ADC ground reference.',
    disconnectEffect: 'ADC reads floating voltage; erratic moisture values.'
  },
  w_gnd_oled: {
    purpose: 'Ground return for OLED panel and I2C transceiver.',
    signalType: 'ground',
    signalLabel: '0V Ground Return',
    voltageRating: '0V Reference (Not measured)',
    dependency: 'OLED circuit closure.',
    disconnectEffect: 'Display power loss.'
  },
  w_sig_soil: {
    purpose: 'Transmits analog voltage proportional to soil volumetric water content to ESP32 ADC pin.',
    signalType: 'analog',
    signalLabel: 'Analog Moisture Level',
    voltageRating: '0V – 3.3V Analog (Not measured)',
    dependency: 'Irrigation decision algorithm.',
    disconnectEffect: 'Controller detects zero moisture and may trigger unneeded watering.'
  },
  w_12v_pos: {
    purpose: 'Routes +12V DC power from bench supply to relay switching terminal.',
    signalType: 'power',
    signalLabel: '12V Valve Supply',
    voltageRating: 'Nominal 12.0V (Not measured)',
    dependency: 'Solenoid valve coil actuation.',
    disconnectEffect: 'Valve will not open when commanded.'
  },
  w_12v_gnd: {
    purpose: 'Returns solenoid current back to the 12V bench power supply.',
    signalType: 'ground',
    signalLabel: '12V Supply Ground',
    voltageRating: '0V Reference (Not measured)',
    dependency: 'DC circuit closure for solenoid valve.',
    disconnectEffect: 'Solenoid cannot actuate.'
  },
  w_sol_pwr: {
    purpose: 'Delivers switched +12V DC power to the solenoid valve coil.',
    signalType: 'motor',
    signalLabel: 'Switched Valve Line',
    voltageRating: '12V Switched (Not measured)',
    dependency: 'Valve opening for water flow.',
    disconnectEffect: 'No water flow to crops/garden.'
  },
  w_sol_ret: {
    purpose: 'Returns solenoid coil current to the power supply negative rail.',
    signalType: 'ground',
    signalLabel: 'Valve Return',
    voltageRating: '0V Reference (Not measured)',
    dependency: 'Solenoid circuit closure.',
    disconnectEffect: 'Valve cannot energize.'
  },
  w_diode_anode: {
    purpose: 'Connects flyback diode anode across solenoid valve coil to dissipate inductive back-EMF spikes.',
    signalType: 'ground',
    signalLabel: 'Flyback Protection Anode',
    voltageRating: 'Protective Clamp (Not measured)',
    dependency: 'Relay and transistor flyback voltage surge protection.',
    disconnectEffect: 'High-voltage inductive collapse may weld relay contacts or damage driver.'
  },
  w_diode_cathode: {
    purpose: 'Connects flyback diode cathode to positive solenoid line to prevent reverse polarity breakdown.',
    signalType: 'power',
    signalLabel: 'Flyback Protection Cathode',
    voltageRating: 'Protective Clamp (Not measured)',
    dependency: 'Snubber suppression circuit.',
    disconnectEffect: 'Inductive kick voltage unsuppressed.'
  },

  // --- LINE FOLLOWER ROBOT (22 WIRES) ---
  w_bat_pos: {
    purpose: 'Feeds raw +7.4V / +9V DC battery power to the L298N motor driver high-current input.',
    signalType: 'power',
    signalLabel: 'Battery Main (+V)',
    voltageRating: '7.4V – 9.0V DC (Not measured)',
    dependency: 'DC gear motor torque and onboard 5V regulator input.',
    disconnectEffect: 'Robot loses all primary propulsion power.'
  },
  w_bat_gnd: {
    purpose: 'Provides common return path from battery pack to motor driver ground terminal.',
    signalType: 'ground',
    signalLabel: 'Battery Ground (-)',
    voltageRating: '0V Battery Return (Not measured)',
    dependency: 'Complete battery supply circuit.',
    disconnectEffect: 'Total robot power shutdown.'
  },
  w_gnd_uno: {
    purpose: 'Ties Arduino microcontroller ground to L298N driver ground for common logic reference.',
    signalType: 'ground',
    signalLabel: 'Common Logic Ground',
    voltageRating: '0V Reference (Not measured)',
    dependency: 'Common reference potential between logic and H-Bridge transistors.',
    disconnectEffect: 'Floating ground; erratic motor jitter or uncontrolled runaway.'
  },
  w_gnd_tcrt: {
    purpose: 'Ground return for the TCRT5000 5-channel infrared reflectance sensor array.',
    signalType: 'ground',
    signalLabel: 'Sensor Ground Return',
    voltageRating: '0V Reference (Not measured)',
    dependency: 'Infrared LED and phototransistor ground reference.',
    disconnectEffect: 'All IR sensors fail to detect line track.'
  },
  w_5v_l298n: {
    purpose: 'Supplies regulated +5V logic power to the L298N internal gate control logic.',
    signalType: 'power',
    signalLabel: '5V Logic Supply',
    voltageRating: 'Nominal 5.0V (Not measured)',
    dependency: 'Internal H-Bridge digital input buffers.',
    disconnectEffect: 'Motor driver inputs float; motors fail to respond to commands.'
  },
  w_5v_tcrt: {
    purpose: 'Powers the infrared emitter LEDs and comparator chips on the line sensor array.',
    signalType: 'power',
    signalLabel: '5V Sensor Supply',
    voltageRating: 'Nominal 5.0V (Not measured)',
    dependency: 'Infrared beam emission for surface reflectivity detection.',
    disconnectEffect: 'Sensor array cannot emit light; robot cannot follow track.'
  },
  w_pwm_ena: {
    purpose: 'Carries PWM speed modulation signal from Arduino D5 to Left Motor Channel A Enable.',
    signalType: 'pwm',
    signalLabel: 'Left Motor PWM Speed',
    voltageRating: 'PWM Modulated (Not measured)',
    dependency: 'Left wheel velocity control and proportional differential steering.',
    disconnectEffect: 'Left motor remains at zero speed; robot spins in place.'
  },
  w_pwm_enb: {
    purpose: 'Carries PWM speed modulation signal from Arduino D6 to Right Motor Channel B Enable.',
    signalType: 'pwm',
    signalLabel: 'Right Motor PWM Speed',
    voltageRating: 'PWM Modulated (Not measured)',
    dependency: 'Right wheel velocity control and proportional differential steering.',
    disconnectEffect: 'Right motor remains at zero speed; robot spins in place.'
  },
  w_dir_in1: {
    purpose: 'Direction control line 1 for Left Motor H-Bridge leg (Arduino D7).',
    signalType: 'digital',
    signalLabel: 'Left Motor Direction A',
    voltageRating: '0V / 5V Logic (Not measured)',
    dependency: 'Forward/reverse H-Bridge switching.',
    disconnectEffect: 'Left motor cannot engage forward rotation.'
  },
  w_dir_in2: {
    purpose: 'Direction control line 2 for Left Motor H-Bridge leg (Arduino D8).',
    signalType: 'digital',
    signalLabel: 'Left Motor Direction B',
    voltageRating: '0V / 5V Logic (Not measured)',
    dependency: 'Braking and reverse H-Bridge switching.',
    disconnectEffect: 'Left motor direction control degraded.'
  },
  w_dir_in3: {
    purpose: 'Direction control line 3 for Right Motor H-Bridge leg (Arduino D9).',
    signalType: 'digital',
    signalLabel: 'Right Motor Direction A',
    voltageRating: '0V / 5V Logic (Not measured)',
    dependency: 'Forward/reverse H-Bridge switching.',
    disconnectEffect: 'Right motor cannot engage forward rotation.'
  },
  w_dir_in4: {
    purpose: 'Direction control line 4 for Right Motor H-Bridge leg (Arduino D10).',
    signalType: 'digital',
    signalLabel: 'Right Motor Direction B',
    voltageRating: '0V / 5V Logic (Not measured)',
    dependency: 'Braking and reverse H-Bridge switching.',
    disconnectEffect: 'Right motor direction control degraded.'
  },
  w_sen_out1: {
    purpose: 'Transmits analog/digital track reflectance data from IR Sensor Channel 1 to Arduino A0.',
    signalType: 'analog',
    signalLabel: 'Line Sensor S1 (Far Left)',
    voltageRating: '0V – 5V Analog (Not measured)',
    dependency: 'Far-left curve detection and sharp turn compensation.',
    disconnectEffect: 'Robot loses peripheral left vision; may overshoot tight turns.'
  },
  w_sen_out2: {
    purpose: 'Transmits analog/digital track reflectance data from IR Sensor Channel 2 to Arduino A1.',
    signalType: 'analog',
    signalLabel: 'Line Sensor S2 (Mid Left)',
    voltageRating: '0V – 5V Analog (Not measured)',
    dependency: 'Fine left steering course correction.',
    disconnectEffect: 'Left deviation steering accuracy degraded.'
  },
  w_sen_out3: {
    purpose: 'Transmits analog/digital track reflectance data from IR Sensor Channel 3 to Arduino A2.',
    signalType: 'analog',
    signalLabel: 'Line Sensor S3 (Center Track)',
    voltageRating: '0V – 5V Analog (Not measured)',
    dependency: 'Direct on-line centering confirmation.',
    disconnectEffect: 'Robot cannot detect center of track; oscillations increase.'
  },
  w_sen_out4: {
    purpose: 'Transmits analog/digital track reflectance data from IR Sensor Channel 4 to Arduino A3.',
    signalType: 'analog',
    signalLabel: 'Line Sensor S4 (Mid Right)',
    voltageRating: '0V – 5V Analog (Not measured)',
    dependency: 'Fine right steering course correction.',
    disconnectEffect: 'Right deviation steering accuracy degraded.'
  },
  w_sen_out5: {
    purpose: 'Transmits analog/digital track reflectance data from IR Sensor Channel 5 to Arduino D11.',
    signalType: 'digital',
    signalLabel: 'Line Sensor S5 (Far Right)',
    voltageRating: '0V / 5V Logic (Not measured)',
    dependency: 'Far-right curve detection and 90-degree intersection detection.',
    disconnectEffect: 'Robot loses peripheral right vision; fails on sharp right turns.'
  },
  w_mot_a_pos: {
    purpose: 'High-current H-Bridge output driving positive terminal of Left DC Gear Motor.',
    signalType: 'motor',
    signalLabel: 'Motor Left Positive (+)',
    voltageRating: 'Bipolar H-Bridge Out (Not measured)',
    dependency: 'Left wheel propulsion.',
    disconnectEffect: 'Left motor disabled.'
  },
  w_mot_a_neg: {
    purpose: 'High-current H-Bridge output driving negative terminal of Left DC Gear Motor.',
    signalType: 'motor',
    signalLabel: 'Motor Left Negative (-)',
    voltageRating: 'Bipolar H-Bridge Out (Not measured)',
    dependency: 'Left wheel propulsion.',
    disconnectEffect: 'Left motor disabled.'
  },
  w_mot_b_pos: {
    purpose: 'High-current H-Bridge output driving positive terminal of Right DC Gear Motor.',
    signalType: 'motor',
    signalLabel: 'Motor Right Positive (+)',
    voltageRating: 'Bipolar H-Bridge Out (Not measured)',
    dependency: 'Right wheel propulsion.',
    disconnectEffect: 'Right motor disabled.'
  },
  w_mot_b_neg: {
    purpose: 'High-current H-Bridge output driving negative terminal of Right DC Gear Motor.',
    signalType: 'motor',
    signalLabel: 'Motor Right Negative (-)',
    voltageRating: 'Bipolar H-Bridge Out (Not measured)',
    dependency: 'Right wheel propulsion.',
    disconnectEffect: 'Right motor disabled.'
  }
};

/**
 * Classifies signal type based on pin attributes, IDs and connection context.
 */
export function classifySignalType(
  pinAId: string,
  pinBId: string,
  pinAType?: string,
  pinBType?: string
): SignalClassification {
  const pA = pinAId.toLowerCase();
  const pB = pinBId.toLowerCase();

  // 1. Ground Classification
  if (
    pA.includes('gnd') || pB.includes('gnd') ||
    pA === 'neg' || pB === 'neg' ||
    pA === '0v' || pB === '0v' ||
    pinAType === 'ground' || pinBType === 'ground'
  ) {
    return 'ground';
  }

  // 2. Power Classification
  if (
    pA.includes('5v') || pB.includes('5v') ||
    pA.includes('3v3') || pB.includes('3v3') ||
    pA === 'vin' || pB === 'vin' ||
    pA === 'vcc' || pB === 'vcc' ||
    pA === 'pos' || pB === 'pos' ||
    pA.includes('12v') || pB.includes('12v') ||
    pA === 'vplus' || pB === 'vplus' ||
    pinAType === 'power' || pinBType === 'power'
  ) {
    return 'power';
  }

  // 3. I2C Bus Classification
  if (
    pA.includes('sda') || pB.includes('sda') ||
    pA.includes('scl') || pB.includes('scl')
  ) {
    return 'i2c';
  }

  // 4. PWM Signal Classification
  if (
    pinAType === 'pwm' || pinBType === 'pwm' ||
    pA.includes('pwm') || pB.includes('pwm') ||
    pA === 'ena' || pB === 'ena' ||
    pA === 'enb' || pB === 'enb'
  ) {
    return 'pwm';
  }

  // 5. Analog Signal Classification
  if (
    pinAType === 'analog' || pinBType === 'analog' ||
    pA.startsWith('a') || pB.startsWith('a') ||
    pA.includes('wiper') || pB.includes('wiper')
  ) {
    return 'analog';
  }

  // 6. Motor / Actuator Output
  if (
    pA.includes('out') || pB.includes('out') ||
    pA.includes('term') || pB.includes('term') ||
    pA.includes('motor') || pB.includes('motor')
  ) {
    return 'motor';
  }

  // 7. Digital Signal Classification
  if (
    pinAType === 'digital' || pinBType === 'digital' ||
    pA.startsWith('d') || pB.startsWith('d') ||
    pA.includes('trig') || pB.includes('trig') ||
    pA.includes('echo') || pB.includes('echo') ||
    pA.includes('in') || pB.includes('in')
  ) {
    return 'digital';
  }

  return 'unknown';
}

/**
 * Returns color and badge styling according to signal classification.
 */
export function getSignalTheme(type: SignalClassification): {
  colorHex: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  label: string;
} {
  switch (type) {
    case 'power':
      return {
        colorHex: '#ef4444', // Red
        badgeBg: 'bg-red-950/80',
        badgeBorder: 'border-red-500/60',
        badgeText: 'text-red-400',
        label: 'Power Supply'
      };
    case 'ground':
      return {
        colorHex: '#3b82f6', // Clean vibrant blue or dark slate with high contrast
        badgeBg: 'bg-slate-900/90',
        badgeBorder: 'border-slate-500/60',
        badgeText: 'text-slate-300',
        label: '0V Ground Return'
      };
    case 'i2c':
      return {
        colorHex: '#06b6d4', // Cyan
        badgeBg: 'bg-cyan-950/80',
        badgeBorder: 'border-cyan-500/60',
        badgeText: 'text-cyan-400',
        label: 'I2C Serial Bus'
      };
    case 'pwm':
      return {
        colorHex: '#a855f7', // Purple
        badgeBg: 'bg-purple-950/80',
        badgeBorder: 'border-purple-500/60',
        badgeText: 'text-purple-400',
        label: 'PWM Modulated'
      };
    case 'analog':
      return {
        colorHex: '#10b981', // Emerald
        badgeBg: 'bg-emerald-950/80',
        badgeBorder: 'border-emerald-500/60',
        badgeText: 'text-emerald-400',
        label: 'Analog Signal'
      };
    case 'motor':
      return {
        colorHex: '#f97316', // Orange
        badgeBg: 'bg-orange-950/80',
        badgeBorder: 'border-orange-500/60',
        badgeText: 'text-orange-400',
        label: 'Motor / Actuator'
      };
    case 'digital':
      return {
        colorHex: '#3b82f6', // Blue
        badgeBg: 'bg-blue-950/80',
        badgeBorder: 'border-blue-500/60',
        badgeText: 'text-blue-400',
        label: 'Digital Signal'
      };
    case 'unknown':
    default:
      return {
        colorHex: '#94a3b8', // Neutral Slate
        badgeBg: 'bg-slate-900/80',
        badgeBorder: 'border-slate-600/60',
        badgeText: 'text-slate-400',
        label: 'General Connection'
      };
  }
}

/**
 * Resolves comprehensive connection explanation without fabricating measurements.
 */
export function resolveWireExplanation(
  wire: {
    id: string;
    fromComponent: string;
    fromPin: string;
    toComponent: string;
    toPin: string;
  },
  objects: Array<{
    id: string;
    name: string;
    type: string;
    pins?: Array<{ id: string; name: string; type?: string }>;
  }>
): WireExplanationData {
  const fromComp = objects.find(o => o.id === wire.fromComponent);
  const toComp = objects.find(o => o.id === wire.toComponent);

  const fromPinDef = fromComp?.pins?.find(p => p.id === wire.fromPin);
  const toPinDef = toComp?.pins?.find(p => p.id === wire.toPin);

  const sourceCompName = fromComp?.name || wire.fromComponent;
  const sourcePinName = fromPinDef?.name || wire.fromPin.toUpperCase();
  const destCompName = toComp?.name || wire.toComponent;
  const destPinName = toPinDef?.name || wire.toPin.toUpperCase();

  // 1. Direct Canonical Database Lookup
  const known = CANONICAL_WIRE_EXPLANATIONS[wire.id];
  if (known) {
    return {
      id: wire.id,
      sourceCompName,
      sourcePinName,
      destCompName,
      destPinName,
      sourcePinId: wire.fromPin,
      destPinId: wire.toPin,
      signalType: known.signalType,
      signalLabel: known.signalLabel,
      purpose: known.purpose,
      status: 'Connected',
      voltageRating: known.voltageRating,
      dependency: known.dependency,
      disconnectEffect: known.disconnectEffect
    };
  }

  // 2. Dynamic Rule-Based Inference
  const signalType = classifySignalType(
    wire.fromPin,
    wire.toPin,
    fromPinDef?.type,
    toPinDef?.type
  );
  const theme = getSignalTheme(signalType);

  let purpose = 'Connection purpose not documented.';
  let dependency = 'Inter-component signal or power transmission.';
  let disconnectEffect = 'The linked circuit branch will be opened.';

  if (signalType === 'power') {
    purpose = `Routes DC operating power from ${sourceCompName} (${sourcePinName}) to ${destCompName} (${destPinName}).`;
    dependency = `${destCompName} power rail energization.`;
    disconnectEffect = `${destCompName} will lose power and stop functioning.`;
  } else if (signalType === 'ground') {
    purpose = `Establishes 0V common ground return between ${sourceCompName} and ${destCompName}.`;
    dependency = 'Closed-loop circuit return path and common reference potential.';
    disconnectEffect = 'Floating ground condition; downstream circuit will stop conducting or produce erroneous readings.';
  } else if (signalType === 'digital') {
    purpose = `Carries binary logic commands between ${sourceCompName} and ${destCompName}.`;
    dependency = `${destCompName} input response.`;
    disconnectEffect = 'Logic communication interrupted; target device will not respond.';
  } else if (signalType === 'analog') {
    purpose = `Carries variable continuous voltage telemetry between ${sourceCompName} and ${destCompName}.`;
    dependency = 'ADC measurement parsing.';
    disconnectEffect = 'Analog reading will float or read zero.';
  } else if (signalType === 'pwm') {
    purpose = `Carries pulse-width modulated duty-cycle control from ${sourceCompName} to ${destCompName}.`;
    dependency = 'Proportional speed, angle or brightness control.';
    disconnectEffect = 'PWM modulation halts; actuator stops.';
  } else if (signalType === 'i2c') {
    purpose = `Synchronous two-wire I2C communication bus link.`;
    dependency = 'Digital bus peripheral addressing.';
    disconnectEffect = 'I2C communication lockup.';
  }

  return {
    id: wire.id,
    sourceCompName,
    sourcePinName,
    destCompName,
    destPinName,
    sourcePinId: wire.fromPin,
    destPinId: wire.toPin,
    signalType,
    signalLabel: theme.label,
    purpose,
    status: 'Connected',
    voltageRating: 'Not measured',
    dependency,
    disconnectEffect
  };
}

/**
 * Traces all connected wires and destination endpoints originating from a selected pin.
 */
export function tracePinConnections(
  compId: string,
  pinId: string,
  wires: Array<{
    id: string;
    fromComponentId: string;
    fromPinId: string;
    toComponentId: string;
    toPinId: string;
    toPos: [number, number, number];
    fromPos: [number, number, number];
  }>,
  objects: Array<{
    id: string;
    name: string;
    type: string;
    pins?: Array<{ id: string; name: string; type?: string }>;
  }>
): TracedEndpoint[] {
  const matchingWires = wires.filter(
    w => (w.fromComponentId === compId && w.fromPinId === pinId) ||
         (w.toComponentId === compId && w.toPinId === pinId)
  );

  return matchingWires.map(w => {
    const isForward = w.fromComponentId === compId && w.fromPinId === pinId;
    const sourceCompId = isForward ? w.fromComponentId : w.toComponentId;
    const sourcePinId = isForward ? w.fromPinId : w.toPinId;
    const destCompId = isForward ? w.toComponentId : w.fromComponentId;
    const destPinId = isForward ? w.toPinId : w.fromPinId;
    const destWorldPos = isForward ? w.toPos : w.fromPos;

    const sourceComp = objects.find(o => o.id === sourceCompId);
    const destComp = objects.find(o => o.id === destCompId);

    const sourcePinDef = sourceComp?.pins?.find(p => p.id === sourcePinId);
    const destPinDef = destComp?.pins?.find(p => p.id === destPinId);

    const signalType = classifySignalType(
      sourcePinId,
      destPinId,
      sourcePinDef?.type,
      destPinDef?.type
    );

    const explanation = resolveWireExplanation(
      {
        id: w.id,
        fromComponent: sourceCompId,
        fromPin: sourcePinId,
        toComponent: destCompId,
        toPin: destPinId
      },
      objects
    );

    return {
      wireId: w.id,
      sourceCompId,
      sourceCompName: sourceComp?.name || sourceCompId,
      sourcePinId,
      sourcePinName: sourcePinDef?.name || sourcePinId.toUpperCase(),
      destCompId,
      destCompName: destComp?.name || destCompId,
      destPinId,
      destPinName: destPinDef?.name || destPinId.toUpperCase(),
      destWorldPos,
      signalType,
      purpose: explanation.purpose
    };
  });
}

