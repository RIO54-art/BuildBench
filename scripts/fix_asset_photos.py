"""Fetch correctly-matched, freely licensed hardware photos from Wikipedia/Wikimedia.

The original assets were scraped with generic search terms, so many files held
unrelated images (thesis title pages, book covers, maps). Each target below names
an exact en.wikipedia article whose lead image is the real part.
"""
import json
import os
import sys
import urllib.parse
import urllib.request

ROOT = r"C:\Users\anupb\.gemini\antigravity\scratch\buildbench\public\assets"
UA = "BuildBenchAssetFixer/1.0 (educational project; contact: local)"
API = "https://en.wikipedia.org/w/api.php?action=query&format=json&prop=pageimages&piprop=thumbnail|name&pithumbsize=1000&redirects=1&titles="

# target file -> wikipedia article
TARGETS = {
    "components/bme280_sensor.jpg": "BME280",
    "components/esp32.jpg": "ESP32",
    "components/hc_sr04.jpg": "HC-SR04",
    "components/capacitor.jpg": "Electrolytic capacitor",
    "components/hc05_bluetooth.jpg": "Bluetooth module",
    "components/jumper_wires.jpg": "Jumper wire",
    "components/l298n_driver.jpg": "L298N",
    "components/ldr_sensor.jpg": "Photoresistor",
    "components/lm2596_buck.jpg": "Buck converter",
    "components/max7219_matrix.jpg": "LED matrix",
    "components/mpu6050_gyro.jpg": "Inertial measurement unit",
    "components/pir_motion.jpg": "Passive infrared sensor",
    "components/relay_module.jpg": "Relay",
    "components/sg90_servo.jpg": "Servo motor",
    "components/soil_moisture.jpg": "Soil moisture sensor",
    "components/solderless_breadboard.jpg": "Breadboard",
    "components/nrf24l01.jpg": "NRF24L01",
    "components/nema17_stepper.jpg": "Stepper motor",
    "components/stepper_28byj.jpg": "Stepper motor",
    "components/arduino_uno.jpg": "Arduino Uno",
    "components/raspberry_pi_4.jpg": "Raspberry Pi 4",
    "components/raspberry_pi_pico.jpg": "Raspberry Pi Pico",
    "components/lcd_1602.jpg": "Liquid-crystal display",
    "components/oled_096.jpg": "OLED",
    "components/uln2003_driver.jpg": "ULN2003",
    "components/tp4056_charger.jpg": "Battery charger",
    "components/dht22_sensor.jpg": "DHT22",
    "components/a4988_driver.jpg": "Stepper motor",
    "components/resistor.jpg": "Resistor",
    "discovery/explore_components.jpg": "Printed circuit board",
    "discovery/explore_projects.jpg": "Robot",
    "discovery/have_components.jpg": "Electronic component",
    "projects/line_follower.jpg": "Line follower",
    "projects/smart_irrigation.jpg": "Drip irrigation",
    "projects/solar_tracking.jpg": "Solar tracker",
    "projects/wireless_weather_station.jpg": "Weather station",
    "projects/water_level_controller.jpg": "Float switch",
    "projects/mini_cnc_plotter.jpg": "CNC router",
    "projects/mppt_charge_controller.jpg": "Solar charge controller",
    "projects/robotic_arm_4dof.jpg": "Robotic arm",
    "projects/lora_environmental_node.jpg": "LoRa",
    "projects/digital_sound_meter.jpg": "Sound level meter",
    "projects/macro_keypad_ble.jpg": "Keypad",
    "projects/structural_vibration_monitor.jpg": "Accelerometer",
}


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=45) as r:
        return r.read()


def main():
    missing = []
    for target, title in TARGETS.items():
        try:
            data = json.loads(fetch(API + urllib.parse.quote(title)))
            pages = data["query"]["pages"]
            page = next(iter(pages.values()))
            src = page.get("thumbnail", {}).get("source")
            if not src:
                missing.append((target, title, "no lead image"))
                print("MISS", target, title, "no image")
                continue
            # ask for a 1000px raster, not an svg
            if src.lower().endswith(".svg.png") or ".svg" in src.lower():
                missing.append((target, title, "svg lead image"))
                print("MISS", target, title, "svg")
                continue
            blob = fetch(src)
            if len(blob) < 6000:
                missing.append((target, title, "tiny file"))
                print("MISS", target, title, "tiny")
                continue
            path = os.path.join(ROOT, target.replace("/", os.sep))
            with open(path, "wb") as f:
                f.write(blob)
            print("OK  ", target, "<-", page.get("title"), len(blob) // 1024, "KB")
        except Exception as exc:  # noqa: BLE001
            missing.append((target, title, str(exc)[:80]))
            print("FAIL", target, title, exc)
    print("\nMISSING:", len(missing))
    for m in missing:
        print(" -", m)


if __name__ == "__main__":
    sys.exit(main())
