import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import fs from 'node:fs';
import path from 'node:path';

// Polyfill FileReader for Node.js GLTFExporter binary export
if (typeof FileReader === 'undefined') {
  global.FileReader = class FileReader {
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then(buf => {
        this.result = buf;
        if (this.onloadend) this.onloadend();
      });
    }
    readAsDataURL(blob) {
      blob.arrayBuffer().then(buf => {
        this.result = 'data:' + blob.type + ';base64,' + Buffer.from(buf).toString('base64');
        if (this.onloadend) this.onloadend();
      });
    }
  };
}

console.log('Generating realistic Arduino Uno R3 GLB asset...');

// Model Root Group
const root = new THREE.Group();
root.name = 'Arduino_Uno_R3';

// -----------------------------------------------------------------------------
// Materials
// -----------------------------------------------------------------------------
const pcbMat = new THREE.MeshStandardMaterial({
  color: 0x00878a, // Arduino teal solder mask
  roughness: 0.35,
  metalness: 0.05,
  name: 'mat_pcb_teal'
});

const silverMetalMat = new THREE.MeshStandardMaterial({
  color: 0xd4d4d8,
  metalness: 0.92,
  roughness: 0.22,
  name: 'mat_silver_metal'
});

const goldMetalMat = new THREE.MeshStandardMaterial({
  color: 0xeab308,
  metalness: 0.95,
  roughness: 0.20,
  name: 'mat_gold_pin'
});

const blackPlasticMat = new THREE.MeshStandardMaterial({
  color: 0x18181b,
  roughness: 0.65,
  metalness: 0.1,
  name: 'mat_black_plastic'
});

const icEpoxyMat = new THREE.MeshStandardMaterial({
  color: 0x141416,
  roughness: 0.40,
  metalness: 0.15,
  name: 'mat_ic_epoxy'
});

const darkCavityMat = new THREE.MeshStandardMaterial({
  color: 0x09090b,
  roughness: 0.85,
  name: 'mat_dark_cavity'
});

const whiteInsulatorMat = new THREE.MeshStandardMaterial({
  color: 0xf4f4f5,
  roughness: 0.50,
  name: 'mat_white_nylon'
});

const silkWhiteMat = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.60,
  metalness: 0.0,
  name: 'mat_silk_white'
});

const capBlueMat = new THREE.MeshStandardMaterial({
  color: 0x1e3a8a, // Deep blue capacitor sleeve
  roughness: 0.35,
  metalness: 0.15,
  name: 'mat_cap_blue'
});

const redPlungerMat = new THREE.MeshStandardMaterial({
  color: 0xef4444,
  roughness: 0.40,
  name: 'mat_red_button'
});

const ledLensGreen = new THREE.MeshStandardMaterial({
  color: 0x15803d,
  roughness: 0.25,
  metalness: 0.1,
  name: 'mat_led_green'
});

const ledLensAmber = new THREE.MeshStandardMaterial({
  color: 0xd97706,
  roughness: 0.25,
  metalness: 0.1,
  name: 'mat_led_amber'
});

const ledLensYellow = new THREE.MeshStandardMaterial({
  color: 0xeab308,
  roughness: 0.25,
  metalness: 0.1,
  name: 'mat_led_yellow'
});

// -----------------------------------------------------------------------------
// 1. PCB Board Geometry
// Proportions: 6.86 cm (X) x 0.20 cm (Y) x 5.34 cm (Z), centered at origin
// Base rests at y = 0, top of board at y = 0.20
// -----------------------------------------------------------------------------
const pcbGeo = new THREE.BoxGeometry(6.86, 0.20, 5.34);
const pcbMesh = new THREE.Mesh(pcbGeo, pcbMat);
pcbMesh.name = 'PCB_Board';
pcbMesh.position.set(0, 0.10, 0);
pcbMesh.castShadow = true;
pcbMesh.receiveShadow = true;
root.add(pcbMesh);

// Solder Pad Rings for 4 Standard Mounting Holes
const mountingHoleCoords = [
  [-1.93, 2.16],  // Near DC jack
  [-1.93, -2.16], // Near USB
  [3.17, 1.83],   // Bottom right
  [3.17, -0.96]   // Top right
];

const padRingGeo = new THREE.RingGeometry(0.16, 0.28, 24);
padRingGeo.rotateX(-Math.PI / 2);
const holeGeo = new THREE.CircleGeometry(0.16, 24);
holeGeo.rotateX(-Math.PI / 2);

mountingHoleCoords.forEach(([hx, hz], idx) => {
  const padRing = new THREE.Mesh(padRingGeo, silverMetalMat);
  padRing.name = `MountingPad_${idx + 1}`;
  padRing.position.set(hx, 0.202, hz);
  root.add(padRing);

  const holeMesh = new THREE.Mesh(holeGeo, darkCavityMat);
  holeMesh.name = `MountingHole_${idx + 1}`;
  holeMesh.position.set(hx, 0.203, hz);
  root.add(holeMesh);
});

// -----------------------------------------------------------------------------
// 2. Silkscreen Embellishments (3D Geometry Details on Top Face y = 0.202)
// -----------------------------------------------------------------------------
const silkGroup = new THREE.Group();
silkGroup.name = 'Silkscreen_Decorations';

// Silkscreen Border Lines
const borderGeo = new THREE.BoxGeometry(6.60, 0.005, 0.03);
const bTop = new THREE.Mesh(borderGeo, silkWhiteMat);
bTop.position.set(0, 0.202, -2.55);
silkGroup.add(bTop);

const bBot = new THREE.Mesh(borderGeo, silkWhiteMat);
bBot.position.set(0, 0.202, 2.55);
silkGroup.add(bBot);

const sideBorderGeo = new THREE.BoxGeometry(0.03, 0.005, 5.10);
const bLeft = new THREE.Mesh(sideBorderGeo, silkWhiteMat);
bLeft.position.set(-3.30, 0.202, 0);
silkGroup.add(bLeft);

const bRight = new THREE.Mesh(sideBorderGeo, silkWhiteMat);
bRight.position.set(3.30, 0.202, 0);
silkGroup.add(bRight);

// IC Footprint Silk Frame
const icSilkGeo = new THREE.BoxGeometry(3.60, 0.005, 0.96);
const icSilkInner = new THREE.BoxGeometry(3.52, 0.006, 0.88);
const icFrame = new THREE.Mesh(new THREE.BoxGeometry(3.60, 0.005, 0.03), silkWhiteMat);
icFrame.position.set(0.60, 0.202, 0.42);
silkGroup.add(icFrame);
const icFrame2 = new THREE.Mesh(new THREE.BoxGeometry(3.60, 0.005, 0.03), silkWhiteMat);
icFrame2.position.set(0.60, 0.202, 1.38);
silkGroup.add(icFrame2);

// Header Separator Silks
const headerLineGeo = new THREE.BoxGeometry(0.03, 0.005, 0.35);
const hSep1 = new THREE.Mesh(headerLineGeo, silkWhiteMat);
hSep1.position.set(0.35, 0.202, -2.35);
silkGroup.add(hSep1);

const hSep2 = new THREE.Mesh(headerLineGeo, silkWhiteMat);
hSep2.position.set(0.20, 0.202, 2.35);
silkGroup.add(hSep2);

root.add(silkGroup);

// -----------------------------------------------------------------------------
// 3. Female Header Strips & Gold Socket Pin Contacts
// -----------------------------------------------------------------------------
function createDetailedHeaderStrip(pinCount, startX, pitch, zPos, stripName) {
  const stripGroup = new THREE.Group();
  stripGroup.name = stripName;

  const length = pinCount * pitch;
  const centerX = startX + (length - pitch) / 2;

  // Outer Black Plastic Housing
  const bodyGeo = new THREE.BoxGeometry(length, 0.60, 0.26);
  const body = new THREE.Mesh(bodyGeo, blackPlasticMat);
  body.position.set(centerX, 0.50, zPos);
  body.castShadow = true;
  stripGroup.add(body);

  // Individual Pin Socket Holes and Gold Cavities
  const holeGeo = new THREE.BoxGeometry(0.12, 0.02, 0.12);
  const goldContactGeo = new THREE.BoxGeometry(0.06, 0.02, 0.06);

  for (let i = 0; i < pinCount; i++) {
    const px = startX + i * pitch;
    // Dark Hole Rim at top face y = 0.801
    const hole = new THREE.Mesh(holeGeo, darkCavityMat);
    hole.position.set(px, 0.801, zPos);
    stripGroup.add(hole);

    // Gold Pin Clip inside socket
    const goldClip = new THREE.Mesh(goldContactGeo, goldMetalMat);
    goldClip.position.set(px, 0.76, zPos);
    stripGroup.add(goldClip);
  }

  return stripGroup;
}

// Canonical Header Strips:
// Top Digital: 10-pin + 8-pin at Z = -2.35
const top10 = createDetailedHeaderStrip(10, -1.60, 0.254, -2.35, 'Header_Digital_10Pin');
root.add(top10);

const top8 = createDetailedHeaderStrip(8, 0.90, 0.254, -2.35, 'Header_Digital_8Pin');
root.add(top8);

// Bottom Power & Analog: 8-pin + 6-pin at Z = +2.35
const bot8 = createDetailedHeaderStrip(8, -1.60, 0.254, 2.35, 'Header_Power_8Pin');
root.add(bot8);

const bot6 = createDetailedHeaderStrip(6, 0.50, 0.254, 2.35, 'Header_Analog_6Pin');
root.add(bot6);

// -----------------------------------------------------------------------------
// 4. USB Type-B Metal Receptacle
// -----------------------------------------------------------------------------
const usbGroup = new THREE.Group();
usbGroup.name = 'USB_TypeB_Receptacle';

// Main Metal Shroud with Realistic Dimensions (1.6cm L x 1.1cm H x 1.2cm W)
const usbShroud = new THREE.Mesh(
  new THREE.BoxGeometry(1.60, 1.10, 1.20),
  silverMetalMat
);
usbShroud.castShadow = true;
usbGroup.add(usbShroud);

// Ground Retaining Spring Clips on Top and Side
const usbClipGeo = new THREE.BoxGeometry(0.40, 0.06, 0.20);
const usbClipTop = new THREE.Mesh(usbClipGeo, silverMetalMat);
usbClipTop.position.set(0.10, 0.56, 0);
usbGroup.add(usbClipTop);

// Dark Inner Receptacle Cavity
const usbCavity = new THREE.Mesh(
  new THREE.BoxGeometry(0.25, 0.80, 0.90),
  darkCavityMat
);
usbCavity.position.set(-0.72, 0, 0);
usbGroup.add(usbCavity);

// White Plastic Nylon Tongue Insulator
const usbTongue = new THREE.Mesh(
  new THREE.BoxGeometry(0.60, 0.16, 0.65),
  whiteInsulatorMat
);
usbTongue.position.set(-0.45, 0.12, 0);
usbGroup.add(usbTongue);

// 4 Gold Spring Contacts inside USB
for (let p = 0; p < 4; p++) {
  const pZ = -0.22 + p * 0.15;
  const pin = new THREE.Mesh(
    new THREE.BoxGeometry(0.35, 0.04, 0.04),
    goldMetalMat
  );
  pin.position.set(-0.45, 0.03, pZ);
  usbGroup.add(pin);
}

usbGroup.position.set(-2.85, 0.65, -1.50);
root.add(usbGroup);

// -----------------------------------------------------------------------------
// 5. DC Power Barrel Jack (5.5mm / 2.1mm)
// -----------------------------------------------------------------------------
const jackGroup = new THREE.Group();
jackGroup.name = 'DC_Barrel_Jack';

// Outer Jack Body
const jackBody = new THREE.Mesh(
  new THREE.BoxGeometry(1.40, 1.10, 0.90),
  blackPlasticMat
);
jackBody.castShadow = true;
jackGroup.add(jackBody);

// Cylindrical Inner Jack Bore
const jackBore = new THREE.Mesh(
  new THREE.CylinderGeometry(0.32, 0.32, 0.30, 24),
  darkCavityMat
);
jackBore.rotation.z = Math.PI / 2;
jackBore.position.set(-0.60, 0, 0);
jackGroup.add(jackBore);

// Center 2.1mm Pin
const centerPin = new THREE.Mesh(
  new THREE.CylinderGeometry(0.08, 0.08, 0.45, 16),
  silverMetalMat
);
centerPin.rotation.z = Math.PI / 2;
centerPin.position.set(-0.50, 0, 0);
jackGroup.add(centerPin);

jackGroup.position.set(-2.85, 0.65, 1.70);
root.add(jackGroup);

// -----------------------------------------------------------------------------
// 6. ATmega328P DIP-28 Microcontroller IC & Dual-Wipe Socket
// -----------------------------------------------------------------------------
const mcuGroup = new THREE.Group();
mcuGroup.name = 'ATmega328P_MCU';

// DIP-28 Socket Base
const socketBase = new THREE.Mesh(
  new THREE.BoxGeometry(3.55, 0.12, 0.94),
  blackPlasticMat
);
socketBase.position.set(0, -0.10, 0);
mcuGroup.add(socketBase);

// DIP-28 IC Molded Body
const icBody = new THREE.Mesh(
  new THREE.BoxGeometry(3.50, 0.24, 0.88),
  icEpoxyMat
);
icBody.castShadow = true;
mcuGroup.add(icBody);

// Pin 1 Indexing Semicircular Notch on Left
const icNotch = new THREE.Mesh(
  new THREE.CylinderGeometry(0.12, 0.12, 0.26, 16, 1, false, 0, Math.PI),
  blackPlasticMat
);
icNotch.rotation.y = -Math.PI / 2;
icNotch.position.set(-1.75, 0.02, 0);
mcuGroup.add(icNotch);

// 28 Metallic Silver IC Pins (14 top, 14 bottom)
const icPinGeo = new THREE.BoxGeometry(0.05, 0.20, 0.12);
for (let i = 0; i < 14; i++) {
  const px = -1.50 + i * 0.23;
  // Top row pin
  const pTop = new THREE.Mesh(icPinGeo, silverMetalMat);
  pTop.position.set(px, -0.08, -0.48);
  mcuGroup.add(pTop);
  // Bottom row pin
  const pBot = new THREE.Mesh(icPinGeo, silverMetalMat);
  pBot.position.set(px, -0.08, 0.48);
  mcuGroup.add(pBot);
}

// Laser Etched Label Strip on Top Face
const labelStrip = new THREE.Mesh(
  new THREE.BoxGeometry(2.40, 0.01, 0.35),
  new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.5 })
);
labelStrip.position.set(0.10, 0.13, 0);
mcuGroup.add(labelStrip);

mcuGroup.position.set(0.60, 0.36, 0.90);
root.add(mcuGroup);

// -----------------------------------------------------------------------------
// 7. 16 MHz Crystal Oscillator (HC-49/S Can Package)
// -----------------------------------------------------------------------------
const crystalGroup = new THREE.Group();
crystalGroup.name = 'Crystal_16MHz';

const canBody = new THREE.Mesh(
  new THREE.CylinderGeometry(0.18, 0.18, 0.65, 20),
  silverMetalMat
);
canBody.rotation.z = Math.PI / 2;
canBody.castShadow = true;
crystalGroup.add(canBody);

// Metal Base Flange
const canFlange = new THREE.Mesh(
  new THREE.BoxGeometry(0.70, 0.04, 0.38),
  silverMetalMat
);
canFlange.position.set(0, -0.14, 0);
crystalGroup.add(canFlange);

crystalGroup.position.set(-0.80, 0.30, 0.15);
root.add(crystalGroup);

// -----------------------------------------------------------------------------
// 8. AMS1117 5.0V Voltage Regulator (SOT-223)
// -----------------------------------------------------------------------------
const regGroup = new THREE.Group();
regGroup.name = 'Regulator_AMS1117';

// Plastic Body
const regBody = new THREE.Mesh(
  new THREE.BoxGeometry(0.65, 0.18, 0.42),
  icEpoxyMat
);
regBody.castShadow = true;
regGroup.add(regBody);

// Metal Heat Sink Cooling Tab
const regTab = new THREE.Mesh(
  new THREE.BoxGeometry(0.30, 0.05, 0.35),
  silverMetalMat
);
regTab.position.set(-0.40, -0.04, 0);
regGroup.add(regTab);

// 3 Terminal Leads
for (let l = 0; l < 3; l++) {
  const lZ = -0.12 + l * 0.12;
  const lead = new THREE.Mesh(
    new THREE.BoxGeometry(0.20, 0.04, 0.06),
    silverMetalMat
  );
  lead.position.set(0.38, -0.06, lZ);
  regGroup.add(lead);
}

regGroup.position.set(-1.80, 0.28, 1.00);
root.add(regGroup);

// -----------------------------------------------------------------------------
// 9. Aluminum Electrolytic Filter Capacitors (47uF Cans)
// -----------------------------------------------------------------------------
function createElectrolyticCap(name, x, z) {
  const capGroup = new THREE.Group();
  capGroup.name = name;

  // Blue Cylindrical Sleeve
  const sleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.30, 0.30, 0.70, 20),
    capBlueMat
  );
  sleeve.position.set(0, 0.35, 0);
  sleeve.castShadow = true;
  capGroup.add(sleeve);

  // Scored Silver Top Aluminum Vent
  const capTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.29, 0.29, 0.04, 20),
    silverMetalMat
  );
  capTop.position.set(0, 0.71, 0);
  capGroup.add(capTop);

  // Negative Polarity Stripe
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.65, 0.12),
    silkWhiteMat
  );
  stripe.position.set(0.28, 0.35, 0);
  capGroup.add(stripe);

  capGroup.position.set(x, 0.20, z);
  return capGroup;
}

root.add(createElectrolyticCap('Capacitor_Input_47uF', -1.50, 1.85));
root.add(createElectrolyticCap('Capacitor_Output_47uF', -1.15, 1.05));

// -----------------------------------------------------------------------------
// 10. Tactile Reset Switch
// -----------------------------------------------------------------------------
const btnGroup = new THREE.Group();
btnGroup.name = 'Reset_Button';

// Metal Base Bracket
const btnBase = new THREE.Mesh(
  new THREE.BoxGeometry(0.45, 0.20, 0.45),
  silverMetalMat
);
btnBase.position.set(0, 0.10, 0);
btnGroup.add(btnBase);

// Red Round Actuator Plunger
const btnPlunger = new THREE.Mesh(
  new THREE.CylinderGeometry(0.12, 0.12, 0.16, 16),
  redPlungerMat
);
btnPlunger.position.set(0, 0.24, 0);
btnGroup.add(btnPlunger);

// 4 Corner Solder Legs
const legGeo = new THREE.BoxGeometry(0.10, 0.05, 0.06);
[[-0.24, -0.18], [-0.24, 0.18], [0.24, -0.18], [0.24, 0.18]].forEach(([lx, lz]) => {
  const leg = new THREE.Mesh(legGeo, silverMetalMat);
  leg.position.set(lx, 0.02, lz);
  btnGroup.add(leg);
});

btnGroup.position.set(-2.90, 0.20, -2.35);
root.add(btnGroup);

// -----------------------------------------------------------------------------
// 11. Dual ICSP Male Pin Headers (2x3 Gold Pins)
// -----------------------------------------------------------------------------
function createIcspHeader(name, x, z) {
  const icspGroup = new THREE.Group();
  icspGroup.name = name;

  // Black Plastic Shroud Base
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.12, 0.50),
    blackPlasticMat
  );
  base.position.set(0, 0.06, 0);
  icspGroup.add(base);

  // 6 Gold Square Pins
  const pinGeo = new THREE.BoxGeometry(0.06, 0.40, 0.06);
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const pin = new THREE.Mesh(pinGeo, goldMetalMat);
      pin.position.set(-0.254 + c * 0.254, 0.22, -0.127 + r * 0.254);
      icspGroup.add(pin);
    }
  }

  icspGroup.position.set(x, 0.20, z);
  return icspGroup;
}

root.add(createIcspHeader('ICSP_Main_MCU', 2.80, 0.00));
root.add(createIcspHeader('ICSP_USB_Serial', -2.60, -0.30));

// -----------------------------------------------------------------------------
// 12. ATmega16U2 USB Interface Chip (QFN-32)
// -----------------------------------------------------------------------------
const usbChip = new THREE.Mesh(
  new THREE.BoxGeometry(0.70, 0.12, 0.70),
  icEpoxyMat
);
usbChip.name = 'ATmega16U2_QFN';
usbChip.position.set(-1.40, 0.26, -0.80);
usbChip.castShadow = true;
root.add(usbChip);

// Pin 1 Dot
const pin1Dot = new THREE.Mesh(
  new THREE.CircleGeometry(0.04, 12),
  goldMetalMat
);
pin1Dot.rotation.x = -Math.PI / 2;
pin1Dot.position.set(-1.65, 0.321, -1.05);
root.add(pin1Dot);

// -----------------------------------------------------------------------------
// 13. SMD Status LEDs (0805 Package)
// -----------------------------------------------------------------------------
function createSmdLed(name, x, z, lensMat) {
  const ledGroup = new THREE.Group();
  ledGroup.name = name;

  // Ceramic Package Body
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.20, 0.08, 0.12),
    whiteInsulatorMat
  );
  body.position.set(0, 0.04, 0);
  ledGroup.add(body);

  // Colored Lens
  const lens = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.06, 0.08),
    lensMat
  );
  lens.position.set(0, 0.09, 0);
  ledGroup.add(lens);

  // Silver End Solder Terminals
  const termGeo = new THREE.BoxGeometry(0.04, 0.08, 0.12);
  const t1 = new THREE.Mesh(termGeo, silverMetalMat);
  t1.position.set(-0.09, 0.04, 0);
  ledGroup.add(t1);
  const t2 = new THREE.Mesh(termGeo, silverMetalMat);
  t2.position.set(0.09, 0.04, 0);
  ledGroup.add(t2);

  ledGroup.position.set(x, 0.20, z);
  return ledGroup;
}

root.add(createSmdLed('LED_ON_Power', 2.40, 0.30, ledLensGreen));
root.add(createSmdLed('LED_L_Pin13', -0.80, -1.60, ledLensAmber));
root.add(createSmdLed('LED_TX_Serial', 1.80, -0.40, ledLensYellow));
root.add(createSmdLed('LED_RX_Serial', 1.80, -0.80, ledLensYellow));

// -----------------------------------------------------------------------------
// 14. Passive SMD Resistors and Ceramic Capacitors across PCB
// -----------------------------------------------------------------------------
const passivePositions = [
  [-1.0, 0.20, -0.8],
  [-1.2, 0.20, -1.2],
  [-0.6, 0.20, -1.0],
  [-0.4, 0.20, -1.4],
  [1.4, 0.20, -0.4],
  [1.4, 0.20, -0.8],
  [2.1, 0.20, 0.3],
  [-1.5, 0.20, 0.4],
  [-0.3, 0.20, 0.2],
  [0.2, 0.20, -0.2]
];

const smdGeo = new THREE.BoxGeometry(0.16, 0.06, 0.08);
passivePositions.forEach(([px, py, pz], idx) => {
  const smd = new THREE.Mesh(smdGeo, blackPlasticMat);
  smd.name = `SMD_Passive_${idx + 1}`;
  smd.position.set(px, py + 0.03, pz);
  root.add(smd);
});

// -----------------------------------------------------------------------------
// 15. All 24 Canonical Arduino Pins as Explicit Named Anchor Nodes
// Coordinates match DEDICATED_3D_ARDUINO_PINS and workshop-3d relPos exactly
// -----------------------------------------------------------------------------
const CANONICAL_PINS = [
  // Power & Analog Header (Z = +2.35)
  { id: '3v3', name: '3.3V Power Rail', type: 'power', voltage: '3.3V', relPos: [-1.6, 0.5, 2.35] },
  { id: '5v', name: '5V Power Rail', type: 'power', voltage: '5V', relPos: [-1.2, 0.5, 2.35] },
  { id: 'gnd1', name: 'GND (Power)', type: 'ground', voltage: '0V', relPos: [-0.8, 0.5, 2.35] },
  { id: 'gnd2', name: 'GND (Aux)', type: 'ground', voltage: '0V', relPos: [-0.4, 0.5, 2.35] },
  { id: 'vin', name: 'VIN (7-12V)', type: 'power', voltage: '7-12V', relPos: [0.0, 0.5, 2.35] },
  { id: 'a0', name: 'Analog In A0', type: 'analog', relPos: [0.5, 0.5, 2.35] },
  { id: 'a1', name: 'Analog In A1', type: 'analog', relPos: [0.75, 0.5, 2.35] },
  { id: 'a2', name: 'Analog In A2', type: 'analog', relPos: [1.0, 0.5, 2.35] },
  { id: 'a3', name: 'Analog In A3', type: 'analog', relPos: [1.25, 0.5, 2.35] },
  { id: 'a4_sda', name: 'Analog In A4 (SDA)', type: 'analog', relPos: [1.5, 0.5, 2.35] },
  { id: 'a5_scl', name: 'Analog In A5 (SCL)', type: 'analog', relPos: [1.75, 0.5, 2.35] },

  // Digital Header (Z = -2.35)
  { id: 'd13', name: 'Digital D13 (Builtin LED)', type: 'digital', relPos: [-1.6, 0.5, -2.35] },
  { id: 'd12', name: 'Digital D12', type: 'digital', relPos: [-1.4, 0.5, -2.35] },
  { id: 'd11', name: 'Digital D11 (PWM~)', type: 'pwm', relPos: [-1.2, 0.5, -2.35] },
  { id: 'gnd_top', name: 'GND (Digital)', type: 'ground', voltage: '0V', relPos: [-1.0, 0.5, -2.35] },
  { id: 'd10', name: 'Digital D10 (PWM~)', type: 'pwm', relPos: [0.15, 0.5, -2.35] },
  { id: 'd9_pwm', name: 'Digital D9 (PWM~)', type: 'pwm', relPos: [0.4, 0.5, -2.35] },
  { id: 'd8', name: 'Digital D8', type: 'digital', relPos: [0.65, 0.5, -2.35] },
  { id: 'd7', name: 'Digital D7', type: 'digital', relPos: [0.9, 0.5, -2.35] },
  { id: 'd6_pwm', name: 'Digital D6 (PWM~)', type: 'pwm', relPos: [1.15, 0.5, -2.35] },
  { id: 'd5_pwm', name: 'Digital D5 (PWM~)', type: 'pwm', relPos: [1.4, 0.5, -2.35] },
  { id: 'd4', name: 'Digital D4', type: 'digital', relPos: [1.65, 0.5, -2.35] },
  { id: 'd3', name: 'Digital D3 (PWM~)', type: 'pwm', relPos: [1.9, 0.5, -2.35] },
  { id: 'd2', name: 'Digital D2', type: 'digital', relPos: [2.15, 0.5, -2.35] }
];

const pinAnchorsGroup = new THREE.Group();
pinAnchorsGroup.name = 'PinAnchors';

CANONICAL_PINS.forEach((pin) => {
  const anchor = new THREE.Object3D();
  anchor.name = `pin_${pin.id}`;
  anchor.position.set(pin.relPos[0], pin.relPos[1], pin.relPos[2]);
  pinAnchorsGroup.add(anchor);
});
root.add(pinAnchorsGroup);

// -----------------------------------------------------------------------------
// Calculate Model Statistics
// -----------------------------------------------------------------------------
let triangleCount = 0;
let meshCount = 0;
root.traverse((child) => {
  if (child.isMesh && child.geometry) {
    meshCount++;
    const geo = child.geometry;
    if (geo.index) {
      triangleCount += geo.index.count / 3;
    } else if (geo.attributes.position) {
      triangleCount += geo.attributes.position.count / 3;
    }
  }
});

console.log(`Model generated: ${meshCount} meshes, ${triangleCount} triangles.`);

// Ensure target directories exist
const outputDir = path.resolve('public/assets/models');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

// -----------------------------------------------------------------------------
// Export to GLB
// -----------------------------------------------------------------------------
const glbFilePath = path.join(outputDir, 'arduino_uno_r3.glb');
const exporter = new GLTFExporter();

const glbBuffer = await new Promise((resolve, reject) => {
  exporter.parse(
    root,
    (gltf) => resolve(Buffer.from(gltf)),
    (err) => reject(err),
    {
      binary: true,
      embedImages: true,
      includeCustomExtensions: true
    }
  );
});

fs.writeFileSync(glbFilePath, glbBuffer);
console.log(`GLB model saved: ${glbFilePath} (${glbBuffer.length} bytes)`);

// -----------------------------------------------------------------------------
// Write Model Manifest
// -----------------------------------------------------------------------------
const manifest = {
  version: '1.0.0',
  models: {
    arduino: {
      id: 'arduino',
      name: 'Arduino Uno R3',
      format: 'glb',
      file: '/assets/models/arduino_uno_r3.glb',
      license: {
        type: 'MIT / CC0 (Public Domain)',
        originalHardwareDesign: 'Creative Commons Attribution Share-Alike (CC BY-SA) - Arduino LLC',
        geometryAndAssetAuthor: 'BuildBench Custom High-Fidelity 3D PBR Asset Pipeline',
        redistribution: 'Unrestricted (open source / public domain)'
      },
      dimensions: {
        widthCm: 6.86,
        heightCm: 1.45,
        depthCm: 5.34,
        scale: '1 unit = 1 cm'
      },
      origin: [0, 0, 0],
      baseRestingY: 0,
      stats: {
        meshCount,
        triangleCount,
        fileSizeBytes: glbBuffer.length
      },
      pins: CANONICAL_PINS
    }
  }
};

const manifestPath = path.join(outputDir, 'manifest.json');
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
console.log(`Model manifest saved: ${manifestPath}`);
