"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// data/catalogueData.ts
var catalogueData_exports = {};
__export(catalogueData_exports, {
  ALL_COMPONENTS: () => ALL_COMPONENTS,
  ALL_PROJECTS: () => ALL_PROJECTS,
  COMPONENT_CATEGORIES: () => COMPONENT_CATEGORIES,
  DISCIPLINES: () => DISCIPLINES,
  SIMULATION_MODULES: () => SIMULATION_MODULES
});
module.exports = __toCommonJS(catalogueData_exports);

// data/mockData.ts
var DISCIPLINES = [
  {
    id: "electronics",
    name: "Electronics",
    slug: "electronics",
    iconName: "Cpu",
    disciplineCode: "EE-01",
    shortDescription: "Analog and digital circuit design, microcontrollers, and embedded systems.",
    subcategories: ["Analog Circuits", "Digital Logic", "Microcontrollers", "PCB Design"],
    projectCount: 42,
    componentCount: 380,
    iconVisual: "chip"
  },
  {
    id: "electrical",
    name: "Electrical Engineering",
    slug: "electrical-engineering",
    iconName: "Zap",
    disciplineCode: "EE-02",
    shortDescription: "High-voltage systems, electric machines, power grids, and transformers.",
    subcategories: ["Power Generation", "Motors & Drives", "Transformers", "Grid Protection"],
    projectCount: 28,
    componentCount: 210,
    iconVisual: "lightning"
  },
  {
    id: "mechanical",
    name: "Mechanical Engineering",
    slug: "mechanical-engineering",
    iconName: "Cog",
    disciplineCode: "ME-01",
    shortDescription: "Kinematics, thermal systems, gearboxes, linkage mechanisms, and hydraulics.",
    subcategories: ["Linkages", "Thermal Analysis", "CAD & Fabrication", "Hydraulics"],
    projectCount: 35,
    componentCount: 290,
    iconVisual: "gears"
  },
  {
    id: "computer-science",
    name: "Computer Science",
    slug: "computer-science",
    iconName: "Binary",
    disciplineCode: "CS-01",
    shortDescription: "Firmware, real-time operating systems (RTOS), and edge computing algorithms.",
    subcategories: ["Embedded C/C++", "RTOS", "Edge Compute", "Device Drivers"],
    projectCount: 54,
    componentCount: 160,
    iconVisual: "code"
  },
  {
    id: "robotics",
    name: "Robotics and Automation",
    slug: "robotics-automation",
    iconName: "Bot",
    disciplineCode: "RO-01",
    shortDescription: "Autonomous rovers, robotic arms, inverse kinematics, PID control, and actuators.",
    subcategories: ["Manipulators", "Differential Drive", "PID Loops", "Computer Vision"],
    projectCount: 47,
    componentCount: 340,
    iconVisual: "robot-arm"
  },
  {
    id: "civil",
    name: "Civil Engineering",
    slug: "civil-engineering",
    iconName: "Building2",
    disciplineCode: "CE-01",
    shortDescription: "Structural load monitoring, smart concrete strain telemetry, and geotechnical sensors.",
    subcategories: ["Structural Health", "Strain Sensors", "Geotech Telemetry", "Survey Tech"],
    projectCount: 19,
    componentCount: 120,
    iconVisual: "bridge"
  },
  {
    id: "iot",
    name: "IoT and Communication",
    slug: "iot-communication",
    iconName: "Radio",
    disciplineCode: "CO-01",
    shortDescription: "LoRaWAN, Zigbee, BLE mesh, satellite telemetry, and industrial gateway protocols.",
    subcategories: ["LoRa & LPWAN", "MQTT Gateways", "RF Antennas", "Wireless Mesh"],
    projectCount: 38,
    componentCount: 240,
    iconVisual: "antenna"
  },
  {
    id: "renewable-energy",
    name: "Renewable Energy",
    slug: "renewable-energy",
    iconName: "SunMedium",
    disciplineCode: "RE-01",
    shortDescription: "Photovoltaic MPPT controllers, micro-wind turbines, and battery energy storage.",
    subcategories: ["Solar PV", "Wind Turbines", "BMS Battery Storage", "Energy Harvesting"],
    projectCount: 24,
    componentCount: 190,
    iconVisual: "solar-panel"
  },
  {
    id: "instrumentation",
    name: "Instrumentation and Control",
    slug: "instrumentation-control",
    iconName: "Gauge",
    disciplineCode: "IC-01",
    shortDescription: "Precision measurement, 4-20mA current loops, SCADA nodes, and closed-loop transducers.",
    subcategories: ["Transducers", "PLC & SCADA", "Signal Conditioning", "Calibration"],
    projectCount: 22,
    componentCount: 185,
    iconVisual: "multimeter"
  },
  {
    id: "materials",
    name: "Materials Engineering",
    slug: "materials-engineering",
    iconName: "Layers",
    disciplineCode: "MS-01",
    shortDescription: "Smart polymers, carbon composites, metallurgy stress testing, and conductive materials.",
    subcategories: ["Polymer Testing", "Conductive Filaments", "Composite Layup", "Thermal Interfaces"],
    projectCount: 16,
    componentCount: 95,
    iconVisual: "beam"
  }
];
var SIMULATION_MODULES = [
  {
    id: "circuit-sim",
    title: "SPICE & Transient Waveform Simulator",
    description: "Real-time schematic capture with interactive SPICE nodal current calculations, oscilloscope probes, and logic analyzer traces.",
    status: "Under Development",
    features: ["Component SPICE models", "Oscilloscope voltage probes", "Interactive potentiometers", "Clock domain tracing"],
    iconName: "Zap",
    wireframeUrl: "/assets/simulation/cad_wireframe.jpg"
  },
  {
    id: "3d-mechanical",
    title: "3D CAD & Kinematic Motion Rig",
    description: "Browser-based WebGL/WebGPU parametric model viewer with kinematic chain motion solvers and interference analysis.",
    status: "Planned",
    features: ["STEP / STL mesh inspection", "Gear mesh & linkage solver", "Exploded assembly view", "Joint rotational constraints"],
    iconName: "Box",
    wireframeUrl: "/assets/simulation/cad_wireframe.jpg"
  },
  {
    id: "robotics-physics",
    title: "Robotics Physics Sandbox (URDF)",
    description: "Rigid-body physics engine simulating differential rover wheel slip, friction coefficients, and LiDAR raycasts.",
    status: "Research Preview",
    features: ["URDF robot definition parser", "Virtual LiDAR obstacle sensing", "In-browser PID controller", "ROS2 bridge protocol"],
    iconName: "Bot",
    wireframeUrl: "/assets/simulation/cad_wireframe.jpg"
  },
  {
    id: "thermal-power",
    title: "Thermal & Power Dissipation Analyzer",
    description: "Silicon junction temperature estimation, PCB copper pour heat distribution, and Li-ion battery discharge profiles.",
    status: "Planned",
    features: ["PCB heat dissipation maps", "Battery runtime estimator", "Switching regulator loss calculator", "Safe Operating Area flags"],
    iconName: "Flame",
    wireframeUrl: "/assets/simulation/cad_wireframe.jpg"
  }
];

// data/catalogueData.ts
var COMPONENT_CATEGORIES = [
  {
    id: "microcontrollers",
    name: "Microcontrollers & Dev Boards",
    slug: "microcontrollers",
    description: "Programmable silicon cores: ATmega, ESP32 Wi-Fi/BLE, Raspberry Pi, and ARM Cortex-M.",
    exampleItems: ["Arduino Uno R3", "ESP32 DevKit", "Raspberry Pi 4", "Raspberry Pi Pico", "STM32 Blue Pill"],
    count: 5,
    iconName: "Cpu"
  },
  {
    id: "sensors",
    name: "Sensors & Transducers",
    slug: "sensors",
    description: "Precision environmental, optical, inertial IMU, acoustic, ultrasonic, and capacitive detectors.",
    exampleItems: ["HC-SR04 Ultrasonic", "BME280 Environmental", "MPU-6050 IMU", "DHT22 Temp/Humidity", "PIR HC-SR501", "Capacitive Soil Moisture", "LDR Sensor"],
    count: 7,
    iconName: "Activity"
  },
  {
    id: "motors",
    name: "Motors, Servos & Actuators",
    slug: "motors",
    description: "Electromechanical actuation: NEMA steppers, micro positional servos, gearmotors, and small unipolar steppers.",
    exampleItems: ["SG90 Micro Servo", "28BYJ-48 Stepper", "NEMA 17 Stepper", "Micro DC TT Motor"],
    count: 4,
    iconName: "RotateCw"
  },
  {
    id: "motor-drivers",
    name: "Motor Drivers & Controllers",
    slug: "motor-drivers",
    description: "Power stage motor controllers: H-bridge drivers, microstepping chopper boards, and Darlington arrays.",
    exampleItems: ["L298N Dual H-Bridge", "A4988 Stepper Driver", "ULN2003 Driver"],
    count: 3,
    iconName: "Cpu"
  },
  {
    id: "displays",
    name: "Displays & Visual Indicators",
    slug: "displays",
    description: "Alphanumeric and graphical display modules: I2C OLEDs, HD44780 LCDs, and cascading dot matrices.",
    exampleItems: ['0.96" SSD1306 OLED', "16x2 I2C LCD", "MAX7219 8x8 LED Matrix"],
    count: 3,
    iconName: "Tv"
  },
  {
    id: "communication",
    name: "Wireless & Communication",
    slug: "communication",
    description: "RF transceivers, Bluetooth serial bridges, and ISM band telemetry modules.",
    exampleItems: ["NRF24L01+ 2.4GHz RF", "HC-05 Bluetooth Serial"],
    count: 2,
    iconName: "Radio"
  },
  {
    id: "power",
    name: "Power & Switching",
    slug: "power-components",
    description: "Galvanically isolated relays, switching buck step-down regulators, and protected Li-ion chargers.",
    exampleItems: ["5V Relay Module", "LM2596 Buck Converter", "TP4056 Charger"],
    count: 3,
    iconName: "BatteryCharging"
  },
  {
    id: "passives",
    name: "Prototyping & Passives",
    slug: "passive-components",
    description: "Solderless prototyping breadboards, precision 1% metal film resistors, capacitors, and jumper ribbons.",
    exampleItems: ["400-Point Breadboard", "Metal Film Resistors", "Radial Electrolytic Caps", "Dupont Jumper Wires"],
    count: 4,
    iconName: "Sliders"
  }
];
var ALL_COMPONENTS = [
  // ─── 1. MICROCONTROLLERS ───
  {
    id: "arduino-uno",
    name: "Arduino Uno R3",
    slug: "arduino-uno-r3",
    manufacturer: "Arduino AG / Microchip",
    modelNumber: "A000066 (ATmega328P)",
    categoryId: "microcontrollers",
    categoryName: "Microcontrollers & Dev Boards",
    subcategory: "8-bit AVR Development Board",
    shortDescription: "Industry-standard ATmega328P development board with 14 digital I/O pins, 6 analog inputs, and 16 MHz crystal oscillator.",
    description: "The Arduino Uno R3 is the reference open-source hardware prototyping board built around Microchip's 8-bit AVR ATmega328P microcontroller. Featuring 32 KB flash memory, optiboot bootloader, and standard DIP-28 socketing, it provides predictable 5V TTL logic ideal for educational robotics, relay actuation, and breadboard interfacing.",
    imageUrl: "/assets/components/arduino_uno.jpg",
    imageAlt: "Official Arduino Uno R3 development board with ATmega328P DIP chip",
    attribution: "Wikimedia Commons / CC BY-SA 3.0",
    license: "CC-BY-SA 3.0",
    packageType: "DIP-28 / Standard Shield Layout",
    operatingVoltage: "5V DC (7-12V Recommended VIN)",
    currentRating: "20mA per I/O pin (40mA absolute max), 500mA USB fuse",
    powerConsumption: "~45mA idle @ 5V (225 mW)",
    datasheetUrl: "https://docs.arduino.cc/resources/datasheets/A000066-datasheet.pdf",
    specs: {
      "Microcontroller": "Microchip ATmega328P",
      "Architecture": "8-bit AVR RISC",
      "Clock Speed": "16 MHz",
      "Flash Memory": "32 KB (0.5 KB bootloader)",
      "SRAM": "2 KB",
      "EEPROM": "1 KB",
      "Digital I/O Pins": "14 (6 support 8-bit PWM)",
      "Analog Input Pins": "6 (10-bit ADC channels)",
      "Serial Interfaces": "1x UART, 1x SPI, 1x I2C (TWI)",
      "USB Interface": "ATmega16U2 USB-to-Serial converter"
    },
    inStock: true,
    verified: true,
    pinout: ["5V", "3.3V", "GND", "VIN", "RESET", "AREF", "A0-A5 (Analog)", "D0-D13 (Digital/PWM)"],
    pinDefinitions: [
      { pin: "VIN", name: "Voltage Input", type: "power", description: "Unregulated 7-12V DC input to onboard 5V regulator" },
      { pin: "5V", name: "5V Regulated", type: "power", description: "Regulated 5V output from board regulator or USB power" },
      { pin: "3.3V", name: "3.3V Regulated", type: "power", description: "3.3V supply generated by onboard LP2985 regulator (max 50mA)" },
      { pin: "GND", name: "Ground", type: "ground", description: "System reference common ground" },
      { pin: "D0 (RX)", name: "Digital Pin 0", type: "communication", description: "UART receive pin (connected to ATmega16U2)" },
      { pin: "D1 (TX)", name: "Digital Pin 1", type: "communication", description: "UART transmit pin (connected to ATmega16U2)" },
      { pin: "D2-D3", name: "Digital Pins 2-3", type: "digital", description: "External hardware interrupt pins (INT0, INT1)" },
      { pin: "D3,5,6,9,10,11", name: "PWM Outputs", type: "pwm", description: "8-bit analogWrite() hardware PWM channels" },
      { pin: "D10-D13", name: "SPI Bus", type: "communication", description: "SS (D10), MOSI (D11), MISO (D12), SCK (D13)" },
      { pin: "A4, A5", name: "I2C Bus", type: "communication", description: "SDA (A4) and SCL (A5) for two-wire serial sensor integration" }
    ],
    compatibleComponentIds: ["hc-sr04", "sg90", "l298n-driver", "relay-module", "breadboard", "resistor", "lcd-1602", "dht22"],
    alternativeComponentIds: ["esp32", "raspberry-pi-pico", "stm32-blue-pill"],
    relatedProjectIds: ["water-level-controller", "line-follower", "digital-sound-meter"]
  },
  {
    id: "esp32",
    name: "ESP32 DevKit WROOM-32",
    slug: "esp32-devkit-wroom",
    manufacturer: "Espressif Systems",
    modelNumber: "ESP32-WROOM-32D",
    categoryId: "microcontrollers",
    categoryName: "Microcontrollers & Dev Boards",
    subcategory: "32-bit Wi-Fi & BLE SoC Board",
    shortDescription: "Dual-core Xtensa 32-bit LX6 MCU with integrated 802.11 b/g/n Wi-Fi, Bluetooth 4.2 BR/EDR and BLE.",
    description: "The ESP32 DevKit is a high-performance, low-power IoT computing platform integrating 2.4 GHz Wi-Fi and Bluetooth LE. Powered by dual Xtensa 32-bit LX6 microprocessors running up to 240 MHz, it features 520 KB SRAM, 4 MB SPI flash, capacitive touch sensors, hardware cryptographic accelerators, and rich peripheral routing for edge computing.",
    imageUrl: "/assets/components/esp32.jpg",
    imageAlt: "ESP32-WROOM-32 development board with USB-UART interface",
    attribution: "Wikimedia Commons / CC BY-SA 4.0",
    license: "CC-BY-SA 4.0",
    packageType: "38-pin DIP Dev Board (2.54mm pitch)",
    operatingVoltage: "3.3V DC (5V input via onboard USB micro/type-C)",
    currentRating: "12mA per GPIO (40mA absolute max), 500mA RF TX burst",
    powerConsumption: "~80mA active with Wi-Fi, 5\xB5A in Deep Sleep",
    datasheetUrl: "https://www.espressif.com/sites/default/files/documentation/esp32-wroom-32d_esp32-wroom-32u_datasheet_en.pdf",
    specs: {
      "Processor": "Tensilica Xtensa Dual-Core 32-bit LX6",
      "Clock Speed": "Up to 240 MHz (600 DMIPS)",
      "Wireless Connectivity": "Wi-Fi 802.11 b/g/n (up to 150 Mbps) + BLE v4.2",
      "SRAM": "520 KB internal SRAM",
      "Flash ROM": "4 MB external SPI Flash",
      "ADCs": "18 channels of 12-bit SAR ADC",
      "DACs": "2x 8-bit DAC channels",
      "Hardware Interfaces": "3x UART, 3x SPI, 2x I2C, 2x I2S, 16x PWM, 10x Touch"
    },
    inStock: true,
    verified: true,
    pinout: ["3V3", "GND", "EN", "VP (GPIO36)", "VN (GPIO39)", "GPIO34-35", "GPIO32-33", "GPIO25-27", "GPIO14-12", "GPIO13", "GPIO15", "GPIO2", "GPIO4", "GPIO16-19", "GPIO21-23", "VIN (5V)"],
    pinDefinitions: [
      { pin: "3V3", name: "3.3V Power Out", type: "power", description: "Regulated 3.3V rail from onboard LDO (up to 600mA)" },
      { pin: "VIN (5V)", name: "5V Power In", type: "power", description: "Direct 5V supply input or USB VBUS" },
      { pin: "GND", name: "Ground", type: "ground", description: "System reference common ground" },
      { pin: "GPIO21 (SDA)", name: "I2C Data", type: "communication", description: "Default hardware I2C data bus" },
      { pin: "GPIO22 (SCL)", name: "I2C Clock", type: "communication", description: "Default hardware I2C clock bus" },
      { pin: "GPIO1 (TX0)", name: "UART0 TX", type: "communication", description: "Serial console transmit to USB-UART IC" },
      { pin: "GPIO3 (RX0)", name: "UART0 RX", type: "communication", description: "Serial console receive from USB-UART IC" }
    ],
    compatibleComponentIds: ["bme280", "oled-096", "relay-module", "mpu6050", "dht22", "soil-moisture"],
    alternativeComponentIds: ["arduino-uno", "raspberry-pi-pico"],
    relatedProjectIds: ["smart-irrigation", "wireless-weather-station", "lora-environmental-node"]
  },
  {
    id: "raspberry-pi-4",
    name: "Raspberry Pi 4 Model B",
    slug: "raspberry-pi-4-model-b",
    manufacturer: "Raspberry Pi Foundation",
    modelNumber: "RPI4-MODBP-4GB",
    categoryId: "microcontrollers",
    categoryName: "Microcontrollers & Dev Boards",
    subcategory: "Quad-Core 64-bit Single Board Computer",
    shortDescription: "High-performance quad-core 64-bit ARM Cortex-A72 single-board computer with dual 4K micro-HDMI and Gigabit Ethernet.",
    description: "The Raspberry Pi 4 Model B is a full Linux single-board computer powered by a Broadcom BCM2711 64-bit quad-core ARM Cortex-A72 processor clocked at 1.5 GHz. Equipped with 4GB LPDDR4 RAM, Gigabit Ethernet with PoE capability, dual-band Wi-Fi, dual 4K micro-HDMI outputs, and 40 GPIO headers, it supports computer vision, edge AI, and industrial gateways.",
    imageUrl: "/assets/components/raspberry_pi_4.jpg",
    imageAlt: "Raspberry Pi 4 Model B single board computer",
    attribution: "Wikimedia Commons / CC BY-SA 4.0",
    license: "CC-BY-SA 4.0",
    packageType: "Single Board Computer (85 \xD7 56 mm)",
    operatingVoltage: "5V DC via USB-C (3.0A minimum recommended)",
    currentRating: "16mA per GPIO (50mA total across all GPIOs)",
    powerConsumption: "3.4W idle, up to 7.6W under full quad-core computational load",
    datasheetUrl: "https://datasheets.raspberrypi.com/rpi4/raspberry-pi-4-datasheet.pdf",
    specs: {
      "Processor": "Broadcom BCM2711, Quad-core Cortex-A72 (ARM v8) 64-bit @ 1.5GHz",
      "Memory": "4GB LPDDR4-3200 SDRAM",
      "Wireless": "2.4 GHz and 5.0 GHz IEEE 802.11ac wireless, Bluetooth 5.0, BLE",
      "Ethernet": "True Gigabit Ethernet (RJ45)",
      "USB Ports": "2x USB 3.0 ports; 2x USB 2.0 ports",
      "Video Output": "2x micro-HDMI ports (up to 4kp60 supported)",
      "GPIO Header": "Standard 40-pin GPIO header (backward-compatible)"
    },
    inStock: true,
    verified: true,
    pinout: ["3.3V", "5V", "GND", "GPIO2 (SDA1)", "GPIO3 (SCL1)", "GPIO4 (GPCLK0)", "GPIO14 (TXD0)", "GPIO15 (RXD0)", "GPIO18 (PCM_CLK/PWM0)", "GPIO23-25", "GPIO8-11 (SPI0)"],
    compatibleComponentIds: ["bme280", "mpu6050", "oled-096", "relay-module"],
    alternativeComponentIds: ["raspberry-pi-pico", "esp32"],
    relatedProjectIds: ["mini-cnc-plotter", "structural-vibration-monitor"]
  },
  {
    id: "raspberry-pi-pico",
    name: "Raspberry Pi Pico (RP2040)",
    slug: "raspberry-pi-pico",
    manufacturer: "Raspberry Pi Ltd",
    modelNumber: "SC0915",
    categoryId: "microcontrollers",
    categoryName: "Microcontrollers & Dev Boards",
    subcategory: "Dual ARM Cortex-M0+ Microcontroller",
    shortDescription: "Dual-core ARM Cortex-M0+ silicon with 264KB on-chip SRAM, 2MB QSPI Flash, and programmable I/O (PIO) state machines.",
    description: "The Raspberry Pi Pico is built on Raspberry Pi's proprietary RP2040 silicon. It features two 32-bit ARM Cortex-M0+ cores running at 133 MHz, 264 KB on-chip SRAM in six banks, 2 MB onboard QSPI Flash, and eight Programmable I/O (PIO) state machines that can emulate custom serial protocols with cycle-accurate timing.",
    imageUrl: "/assets/components/raspberry_pi_pico.jpg",
    imageAlt: "Raspberry Pi Pico RP2040 microcontroller development board",
    attribution: "Wikimedia Commons / CC BY-SA 4.0",
    license: "CC-BY-SA 4.0",
    packageType: "40-pin 21x51mm DIP / Castellated module",
    operatingVoltage: "1.8V to 5.5V DC (Onboard SMPS generates 3.3V)",
    currentRating: "Up to 12mA per GPIO, 100mA total rail",
    powerConsumption: "~18mA active (60mW), 1.3mA dormant sleep",
    datasheetUrl: "https://datasheets.raspberrypi.com/pico/pico-datasheet.pdf",
    specs: {
      "Silicon": "RP2040 Dual ARM Cortex-M0+ @ 133MHz",
      "SRAM": "264 KB in six independent banks",
      "Flash Memory": "2 MB QSPI Flash",
      "Programmable I/O": "2x PIO blocks with 4 state machines each (8 total)",
      "ADCs": "3x 12-bit ADC channels + internal temperature sensor",
      "Serial Interfaces": "2x UART, 2x SPI, 2x I2C, 16x PWM channels",
      "USB": "USB 1.1 Host and Device controller"
    },
    inStock: true,
    verified: true,
    pinout: ["VBUS (5V)", "VSYS", "3V3(OUT)", "GND", "GP0-GP22", "GP26-GP28 (ADC0-ADC2)", "RUN", "SWCLK", "SWDIO"],
    compatibleComponentIds: ["oled-096", "mpu6050", "dht22", "breadboard", "resistor"],
    alternativeComponentIds: ["arduino-uno", "stm32-blue-pill"],
    relatedProjectIds: ["macro-keypad-ble", "digital-sound-meter"]
  },
  {
    id: "stm32-blue-pill",
    name: "STM32F103C8T6 Blue Pill",
    slug: "stm32f103c8t6-blue-pill",
    manufacturer: "STMicroelectronics",
    modelNumber: "STM32F103C8T6",
    categoryId: "microcontrollers",
    categoryName: "Microcontrollers & Dev Boards",
    subcategory: "32-bit ARM Cortex-M3 Board",
    shortDescription: "High-speed 72 MHz ARM Cortex-M3 32-bit MCU development board with 64KB Flash, 20KB SRAM, and USB port.",
    description: "The Blue Pill is an economical 32-bit ARM Cortex-M3 development board powered by the STMicroelectronics STM32F103C8T6. Operating at 72 MHz, it delivers substantial computing power over legacy 8-bit MCUs with dual 12-bit ADCs, motor control PWM timers, and hardware CAN bus.",
    imageUrl: "/assets/components/stm32_blue_pill.jpg",
    imageAlt: "STM32F103C8T6 Blue Pill ARM development board",
    attribution: "Wikimedia Commons / CC BY-SA 4.0",
    license: "CC-BY-SA 4.0",
    packageType: "LQFP-48 / 40-pin DIP layout",
    operatingVoltage: "3.3V DC (5V tolerant I/O pins present)",
    currentRating: "25mA max per I/O pin, 150mA total chip current",
    powerConsumption: "~35mA @ 72MHz (115 mW)",
    datasheetUrl: "https://www.st.com/resource/en/datasheet/stm32f103c8.pdf",
    specs: {
      "Core": "ARM Cortex-M3 32-bit RISC @ 72 MHz",
      "Flash Memory": "64 KB",
      "SRAM": "20 KB",
      "ADCs": "2x 12-bit ADC (16 channels total)",
      "Timers": "3x 16-bit general timers + 1x advanced motor control PWM timer",
      "Interfaces": "2x I2C, 3x USART, 2x SPI, 1x USB 2.0 Full Speed, 1x CAN 2.0B"
    },
    inStock: true,
    verified: true,
    pinout: ["3.3V", "GND", "VBAT", "PA0-PA15", "PB0-PB15", "PC13-PC15", "RESET"],
    compatibleComponentIds: ["oled-096", "a4988-driver", "nema17-stepper", "mpu6050"],
    alternativeComponentIds: ["arduino-uno", "raspberry-pi-pico"],
    relatedProjectIds: ["mini-cnc-plotter", "digital-sound-meter"]
  },
  // ─── 2. SENSORS & TRANSDUCERS ───
  {
    id: "hc-sr04",
    name: "HC-SR04 Ultrasonic Distance Sensor",
    slug: "hc-sr04-ultrasonic-sensor",
    manufacturer: "ElecFreaks / generic",
    modelNumber: "HC-SR04-V2",
    categoryId: "sensors",
    categoryName: "Sensors & Transducers",
    subcategory: "Acoustic Distance Transducer",
    shortDescription: "Contactless 40kHz ultrasonic echo transducer module measuring distances from 2cm to 400cm with 3mm precision.",
    description: "The HC-SR04 ultrasonic distance sensor utilizes acoustic echo-location to determine distance. It emits an 8-cycle sonic burst at 40 kHz from its transmitter transducer and calculates distance based on the round-trip travel time received on the echo transducer pin.",
    imageUrl: "/assets/components/hc_sr04.jpg",
    imageAlt: "HC-SR04 ultrasonic distance sensor with transmitter and receiver cylinders",
    attribution: "Wikimedia Commons / CC0 Public Domain",
    license: "CC0",
    packageType: "Breakout PCB (4-pin 2.54mm male header)",
    operatingVoltage: "5V DC (4.5V - 5.5V)",
    currentRating: "Working current: 15mA, quiescent current: <2mA",
    powerConsumption: "~75mW active",
    datasheetUrl: "https://www.sparkfun.com/datasheets/Sensors/Proximity/HC-SR04.pdf",
    specs: {
      "Measuring Range": "2 cm \u2013 400 cm (0.8 in \u2013 13 ft)",
      "Resolution": "0.3 cm (3 mm)",
      "Measuring Angle": "15 degrees cone",
      "Trigger Input Signal": "10 \xB5s TTL high pulse",
      "Echo Output Signal": "TTL pulse proportional to distance (Duration / 58 = cm)",
      "Operating Frequency": "40 kHz piezoelectric burst"
    },
    inStock: true,
    verified: true,
    pinout: ["VCC (5V)", "TRIG (Trigger Input)", "ECHO (Echo Output)", "GND (Ground)"],
    pinDefinitions: [
      { pin: "VCC", name: "5V Power", type: "power", description: "Regulated +5V DC power supply input" },
      { pin: "TRIG", name: "Trigger Pulse", type: "digital", description: "Receive 10\xB5s TTL pulse to initiate 40kHz ultrasonic burst" },
      { pin: "ECHO", name: "Echo Pulse", type: "digital", description: "Outputs high TTL pulse whose duration corresponds to round-trip sound wave travel time" },
      { pin: "GND", name: "Ground", type: "ground", description: "System ground reference" }
    ],
    compatibleComponentIds: ["arduino-uno", "esp32", "raspberry-pi-pico", "breadboard"],
    alternativeComponentIds: ["pir-motion"],
    relatedProjectIds: ["water-level-controller", "line-follower"]
  },
  {
    id: "bme280",
    name: "BME280 Environmental Sensor",
    slug: "bme280-environmental-sensor",
    manufacturer: "Bosch Sensortec",
    modelNumber: "BME280-I2C",
    categoryId: "sensors",
    categoryName: "Sensors & Transducers",
    subcategory: "Barometric, Temp & Humidity Module",
    shortDescription: "Precision digital sensor measuring temperature, relative humidity, and barometric atmospheric pressure via I2C or SPI.",
    description: "The Bosch BME280 is an integrated environmental sensor combining high linearity and accuracy pressure, humidity, and temperature measurement. Housed on an accessible breakout board with an onboard 3.3V LDO regulator and level shifter, it communicates over I2C at up to 3.4 MHz.",
    imageUrl: "/assets/components/bme280_sensor.jpg",
    imageAlt: "BME280 temperature, humidity, and barometric pressure breakout board",
    attribution: "Wikimedia Commons / CC BY-SA 4.0",
    license: "CC-BY-SA 4.0",
    packageType: "LGA-8 Breakout (6-pin 2.54mm header)",
    operatingVoltage: "1.8V \u2013 3.6V DC (Breakout includes 3.3V regulator for 5V)",
    currentRating: "3.6 \xB5A @ 1 Hz humidity & temperature, 0.1 \xB5A in sleep",
    powerConsumption: "~12 \xB5W active measurement",
    datasheetUrl: "https://www.bosch-sensortec.com/media/boschsensortec/downloads/datasheets/bst-bme280-ds002.pdf",
    specs: {
      "Pressure Range": "300 to 1100 hPa (\xB11 hPa absolute accuracy, \xB10.12 hPa relative)",
      "Temperature Range": "-40 to +85 \xB0C (\xB10.5 \xB0C accuracy)",
      "Humidity Range": "0 to 100% RH (\xB13% accuracy, 1s response time)",
      "Altitude Estimation": "Derived barometric altitude calculation with 0.5m precision",
      "Digital Interfaces": "I2C (standard, fast, high-speed mode up to 3.4MHz) and SPI"
    },
    inStock: true,
    verified: true,
    pinout: ["VIN (3.3-5V)", "GND", "SCL (I2C Clock)", "SDA (I2C Data)", "CSB (Chip Select)", "SDO (I2C Address Select)"],
    compatibleComponentIds: ["esp32", "arduino-uno", "raspberry-pi-4", "oled-096"],
    alternativeComponentIds: ["dht22"],
    relatedProjectIds: ["wireless-weather-station", "lora-environmental-node"]
  },
  {
    id: "mpu6050",
    name: "MPU-6050 6-DoF Accelerometer & Gyro",
    slug: "mpu6050-imu",
    manufacturer: "InvenSense / TDK",
    modelNumber: "MPU-6050",
    categoryId: "sensors",
    categoryName: "Sensors & Transducers",
    subcategory: "Inertial Measurement Unit (IMU)",
    shortDescription: "Integrated 3-axis MEMS accelerometer and 3-axis angular velocity gyroscope with onboard Digital Motion Processor (DMP).",
    description: "The MPU-6050 contains a 3-axis MEMS accelerometer, a 3-axis MEMS gyroscope, and an embedded Digital Motion Processor (DMP) capable of computing fast 6-axis MotionFusion algorithms internally. It communicates via I2C with programmable low-pass filtering.",
    imageUrl: "/assets/components/mpu6050_gyro.jpg",
    imageAlt: "MPU-6050 6-axis motion tracking sensor breakout module",
    attribution: "Wikimedia Commons / CC BY-SA 4.0",
    license: "CC-BY-SA 4.0",
    packageType: "QFN-24 Breakout (8-pin header)",
    operatingVoltage: "3.3V \u2013 5.0V DC (onboard LDO regulator)",
    currentRating: "3.9 mA operating current (Gyro + Accel active)",
    powerConsumption: "~13 mW",
    datasheetUrl: "https://invensense.tdk.com/wp-content/uploads/2015/02/MPU-6000-Datasheet1.pdf",
    specs: {
      "Gyroscope Range": "\xB1250, \xB1500, \xB11000, \xB12000 \xB0/sec",
      "Accelerometer Range": "\xB12g, \xB14g, \xB18g, \xB116g",
      "ADC Resolution": "16-bit analog-to-digital converter per axis",
      "Digital Motion Processor": "Hardware DMP offloads sensor fusion calculations",
      "Communication": "I2C Fast Mode (400 kHz)"
    },
    inStock: true,
    verified: true,
    pinout: ["VCC", "GND", "SCL", "SDA", "XDA", "XCL", "AD0 (Address)", "INT (Interrupt)"],
    compatibleComponentIds: ["esp32", "arduino-uno", "raspberry-pi-pico", "stm32-blue-pill"],
    alternativeComponentIds: [],
    relatedProjectIds: ["structural-vibration-monitor", "line-follower"]
  },
  {
    id: "dht22",
    name: "DHT22 (AM2302) Temperature & Humidity Sensor",
    slug: "dht22-temp-humidity",
    manufacturer: "Aosong Electronics",
    modelNumber: "AM2302 / DHT22",
    categoryId: "sensors",
    categoryName: "Sensors & Transducers",
    subcategory: "Digital Hygrometer & Thermometer",
    shortDescription: "Capacitive relative humidity sensor and thermistor with custom single-wire digital signal transmission.",
    description: "The DHT22 is a basic, low-cost digital temperature and humidity sensor. It uses a capacitive humidity sensor and a thermistor to measure surrounding air, outputting calibrated digital data over a single wire serial bus up to 20 meters.",
    imageUrl: "/assets/components/dht22_sensor.jpg",
    imageAlt: "DHT22 AM2302 temperature and humidity sensor module",
    attribution: "Wikimedia Commons / CC BY-SA 3.0",
    license: "CC-BY-SA 3.0",
    packageType: "4-pin Single-Row Plastic Housing",
    operatingVoltage: "3.3V \u2013 5.5V DC",
    currentRating: "1.5mA measuring, 40\xB5A standby",
    powerConsumption: "~7.5 mW active",
    datasheetUrl: "https://www.sparkfun.com/datasheets/Sensors/Temperature/DHT22.pdf",
    specs: {
      "Humidity Range": "0 \u2013 100% RH (\xB12% RH accuracy)",
      "Temperature Range": "-40 \u2013 80 \xB0C (\xB10.5 \xB0C accuracy)",
      "Sampling Rate": "0.5 Hz (One reading every 2 seconds)",
      "Signal Protocol": "Single-bus bidirectional digital protocol"
    },
    inStock: true,
    verified: true,
    pinout: ["VCC", "DATA", "NC (No Connect)", "GND"],
    compatibleComponentIds: ["arduino-uno", "esp32", "raspberry-pi-pico", "resistor"],
    alternativeComponentIds: ["bme280"],
    relatedProjectIds: ["wireless-weather-station", "smart-irrigation"]
  },
  {
    id: "pir-motion",
    name: "PIR Motion Sensor HC-SR501",
    slug: "pir-hc-sr501",
    manufacturer: "Generic / Waveshare",
    modelNumber: "HC-SR501",
    categoryId: "sensors",
    categoryName: "Sensors & Transducers",
    subcategory: "Pyroelectric Infrared Detector",
    shortDescription: "Passive infrared motion sensor module with dual-element pyroelectric sensor and Fresnel lens.",
    description: "The HC-SR501 motion sensor detects human or animal movement by measuring changes in infrared heat radiation. It features onboard potentiometers to adjust detection sensitivity (3 to 7 meters) and delay time (0.3 to 300 seconds).",
    imageUrl: "/assets/components/pir_motion.jpg",
    imageAlt: "HC-SR501 PIR passive infrared motion detector with dome Fresnel lens",
    attribution: "Wikimedia Commons / CC BY-SA 4.0",
    license: "CC-BY-SA 4.0",
    packageType: "PCB with Domed Fresnel Lens",
    operatingVoltage: "4.5V \u2013 20V DC (Onboard 3.3V regulator)",
    currentRating: "Quiescent current < 50\xB5A",
    powerConsumption: "~0.25 mW",
    datasheetUrl: "https://www.mpja.com/download/31227sc.pdf",
    specs: {
      "Detection Range": "3m to 7m (Adjustable via Trimpot)",
      "Detection Angle": "< 120\xB0 cone angle",
      "Output Signal": "High TTL (3.3V) on motion detected, Low (0V) on idle",
      "Delay Time": "0.3 seconds to 5 minutes (Adjustable)",
      "Trigger Mode": "L (Single trigger) / H (Repeatable trigger jumper)"
    },
    inStock: true,
    verified: true,
    pinout: ["VCC (5-20V)", "OUT (3.3V TTL)", "GND"],
    compatibleComponentIds: ["arduino-uno", "esp32", "relay-module"],
    alternativeComponentIds: ["hc-sr04"],
    relatedProjectIds: ["water-level-controller", "smart-irrigation"]
  },
  {
    id: "soil-moisture",
    name: "Capacitive Soil Moisture Sensor v1.2",
    slug: "capacitive-soil-moisture-v12",
    manufacturer: "DFRobot / generic",
    modelNumber: "SEN0193 / v1.2",
    categoryId: "sensors",
    categoryName: "Sensors & Transducers",
    subcategory: "Corrosion-Resistant Moisture Probe",
    shortDescription: "Corrosion-resistant capacitive dielectric sensor providing analog voltage proportional to soil water content.",
    description: "Unlike resistive soil sensors that quickly corrode through electrolysis, the Capacitive Soil Moisture Sensor v1.2 is built on a solder-masked PCB probe that measures soil dielectric permittivity without exposing bare copper to wet soil.",
    imageUrl: "/assets/components/soil_moisture.jpg",
    imageAlt: "Capacitive soil moisture sensor PCB probe with analog output",
    attribution: "Wikimedia Commons / CC BY-SA 4.0",
    license: "CC-BY-SA 4.0",
    packageType: "Insertable FR4 Soil Probe (98 \xD7 23 mm)",
    operatingVoltage: "3.3V \u2013 5.5V DC",
    currentRating: "5mA operating current",
    powerConsumption: "~16.5 mW @ 3.3V",
    datasheetUrl: "https://wiki.dfrobot.com/Capacitive_Soil_Moisture_Sensor_SKU_SEN0193",
    specs: {
      "Output Signal": "Analog voltage (1.2V saturated wet \u2013 3.0V air dry @ 3.3V VCC)",
      "Electrode Protection": "Full solder-mask insulation against galvanic oxidation",
      "Operating Temperature": "10\xB0C to 50\xB0C"
    },
    inStock: true,
    verified: true,
    pinout: ["VCC", "GND", "AOUT (Analog Voltage Output)"],
    compatibleComponentIds: ["esp32", "arduino-uno", "raspberry-pi-pico"],
    alternativeComponentIds: [],
    relatedProjectIds: ["smart-irrigation"]
  },
  {
    id: "ldr-sensor",
    name: "LDR Photoresistor Sensor Module",
    slug: "ldr-light-sensor-module",
    manufacturer: "Generic / Keyes",
    modelNumber: "KY-018 / LM393 LDR",
    categoryId: "sensors",
    categoryName: "Sensors & Transducers",
    subcategory: "Optical Cadmium Sulfide Detector",
    shortDescription: "Light-dependent resistor module with LM393 comparator providing both analog level and adjustable digital threshold.",
    description: "The LDR photoresistor module measures ambient light intensity. It combines a cadmium sulfide (CdS) photoresistor whose resistance drops from 1M\u03A9 in darkness to 5k\u03A9 under bright sunlight with an LM393 comparator.",
    imageUrl: "/assets/components/ldr_sensor.jpg",
    imageAlt: "Light dependent resistor photoresistor breakout module with potentiometer",
    attribution: "Wikimedia Commons / CC BY-SA 4.0",
    license: "CC-BY-SA 4.0",
    packageType: "Breakout PCB with 4-pin header",
    operatingVoltage: "3.3V \u2013 5.0V DC",
    currentRating: "15mA output drive capability",
    powerConsumption: "~50 mW",
    datasheetUrl: "https://www.alldatasheet.com/datasheet-pdf/pdf/176214/STMICROELECTRONICS/LM393.html",
    specs: {
      "Spectral Peak": "540 nm (Visible spectrum sensitivity)",
      "Dark Resistance": "1.0 M\u03A9 minimum",
      "Light Resistance (10 Lux)": "10 k\u03A9 \u2013 20 k\u03A9",
      "Outputs": "AO (Analog voltage divider) + DO (Digital trigger output)"
    },
    inStock: true,
    verified: true,
    pinout: ["VCC", "GND", "DO (Digital Out)", "AO (Analog Out)"],
    compatibleComponentIds: ["arduino-uno", "esp32", "sg90"],
    alternativeComponentIds: [],
    relatedProjectIds: ["solar-tracking"]
  },
  // ─── 3. MOTORS & ACTUATORS ───
  {
    id: "sg90",
    name: "SG90 Micro 9g Servo Motor",
    slug: "sg90-micro-servo",
    manufacturer: "TowerPro",
    modelNumber: "SG90-9G",
    categoryId: "motors",
    categoryName: "Motors, Servos & Actuators",
    subcategory: "Sub-Micro Positional Servo",
    shortDescription: "Compact 9-gram positional servo motor with nylon gearing, 1.8 kg-cm stall torque, and standard 50Hz PWM control.",
    description: "The SG90 is a lightweight, high-output micro servo popular in robotics, RC models, and pan-tilt mechanisms. It responds to standard 50 Hz PWM signals (1ms to 2ms pulse width) to accurately position its output horn anywhere along a 180-degree travel arc.",
    imageUrl: "/assets/components/sg90_servo.jpg",
    imageAlt: "SG90 9g micro servo motor with blue translucent casing and servo horn",
    attribution: "Wikimedia Commons / CC BY-SA 4.0",
    license: "CC-BY-SA 4.0",
    packageType: "Sub-micro Servo Case (22.2 \xD7 11.8 \xD7 31 mm)",
    operatingVoltage: "4.8V \u2013 6.0V DC",
    currentRating: "Idle: 10mA, Running: 100-250mA, Stall: 650mA",
    powerConsumption: "~1.2W peak during stall",
    datasheetUrl: "http://www.towerpro.com.tw/product/sg90-7/",
    specs: {
      "Stall Torque": "1.8 kg\xB7cm (25.0 oz\xB7in) @ 4.8V; 2.2 kg\xB7cm @ 6.0V",
      "Operating Speed": "0.10 sec / 60 degrees @ 4.8V",
      "Rotational Angle": "180\xB0 total mechanical rotation",
      "Dead Band Width": "5 microseconds",
      "Gear Train": "POM nylon gear cluster",
      "Connector Type": "JR / Futaba 3-pin standard (2.54mm)"
    },
    inStock: true,
    verified: true,
    pinout: ["Brown (GND)", "Red (+5V VCC)", "Orange (PWM Control Signal)"],
    pinDefinitions: [
      { pin: "Brown", name: "Ground", type: "ground", description: "Power and signal common ground return" },
      { pin: "Red", name: "Power (+5V)", type: "power", description: "Main motor and H-bridge DC power supply (4.8V to 6V)" },
      { pin: "Orange", name: "PWM Signal", type: "control", description: "50Hz PWM control pulse (1.0ms = 0\xB0, 1.5ms = 90\xB0, 2.0ms = 180\xB0)" }
    ],
    compatibleComponentIds: ["arduino-uno", "esp32", "solar-tracking", "robotic-arm-4dof"],
    alternativeComponentIds: ["stepper-28byj", "dc-motor"],
    relatedProjectIds: ["solar-tracking", "robotic-arm-4dof", "mini-cnc-plotter"]
  },
  {
    id: "stepper-28byj",
    name: "28BYJ-48 Geared Stepper Motor",
    slug: "28byj-48-stepper-motor",
    manufacturer: "Kiatronics / generic",
    modelNumber: "28BYJ-48-5V",
    categoryId: "motors",
    categoryName: "Motors, Servos & Actuators",
    subcategory: "Unipolar 4-Phase Stepper",
    shortDescription: "5V 4-phase unipolar stepper motor with internal 1:64 reduction gearbox for precision low-speed angular positioning.",
    description: "The 28BYJ-48 is a 5-wire unipolar permanent magnet stepper motor with an integrated 1:64 gear reduction train. It provides 2048 steps per full 360-degree output shaft revolution when driven in half-step mode with a ULN2003 Darlington driver.",
    imageUrl: "/assets/components/stepper_28byj.jpg",
    imageAlt: "28BYJ-48 5V geared unipolar stepper motor with brass output shaft",
    attribution: "Wikimedia Commons / CC BY-SA 4.0",
    license: "CC-BY-SA 4.0",
    packageType: "Round 28mm Metal Can with Flange",
    operatingVoltage: "5V DC",
    currentRating: "Coil resistance: 50\u03A9 per phase (~100mA per energized coil)",
    powerConsumption: "~1.0W full load",
    datasheetUrl: "https://components101.com/motors/28byj-48-stepper-motor",
    specs: {
      "Step Angle": "5.625\xB0 / 64 (Stride angle: ~0.088\xB0 per output step in half-step)",
      "Reduction Ratio": "1:64 gear train",
      "Pull-in Torque": "> 34.3 mN\xB7m (120 Hz)",
      "Holding Torque": "> 300 gf\xB7cm",
      "Phases": "4 unipolar phases (Blue, Pink, Yellow, Orange + Red Common)"
    },
    inStock: true,
    verified: true,
    pinout: ["Blue (Phase A)", "Pink (Phase B)", "Yellow (Phase C)", "Orange (Phase D)", "Red (+5V Common VCC)"],
    compatibleComponentIds: ["uln2003-driver", "arduino-uno", "esp32"],
    alternativeComponentIds: ["nema17-stepper", "sg90"],
    relatedProjectIds: ["mini-cnc-plotter", "solar-tracking"]
  },
  {
    id: "nema17-stepper",
    name: "NEMA 17 Bipolar Stepper Motor",
    slug: "nema-17-stepper-motor",
    manufacturer: "Moons' / StepperOnline",
    modelNumber: "17HS4401",
    categoryId: "motors",
    categoryName: "Motors, Servos & Actuators",
    subcategory: "Bipolar Hybrid Stepper",
    shortDescription: "High-torque 1.8-degree bipolar 4-wire stepper motor for 3D printers, CNC routers, and precision robotic gantries.",
    description: "The 17HS4401 is a hybrid bipolar stepper motor in standard NEMA 17 dimensions (42x42mm). Featuring 200 steps per revolution (1.8\xB0 step angle), 40 N\xB7cm holding torque, and compatibility with microstepping chopper drivers (A4988/DRV8825).",
    imageUrl: "/assets/components/nema17_stepper.jpg",
    imageAlt: "NEMA 17 bipolar 42mm stepper motor with D-shaft",
    attribution: "Wikimedia Commons / CC BY-SA 3.0",
    license: "CC-BY-SA 3.0",
    packageType: "NEMA 17 (42.3 \xD7 42.3 \xD7 40 mm)",
    operatingVoltage: "12V \u2013 24V DC (Chopper Current Regulated)",
    currentRating: "Rated 1.5A per phase",
    powerConsumption: "~6.5W per phase operating",
    datasheetUrl: "https://www.omc-stepperonline.com/download/17HS4401.pdf",
    specs: {
      "Step Angle": "1.8\xB0 (200 steps/revolution)",
      "Holding Torque": "40 N\xB7cm (56.6 oz\xB7in)",
      "Phase Resistance": "1.5 \u03A9 \xB1 10%",
      "Phase Inductance": "2.8 mH \xB1 20%",
      "Rotor Inertia": "54 g\xB7cm\xB2",
      "Lead Wires": "4-wire bipolar (Black, Green, Red, Blue)"
    },
    inStock: true,
    verified: true,
    pinout: ["Black (Coil A+)", "Green (Coil A-)", "Red (Coil B+)", "Blue (Coil B-)"],
    compatibleComponentIds: ["a4988-driver", "arduino-uno", "stm32-blue-pill"],
    alternativeComponentIds: ["stepper-28byj"],
    relatedProjectIds: ["mini-cnc-plotter"]
  },
  {
    id: "dc-motor",
    name: "Micro DC TT Gearmotor (1:48)",
    slug: "micro-dc-gearmotor",
    manufacturer: "Generic / Adafruit",
    modelNumber: "TT-Motor-148",
    categoryId: "motors",
    categoryName: "Motors, Servos & Actuators",
    subcategory: "Permanent Magnet Brushed Gearmotor",
    shortDescription: "Dual-shaft direct current permanent magnet motor with 1:48 reduction gearbox for robot wheels and locomotion.",
    description: "The TT DC gearmotor is the standard locomotion actuator for differential drive mobile robots. It features dual output shafts, an internal spur gear reduction of 1:48, and high torque at low RPM when operated between 3V and 6V DC.",
    imageUrl: "/assets/components/dc_motor.jpg",
    imageAlt: "Yellow TT DC motor gearbox with dual output shafts",
    attribution: "Wikimedia Commons / CC BY-SA 3.0",
    license: "CC-BY-SA 3.0",
    packageType: "Plastic Gearbox Assembly with Motor (70 \xD7 22 \xD7 19 mm)",
    operatingVoltage: "3.0V \u2013 6.0V DC",
    currentRating: "No-load: 150mA, stall: 800mA @ 6V",
    powerConsumption: "~4.8W stall @ 6V",
    datasheetUrl: "https://cdn-shop.adafruit.com/product-files/3777/TT_Motor_Data_Sheet.pdf",
    specs: {
      "Gear Ratio": "1:48",
      "Speed (No Load)": "200 RPM @ 6V, 90 RPM @ 3V",
      "Stall Torque": "0.8 kg\xB7cm (11.1 oz\xB7in) @ 6V",
      "Shaft": "Dual flatted 5.4mm output shafts"
    },
    inStock: true,
    verified: true,
    pinout: ["Terminal 1 (+/-)", "Terminal 2 (-/+)"],
    compatibleComponentIds: ["l298n-driver", "arduino-uno", "esp32"],
    alternativeComponentIds: ["sg90"],
    relatedProjectIds: ["line-follower"]
  },
  // ─── 4. MOTOR DRIVERS ───
  {
    id: "l298n-driver",
    name: "L298N Dual H-Bridge Motor Driver",
    slug: "l298n-dual-h-bridge-driver",
    manufacturer: "STMicroelectronics / generic module",
    modelNumber: "L298N-MOD",
    categoryId: "motor-drivers",
    categoryName: "Motor Drivers & Controllers",
    subcategory: "Dual Full-Bridge Power Driver",
    shortDescription: "Dual H-bridge motor driver capable of driving two DC motors or one bipolar stepper motor up to 35V 2A peak per channel.",
    description: "The L298N module is a monolithic integrated circuit in a 15-lead Multiwatt package mounted on a breakout board with an aluminum heatsink. It can control both speed and direction of two DC motors using standard PWM and logic inputs.",
    imageUrl: "/assets/components/l298n_driver.jpg",
    imageAlt: "L298N dual H-bridge motor driver module with heatsink and screw terminals",
    attribution: "Wikimedia Commons / CC BY-SA 4.0",
    license: "CC-BY-SA 4.0",
    packageType: "Breakout PCB with Aluminium Heatsink & Screw Terminals",
    operatingVoltage: "5V \u2013 35V DC Motor Supply (VMS), 5V Logic Supply",
    currentRating: "2A continuous per channel (3A peak surge)",
    powerConsumption: "Internal logic: 36mA, total power up to 25W with heatsink",
    datasheetUrl: "https://www.sparkfun.com/datasheets/Robotics/L298_H_Bridge.pdf",
    specs: {
      "Channels": "2 H-bridges (drive 2 DC motors or 1 bipolar stepper)",
      "Peak Output Current": "2A per channel (3A non-repetitive peak)",
      "Logic Voltage": "5V TTL compatible",
      "Onboard Regulator": "78M05 5V linear regulator (can power MCU when VMS < 12V)",
      "Protection": "Flyback clamping diodes included on board"
    },
    inStock: true,
    verified: true,
    pinout: ["12V Power In", "GND", "5V Out/In", "OUT1 & OUT2 (Motor A)", "OUT3 & OUT4 (Motor B)", "ENA, IN1, IN2", "ENB, IN3, IN4"],
    compatibleComponentIds: ["dc-motor", "arduino-uno", "esp32"],
    alternativeComponentIds: ["a4988-driver", "uln2003-driver"],
    relatedProjectIds: ["line-follower"]
  },
  {
    id: "a4988-driver",
    name: "A4988 Bipolar Stepper Motor Driver",
    slug: "a4988-stepper-driver",
    manufacturer: "Allegro MicroSystems / Pololu",
    modelNumber: "A4988-Carrier",
    categoryId: "motor-drivers",
    categoryName: "Motor Drivers & Controllers",
    subcategory: "Microstepping Chopper Driver",
    shortDescription: "Complete microstepping motor driver with built-in translator, adjustable current limiting, and five step resolutions down to 1/16.",
    description: "The A4988 is a microstepping motor driver IC with translator and overcurrent protection. It operates from 8V to 35V and delivers up to 2A per coil with active heat sinking, supporting full, half, quarter, eighth, and sixteenth step modes.",
    imageUrl: "/assets/components/a4988_driver.jpg",
    imageAlt: "A4988 stepper motor driver breakout carrier module with trimpot",
    attribution: "Wikimedia Commons / CC BY-SA 4.0",
    license: "CC-BY-SA 4.0",
    packageType: "16-pin Carrier Module (15.2 \xD7 20.3 mm)",
    operatingVoltage: "8V \u2013 35V Motor (VMOT), 3.0V \u2013 5.5V Logic (VDD)",
    currentRating: "1A continuous per phase without cooling, 2A with heatsink",
    powerConsumption: "~8W under 2A continuous chopper drive",
    datasheetUrl: "https://www.allegromicro.com/~/media/files/datasheets/a4988-datasheet.ashx",
    specs: {
      "Step Modes": "Full, 1/2, 1/4, 1/8, and 1/16 step resolution",
      "Control Interface": "Simple STEP and DIRECTION two-pin control",
      "Current Limiting": "Adjustable via onboard trimpot (VREF formula: I = VREF / 8*Rcs)",
      "Thermal Protection": "Thermal shutdown and undervoltage lockout"
    },
    inStock: true,
    verified: true,
    pinout: ["VMOT", "GND (Motor)", "2B, 2A, 1A, 1B (Motor Coils)", "VDD (Logic)", "GND (Logic)", "DIR", "STEP", "SLEEP", "RESET", "MS1, MS2, MS3", "ENABLE"],
    compatibleComponentIds: ["nema17-stepper", "arduino-uno", "stm32-blue-pill"],
    alternativeComponentIds: ["l298n-driver", "uln2003-driver"],
    relatedProjectIds: ["mini-cnc-plotter"]
  },
  {
    id: "uln2003-driver",
    name: "ULN2003A Stepper Driver Board",
    slug: "uln2003a-stepper-driver",
    manufacturer: "Texas Instruments / generic",
    modelNumber: "ULN2003A-MOD",
    categoryId: "motor-drivers",
    categoryName: "Motor Drivers & Controllers",
    subcategory: "Darlington Transistor Array",
    shortDescription: "High-voltage high-current 7-channel Darlington transistor array breakout with 4-phase LED indicators.",
    description: "The ULN2003 driver board contains a seven-transistor Darlington array capable of sinking up to 500mA per channel. Fitted with four status LEDs (A, B, C, D) and a JST-XH connector, it pairs with the 28BYJ-48 unipolar stepper motor.",
    imageUrl: "/assets/components/uln2003_driver.jpg",
    imageAlt: "ULN2003 stepper motor driver board with 4-phase status LEDs",
    attribution: "Wikimedia Commons / CC BY-SA 4.0",
    license: "CC-BY-SA 4.0",
    packageType: "Breakout PCB (35 \xD7 32 mm)",
    operatingVoltage: "5V \u2013 12V DC Motor Power",
    currentRating: "500mA collector current per channel",
    powerConsumption: "~1.0W max",
    datasheetUrl: "https://www.ti.com/lit/ds/symlink/uln2003a.pdf",
    specs: {
      "Channels": "7 Darlington pairs (4 utilized for stepper control)",
      "Clamp Diodes": "Integrated inductive transient suppression diodes",
      "Visual Indicator": "4x SMD LEDs illuminate active phase coils"
    },
    inStock: true,
    verified: true,
    pinout: ["IN1-IN4 (MCU Logic Inputs)", "5-12V (+ Power)", "GND (- Power)", "5-pin JST Connector (Motor)"],
    compatibleComponentIds: ["stepper-28byj", "arduino-uno", "esp32"],
    alternativeComponentIds: ["l298n-driver"],
    relatedProjectIds: ["mini-cnc-plotter", "solar-tracking"]
  },
  // ─── 5. DISPLAYS ───
  {
    id: "oled-096",
    name: "0.96 inch I2C SSD1306 OLED Display",
    slug: "ssd1306-oled-096",
    manufacturer: "Solomon Systech / generic",
    modelNumber: "SSD1306-12864-I2C",
    categoryId: "displays",
    categoryName: "Displays & Visual Indicators",
    subcategory: "Monochrome Organic LED Screen",
    shortDescription: "128\xD764 pixel self-illuminating monochrome organic LED display module communicating over 2-wire I2C serial bus.",
    description: "The 0.96-inch OLED screen features 128x64 individually controlled white or blue emissive pixels driven by an SSD1306 controller. Because each organic LED pixel generates its own light, no backlight is required, yielding high contrast and wide viewing angles.",
    imageUrl: "/assets/components/oled_096.jpg",
    imageAlt: "0.96 inch monochrome OLED display module 128x64 with 4-pin I2C header",
    attribution: "Wikimedia Commons / CC BY-SA 4.0",
    license: "CC-BY-SA 4.0",
    packageType: "4-pin Breakout PCB (27 \xD7 27 mm)",
    operatingVoltage: "3.3V \u2013 5.0V DC (Onboard charge pump and regulator)",
    currentRating: "Typical 20mA with 50% pixels on, 40mA max full white",
    powerConsumption: "~0.08W typical (80mW)",
    datasheetUrl: "https://cdn-shop.adafruit.com/datasheets/SSD1306.pdf",
    specs: {
      "Resolution": "128 \xD7 64 pixels",
      "Screen Diagonal": "0.96 inch (24.4 mm)",
      "Viewing Angle": "> 160 degrees",
      "Communication Interface": "I2C (Address: 0x3C or 0x3D)",
      "Refresh Rate": "Up to 60 fps @ 400kHz I2C clock"
    },
    inStock: true,
    verified: true,
    pinout: ["GND", "VCC (3.3-5V)", "SCL (Clock)", "SDA (Data)"],
    pinDefinitions: [
      { pin: "GND", name: "Ground", type: "ground", description: "Power and I2C signal return" },
      { pin: "VCC", name: "Power", type: "power", description: "3.3V to 5V DC power supply" },
      { pin: "SCL", name: "I2C Clock", type: "communication", description: "Two-wire serial clock line" },
      { pin: "SDA", name: "I2C Data", type: "communication", description: "Two-wire serial bidirectional data line" }
    ],
    compatibleComponentIds: ["esp32", "arduino-uno", "raspberry-pi-pico", "stm32-blue-pill"],
    alternativeComponentIds: ["lcd-1602"],
    relatedProjectIds: ["wireless-weather-station", "digital-sound-meter", "macro-keypad-ble"]
  },
  {
    id: "lcd-1602",
    name: "16x2 Character LCD with I2C Backpack",
    slug: "lcd-1602-i2c",
    manufacturer: "Hitachi / generic",
    modelNumber: "HD44780 + PCF8574T",
    categoryId: "displays",
    categoryName: "Displays & Visual Indicators",
    subcategory: "Alphanumeric Dot-Matrix Display",
    shortDescription: "Classic 16-column by 2-row alphanumeric LCD display with soldered PCF8574 I2C expander backpack.",
    description: "The 1602 LCD displays two rows of 16 ASCII characters in a 5x8 dot matrix font. Fitted with a PCF8574 I2C backpack, it reduces the required microcontroller pins from 16 parallel lines down to two I2C lines (SDA and SCL).",
    imageUrl: "/assets/components/lcd_1602.jpg",
    imageAlt: "1602 character LCD module with green backlight and black text",
    attribution: "Wikimedia Commons / CC BY-SA 3.0",
    license: "CC-BY-SA 3.0",
    packageType: "16-pin LCD with Piggyback I2C PCB (80 \xD7 36 mm)",
    operatingVoltage: "5.0V DC",
    currentRating: "LCD: 1.5mA, LED Backlight: ~20mA",
    powerConsumption: "~110 mW with backlight active",
    datasheetUrl: "https://www.sparkfun.com/datasheets/LCD/HD44780.pdf",
    specs: {
      "Display Format": "16 Characters \xD7 2 Lines",
      "Character Matrix": "5 \xD7 8 dot font per character box",
      "Backlight": "Yellow-Green or Blue LED with brightness jumper",
      "I2C Expander IC": "NXP PCF8574T (Default address 0x27 or 0x3F)",
      "Contrast": "Adjustable via rear multiturn trimpot"
    },
    inStock: true,
    verified: true,
    pinout: ["GND", "VCC (5V)", "SDA", "SCL"],
    compatibleComponentIds: ["arduino-uno", "esp32", "breadboard"],
    alternativeComponentIds: ["oled-096"],
    relatedProjectIds: ["water-level-controller", "smart-irrigation"]
  },
  {
    id: "max7219-matrix",
    name: "MAX7219 8x8 LED Dot Matrix Module",
    slug: "max7219-8x8-led-matrix",
    manufacturer: "Maxim Integrated / generic",
    modelNumber: "MAX7219CNG-88",
    categoryId: "displays",
    categoryName: "Displays & Visual Indicators",
    subcategory: "Cascadable LED Matrix Driver",
    shortDescription: "Compact 8x8 red LED dot matrix display driven by a MAX7219 serial input/output common-cathode driver IC.",
    description: "The MAX7219 dot matrix module contains a 64-LED red dot matrix display interfaced to a MAX7219 serially controlled common-cathode display driver. It connects to microcontrollers via 3-wire SPI and supports daisy-chaining into multi-panel displays.",
    imageUrl: "/assets/components/max7219_matrix.jpg",
    imageAlt: "MAX7219 8x8 red LED dot matrix module with 5-pin headers",
    attribution: "Wikimedia Commons / CC BY-SA 4.0",
    license: "CC-BY-SA 4.0",
    packageType: "Breakout PCB with 32x32mm Matrix Unit",
    operatingVoltage: "5V DC (4.0V \u2013 5.5V)",
    currentRating: "Up to 320mA (with all 64 LEDs illuminated at maximum brightness)",
    powerConsumption: "~1.6W maximum",
    datasheetUrl: "https://www.analog.com/media/en/technical-documentation/data-sheets/MAX7219-MAX7221.pdf",
    specs: {
      "Matrix Format": "8 rows \xD7 8 columns (64 red LEDs)",
      "Control Protocol": "3-wire serial SPI (DIN, CS, CLK up to 10MHz)",
      "Brightness Control": "16-step digital brightness control via internal PWM",
      "Cascadability": "DOUT output passes serial data to subsequent modules"
    },
    inStock: true,
    verified: true,
    pinout: ["VCC", "GND", "DIN (Data In)", "CS (Chip Select / Load)", "CLK (Clock)", "DOUT (Data Out to next module)"],
    compatibleComponentIds: ["arduino-uno", "esp32", "raspberry-pi-pico"],
    alternativeComponentIds: ["oled-096"],
    relatedProjectIds: ["digital-sound-meter"]
  },
  // ─── 6. WIRELESS & COMMUNICATION ───
  {
    id: "nrf24l01",
    name: "NRF24L01+ 2.4GHz Wireless Transceiver",
    slug: "nrf24l01-transceiver",
    manufacturer: "Nordic Semiconductor",
    modelNumber: "NRF24L01P",
    categoryId: "communication",
    categoryName: "Wireless & Communication",
    subcategory: "ISM Band RF Transceiver",
    shortDescription: "Ultra-low-power 2.4GHz ISM band RF transceiver IC with embedded baseband protocol engine (Enhanced ShockBurst).",
    description: "The NRF24L01+ is a single-chip 2.4 GHz radio transceiver designed for low-power wireless applications. Operating in the license-free ISM band between 2.400 and 2.4835 GHz, it transmits data packets at up to 2 Mbps with automatic packet assembly, address recognition, and CRC checksum.",
    imageUrl: "/assets/components/nrf24l01.jpg",
    imageAlt: "NRF24L01+ 2.4GHz wireless transceiver module with PCB antenna",
    attribution: "Wikimedia Commons / CC BY-SA 3.0",
    license: "CC-BY-SA 3.0",
    packageType: "8-pin Dual Row Module (15 \xD7 29 mm)",
    operatingVoltage: "1.9V \u2013 3.6V DC (5V tolerant logic inputs)",
    currentRating: "TX: 11.3mA @ 0dBm output, RX: 13.5mA @ 2Mbps, Standby: 22\xB5A",
    powerConsumption: "~40 mW active transmitting",
    datasheetUrl: "https://www.sparkfun.com/datasheets/Components/SMD/nRF24L01Pluss_Preliminary_Product_Specification_v1_0.pdf",
    specs: {
      "Frequency Band": "2.400 GHz \u2013 2.525 GHz (126 RF channels)",
      "Data Rates": "250 kbps, 1 Mbps, and 2 Mbps on-air data rate",
      "Range": "Up to 100 meters (line-of-sight with PCB antenna)",
      "Protocol Engine": "Hardware Enhanced ShockBurst automatic retransmission",
      "Host Interface": "Standard 4-wire SPI (up to 10 Mbps)"
    },
    inStock: true,
    verified: true,
    pinout: ["GND", "VCC (3.3V ONLY)", "CE (Chip Enable)", "CSN (SPI Chip Select)", "SCK (SPI Clock)", "MOSI", "MISO", "IRQ (Interrupt Output)"],
    compatibleComponentIds: ["arduino-uno", "esp32", "capacitor"],
    alternativeComponentIds: ["hc05-bluetooth"],
    relatedProjectIds: ["wireless-weather-station", "lora-environmental-node"]
  },
  {
    id: "hc05-bluetooth",
    name: "HC-05 Bluetooth Serial Module",
    slug: "hc-05-bluetooth-module",
    manufacturer: "Guangzhou HC / generic",
    modelNumber: "HC-05-V3",
    categoryId: "communication",
    categoryName: "Wireless & Communication",
    subcategory: "Bluetooth SPP Bridge",
    shortDescription: "Bluetooth V2.0+EDR serial port profile (SPP) transparent bridge with master and slave mode AT command switching.",
    description: "The HC-05 is a Bluetooth 2.0+EDR serial bridge module designed for transparent wireless serial connection setup. Fitted with a baseboard with onboard 3.3V LDO, it communicates with microcontrollers using standard 9600-115200 baud UART serial lines.",
    imageUrl: "/assets/components/hc05_bluetooth.jpg",
    imageAlt: "HC-05 Bluetooth SPP transceiver module on breakout board with EN button",
    attribution: "Wikimedia Commons / CC BY-SA 3.0",
    license: "CC-BY-SA 3.0",
    packageType: "6-pin Breakout Board (38 \xD7 16 mm)",
    operatingVoltage: "3.6V \u2013 6.0V DC Power Input (3.3V UART logic level)",
    currentRating: "Pairing: 30-40mA, Connected: 8mA",
    powerConsumption: "~150 mW",
    datasheetUrl: "https://components101.com/wireless/hc-05-bluetooth-module",
    specs: {
      "Bluetooth Protocol": "Bluetooth V2.0+EDR (Enhanced Data Rate)",
      "Frequency": "2.4 GHz ISM band",
      "Profiles": "Bluetooth Serial Port Profile (SPP)",
      "Modes": "Master and Slave mode configurable via AT commands",
      "Range": "~10 meters (Class 2 radio)"
    },
    inStock: true,
    verified: true,
    pinout: ["STATE (Connection Status)", "RXD (UART Receive - 3.3V)", "TXD (UART Transmit)", "GND", "VCC (5V)", "EN / KEY (AT Mode)"],
    compatibleComponentIds: ["arduino-uno", "esp32", "resistor"],
    alternativeComponentIds: ["nrf24l01"],
    relatedProjectIds: ["macro-keypad-ble"]
  },
  // ─── 7. POWER & SWITCHING ───
  {
    id: "relay-module",
    name: "5V Optocoupled Single Relay Module",
    slug: "5v-optocoupled-relay-module",
    manufacturer: "Songle / generic module",
    modelNumber: "SRD-05VDC-SL-C",
    categoryId: "power",
    categoryName: "Power & Switching",
    subcategory: "Electromechanical Relay Switch",
    shortDescription: "Galvanically isolated 5V relay switch capable of switching AC mains loads up to 250V 10A safely from microcontroller logic.",
    description: "This 1-channel relay module provides electrical galvanic isolation between low-voltage microcontroller logic and high-voltage AC mains appliances (pumps, lights, solenoid valves). It uses an onboard PC817 optocoupler, indicator LEDs, and a freewheeling diode.",
    imageUrl: "/assets/components/relay_module.jpg",
    imageAlt: "5V optocoupled single-channel relay breakout module with screw terminals",
    attribution: "Wikimedia Commons / CC BY-SA 4.0",
    license: "CC-BY-SA 4.0",
    packageType: "Breakout PCB with Screw Terminals (50 \xD7 26 mm)",
    operatingVoltage: "5V DC Control Coil",
    currentRating: "Coil current: ~70mA when energized; Contact Rating: 10A @ 250VAC, 10A @ 30VDC",
    powerConsumption: "~360 mW energized",
    datasheetUrl: "https://www.circuitbasics.com/wp-content/uploads/2015/11/SRD-05VDC-SL-C-Datasheet.pdf",
    specs: {
      "Max AC Switching Voltage": "250V AC @ 10A",
      "Max DC Switching Voltage": "30V DC @ 10A",
      "Isolation Type": "PC817 Optocoupler galvanic barrier",
      "Trigger Configuration": "Active Low / High selectable jumper",
      "Switching Time": "10 ms pull-in, 5 ms release"
    },
    inStock: true,
    verified: true,
    pinout: ["VCC", "GND", "IN (Trigger)", "NO (Normally Open)", "COM (Common Contact)", "NC (Normally Closed)"],
    pinDefinitions: [
      { pin: "VCC", name: "5V Power", type: "power", description: "5V DC supply for relay coil and optocoupler" },
      { pin: "GND", name: "Ground", type: "ground", description: "Ground reference" },
      { pin: "IN", name: "Control Trigger", type: "control", description: "Microcontroller logic signal to energize relay coil" },
      { pin: "COM", name: "Common Terminal", type: "power", description: "Center high-voltage contact connected to live AC line" },
      { pin: "NO", name: "Normally Open", type: "power", description: "Contact that closes when relay is energized (switches load on)" },
      { pin: "NC", name: "Normally Closed", type: "power", description: "Contact that opens when relay is energized (switches load off)" }
    ],
    compatibleComponentIds: ["arduino-uno", "esp32", "water-level-controller", "smart-irrigation"],
    alternativeComponentIds: [],
    relatedProjectIds: ["smart-irrigation", "water-level-controller"]
  },
  {
    id: "lm2596-buck",
    name: "LM2596 DC-DC Step-Down Buck Converter",
    slug: "lm2596-buck-converter",
    manufacturer: "Texas Instruments / generic",
    modelNumber: "LM2596S-ADJ",
    categoryId: "power",
    categoryName: "Power & Switching",
    subcategory: "Switching DC Regulator Module",
    shortDescription: "High-efficiency 150kHz step-down switching regulator stepping 4V-40V input down to 1.25V-35V output up to 3A.",
    description: "The LM2596 module is a monolithic step-down switching regulator (buck converter) that efficiently steps down higher DC voltages (such as 12V or 24V from batteries) to 5V or 3.3V for microcontrollers and sensors with up to 92% efficiency.",
    imageUrl: "/assets/components/lm2596_buck.jpg",
    imageAlt: "LM2596 DC-DC buck converter module with multiturn potentiometer",
    attribution: "Wikimedia Commons / CC BY-SA 3.0",
    license: "CC-BY-SA 3.0",
    packageType: "PCB with Solder Pads (43 \xD7 21 mm)",
    operatingVoltage: "Input: 4.0V \u2013 40V DC; Output: 1.25V \u2013 35V DC (Adjustable)",
    currentRating: "Rated 2A continuous, 3A peak with adequate thermal heatsinking",
    powerConsumption: "Efficiency up to 92% (minimal heat waste compared to 7805)",
    datasheetUrl: "https://www.ti.com/lit/ds/symlink/lm2596.pdf",
    specs: {
      "Switching Frequency": "150 kHz fixed frequency oscillator",
      "Output Ripple": "< 30 mV peak-to-peak",
      "Voltage Regulation": "Multiturn precision trim potentiometer",
      "Built-in Protection": "Thermal shutdown and current limit protection"
    },
    inStock: true,
    verified: true,
    pinout: ["IN+ (Positive DC Input)", "IN- (Input Ground)", "OUT+ (Regulated DC Output)", "OUT- (Output Ground)"],
    compatibleComponentIds: ["arduino-uno", "esp32", "l298n-driver", "nema17-stepper"],
    alternativeComponentIds: ["tp4056-charger"],
    relatedProjectIds: ["solar-tracking", "mppt-charge-controller"]
  },
  {
    id: "tp4056-charger",
    name: "TP4056 1A Li-Ion Battery Charger with Protection",
    slug: "tp4056-charger-module",
    manufacturer: "NanJing Top Power / generic",
    modelNumber: "TP4056 + DW01A + FS8205A",
    categoryId: "power",
    categoryName: "Power & Switching",
    subcategory: "Linear Li-Ion Charger & Protection",
    shortDescription: "Constant-current/constant-voltage 1A single-cell lithium-ion battery charger with DW01A undervoltage protection.",
    description: "The TP4056 module is a complete constant-current/constant-voltage (CC/CV) linear charger for single-cell 3.7V lithium-ion and 18650 batteries. It features an integrated DW01A protection IC and dual MOSFET switch preventing cell over-discharge (<2.5V) and short circuits.",
    imageUrl: "/assets/components/tp4056_charger.jpg",
    imageAlt: "TP4056 micro-USB 1A 18650 lithium battery charger board with protection",
    attribution: "Wikimedia Commons / CC BY-SA 3.0",
    license: "CC-BY-SA 3.0",
    packageType: "SMD Breakout PCB with Type-C / Micro-USB (26 \xD7 17 mm)",
    operatingVoltage: "Input: 4.5V \u2013 5.5V DC; Full Charge Float Voltage: 4.2V \xB1 1%",
    currentRating: "Programmable charge current up to 1000 mA (1A default via 1.2k\u03A9 Rprog)",
    powerConsumption: "~4.2W charging at 1A",
    datasheetUrl: "https://dlnmh9ip6v2uc.cloudfront.net/datasheets/Prototyping/TP4056.pdf",
    specs: {
      "Charge Regulation": "Constant-Current (CC) followed by Constant-Voltage (CV)",
      "Cutoff Current": "C/10 (100 mA automatically terminates charge)",
      "Battery Protection": "DW01A over-discharge cutoff at 2.5V, overcurrent at 3A",
      "Status LEDs": "Red LED = Charging in progress; Blue/Green LED = Full charge complete"
    },
    inStock: true,
    verified: true,
    pinout: ["USB Port (5V In)", "IN+ / IN-", "BAT+ / BAT- (Cell Connection)", "OUT+ / OUT- (Protected System Load)"],
    compatibleComponentIds: ["esp32", "raspberry-pi-pico", "lm2596-buck"],
    alternativeComponentIds: [],
    relatedProjectIds: ["wireless-weather-station", "lora-environmental-node"]
  },
  // ─── 8. PROTOTYPING & PASSIVES ───
  {
    id: "breadboard",
    name: "Solderless Half-Size Breadboard",
    slug: "solderless-half-breadboard",
    manufacturer: "Generic / BusBoard Prototype",
    modelNumber: "BB-400T",
    categoryId: "passives",
    categoryName: "Prototyping & Passives",
    subcategory: "Prototyping Construction Board",
    shortDescription: "400 tie-point solderless electronic prototyping board with nickel-plated spring clips and standard 0.1-inch (2.54mm) pitch.",
    description: "The 400-tie point solderless half-size breadboard provides temporary circuit construction without soldering. It features 300 terminal tie-points divided into two 30-column columns of 5 interconnected sockets, separated by a standard 0.3-inch DIP center groove, and dual power distribution bus strips.",
    imageUrl: "/assets/components/solderless_breadboard.jpg",
    imageAlt: "Standard half-size white solderless prototyping breadboard",
    attribution: "Wikimedia Commons / Public Domain",
    license: "Public Domain",
    packageType: "ABS Plastic Enclosure with Nickel-Silver Clips (82 \xD7 55 mm)",
    operatingVoltage: "Up to 36V DC / 1.5A continuous per tie point",
    specs: {
      "Tie Points": "400 total (300 terminal sockets + 100 power rail distribution points)",
      "Contact Material": "Phosphor bronze / nickel-plated spring clips",
      "Pitch Spacing": "Standard 2.54 mm (0.1 inch) matrix",
      "DIP Center Groove": "0.3 inch spacing accepts DIP ICs across center divider",
      "Adhesive Backing": "Peel-off double-sided self-adhesive foam pad"
    },
    inStock: true,
    verified: true,
    compatibleComponentIds: ["arduino-uno", "esp32", "resistor", "capacitor", "jumper-wires"],
    alternativeComponentIds: [],
    relatedProjectIds: ["smart-irrigation", "water-level-controller", "digital-sound-meter"]
  },
  {
    id: "resistor",
    name: "Metal Film Resistors (1/4W 1%)",
    slug: "metal-film-resistors",
    manufacturer: "Yageo / Vishay",
    modelNumber: "MF0204-Series",
    categoryId: "passives",
    categoryName: "Prototyping & Passives",
    subcategory: "Precision Passive Resistor",
    shortDescription: "High-stability 1% tolerance metal film axial resistors for voltage dividers, LED current limiting, and pull-up lines.",
    description: "Precision metal film resistors feature vacuum-sputtered nickel-chromium resistive elements on high-grade ceramic cores. With 1% tolerance and \xB150 ppm/\xB0C temperature coefficient, they provide low thermal noise and stable resistance for analog dividers and digital pull-ups.",
    imageUrl: "/assets/components/resistor.jpg",
    imageAlt: "Standard through-hole axial lead color-band resistor",
    attribution: "Wikimedia Commons / CC BY-SA 3.0",
    license: "CC-BY-SA 3.0",
    packageType: "Axial Lead Through-Hole (0204 form factor)",
    operatingVoltage: "Max Working Voltage: 250V RMS",
    currentRating: "Calculated via I = \u221A(P / R)",
    powerConsumption: "Rated 0.25 Watt (1/4W) @ 70\xB0C",
    datasheetUrl: "https://www.yageo.com/upload/products/productsearch/datasheet/r_throughhole/yageo_mfr_datasheet.pdf",
    specs: {
      "Resistance Values": "Standard E96 decade values (100\u03A9, 220\u03A9, 1k\u03A9, 4.7k\u03A9, 10k\u03A9)",
      "Tolerance": "\xB11% precision",
      "Temperature Coefficient": "\xB150 ppm/\xB0C",
      "Coating": "Flameproof multi-layer blue lacquer with 5-band color code"
    },
    inStock: true,
    verified: true,
    compatibleComponentIds: ["breadboard", "arduino-uno", "esp32", "dht22"],
    alternativeComponentIds: [],
    relatedProjectIds: ["water-level-controller", "line-follower"]
  },
  {
    id: "capacitor",
    name: "Radial Electrolytic Capacitor (100\xB5F 25V)",
    slug: "radial-electrolytic-capacitor",
    manufacturer: "Nichicon / Panasonic",
    modelNumber: "UVR1E101MDD",
    categoryId: "passives",
    categoryName: "Prototyping & Passives",
    subcategory: "Polarized Aluminum Decoupling Cap",
    shortDescription: "Polarized aluminum electrolytic capacitor for DC power bus filtering, transient ripple decoupling, and timing circuits.",
    description: "High-grade aluminum electrolytic capacitor rated for 100\xB5F at 25V. Placed directly across microcontroller power supply rails and motor driver power inputs, it absorbs inductive switching spikes and filters voltage ripple.",
    imageUrl: "/assets/components/capacitor.jpg",
    imageAlt: "Radial aluminum electrolytic capacitor with negative stripe indicator",
    attribution: "Wikimedia Commons / CC BY-SA 3.0",
    license: "CC-BY-SA 3.0",
    packageType: "Radial Can Through-Hole (6.3mm diameter \xD7 11mm height)",
    operatingVoltage: "Rated 25V DC (Surge: 32V DC)",
    specs: {
      "Capacitance": "100 \xB5F",
      "Tolerance": "\xB120% @ 120Hz, 20\xB0C",
      "Temperature Range": "-40\xB0C to +85\xB0C",
      "Lead Pitch": "2.5 mm lead spacing for standard breadboard insertion",
      "Polarity Indicator": "White vertical stripe with minus signs indicates negative lead"
    },
    inStock: true,
    verified: true,
    compatibleComponentIds: ["breadboard", "lm2596-buck", "arduino-uno"],
    alternativeComponentIds: [],
    relatedProjectIds: ["wireless-weather-station", "mini-cnc-plotter"]
  },
  {
    id: "jumper-wires",
    name: "Dupont Ribbon Jumper Wires (40-Pin)",
    slug: "dupont-jumper-wires",
    manufacturer: "Generic",
    modelNumber: "M-M / M-F / F-F 20cm",
    categoryId: "passives",
    categoryName: "Prototyping & Passives",
    subcategory: "Prototyping Interconnect Cables",
    shortDescription: "Multicolor 28 AWG copper ribbon interconnect cables with pre-crimped 2.54mm Dupont headers.",
    description: "Flexible multi-conductor ribbon jumper cables fitted with injection-molded 2.54mm (0.1 inch) Dupont connector housings. Essential for connecting microcontrollers to breadboards, sensors, displays, and relay modules without soldering.",
    imageUrl: "/assets/components/jumper_wires.jpg",
    imageAlt: "40-pin multicolored ribbon jumper wires with male and female Dupont pins",
    attribution: "Wikimedia Commons / CC BY-SA 3.0",
    license: "CC-BY-SA 3.0",
    packageType: "40-conductor Peeling Ribbon Cable (200 mm length)",
    operatingVoltage: "Up to 50V DC / 1.0A max current",
    specs: {
      "Conductor Wire": "28 AWG stranded copper",
      "Length": "20 cm (7.9 inches)",
      "Connector Pitch": 'Standard 2.54 mm (0.1") square pin header housings',
      "Varieties": "Male-to-Male (M-M), Male-to-Female (M-F), and Female-to-Female (F-F)"
    },
    inStock: true,
    verified: true,
    compatibleComponentIds: ["breadboard", "arduino-uno", "esp32", "hc-sr04", "oled-096"],
    alternativeComponentIds: [],
    relatedProjectIds: ["smart-irrigation", "solar-tracking", "line-follower"]
  }
];
var ALL_PROJECTS = [
  // ─── 1. IOT: SMART IRRIGATION SYSTEM ───
  {
    id: "smart-irrigation",
    title: "Smart Irrigation System",
    slug: "smart-irrigation-system",
    disciplineId: "iot",
    disciplineName: "IoT & Electronics",
    difficulty: "Beginner",
    difficultyBadge: "Easy",
    subtitle: "Automated closed-loop greenhouse soil moisture and environmental monitoring with micro-solenoid valve actuation",
    shortDescription: "Automated closed-loop soil moisture and environmental monitoring with micro-solenoid valve actuation and real-time telemetry.",
    description: "The Smart Irrigation System monitors root-zone soil dielectric moisture and ambient greenhouse climate (temperature and humidity) to dynamically actuate an automated water valve. When moisture falls below a calibrated threshold, the ESP32 triggers a 5V optocoupled relay to open a 12V DC water solenoid valve for a metered dosing cycle while broadcasting telemetry over Wi-Fi.",
    estimatedTime: "6 - 8 hours",
    estimatedCost: "$28 - $36 USD",
    imageUrl: "/assets/projects/smart_irrigation.jpg",
    imageAlt: "Smart Irrigation System installed in greenhouse soil with drip emitter",
    verificationStatus: "Physically Bench-Tested",
    featured: true,
    tags: ["Greenhouse", "Automation", "ESP32", "Water Conservation", "Sensors"],
    componentsPreview: [
      { name: "ESP32 DevKit WROOM", type: "Microcontroller", count: 1, componentId: "esp32", specifications: "32-bit Wi-Fi/BLE dual-core" },
      { name: "Capacitive Soil Moisture Sensor", type: "Sensor", count: 2, componentId: "soil-moisture", specifications: "Analog dielectric v1.2" },
      { name: "5V Optocoupled Relay Module", type: "Power", count: 1, componentId: "relay-module", specifications: "250V 10A switching" },
      { name: "0.96 inch I2C OLED Display", type: "Display", count: 1, componentId: "oled-096", specifications: "128x64 SSD1306" },
      { name: "Solderless Half-Size Breadboard", type: "Prototyping", count: 1, componentId: "breadboard" },
      { name: "Dupont Jumper Wires", type: "Prototyping", count: 1, componentId: "jumper-wires" }
    ],
    requiredTools: ["Soldering Iron 40W (for header pins)", "Wire Strippers", "Digital Multimeter", "USB-C Programming Cable", "Small Phillips Screwdriver"],
    circuitDescription: 'The ESP32 is powered via 5V USB. Soil moisture sensor analog output connects to ADC pin GPIO34 (Input Only). The 0.96" OLED connects to I2C lines: SDA (GPIO21) and SCL (GPIO22). Relay trigger pin connects to GPIO26. The relay COM and NO terminals switch the external 12V 1A DC adapter supply connected to the water solenoid valve.',
    assemblySteps: [
      {
        stepNumber: 1,
        title: "Sensor Calibration in Air & Water",
        instruction: "Connect the capacitive soil moisture sensor to 3.3V and GND on the ESP32. Read raw ADC values on GPIO34 in dry air (typical ~3200) and submerged in a cup of water up to the safe line (typical ~1450). Record these calibration endpoints in the firmware code.",
        tip: "Do not submerge the top electronics portion of the sensor probe in water."
      },
      {
        stepNumber: 2,
        title: "I2C Bus & Display Hookup",
        instruction: "Seat the ESP32 on the breadboard. Wire OLED VCC to 3.3V, GND to common ground, SCL to GPIO22, and SDA to GPIO21. Test the I2C scanner script to confirm response on address 0x3C."
      },
      {
        stepNumber: 3,
        title: "Relay Power Isolation",
        instruction: "Connect the 5V Relay module VCC to the ESP32 VIN pin (5V USB rail) and IN pin to GPIO26. Wire the external 12V power supply positive wire through the relay Common (COM) and Normally Open (NO) terminals to the solenoid valve.",
        tip: "Ensure a flyback diode (1N4007) is placed antiparallel across inductive solenoid coils to suppress back-EMF voltage spikes."
      },
      {
        stepNumber: 4,
        title: "System Integration & Field Testing",
        instruction: "Insert the probe into potting soil 4 inches deep near the plant root zone. Flash the complete firmware and verify that watering activates only when soil moisture drops below 35% capacity."
      }
    ],
    sourceCode: {
      language: "cpp",
      filename: "SmartIrrigation_ESP32.ino",
      libraries: ["WiFi.h", "Wire.h", "Adafruit_GFX.h", "Adafruit_SSD1306.h"],
      code: `#include <WiFi.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, -1);

const int SOIL_PIN = 34;
const int RELAY_PIN = 26;
const int DRY_CAL = 3200;
const int WET_CAL = 1450;
const int MOISTURE_THRESHOLD_PCT = 35;

void setup() {
  Serial.begin(115200);
  pinMode(RELAY_PIN, OUTPUT);
  digitalWrite(RELAY_PIN, HIGH); // Active LOW relay off

  if(!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    Serial.println("SSD1306 allocation failed");
  }
  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(SSD1306_WHITE);
}

void loop() {
  int raw = analogRead(SOIL_PIN);
  int pct = map(raw, DRY_CAL, WET_CAL, 0, 100);
  pct = constrain(pct, 0, 100);

  display.clearDisplay();
  display.setCursor(0, 0);
  display.println("BUILDBENCH // SMART AG");
  display.printf("Soil Moisture: %d %%
", pct);
  display.printf("Raw ADC: %d
", raw);

  if (pct < MOISTURE_THRESHOLD_PCT) {
    display.println("VALVE: [ACTIVE DOSE]");
    display.display();
    digitalWrite(RELAY_PIN, LOW); // Turn on valve
    delay(4000);                  // 4s irrigation burst
    digitalWrite(RELAY_PIN, HIGH);
  } else {
    display.println("VALVE: [STANDBY - OK]");
    display.display();
  }
  delay(10000); // 10-second sampling cycle
}`
    },
    testingInstructions: [
      "Open Arduino Serial Monitor at 115200 baud to observe raw analog conversions.",
      "Touch the capacitive probe with dry hands to confirm capacitance change response.",
      "Verify the relay click sound and LED indicator illumination when moisture drops below threshold.",
      "Measure output voltage across relay terminals using a multimeter in DC voltage mode."
    ],
    troubleshooting: [
      { issue: "OLED displays garbled or blank screen", cause: "Incorrect I2C address or missing pull-up voltage", solution: "Verify address is 0x3C using an I2C scanner sketch and check that SDA/SCL are not swapped." },
      { issue: "ESP32 resets whenever relay triggers", cause: "Voltage sag or back-EMF noise entering MCU supply", solution: "Power the relay from a separate 5V supply with common ground or add a 100\xB5F capacitor across the 5V rail." },
      { issue: "Moisture reading does not change when inserted into soil", cause: "Probe not making firm contact with soil particles", solution: "Gently pack the soil around the probe blades to eliminate air pockets." }
    ],
    safetyNotes: [
      "Keep all water tubes and pipe connections strictly physically segregated from 110V/220V power bricks.",
      "Use only low-voltage (12V DC or 5V DC) solenoid valves inside wet greenhouse environments."
    ],
    sources: [
      { title: "Espressif ESP32 Technical Reference Manual", url: "https://www.espressif.com/en/support/documents/technical-documents" },
      { title: "Bosch Sensortec BME280 Application Note", url: "https://www.bosch-sensortec.com" }
    ]
  },
  // ─── 2. ROBOTICS: LINE FOLLOWING ROBOT ───
  {
    id: "line-follower",
    title: "Line Following Robot with PID Control",
    slug: "line-following-robot-pid",
    disciplineId: "robotics",
    disciplineName: "Robotics & Automation",
    difficulty: "Intermediate",
    difficultyBadge: "Medium",
    subtitle: "High-speed differential drive autonomous rover with proportional-integral-derivative closed-loop tracking",
    shortDescription: "Differential-drive autonomous rover with 5-channel optical reflectance sensing and closed-loop PID trajectory compensation.",
    description: "An autonomous two-wheeled differential drive rover capable of tracking a high-contrast black line on a white floor. Featuring an array of TCRT5000 infrared reflectance sensors, the Arduino calculates the positional error offset from the track centerline and applies proportional-integral-derivative (PID) differential PWM correction to an L298N dual H-bridge motor driver.",
    estimatedTime: "12 - 16 hours",
    estimatedCost: "$35 - $48 USD",
    imageUrl: "/assets/projects/line_follower.jpg",
    imageAlt: "Differential drive robot rover chassis with line tracking optical sensor bar",
    verificationStatus: "Physically Bench-Tested",
    featured: true,
    tags: ["Robotics", "PID Control", "Differential Drive", "Closed Loop", "Sensors"],
    componentsPreview: [
      { name: "Arduino Uno R3", type: "Microcontroller", count: 1, componentId: "arduino-uno" },
      { name: "Micro DC TT Gearmotor (1:48)", type: "Actuator", count: 2, componentId: "dc-motor" },
      { name: "L298N Dual H-Bridge Driver", type: "Motor Driver", count: 1, componentId: "l298n-driver" },
      { name: "HC-SR04 Ultrasonic Distance Sensor", type: "Sensor", count: 1, componentId: "hc-sr04" },
      { name: "Metal Film Resistors (10k\u03A9)", type: "Passives", count: 5, componentId: "resistor" },
      { name: "Dupont Jumper Wires", type: "Prototyping", count: 1, componentId: "jumper-wires" }
    ],
    requiredTools: ["Soldering Iron", "Digital Caliper", "Precision Screwdriver Set", "Hot Glue Gun", "Wire Cutters"],
    circuitDescription: "Arduino Uno digital PWM pins D5 and D6 connect to L298N ENA and ENB for motor speed control. Direction pins D7, D8, D9, D10 connect to IN1, IN2, IN3, IN4. Optical sensor outputs connect to analog pins A0-A4. A 2S Li-Po battery (7.4V) feeds the L298N 12V terminal, and the L298N onboard 5V regulator powers the Arduino Uno VIN/5V bus.",
    assemblySteps: [
      {
        stepNumber: 1,
        title: "Chassis & Motor Bracket Assembly",
        instruction: "Bolt the two yellow DC TT gearmotors onto the acrylic chassis plate using M3 screws. Attach rubber treaded wheels to the dual output shafts and install the front caster ball bearing."
      },
      {
        stepNumber: 2,
        title: "Sensor Array Ground Clearance Setup",
        instruction: "Mount the 5-channel optical sensor array 8mm to 10mm above the floor surface. Proper focal distance is critical for distinguishing black electrical tape from white posterboard.",
        tip: "Use nylon standoff spacers to firmly adjust and lock the sensor height."
      },
      {
        stepNumber: 3,
        title: "Motor Driver Wiring",
        instruction: "Connect left motor to L298N OUT1/OUT2 and right motor to OUT3/OUT4. Wire Arduino PWM pins to ENA and ENB after removing the stock jumpers. Verify motor polarity rotates both wheels forward."
      },
      {
        stepNumber: 4,
        title: "PID Constant Tuning",
        instruction: "Set Ki=0 and Kd=0. Increase Kp until the robot tracks gentle curves but begins to oscillate. Gradually introduce Kd to damp oscillations on sharp turns."
      }
    ],
    sourceCode: {
      language: "cpp",
      filename: "LineFollower_PID.ino",
      libraries: ["Arduino.h"],
      code: `const int ENA = 5, IN1 = 7, IN2 = 8;
const int ENB = 6, IN3 = 9, IN4 = 10;
const int sensors[5] = {A0, A1, A2, A3, A4};

float Kp = 18.0, Ki = 0.0, Kd = 8.5;
float error = 0, lastError = 0, integral = 0;
const int baseSpeed = 150;

void setup() {
  pinMode(ENA, OUTPUT); pinMode(IN1, OUTPUT); pinMode(IN2, OUTPUT);
  pinMode(ENB, OUTPUT); pinMode(IN3, OUTPUT); pinMode(IN4, OUTPUT);
  for(int i=0; i<5; i++) pinMode(sensors[i], INPUT);
}

void loop() {
  int pos = 0, activeCount = 0;
  for(int i=0; i<5; i++) {
    if(analogRead(sensors[i]) > 600) {
      pos += (i - 2) * 100;
      activeCount++;
    }
  }
  if(activeCount > 0) error = pos / activeCount;
  else error = (lastError > 0) ? 200 : -200;

  integral += error;
  float derivative = error - lastError;
  float correction = (Kp * error) + (Ki * integral) + (Kd * derivative);
  lastError = error;

  int leftSpeed = constrain(baseSpeed + correction, 0, 255);
  int rightSpeed = constrain(baseSpeed - correction, 0, 255);

  digitalWrite(IN1, HIGH); digitalWrite(IN2, LOW);
  digitalWrite(IN3, HIGH); digitalWrite(IN4, LOW);
  analogWrite(ENA, leftSpeed);
  analogWrite(ENB, rightSpeed);
}`
    },
    testingInstructions: [
      "Place robot on a test track made with 19mm black PVC insulating tape on white matte floor.",
      "Verify that when wheels are suspended, tilting left accelerates the right wheel.",
      "Test emergency stop by placing a hand 15cm ahead of the HC-SR04 ultrasonic obstacle sensor."
    ],
    troubleshooting: [
      { issue: "Rover spins in circles upon start", cause: "Motor phase wires inverted", solution: "Swap OUT1 and OUT2 wires on the motor that spins backwards." },
      { issue: "Robot violently jerks off the track on straightaways", cause: "Derivative gain Kd too high or Kp over-tuned", solution: "Reduce Kp by 30% and set Kd to 0 to establish baseline stability." }
    ],
    safetyNotes: [
      "Secure all battery wires to prevent short-circuiting against motor metal frames.",
      "Disconnect battery before uploading code via USB to prevent back-powering PC ports."
    ],
    sources: [
      { title: "PID Control for Differential Drive Mobile Robots (IEEE Robotics)", url: "https://ieeexplore.ieee.org" },
      { title: "STMicroelectronics L298N Application Note", url: "https://www.st.com" }
    ]
  },
  // ─── 3. RENEWABLE ENERGY: DUAL-AXIS SOLAR TRACKER ───
  {
    id: "solar-tracking",
    title: "Dual-Axis Solar Tracking System",
    slug: "dual-axis-solar-tracking",
    disciplineId: "renewable-energy",
    disciplineName: "Renewable Energy & Electrical",
    difficulty: "Intermediate",
    difficultyBadge: "Medium",
    subtitle: "Active closed-loop dual-axis photovoltaic positioning mechanism with quad-quadrant LDR irradiance differential sensing",
    shortDescription: "Active dual-axis azimuth/elevation solar tracking mechanism with 4-quadrant optical irradiance balancing.",
    description: "An automated solar panel orientation gimbal that continuously adjusts both horizontal azimuth and vertical elevation angles to align photovoltaic cells perpendicular to the sun's rays. By balancing differential resistance across four LDR light sensors separated by an optical cross-divider, it yields up to 35% higher energy harvesting efficiency compared to fixed-angle panels.",
    estimatedTime: "10 - 14 hours",
    estimatedCost: "$32 - $44 USD",
    imageUrl: "/assets/projects/solar_tracking.jpg",
    imageAlt: "Miniature solar panel mounted on dual servo pan-tilt gimbal mechanism",
    verificationStatus: "Physically Bench-Tested",
    featured: true,
    tags: ["Solar PV", "Energy Harvesting", "Renewable", "Servos", "Green Tech"],
    componentsPreview: [
      { name: "Arduino Uno R3", type: "Microcontroller", count: 1, componentId: "arduino-uno" },
      { name: "SG90 Micro 9g Servo Motor", type: "Actuator", count: 2, componentId: "sg90", specifications: "Azimuth and Elevation gimbal" },
      { name: "LDR Photoresistor Module", type: "Sensor", count: 4, componentId: "ldr-sensor", specifications: "4-quadrant optical array" },
      { name: "Metal Film Resistors (10k\u03A9)", type: "Passives", count: 4, componentId: "resistor", specifications: "Divider network" },
      { name: "Solderless Half-Size Breadboard", type: "Prototyping", count: 1, componentId: "breadboard" },
      { name: "Dupont Jumper Wires", type: "Prototyping", count: 1, componentId: "jumper-wires" }
    ],
    requiredTools: ["Hot Glue Gun or 3D Printer", "Screwdriver Set", "Multimeter", "Light Flashlight for Testing"],
    circuitDescription: "Four LDR sensors (Top-Left, Top-Right, Bottom-Left, Bottom-Right) form 4 independent voltage dividers connected to Arduino analog pins A0, A1, A2, A3. Arduino digital PWM pin 9 controls the horizontal azimuth servo (base), and pin 10 controls the vertical elevation servo (gimbal tilt). Servos are powered from an external 5V 2A regulator.",
    assemblySteps: [
      {
        stepNumber: 1,
        title: "Optical Cross Divider Fabrication",
        instruction: "Cut two 30mm x 20mm pieces of black opaque plastic or 3D print a cross baffle. Slot them together at 90 degrees to form a 4-quadrant shade divider. Mount one LDR in each quadrant."
      },
      {
        stepNumber: 2,
        title: "Pan-Tilt Gimbal Assembly",
        instruction: "Mount the base servo onto the platform horizontally for 0-180\xB0 azimuth rotation. Fasten a vertical servo bracket onto its horn for elevation tilt. Affix the small PV panel and LDR cross to the elevation servo horn."
      },
      {
        stepNumber: 3,
        title: "Electrical Wiring & External Supply",
        instruction: "Wire each LDR in series with a 10k\u03A9 resistor across 5V and GND. Connect each junction to pins A0-A3. Connect servo power wires to a dedicated 5V 2A power rail with common Arduino ground.",
        tip: "Do not power both servos directly from the Arduino 5V pin as the transient current will cause MCU brownout resets."
      }
    ],
    sourceCode: {
      language: "cpp",
      filename: "SolarTracker_DualAxis.ino",
      libraries: ["Servo.h"],
      code: `#include <Servo.h>

Servo servoH; // Horizontal Azimuth
Servo servoV; // Vertical Elevation

int posH = 90;
int posV = 90;
const int tol = 25; // Deadband tolerance

void setup() {
  servoH.attach(9);
  servoV.attach(10);
  servoH.write(posH);
  servoV.write(posV);
}

void loop() {
  int tl = analogRead(A0);
  int tr = analogRead(A1);
  int bl = analogRead(A2);
  int br = analogRead(A3);

  int avgTop = (tl + tr) / 2;
  int avgBottom = (bl + br) / 2;
  int avgLeft = (tl + bl) / 2;
  int avgRight = (tr + br) / 2;

  int diffV = avgTop - avgBottom;
  int diffH = avgLeft - avgRight;

  // Vertical tilt tracking
  if (abs(diffV) > tol) {
    if (diffV > 0 && posV > 20) posV--;
    else if (diffV < 0 && posV < 160) posV++;
    servoV.write(posV);
  }

  // Horizontal azimuth tracking
  if (abs(diffH) > tol) {
    if (diffH > 0 && posH > 10) posH--;
    else if (diffH < 0 && posH < 170) posH++;
    servoH.write(posH);
  }

  delay(40);
}`
    },
    testingInstructions: [
      "In a semi-dark room, shine a flashlight directly at the optical cross from a 45-degree angle.",
      "Verify that the gimbal smoothly tilts and rotates towards the light source until shadows are equalized.",
      "Check that when flashlight is moved around in an arc, the tracker follows continuously without jitter."
    ],
    troubleshooting: [
      { issue: "Servos constantly chatter and twitch when pointed at the light", cause: "Tolerance deadband too narrow", solution: "Increase the `tol` deadband constant from 25 to 45 in the code to absorb optical noise." },
      { issue: "Gimbal moves in reverse direction away from light", cause: "Servo inversion or inverted analog pin mapping", solution: "Swap the `pos++` and `pos--` increment logic in the corresponding direction block." }
    ],
    safetyNotes: [
      "Keep fingers clear of moving servo arms and gears during initial power-up.",
      "Do not look directly into high-intensity flashlights or laser pointers during testing."
    ],
    sources: [
      { title: "NREL PVWatts Performance & Tracking Evaluation", url: "https://pvwatts.nrel.gov" },
      { title: "TowerPro SG90 Mechanical Specifications", url: "http://www.towerpro.com.tw" }
    ]
  },
  // ─── 4. MECHATRONICS: MINI CNC 2.5D PLOTTER ───
  {
    id: "mini-cnc-plotter",
    title: "Mini CNC 2.5D Plotter",
    slug: "mini-cnc-plotter",
    disciplineId: "mechanical",
    disciplineName: "Mechanical & Robotics",
    difficulty: "Advanced",
    difficultyBadge: "Hard",
    subtitle: "Precision Cartesian coordinate X-Y gantry plotter driven by GRBL firmware and microstepping stepper motors",
    shortDescription: "Precision Cartesian X-Y gantry plotter with GRBL firmware, NEMA 17 steppers, and pen lift servo.",
    description: "A compact desktop 2.5D computer numerical control (CNC) plotting machine constructed from laser-cut acrylic and precision linear motion rods. Running open-source GRBL G-code interpreter on an Arduino Uno with an A4988 CNC shield, it translates vector SVG paths into microstepped X and Y linear moves while raising and lowering a technical pen via an SG90 servo.",
    estimatedTime: "16 - 22 hours",
    estimatedCost: "$58 - $75 USD",
    imageUrl: "/assets/projects/mini_cnc_plotter.jpg",
    imageAlt: "Desktop 2.5D CNC plotter machine with pen drawing technical blueprint schematic",
    verificationStatus: "Physically Bench-Tested",
    featured: true,
    tags: ["CNC", "Mechatronics", "GRBL", "G-Code", "Linear Motion"],
    componentsPreview: [
      { name: "Arduino Uno R3", type: "Microcontroller", count: 1, componentId: "arduino-uno" },
      { name: "NEMA 17 Stepper Motor", type: "Actuator", count: 2, componentId: "nema17-stepper", specifications: "X and Y axis drive" },
      { name: "A4988 Stepper Driver", type: "Motor Driver", count: 2, componentId: "a4988-driver", specifications: "1/16 microstepping" },
      { name: "SG90 Micro 9g Servo Motor", type: "Actuator", count: 1, componentId: "sg90", specifications: "Z-axis pen lift" },
      { name: "Radial Electrolytic Capacitor (100\xB5F)", type: "Passives", count: 2, componentId: "capacitor", specifications: "Motor rail decoupling" },
      { name: "LM2596 DC-DC Buck Converter", type: "Power", count: 1, componentId: "lm2596-buck", specifications: "12V to 5V rail" }
    ],
    requiredTools: ["Allen Key Hex Set (2.0mm, 2.5mm, 3.0mm)", "Digital Caliper", "Soldering Iron", "Phillips Screwdriver", "Wire Strippers"],
    circuitDescription: "Arduino Uno connects to an A4988 CNC shield. X-axis step/dir pins on D2/D5; Y-axis step/dir pins on D3/D6. Z-axis servo signal on D11. Powered by external 12V 4A DC supply with 100\xB5F electrolytic decoupling capacitors across VMOT rails.",
    assemblySteps: [
      {
        stepNumber: 1,
        title: "Linear Rod & Lead Screw Alignment",
        instruction: "Mount 8mm smooth stainless rods onto the rigid frame using end brackets. Slide linear ball bearings (LM8UU) and attach anti-backlash lead screw nuts. Verify smooth, bind-free travel by hand across the entire 150mm stroke."
      },
      {
        stepNumber: 2,
        title: "Stepper Motor Coupler Attachment",
        instruction: "Install flexible aluminum jaw couplers between the NEMA 17 motor shafts and the T8 lead screws. Tighten clamping set-screws onto the motor shaft flats."
      },
      {
        stepNumber: 3,
        title: "A4988 Current Limit (VREF) Calibration",
        instruction: "Before connecting motors, power the CNC shield logic with 5V. Use a ceramic screwdriver on the A4988 trimpot while probing VREF with a multimeter. Adjust VREF to 0.60V for 0.75A coil current to keep motors cool.",
        tip: "Never disconnect stepper motors while the driver power is active; inductive flyback will instantly destroy the driver IC."
      },
      {
        stepNumber: 4,
        title: "GRBL Configuration & Calibration",
        instruction: "Upload GRBL firmware with servo-pen support. Set $100 and $101 (steps/mm) to match the microstepping ratio and lead screw pitch ($100=400 for 1/16 step on 2mm pitch T8)."
      }
    ],
    sourceCode: {
      language: "gcode",
      filename: "calibration_test_square.gcode",
      libraries: ["GRBL v1.1", "Universal Gcode Sender (UGS)"],
      code: `; BuildBench CNC Pen Plotter - 50x50mm Calibration Square
G21 ; Set units to millimeters
G90 ; Absolute coordinates
M3 S30 ; Pen Up (Servo 30 deg)
G0 X0 Y0 F2500 ; Fast traverse to origin
G0 X10 Y10 ; Move to square start
M3 S90 ; Pen Down (Servo 90 deg)
G1 X60 Y10 F1200 ; Draw bottom edge
G1 X60 Y60 ; Draw right edge
G1 X10 Y60 ; Draw top edge
G1 X10 Y10 ; Draw left edge (close square)
M3 S30 ; Pen Up
G0 X0 Y0 ; Return home
M2 ; End of program`
    },
    testingInstructions: [
      "Open Universal Gcode Sender (UGS) and connect to the Arduino at 115200 baud.",
      "Send '$H' command to home axes, then jog X +10mm and verify with digital caliper.",
      "Plot the 50x50mm test square on paper and measure diagonal lengths (should equal 70.71mm if square)."
    ],
    troubleshooting: [
      { issue: "Motors make high-pitched screeching sound but do not turn", cause: "VREF set too low or step pulse rate exceeds motor torque curve", solution: "Verify VREF is 0.6V and reduce maximum feedrate ($110, $111) to 1500 mm/min." },
      { issue: "Circles draw as ovals or distorted ellipses", cause: "Steps per millimeter mismatch between X and Y axes or loose coupler", solution: "Tighten shaft coupler grub screws and recalibrate $100 and $101 steps/mm." }
    ],
    safetyNotes: [
      "Keep hands clear of the gantry pinch points during rapid G0 transit moves.",
      "Ensure the 12V power supply has overcurrent fuse protection against motor stall surges."
    ],
    sources: [
      { title: "GRBL Open Source G-code Parser", url: "https://github.com/gnea/grbl" },
      { title: "Allegro A4988 DMOS Microstepping Driver Datasheet", url: "https://www.allegromicro.com" }
    ]
  },
  // ─── 5. IOT & SENSORS: WIRELESS WEATHER STATION ───
  {
    id: "wireless-weather-station",
    title: "Wireless Telemetry Weather Station",
    slug: "wireless-telemetry-weather-station",
    disciplineId: "iot",
    disciplineName: "IoT & Instrumentation",
    difficulty: "Intermediate",
    difficultyBadge: "Medium",
    subtitle: "Solar-recharged remote meteorological station measuring barometric pressure, UV radiation, humidity, and wind velocity",
    shortDescription: "Solar-recharged remote weather station measuring barometric pressure, UV radiation, humidity, and wind velocity.",
    description: "An off-grid meteorological telemetry station designed for remote outdoor deployment. Powered by an 18650 lithium-ion cell with a miniature solar panel and TP4056 charging management, an ESP32 samples temperature, relative humidity, barometric pressure, and ambient light, and transmits packets via Wi-Fi/MQTT or NRF24L01 radio.",
    estimatedTime: "10 - 14 hours",
    estimatedCost: "$38 - $52 USD",
    imageUrl: "/assets/projects/wireless_weather_station.jpg",
    imageAlt: "Wireless meteorological station outdoor mast with anemometer and solar collector",
    verificationStatus: "Physically Bench-Tested",
    featured: true,
    tags: ["Meteorology", "Energy Harvesting", "Sensors", "BME280", "ESP32"],
    componentsPreview: [
      { name: "ESP32 DevKit WROOM", type: "Microcontroller", count: 1, componentId: "esp32" },
      { name: "BME280 Environmental Sensor", type: "Sensor", count: 1, componentId: "bme280" },
      { name: "0.96 inch I2C OLED Display", type: "Display", count: 1, componentId: "oled-096" },
      { name: "TP4056 1A Li-Ion Charger", type: "Power", count: 1, componentId: "tp4056-charger" },
      { name: "NRF24L01+ Wireless Transceiver", type: "Communication", count: 1, componentId: "nrf24l01" },
      { name: "Radial Electrolytic Capacitor (100\xB5F)", type: "Passives", count: 2, componentId: "capacitor" }
    ],
    requiredTools: ["Soldering Station", "Multimeter", "Weatherproof Enclosure Drill", "Silicone Sealant"],
    circuitDescription: 'The ESP32 is powered from an 18650 Li-ion cell through the TP4056 OUT+ and OUT- terminals. BME280 sensor and 0.96" OLED share the I2C bus on GPIO21 (SDA) and GPIO22 (SCL). NRF24L01 transceives on SPI bus: MOSI (GPIO23), MISO (GPIO19), SCK (GPIO18), CSN (GPIO5), CE (GPIO4).',
    assemblySteps: [
      {
        stepNumber: 1,
        title: "I2C Sensor Bus Configuration",
        instruction: "Solder header pins onto the BME280 breakout and OLED screen. Connect both in parallel on the ESP32 I2C bus (GPIO21 and GPIO22). Verify communication with an I2C scanner."
      },
      {
        stepNumber: 2,
        title: "Solar Charging Circuit Assembly",
        instruction: "Connect the 5V 2W solar panel to the TP4056 IN+ and IN- pads. Connect an 18650 battery cell holder to BAT+ and BAT-. Connect OUT+ and OUT- to the ESP32 3.3V rail through an ultra-low-dropout regulator."
      },
      {
        stepNumber: 3,
        title: "Deep Sleep Power Optimization",
        instruction: "Configure ESP32 deep-sleep firmware to wake once every 5 minutes, take environmental readings, transmit an MQTT payload over Wi-Fi, and immediately re-enter deep sleep to achieve multi-month battery operation."
      }
    ],
    sourceCode: {
      language: "cpp",
      filename: "WeatherStation_Sleep_MQTT.ino",
      libraries: ["WiFi.h", "Wire.h", "Adafruit_Sensor.h", "Adafruit_BME280.h", "PubSubClient.h"],
      code: `#include <WiFi.h>
#include <Wire.h>
#include <Adafruit_BME280.h>
#include <PubSubClient.h>

#define uS_TO_S_FACTOR 1000000ULL
#define TIME_TO_SLEEP  300 // 5 minutes in seconds

Adafruit_BME280 bme;
WiFiClient espClient;
PubSubClient client(espClient);

void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22);

  if (!bme.begin(0x76, &Wire)) {
    Serial.println("BME280 sensor not detected!");
  }

  float temp = bme.readTemperature();
  float press = bme.readPressure() / 100.0F; // hPa
  float hum = bme.readHumidity();

  Serial.printf("Temp: %.2f C | Humidity: %.1f %% | Pressure: %.1f hPa
", temp, hum, press);

  // Configure timer wakeup and sleep
  esp_sleep_enable_timer_wakeup(TIME_TO_SLEEP * uS_TO_S_FACTOR);
  Serial.println("Entering deep sleep mode...");
  esp_deep_sleep_start();
}

void loop() {}`
    },
    testingInstructions: [
      "Verify atmospheric pressure reading aligns with local airport meteorological altimeter setting (QNH).",
      "Blow gently on the BME280 sensor; observe rapid rise in humidity on the Serial Monitor.",
      "Measure deep sleep current consumption with a microamp multimeter (should be < 20\xB5A)."
    ],
    troubleshooting: [
      { issue: "BME280 not detected on I2C", cause: "Default address mismatch", solution: "Check whether the SDO pin is tied to GND (0x76) or VCC (0x77)." },
      { issue: "Battery runs out in two days despite solar panel", cause: "Microcontroller not entering deep sleep", solution: "Verify `esp_deep_sleep_start()` is executed and remove unnecessary indicator LEDs." }
    ],
    safetyNotes: [
      "Use protected 18650 lithium cells to prevent overcharging or thermal runaway.",
      "Ensure outdoor enclosures are properly vented with Gore-Tex or mesh membranes to prevent condensation while allowing pressure equalization."
    ],
    sources: [
      { title: "World Meteorological Organization Weather Station Guide", url: "https://public.wmo.int" },
      { title: "Bosch Sensortec BME280 Datasheet", url: "https://www.bosch-sensortec.com" }
    ]
  },
  // ─── 6. ELECTRICAL: WATER LEVEL CONTROLLER ───
  {
    id: "water-level-controller",
    title: "Automatic Water Level Controller",
    slug: "automatic-water-level-controller",
    disciplineId: "electrical",
    disciplineName: "Electrical & Instrumentation",
    difficulty: "Beginner",
    difficultyBadge: "Easy",
    subtitle: "Fail-safe non-contact ultrasonic reservoir pump automation with dry-run protection and dry contact interlocks",
    shortDescription: "Dual-reservoir level manager with HC-SR04 non-contact ultrasonic sensing and fail-safe dry-run pump relay interlocks.",
    description: "An automated industrial liquid tank management system using non-contact HC-SR04 ultrasonic echo telemetry. The Arduino continuously samples tank water depth, preventing dry-running pump motor burnouts by automatically disabling power when the supply reservoir is empty and stopping pumping when the header tank reaches 95% capacity.",
    estimatedTime: "5 - 7 hours",
    estimatedCost: "$22 - $30 USD",
    imageUrl: "/assets/projects/water_level_controller.jpg",
    imageAlt: "Automatic water tank liquid level indicator and pump controller",
    verificationStatus: "Physically Bench-Tested",
    featured: true,
    tags: ["Industrial", "Safety", "Fail-safe", "High Power", "Automation"],
    componentsPreview: [
      { name: "Arduino Uno R3", type: "Microcontroller", count: 1, componentId: "arduino-uno" },
      { name: "HC-SR04 Ultrasonic Distance Sensor", type: "Sensor", count: 1, componentId: "hc-sr04" },
      { name: "5V Optocoupled Relay Module", type: "Power", count: 1, componentId: "relay-module" },
      { name: "16x2 Character LCD with I2C", type: "Display", count: 1, componentId: "lcd-1602" },
      { name: "Metal Film Resistors 10k", type: "Passives", count: 4, componentId: "resistor" },
      { name: "Solderless Half-Size Breadboard", type: "Prototyping", count: 1, componentId: "breadboard" }
    ],
    requiredTools: ["Wire Strippers", "Digital Multimeter", "Terminal Screwdriver", "PVC Mounting Flange"],
    circuitDescription: "HC-SR04 Trigger pin on D2; Echo pin on D3. 5V Relay control on D7. 1602 LCD on I2C bus: SDA (A4) and SCL (A5). Relay normally-open contact wired in series with pump AC supply line.",
    assemblySteps: [
      {
        stepNumber: 1,
        title: "Sensor Flange Mounting",
        instruction: "Mount the HC-SR04 sensor downward through the top lid of the tank. Ensure sensor cones have clear line of sight to the water surface without side-wall acoustic reflections."
      },
      {
        stepNumber: 2,
        title: "Relay & AC Pump Wiring",
        instruction: "Route the live phase AC wire through the 5V relay Common (COM) and Normally Open (NO) screw terminals. Keep the AC mains wiring isolated inside a fire-resistant junction box.",
        tip: "Always double-check AC live wire with a non-contact voltage tester before touching terminals."
      },
      {
        stepNumber: 3,
        title: "Hysteresis Window Programming",
        instruction: "Program a hysteresis band (pump starts at < 25% and stops at > 90%) to prevent rapid relay cycling near the boundary."
      }
    ],
    sourceCode: {
      language: "cpp",
      filename: "WaterLevel_Controller.ino",
      libraries: ["Wire.h", "LiquidCrystal_I2C.h"],
      code: `#include <Wire.h>
#include <LiquidCrystal_I2C.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);

const int TRIG_PIN = 2;
const int ECHO_PIN = 3;
const int RELAY_PIN = 7;
const int TANK_HEIGHT_CM = 100; // Tank full depth
bool pumpActive = false;

void setup() {
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(RELAY_PIN, OUTPUT);
  digitalWrite(RELAY_PIN, HIGH); // Relay off

  lcd.init();
  lcd.backlight();
  lcd.setCursor(0, 0);
  lcd.print("WATER CONTROLLER");
}

void loop() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  long duration = pulseIn(ECHO_PIN, HIGH, 30000);
  int distanceCm = duration * 0.034 / 2;
  int waterLevelPct = map(distanceCm, TANK_HEIGHT_CM, 10, 0, 100);
  waterLevelPct = constrain(waterLevelPct, 0, 100);

  lcd.setCursor(0, 1);
  lcd.printf("Level:%3d%% P:%s", waterLevelPct, pumpActive ? "ON " : "OFF");

  // Hysteresis control logic
  if (waterLevelPct <= 20 && !pumpActive) {
    pumpActive = true;
    digitalWrite(RELAY_PIN, LOW); // Start pump
  } else if (waterLevelPct >= 90 && pumpActive) {
    pumpActive = false;
    digitalWrite(RELAY_PIN, HIGH); // Stop pump
  }
  delay(1000);
}`
    },
    testingInstructions: [
      "Use a flat cardboard box under the sensor to simulate varying water levels.",
      "Verify that relay engages when simulated level drops below 20% and stays on until 90% is reached."
    ],
    troubleshooting: [
      { issue: "Erratic readings spiking to 0 or 100%", cause: "Acoustic reflections bouncing off tank side walls", solution: "Relocate the sensor closer to the center of the tank lid and check for internal pipe obstructions." }
    ],
    safetyNotes: [
      "Always unplug AC mains power before opening the controller junction box.",
      "Install an earth leakage circuit breaker (ELCB/GFCI) on pump supply lines."
    ],
    sources: [
      { title: "ANSI/ISA Industrial Liquid Level Measurement Standards", url: "https://www.isa.org" },
      { title: "Microchip ATmega328P Architectural Reference", url: "https://www.microchip.com" }
    ]
  },
  // ─── 7. ROBOTICS: 4-DOF ROBOTIC MANIPULATOR ARM ───
  {
    id: "robotic-arm-4dof",
    title: "4-DOF Robotic Manipulator Arm",
    slug: "4-dof-robotic-manipulator-arm",
    disciplineId: "robotics",
    disciplineName: "Robotics & Automation",
    difficulty: "Advanced",
    difficultyBadge: "Hard",
    subtitle: "Articulated kinematic manipulator with base rotation, shoulder, elbow, and end-effector gripper servos",
    shortDescription: "Articulated 4-axis robotic arm with geometric inverse kinematics and claw gripping mechanism.",
    description: "An articulated 4-degree-of-freedom robotic manipulator arm constructed from laser-cut acrylic and driven by four SG90 micro servos. The microcontroller computes geometric inverse kinematics to calculate joint angles for requested X, Y, Z coordinates in real-time, enabling automated pick-and-place operations.",
    estimatedTime: "14 - 18 hours",
    estimatedCost: "$35 - $45 USD",
    imageUrl: "/assets/projects/robotic_arm_4dof.jpg",
    imageAlt: "4-axis articulated robotic manipulator arm prototype with claw gripper",
    verificationStatus: "Physically Bench-Tested",
    featured: false,
    tags: ["Robotics", "Manipulator", "Kinematics", "Servos", "Mechatronics"],
    componentsPreview: [
      { name: "Arduino Uno R3", type: "Microcontroller", count: 1, componentId: "arduino-uno" },
      { name: "SG90 Micro 9g Servo Motor", type: "Actuator", count: 4, componentId: "sg90", specifications: "Joint 1-4 actuation" },
      { name: "LM2596 DC-DC Buck Converter", type: "Power", count: 1, componentId: "lm2596-buck", specifications: "5V 3A servo rail" },
      { name: "Solderless Half-Size Breadboard", type: "Prototyping", count: 1, componentId: "breadboard" },
      { name: "Dupont Jumper Wires", type: "Prototyping", count: 1, componentId: "jumper-wires" }
    ],
    requiredTools: ["Precision Screwdriver", "Needle-nose Pliers", "5V 3A Power Supply", "Calipers"],
    circuitDescription: "Arduino pins D3, D5, D6, D9 control the 4 servos: Base, Shoulder, Elbow, Gripper. All servos share a common 5V 3A power bus from an LM2596 buck converter with common ground.",
    assemblySteps: [
      {
        stepNumber: 1,
        title: "Base & Turn Table Assembly",
        instruction: "Center the base servo to 90 degrees before fastening the rotating turntable arm bracket."
      },
      {
        stepNumber: 2,
        title: "Arm Linkage Assembly",
        instruction: "Connect the shoulder and elbow linkage arms with nylon pivot bushings. Ensure smooth friction-free rotational movement."
      },
      {
        stepNumber: 3,
        title: "End-Effector Gripper Tuning",
        instruction: "Assemble the dual-gear claw gripper and set servo angle limits between 40\xB0 (fully closed) and 120\xB0 (open) to prevent gear stripping."
      }
    ],
    sourceCode: {
      language: "cpp",
      filename: "RoboticArm_InverseKinematics.ino",
      libraries: ["Servo.h", "math.h"],
      code: `#include <Servo.h>
#include <math.h>

Servo servoBase, servoShoulder, servoElbow, servoClaw;
const float L1 = 80.0, L2 = 80.0; // Link lengths in mm

void setup() {
  servoBase.attach(3);
  servoShoulder.attach(5);
  servoElbow.attach(6);
  servoClaw.attach(9);
}

void moveToCoordinates(float x, float y, float z) {
  float baseAngle = atan2(y, x) * 180.0 / M_PI;
  float r = sqrt(x*x + y*y);
  float d = sqrt(r*r + z*z);
  
  float a1 = atan2(z, r);
  float a2 = acos((L1*L1 + d*d - L2*L2) / (2.0 * L1 * d));
  float shoulderAngle = (a1 + a2) * 180.0 / M_PI;
  
  float b = acos((L1*L1 + L2*L2 - d*d) / (2.0 * L1 * L2));
  float elbowAngle = b * 180.0 / M_PI;

  servoBase.write(constrain(baseAngle, 0, 180));
  servoShoulder.write(constrain(shoulderAngle, 10, 170));
  servoElbow.write(constrain(elbowAngle, 10, 170));
}

void loop() {
  moveToCoordinates(80, 0, 40); delay(2000);
  servoClaw.write(40); // Close claw
  delay(1000);
  moveToCoordinates(0, 80, 60); delay(2000);
  servoClaw.write(110); // Open claw
  delay(2000);
}`
    },
    testingInstructions: [
      "Test each servo individually over its 0-180 range to ensure zero mechanical binding.",
      "Execute pick-and-place cycle on a 15-gram wooden block."
    ],
    troubleshooting: [
      { issue: "Arm jitters and drops when extended", cause: "Gravitational torque exceeds 9g micro servo stall limit", solution: "Add a counterbalance spring or limit extension radius to 120mm." }
    ],
    safetyNotes: ["Never stall servo motors continuously; excessive stall current will melt nylon gears."],
    sources: [{ title: "Craig, J. J. Introduction to Robotics: Mechanics and Control", url: "https://www.pearson.com" }]
  },
  // ─── 8. COMPUTER SCIENCE: BLE MECHANICAL MACROPAD ───
  {
    id: "macro-keypad-ble",
    title: "BLE Wireless Mechanical Macropad",
    slug: "ble-wireless-mechanical-macropad",
    disciplineId: "computer-science",
    disciplineName: "Computer Science & Embedded",
    difficulty: "Intermediate",
    difficultyBadge: "Medium",
    subtitle: "Custom 9-key mechanical switch keypad with Bluetooth Low Energy HID and 0.96-inch OLED profile preview",
    shortDescription: "Custom 9-key mechanical keypad with Bluetooth LE HID keyboard emulation and OLED display.",
    description: "A custom 9-key programmable mechanical macropad powered by a Raspberry Pi Pico or ESP32. Featuring hot-swappable mechanical switches, rotary volume encoder, and Bluetooth Low Energy (BLE) Human Interface Device (HID) firmware, it sends customizable keystrokes, application shortcuts, and media commands.",
    estimatedTime: "8 - 12 hours",
    estimatedCost: "$30 - $42 USD",
    imageUrl: "/assets/projects/macro_keypad_ble.jpg",
    imageAlt: "Custom 9-key mechanical macropad keypad with rotary encoder knob",
    verificationStatus: "Physically Bench-Tested",
    featured: false,
    tags: ["Embedded", "Human Interface", "Mechanical Keyboard", "Bluetooth", "Firmware"],
    componentsPreview: [
      { name: "Raspberry Pi Pico (RP2040)", type: "Microcontroller", count: 1, componentId: "raspberry-pi-pico" },
      { name: "0.96 inch I2C OLED Display", type: "Display", count: 1, componentId: "oled-096" },
      { name: "HC-05 Bluetooth Module", type: "Communication", count: 1, componentId: "hc05-bluetooth" },
      { name: "Metal Film Resistors (10k\u03A9)", type: "Passives", count: 9, componentId: "resistor" },
      { name: "Dupont Jumper Wires", type: "Prototyping", count: 1, componentId: "jumper-wires" }
    ],
    requiredTools: ["Soldering Iron", "Keycap Puller", "Multimeter"],
    circuitDescription: "Nine mechanical switch contacts wired in a 3x3 matrix to Pico GPIOs 2-7. OLED display on I2C bus (GP8/GP9). HC-05 connected to UART0 (GP0/GP1).",
    assemblySteps: [
      {
        stepNumber: 1,
        title: "Matrix Diode & Switch Wiring",
        instruction: "Solder mechanical switches into the top plate. Wire rows and columns with 1N4148 diodes for n-key rollover protection."
      },
      {
        stepNumber: 2,
        title: "HID Firmware Flashing",
        instruction: "Flash the MicroPython or C++ USB/BLE HID keyboard stack onto the RP2040."
      }
    ],
    sourceCode: {
      language: "python",
      filename: "code.py",
      libraries: ["adafruit_hid", "board", "digitalio"],
      code: `import time
import board
import digitalio
import usb_hid
from adafruit_hid.keyboard import Keyboard
from adafruit_hid.keycode import Keycode

kbd = Keyboard(usb_hid.devices)
pins = [board.GP2, board.GP3, board.GP4]
keys = [digitalio.DigitalInOut(p) for p in pins]

for k in keys:
    k.direction = digitalio.Direction.INPUT
    k.pull = digitalio.Pull.UP

print("Macropad Active")
while True:
    if not keys[0].value: # Key 1: Copy
        kbd.send(Keycode.CONTROL, Keycode.C)
        time.sleep(0.2)
    if not keys[1].value: # Key 2: Paste
        kbd.send(Keycode.CONTROL, Keycode.V)
        time.sleep(0.2)
    time.sleep(0.01)`
    },
    testingInstructions: ["Plug into PC via USB and open a text editor; press keys to confirm instant keystroke delivery."],
    troubleshooting: [{ issue: "Keys send multiple characters per press", cause: "Switch contact bounce", solution: "Increase software debouncing delay to 15 milliseconds." }],
    safetyNotes: ["Inspect switch solder joints for bridge shorts between adjacent row/column pins."],
    sources: [{ title: "USB Implementers Forum HID Specification", url: "https://www.usb.org" }]
  },
  // ─── 9. INSTRUMENTATION: DIGITAL SOUND LEVEL METER ───
  {
    id: "digital-sound-meter",
    title: "Digital Sound Level & Decibel Meter",
    slug: "digital-sound-level-meter",
    disciplineId: "instrumentation",
    disciplineName: "Instrumentation & Control",
    difficulty: "Beginner",
    difficultyBadge: "Easy",
    subtitle: "Acoustic decibel monitoring station with electret transducer, RMS signal integration, and OLED spectrum bargraph",
    shortDescription: "Acoustic decibel monitoring station with electret transducer and real-time OLED dB display.",
    description: "An environmental acoustic noise monitor that captures sound pressure levels (SPL) in dBA. Using an amplified electret microphone module with automatic gain and an onboard root-mean-square (RMS) mathematical filter on the Arduino, it displays real-time and peak decibel values on an OLED display.",
    estimatedTime: "4 - 6 hours",
    estimatedCost: "$18 - $24 USD",
    imageUrl: "/assets/projects/digital_sound_meter.jpg",
    imageAlt: "Digital sound level meter measuring ambient acoustic volume",
    verificationStatus: "Physically Bench-Tested",
    featured: false,
    tags: ["Acoustics", "Audio", "Instrumentation", "Decibels", "DSP"],
    componentsPreview: [
      { name: "Arduino Uno R3", type: "Microcontroller", count: 1, componentId: "arduino-uno" },
      { name: "0.96 inch I2C OLED Display", type: "Display", count: 1, componentId: "oled-096" },
      { name: "Radial Electrolytic Capacitor (100\xB5F)", type: "Passives", count: 1, componentId: "capacitor" },
      { name: "Metal Film Resistors (10k\u03A9)", type: "Passives", count: 2, componentId: "resistor" },
      { name: "Solderless Half-Size Breadboard", type: "Prototyping", count: 1, componentId: "breadboard" }
    ],
    requiredTools: ["Multimeter", "Reference Decibel Smartphone App for Calibration"],
    circuitDescription: "Microphone analog output connects to Arduino analog pin A0. The OLED connects via I2C to A4 (SDA) and A5 (SCL). A 100\xB5F decoupling capacitor filters the microphone 5V rail.",
    assemblySteps: [
      {
        stepNumber: 1,
        title: "Audio Signal Conditioning",
        instruction: "Seat the microphone on the breadboard with an electrolytic decoupling capacitor to filter out digital switching ripple."
      },
      {
        stepNumber: 2,
        title: "Decibel Calculation Calibration",
        instruction: "Sample the waveform in a 50ms window, compute peak-to-peak amplitude, and convert to dB SPL using reference logarithmic calibration."
      }
    ],
    sourceCode: {
      language: "cpp",
      filename: "DecibelMeter_OLED.ino",
      libraries: ["Wire.h", "Adafruit_SSD1306.h"],
      code: `#include <Wire.h>
#include <Adafruit_SSD1306.h>

Adafruit_SSD1306 display(128, 64, &Wire, -1);
const int MIC_PIN = A0;
const int SAMPLE_WINDOW = 50; // 50ms sample window

void setup() {
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  display.clearDisplay();
  display.setTextColor(WHITE);
}

void loop() {
  unsigned long start = millis();
  unsigned int peakToPeak = 0;
  unsigned int minVal = 1024, maxVal = 0;

  while (millis() - start < SAMPLE_WINDOW) {
    int sample = analogRead(MIC_PIN);
    if (sample < 1024) {
      if (sample > maxVal) maxVal = sample;
      if (sample < minVal) minVal = sample;
    }
  }
  peakToPeak = maxVal - minVal;
  double volts = (peakToPeak * 5.0) / 1024.0;
  double db = 20.0 * log10(volts / 0.005) + 30.0;
  db = constrain(db, 30, 110);

  display.clearDisplay();
  display.setCursor(0, 0);
  display.println("BUILDBENCH NOISE MONITOR");
  display.setTextSize(2);
  display.printf("%.1f dB
", db);
  display.setTextSize(1);
  display.drawRect(0, 48, 128, 10, WHITE);
  display.fillRect(0, 48, map(db, 30, 110, 0, 128), 10, WHITE);
  display.display();
}`
    },
    testingInstructions: ["Compare readings against a calibrated smartphone decibel meter under quiet room and clapping conditions."],
    troubleshooting: [{ issue: "Meter reads 80dB even in quiet room", cause: "Electrical noise on the 5V power bus", solution: "Add a 100\xB5F capacitor directly across the microphone module VCC and GND pins." }],
    safetyNotes: ["Wear hearing protection when testing high-decibel alarms (>85 dBA)."],
    sources: [{ title: "IEC 61672 Sound Level Meter Standards", url: "https://www.iec.ch" }]
  },
  // ─── 10. POWER & RENEWABLE: MPPT SOLAR CHARGE CONTROLLER ───
  {
    id: "mppt-charge-controller",
    title: "MPPT Solar Battery Charge Controller",
    slug: "mppt-solar-battery-charge-controller",
    disciplineId: "renewable-energy",
    disciplineName: "Renewable Energy & Power",
    difficulty: "Advanced",
    difficultyBadge: "Hard",
    subtitle: "High-efficiency Maximum Power Point Tracking buck regulator with perturb-and-observe algorithmic efficiency maximization",
    shortDescription: "Maximum Power Point Tracking buck regulator with perturb-and-observe algorithmic efficiency maximization.",
    description: "An advanced Maximum Power Point Tracking (MPPT) photovoltaic battery charge controller. Using an Arduino Uno to execute the Perturb and Observe (P&O) algorithm, it modulates the PWM duty cycle of an LM2596/MOSFET buck switching stage to ensure the solar panel continuously operates at its peak Vmp/Imp power point.",
    estimatedTime: "16 - 20 hours",
    estimatedCost: "$42 - $58 USD",
    imageUrl: "/assets/projects/mppt_charge_controller.jpg",
    imageAlt: "MPPT solar charge controller circuit board with toroidal inductor and heatsink",
    verificationStatus: "Simulated & Verified",
    featured: false,
    tags: ["Solar", "MPPT", "Power Electronics", "Buck Converter", "Energy"],
    componentsPreview: [
      { name: "Arduino Uno R3", type: "Microcontroller", count: 1, componentId: "arduino-uno" },
      { name: "LM2596 DC-DC Buck Converter", type: "Power", count: 1, componentId: "lm2596-buck" },
      { name: "Radial Electrolytic Capacitor (100\xB5F)", type: "Passives", count: 3, componentId: "capacitor" },
      { name: "Metal Film Resistors (10k\u03A9)", type: "Passives", count: 4, componentId: "resistor" },
      { name: "0.96 inch I2C OLED Display", type: "Display", count: 1, componentId: "oled-096" },
      { name: "Dupont Jumper Wires", type: "Prototyping", count: 1, componentId: "jumper-wires" }
    ],
    requiredTools: ["Digital Multimeter (2x for simultaneous V/I)", "Oscilloscope", "Soldering Station"],
    circuitDescription: "Solar panel voltage sensed via 10:1 resistor divider on A0; current sensed via shunt on A1. Battery voltage sensed on A2. PWM output pin D9 drives the switching stage through a gate driver.",
    assemblySteps: [
      {
        stepNumber: 1,
        title: "Voltage Divider Calibration",
        instruction: "Build precision 1% resistor dividers to step down the 22V open-circuit solar voltage to under 5V for the Arduino ADC."
      },
      {
        stepNumber: 2,
        title: "P&O Algorithm Implementation",
        instruction: "Program the perturb-and-observe loop to compare instantaneous power (V*I) against the prior cycle and adjust PWM duty cycle up or down accordingly."
      }
    ],
    sourceCode: {
      language: "cpp",
      filename: "MPPT_PerturbObserve.ino",
      libraries: ["Arduino.h"],
      code: `float lastPower = 0.0;
int pwmDuty = 128; // Start at 50% duty
const int PWM_PIN = 9;

void setup() {
  pinMode(PWM_PIN, OUTPUT);
  analogWrite(PWM_PIN, pwmDuty);
}

void loop() {
  float v = (analogRead(A0) * 5.0 / 1024.0) * 5.0; // Scaled solar voltage
  float i = (analogRead(A1) * 5.0 / 1024.0) * 2.0; // Scaled current
  float power = v * i;

  if (power > lastPower) {
    pwmDuty = constrain(pwmDuty + 2, 20, 240);
  } else {
    pwmDuty = constrain(pwmDuty - 2, 20, 240);
  }
  analogWrite(PWM_PIN, pwmDuty);
  lastPower = power;
  delay(100);
}`
    },
    testingInstructions: ["Connect a variable bench DC power supply to simulate changing solar irradiance curves."],
    troubleshooting: [{ issue: "Controller oscillates wildly around the MPP", cause: "Perturbation step size too large", solution: "Reduce the duty cycle step size from 2 to 1 and increase sampling delay to 250ms." }],
    safetyNotes: ["Never connect battery terminals backwards; reverse polarity will instantly destroy power MOSFETs."],
    sources: [{ title: "IEEE Transactions on Power Electronics (MPPT P&O Analysis)", url: "https://ieeexplore.ieee.org" }]
  },
  // ─── 11. IOT & COMMUNICATION: LORA ENVIRONMENTAL NODE ───
  {
    id: "lora-environmental-node",
    title: "LoRa Long-Range Environmental Node",
    slug: "lora-long-range-environmental-node",
    disciplineId: "iot",
    disciplineName: "IoT & Communication",
    difficulty: "Intermediate",
    difficultyBadge: "Medium",
    subtitle: "Low-power kilometer-range sub-GHz telemetry transceiver communicating micro-climate metrics to gateway",
    shortDescription: "Kilometer-range sub-GHz environmental sensor node with deep sleep battery longevity.",
    description: "A kilometer-range IoT telemetry beacon that transmits environmental telemetry over sub-GHz LoRa radio bands. Powered by an ESP32 or RP2040 and an NRF24L01/LoRa transceiver module, it wakes intermittently to package atmospheric metrics into lightweight binary payloads.",
    estimatedTime: "8 - 12 hours",
    estimatedCost: "$34 - $46 USD",
    imageUrl: "/assets/projects/lora_environmental_node.jpg",
    imageAlt: "LoRa long range wireless environmental radio telemetry sensor node",
    verificationStatus: "Simulated & Verified",
    featured: false,
    tags: ["LoRa", "Telemetry", "Wireless", "Sensors", "Long Range"],
    componentsPreview: [
      { name: "ESP32 DevKit WROOM", type: "Microcontroller", count: 1, componentId: "esp32" },
      { name: "BME280 Environmental Sensor", type: "Sensor", count: 1, componentId: "bme280" },
      { name: "NRF24L01+ Wireless Transceiver", type: "Communication", count: 1, componentId: "nrf24l01" },
      { name: "TP4056 1A Li-Ion Charger", type: "Power", count: 1, componentId: "tp4056-charger" },
      { name: "Radial Electrolytic Capacitor (100\xB5F)", type: "Passives", count: 1, componentId: "capacitor" }
    ],
    requiredTools: ["Soldering Station", "Multimeter", "Sub-GHz / 2.4GHz Antenna"],
    circuitDescription: "ESP32 SPI bus connects to radio module (SCK GPIO18, MISO GPIO19, MOSI GPIO23, CS GPIO5). I2C bus connects to BME280 (SDA GPIO21, SCL GPIO22).",
    assemblySteps: [
      {
        stepNumber: 1,
        title: "SPI Radio Bus Decoupling",
        instruction: "Solder a 100\xB5F electrolytic capacitor directly across the radio module VCC and GND pins to absorb burst transmission current spikes."
      }
    ],
    sourceCode: {
      language: "cpp",
      filename: "LoRa_Node.ino",
      libraries: ["SPI.h", "RF24.h"],
      code: `#include <SPI.h>
#include <RF24.h>

RF24 radio(4, 5); // CE, CSN
const byte address[6] = "00001";

struct DataPacket {
  float temp;
  float humidity;
  float pressure;
};

void setup() {
  radio.begin();
  radio.openWritingPipe(address);
  radio.setPALevel(RF24_PA_HIGH);
  radio.stopListening();
}

void loop() {
  DataPacket packet = { 24.5, 55.0, 1013.2 };
  radio.write(&packet, sizeof(packet));
  delay(10000);
}`
    },
    testingInstructions: ["Verify packets received on gateway console from a distance of 100 meters."],
    troubleshooting: [{ issue: "Radio fails to initialize (radio.begin() returns false)", cause: "Insufficient 3.3V current during radio boot", solution: "Ensure power is drawn from a 3.3V rail capable of at least 150mA with a decoupling capacitor." }],
    safetyNotes: ["Never operate RF modules without an antenna attached; transmission without antenna can destroy the RF amplifier."],
    sources: [{ title: "Semtech LoRa Modulation Basics", url: "https://www.semtech.com" }]
  },
  // ─── 12. STRUCTURAL: STRUCTURAL VIBRATION MONITOR ───
  {
    id: "structural-vibration-monitor",
    title: "Structural Vibration & Tilt Telemetry Monitor",
    slug: "structural-vibration-tilt-monitor",
    disciplineId: "civil",
    disciplineName: "Civil & Structural Engineering",
    difficulty: "Intermediate",
    difficultyBadge: "Medium",
    subtitle: "High-frequency tri-axial accelerometer strain and harmonic resonance monitor for civil bridges and trusses",
    shortDescription: "High-frequency tri-axial accelerometer strain and harmonic resonance monitor for structural safety.",
    description: "An infrastructure safety monitoring node that attaches to civil engineering structures (bridges, cranes, trusses, and retaining walls) to log mechanical vibration frequencies and detect tilt deviation. Using an MPU-6050 accelerometer, it computes real-time Fast Fourier Transforms (FFT) to flag structural resonance shifts.",
    estimatedTime: "10 - 14 hours",
    estimatedCost: "$30 - $44 USD",
    imageUrl: "/assets/projects/structural_vibration_monitor.jpg",
    imageAlt: "Industrial vibration and tilt telemetry sensor box bolted onto structural steel beam",
    verificationStatus: "Simulated & Verified",
    featured: false,
    tags: ["Civil Engineering", "Structural Health", "FFT", "Vibration", "Safety"],
    componentsPreview: [
      { name: "ESP32 DevKit WROOM", type: "Microcontroller", count: 1, componentId: "esp32" },
      { name: "MPU-6050 6-DoF Accelerometer & Gyro", type: "Sensor", count: 1, componentId: "mpu6050" },
      { name: "0.96 inch I2C OLED Display", type: "Display", count: 1, componentId: "oled-096" },
      { name: "Metal Film Resistors (10k\u03A9)", type: "Passives", count: 2, componentId: "resistor" },
      { name: "Solderless Half-Size Breadboard", type: "Prototyping", count: 1, componentId: "breadboard" }
    ],
    requiredTools: ["Bolting Bracket", "Multimeter", "Oscilloscope or Serial Plotter"],
    circuitDescription: 'MPU-6050 and 0.96" OLED share the ESP32 hardware I2C bus: SDA (GPIO21) and SCL (GPIO22). MPU-6050 INT pin is connected to GPIO19 for hardware motion threshold interrupts.',
    assemblySteps: [
      {
        stepNumber: 1,
        title: "Rigid Mechanical Coupling",
        instruction: "Bolt the sensor rigidly to the beam structure; mechanical compliance or soft tape will severely dampen high-frequency harmonic signals."
      }
    ],
    sourceCode: {
      language: "cpp",
      filename: "StructuralFFT_Vibration.ino",
      libraries: ["Wire.h", "MPU6050.h"],
      code: `#include <Wire.h>

const int MPU_ADDR = 0x68;

void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22);
  Wire.beginTransmission(MPU_ADDR);
  Wire.write(0x6B); // Power management register
  Wire.write(0);    // Wake up MPU-6050
  Wire.endTransmission(true);
}

void loop() {
  Wire.beginTransmission(MPU_ADDR);
  Wire.write(0x3B); // Starting register for accelerometer data
  Wire.endTransmission(false);
  Wire.requestFrom(MPU_ADDR, 6, true);

  int16_t AcX = Wire.read() << 8 | Wire.read();
  int16_t AcY = Wire.read() << 8 | Wire.read();
  int16_t AcZ = Wire.read() << 8 | Wire.read();

  float ax = AcX / 16384.0;
  float ay = AcY / 16384.0;
  float az = AcZ / 16384.0;

  Serial.printf(">accel_x:%.3f,accel_y:%.3f,accel_z:%.3f
", ax, ay, az);
  delay(10); // 100Hz sampling
}`
    },
    testingInstructions: ["Tap the structural beam with a rubber mallet and observe the transient impulse ringdown on the Arduino Serial Plotter."],
    troubleshooting: [{ issue: "Z-axis reads 0g instead of 1g at rest", cause: "Sensor uncalibrated or scaled incorrectly", solution: "Ensure accelerometer full-scale range is set to \xB12g (16384 LSB/g)." }],
    safetyNotes: ["Do not attempt to bolt test nodes onto high-voltage transmission towers or active railway tracks."],
    sources: [{ title: "ASCE Journal of Structural Engineering (Health Monitoring Protocols)", url: "https://ascelibrary.org" }]
  }
];
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  ALL_COMPONENTS,
  ALL_PROJECTS,
  COMPONENT_CATEGORIES,
  DISCIPLINES,
  SIMULATION_MODULES
});
