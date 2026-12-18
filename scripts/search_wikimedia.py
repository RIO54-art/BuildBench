import os
import urllib.request
import urllib.parse
import json
import time

TARGET_DIR = r"C:\Users\anupb\.gemini\antigravity\scratch\buildbench\public\assets"

SEARCH_QUERIES = [
    {"id": "esp32", "cat": "components", "filename": "esp32.jpg", "query": "ESP32 development board", "title": "ESP32 DevKit"},
    {"id": "hc-sr04", "cat": "components", "filename": "hc_sr04.jpg", "query": "HC-SR04 ultrasonic sensor", "title": "HC-SR04 Sensor"},
    {"id": "sg90", "cat": "components", "filename": "sg90_servo.jpg", "query": "SG90 servo motor", "title": "SG90 Micro Servo"},
    {"id": "dc-motor", "cat": "components", "filename": "dc_motor.jpg", "query": "DC electric motor small", "title": "DC Motor"},
    {"id": "stepper-motor", "cat": "components", "filename": "nema17_stepper.jpg", "query": "NEMA 17 stepper motor", "title": "NEMA 17 Stepper"},
    {"id": "l298n", "cat": "components", "filename": "l298n_driver.jpg", "query": "L298N driver board", "title": "L298N Motor Driver"},
    {"id": "breadboard", "cat": "components", "filename": "solderless_breadboard.jpg", "query": "solderless breadboard white", "title": "Solderless Breadboard"},
    {"id": "resistor", "cat": "components", "filename": "resistor.jpg", "query": "axial lead resistor electronic", "title": "Resistor"},
    {"id": "capacitor", "cat": "components", "filename": "capacitor.jpg", "query": "electrolytic capacitor radial", "title": "Electrolytic Capacitor"},
    {"id": "oled-display", "cat": "components", "filename": "oled_096.jpg", "query": "OLED display I2C module 0.96", "title": "0.96 inch I2C OLED"},
    {"id": "relay-module", "cat": "components", "filename": "relay_module.jpg", "query": "relay module arduino 5v", "title": "5V Relay Module"},
    {"id": "bme280", "cat": "components", "filename": "bme280_sensor.jpg", "query": "BME280 sensor module", "title": "BME280 Sensor"},
    {"id": "mpu6050", "cat": "components", "filename": "mpu6050_gyro.jpg", "query": "MPU-6050 sensor board", "title": "MPU-6050 IMU"},
    {"id": "mini-cnc", "cat": "projects", "filename": "mini_cnc_plotter.jpg", "query": "CNC plotter machine small", "title": "Mini CNC Plotter"},
    {"id": "weather-station", "cat": "projects", "filename": "wireless_weather_station.jpg", "query": "weather station anemometer", "title": "Wireless Weather Station"},
    {"id": "water-level", "cat": "projects", "filename": "water_level_controller.jpg", "query": "water level sensor tank", "title": "Water Level Controller"}
]

headers = {'User-Agent': 'BuildBenchBot/1.0 (educational open source engineering; contact: dev@buildbench.engineering)'}

for item in SEARCH_QUERIES:
    dest = os.path.join(TARGET_DIR, item["cat"], item["filename"])
    if os.path.exists(dest) and os.path.getsize(dest) > 2000:
        print(f"Skipping {item['filename']} (already downloaded)")
        continue
    
    try:
        q = urllib.parse.quote(item["query"])
        api_url = f"https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch={q}&gsrnamespace=6&gsrlimit=3&prop=imageinfo&iiprop=url&iiurlwidth=600&format=json"
        req = urllib.request.Request(api_url, headers=headers)
        with urllib.request.urlopen(req, timeout=10) as resp:
            data = json.loads(resp.read().decode('utf-8'))
        
        pages = data.get("query", {}).get("pages", {})
        found_url = None
        for pid, pinfo in pages.items():
            if "imageinfo" in pinfo and len(pinfo["imageinfo"]) > 0:
                found_url = pinfo["imageinfo"][0].get("thumburl") or pinfo["imageinfo"][0].get("url")
                if found_url and any(found_url.lower().endswith(ext) or ext in found_url.lower() for ext in ['.jpg', '.jpeg', '.png']):
                    break
        
        if found_url:
            img_req = urllib.request.Request(found_url, headers=headers)
            with urllib.request.urlopen(img_req, timeout=12) as img_r, open(dest, 'wb') as f:
                f.write(img_r.read())
            print(f"Downloaded {item['filename']} from {found_url[:65]}... ({os.path.getsize(dest)} bytes)")
        else:
            print(f"No result for {item['query']}")
    except Exception as e:
        print(f"Error for {item['filename']}: {e}")
    time.sleep(0.4)

print("Search & download complete!")
