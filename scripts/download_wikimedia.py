import os
import urllib.request
import json
import time

TARGET_DIR = r"C:\Users\anupb\.gemini\antigravity\scratch\buildbench\public\assets"
os.makedirs(os.path.join(TARGET_DIR, "components"), exist_ok=True)
os.makedirs(os.path.join(TARGET_DIR, "projects"), exist_ok=True)

COMMONS_FILES = [
    {
        "id": "arduino-uno",
        "category": "components",
        "filename": "arduino_uno.jpg",
        "title": "Arduino Uno R3",
        "wiki_file": "File:Arduino Uno - R3.jpg",
        "attribution": "Wikimedia Commons / CC BY-SA 3.0",
        "license": "CC-BY-SA 3.0"
    },
    {
        "id": "esp32",
        "category": "components",
        "filename": "esp32.jpg",
        "title": "ESP32 DevKit WROOM",
        "wiki_file": "File:ESP32 Espressif ESP-WROOM-32.jpg",
        "attribution": "Wikimedia Commons / CC BY-SA 4.0",
        "license": "CC-BY-SA 4.0"
    },
    {
        "id": "raspberry-pi-4",
        "category": "components",
        "filename": "raspberry_pi_4.jpg",
        "title": "Raspberry Pi 4 Model B",
        "wiki_file": "File:Raspberry Pi 4 Model B - Side.jpg",
        "attribution": "Wikimedia Commons / CC BY-SA 4.0",
        "license": "CC-BY-SA 4.0"
    },
    {
        "id": "hc-sr04",
        "category": "components",
        "filename": "hc_sr04.jpg",
        "title": "HC-SR04 Ultrasonic Distance Sensor",
        "wiki_file": "File:HC-SR04 ultrasonic sensor.jpg",
        "attribution": "Wikimedia Commons / CC0 Public Domain",
        "license": "CC0"
    },
    {
        "id": "sg90",
        "category": "components",
        "filename": "sg90_servo.jpg",
        "title": "SG90 Micro 9g Servo Motor",
        "wiki_file": "File:Micro servo 9g SG90.jpg",
        "attribution": "Wikimedia Commons / CC BY-SA 4.0",
        "license": "CC-BY-SA 4.0"
    },
    {
        "id": "dc-motor",
        "category": "components",
        "filename": "dc_motor.jpg",
        "title": "Micro DC Motor",
        "wiki_file": "File:Small DC motor.jpg",
        "attribution": "Wikimedia Commons / CC BY-SA 3.0",
        "license": "CC-BY-SA 3.0"
    },
    {
        "id": "stepper-motor",
        "category": "components",
        "filename": "nema17_stepper.jpg",
        "title": "NEMA 17 Stepper Motor",
        "wiki_file": "File:Stepper motor bipolar NEMA17.jpg",
        "attribution": "Wikimedia Commons / CC BY-SA 3.0",
        "license": "CC-BY-SA 3.0"
    },
    {
        "id": "l298n",
        "category": "components",
        "filename": "l298n_driver.jpg",
        "title": "L298N Dual H-Bridge Motor Driver Module",
        "wiki_file": "File:L298N dual H-bridge motor driver board.jpg",
        "attribution": "Wikimedia Commons / CC BY-SA 4.0",
        "license": "CC-BY-SA 4.0"
    },
    {
        "id": "breadboard",
        "category": "components",
        "filename": "solderless_breadboard.jpg",
        "title": "Solderless Half-Size Breadboard",
        "wiki_file": "File:Breadboard half.jpg",
        "attribution": "Wikimedia Commons / CC0 Public Domain",
        "license": "CC0"
    },
    {
        "id": "resistor",
        "category": "components",
        "filename": "resistor.jpg",
        "title": "Through-Hole Resistor",
        "wiki_file": "File:Electronic-Component-Resistor.jpg",
        "attribution": "Wikimedia Commons / CC BY-SA 3.0",
        "license": "CC-BY-SA 3.0"
    },
    {
        "id": "capacitor",
        "category": "components",
        "filename": "capacitor.jpg",
        "title": "Radial Electrolytic Capacitor",
        "wiki_file": "File:Radial aluminum electrolytic capacitors.jpg",
        "attribution": "Wikimedia Commons / CC BY-SA 3.0",
        "license": "CC-BY-SA 3.0"
    },
    {
        "id": "oled-display",
        "category": "components",
        "filename": "oled_096.jpg",
        "title": "0.96 inch I2C OLED Display",
        "wiki_file": "File:OLED Display Module 0.96 inch I2C.jpg",
        "attribution": "Wikimedia Commons / CC BY-SA 4.0",
        "license": "CC-BY-SA 4.0"
    },
    {
        "id": "relay-module",
        "category": "components",
        "filename": "relay_module.jpg",
        "title": "5V Optocoupled Relay Module",
        "wiki_file": "File:Solid state relay module.jpg",
        "attribution": "Wikimedia Commons / CC BY-SA 4.0",
        "license": "CC-BY-SA 4.0"
    },
    {
        "id": "bme280",
        "category": "components",
        "filename": "bme280_sensor.jpg",
        "title": "BME280 Environmental Sensor Breakout",
        "wiki_file": "File:BME280 Breakout board.jpg",
        "attribution": "Wikimedia Commons / CC BY-SA 4.0",
        "license": "CC-BY-SA 4.0"
    },
    {
        "id": "mpu6050",
        "category": "components",
        "filename": "mpu6050_gyro.jpg",
        "title": "MPU-6050 6-DoF Sensor",
        "wiki_file": "File:MPU-6050 breakout board.jpg",
        "attribution": "Wikimedia Commons / CC BY-SA 4.0",
        "license": "CC-BY-SA 4.0"
    },
    {
        "id": "mini-cnc-plotter",
        "category": "projects",
        "filename": "mini_cnc_plotter.jpg",
        "title": "Mini CNC 2.5D Plotter",
        "wiki_file": "File:Small CNC Mill.jpg",
        "attribution": "Wikimedia Commons / CC BY-SA 3.0",
        "license": "CC-BY-SA 3.0"
    },
    {
        "id": "wireless-weather-station",
        "category": "projects",
        "filename": "wireless_weather_station.jpg",
        "title": "Wireless Telemetry Weather Station",
        "wiki_file": "File:Davis Vantage Pro2 weather station.jpg",
        "attribution": "Wikimedia Commons / CC BY-SA 3.0",
        "license": "CC-BY-SA 3.0"
    }
]

headers = {'User-Agent': 'BuildBenchEngineeringBot/1.0 (educational hardware open-source directory; contact: dev@buildbench.engineering)'}
results = []

for item in COMMONS_FILES:
    dest_path = os.path.join(TARGET_DIR, item["category"], item["filename"])
    success = False
    downloaded_url = ""
    
    if os.path.exists(dest_path) and os.path.getsize(dest_path) > 2000:
        print(f"[EXISTS] {item['filename']} ({os.path.getsize(dest_path)} bytes)")
        success = True
    else:
        try:
            api_url = f"https://commons.wikimedia.org/w/api.php?action=query&titles={urllib.parse.quote(item['wiki_file'])}&prop=imageinfo&iiprop=url&iiurlwidth=600&format=json"
            req = urllib.request.Request(api_url, headers=headers)
            with urllib.request.urlopen(req, timeout=10) as r:
                res = json.loads(r.read().decode('utf-8'))
            
            pages = res.get("query", {}).get("pages", {})
            for pid, pdata in pages.items():
                if "imageinfo" in pdata and len(pdata["imageinfo"]) > 0:
                    info = pdata["imageinfo"][0]
                    downloaded_url = info.get("thumburl") or info.get("url")
                    break
            
            if downloaded_url:
                img_req = urllib.request.Request(downloaded_url, headers=headers)
                with urllib.request.urlopen(img_req, timeout=15) as img_resp, open(dest_path, "wb") as f:
                    f.write(img_resp.read())
                print(f"[DOWNLOADED] {item['filename']} from {downloaded_url[:60]}... ({os.path.getsize(dest_path)} bytes)")
                success = True
            else:
                print(f"[NO URL FOUND] {item['wiki_file']}")
        except Exception as e:
            print(f"[ERROR] {item['filename']}: {e}")
            
    results.append({
        "id": item["id"],
        "title": item["title"],
        "localPath": f"/assets/{item['category']}/{item['filename']}",
        "success": success,
        "attribution": item["attribution"],
        "license": item["license"],
        "wiki_file": item["wiki_file"]
    })
    time.sleep(0.3)

with open(os.path.join(TARGET_DIR, "image_manifest.json"), "w", encoding="utf-8") as f:
    json.dump(results, f, indent=2)

print("Done! Manifest generated.")
