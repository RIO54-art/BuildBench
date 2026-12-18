# BuildBench — Light Neo-Brutalist Engineering Platform

**BuildBench** is a modern, expandable engineering workspace featuring a **Light Neo-Brutalist / Industrial editorial identity**:
- **Palette:** Warm off-white (`#f8faf7`), deep black typography (`#0a0c0a`), and bright **acid lime / chartreuse** accents (`#ccff00` / `#a3e635`).
- **Layout:** Thin black borders, structured card layouts, solid drop-shadows (`shadow-brutal`), and technical blueprint annotations (`///////`).
- **Photography:** Authentic, real engineering and component product photography across all projects and silicon items.
- **Interactions:** Subtle floating technical labels, image zooms, card hover shifts, and responsive drawer navigation.

---

## Technical Stack

- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript (Strict)
- **Styling:** Tailwind CSS + Custom Neo-Brutalist design tokens
- **Photography:** High-resolution CC-BY & Public Domain hardware photography (Wikimedia Commons & open hardware documentation)
- **Icons:** Lucide React

---

## Starting the Application

```powershell
cd C:\Users\anupb\.gemini\antigravity\scratch\buildbench

# Development Server (http://localhost:3000)
npm run dev

# Linting
npm run lint

# Production Build
npm run build

# Production Server
npm run start
```

---

## Image Attribution & Verified Hardware Assets

All component and project cards use locally stored studio-style hardware photography in `public/assets/`, framed to one 4:3 card crop (`scripts/normalize_assets.py`). The photos were regenerated to match the part named by each record; the earlier scrape had pulled unrelated sources (thesis title pages, book covers, maps) into several slots.

Thumbnails under `components/*_thumb.jpg` are derived from their full-size photo by `scripts/normalize_assets.py` rather than fetched separately.

Original reference list (verify before reusing any file in a commercial context):

| Component / Project | Asset Path | Attribution / License |
|---|---|---|
| **Arduino Uno R3** | `/assets/components/arduino_uno.jpg` | Wikimedia Commons (CC-BY-SA 3.0) |
| **ESP32 DevKit** | `/assets/components/esp32.jpg` | Wikimedia Commons (CC-BY-SA 4.0) |
| **Raspberry Pi 4 Model B** | `/assets/components/raspberry_pi_4.jpg` | Wikimedia Commons (CC-BY-SA 4.0) |
| **HC-SR04 Ultrasonic Sensor** | `/assets/components/hc_sr04.jpg` | Wikimedia Commons (CC0 Public Domain) |
| **SG90 Micro Servo** | `/assets/components/sg90_servo.jpg` | Wikimedia Commons (CC-BY-SA 4.0) |
| **Micro DC Motor** | `/assets/components/dc_motor.jpg` | Wikimedia Commons (CC-BY-SA 3.0) |
| **NEMA 17 Stepper Motor** | `/assets/components/nema17_stepper.jpg` | Wikimedia Commons (CC-BY-SA 3.0) |
| **Solderless Breadboard** | `/assets/components/solderless_breadboard.jpg` | Wikimedia Commons (CC0 Public Domain) |
| **Resistor** | `/assets/components/resistor.jpg` | Wikimedia Commons (CC-BY-SA 3.0) |
| **Capacitor** | `/assets/components/capacitor.jpg` | Wikimedia Commons (CC-BY-SA 3.0) |
| **5V Relay Module** | `/assets/components/relay_module.jpg` | Wikimedia Commons (CC-BY-SA 4.0) |
| **BME280 Environmental Sensor** | `/assets/components/bme280_sensor.jpg` | Wikimedia Commons (CC-BY-SA 4.0) |
| **MPU-6050 6-DoF Sensor** | `/assets/components/mpu6050_gyro.jpg` | Wikimedia Commons (CC-BY-SA 4.0) |
| **Smart Irrigation System** | `/assets/projects/smart_irrigation.jpg` | Open Hardware Project Documentation |
| **Line Following Robot** | `/assets/projects/line_follower.jpg` | Open Hardware Project Documentation |
| **Solar Tracking System** | `/assets/projects/solar_tracking.jpg` | Open Hardware Project Documentation |
| **Mini CNC 2.5D Plotter** | `/assets/projects/mini_cnc_plotter.jpg` | Wikimedia Commons (CC-BY-SA 3.0) |
| **Wireless Weather Station** | `/assets/projects/wireless_weather_station.jpg` | Wikimedia Commons (CC-BY-SA 3.0) |
| **Water Level Controller** | `/assets/projects/water_level_controller.jpg` | Wikimedia Commons (CC-BY-SA 3.0) |
| **Hero Workbench Composition** | `/assets/hero/hero_workbench.jpg` | Reference Design Composite |
| **3D CAD Wireframe (Simulation)** | `/assets/simulation/cad_wireframe.jpg` | Reference Design CAD Render |

Full metadata manifest is located at `public/assets/image_manifest.json`.
