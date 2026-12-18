import os
import urllib.request
import urllib.parse
import json
import time

TARGET_DIR = r"C:\Users\anupb\.gemini\antigravity\scratch\buildbench\public\assets"
os.makedirs(os.path.join(TARGET_DIR, "components"), exist_ok=True)
os.makedirs(os.path.join(TARGET_DIR, "projects"), exist_ok=True)

NEW_IMAGES = [
    # Components
    {"cat": "components", "filename": "raspberry_pi_pico.jpg", "query": "Raspberry Pi Pico microcontroller", "name": "Raspberry Pi Pico"},
    {"cat": "components", "filename": "stm32_blue_pill.jpg", "query": "STM32F103C8T6 blue pill board", "name": "STM32 Blue Pill"},
    {"cat": "components", "filename": "dht22_sensor.jpg", "query": "DHT22 sensor AM2302", "name": "DHT22 Temperature & Humidity Sensor"},
    {"cat": "components", "filename": "pir_motion.jpg", "query": "HC-SR501 PIR motion sensor", "name": "PIR Motion Sensor HC-SR501"},
    {"cat": "components", "filename": "soil_moisture.jpg", "query": "capacitive soil moisture sensor v1.2", "name": "Capacitive Soil Moisture Sensor"},
    {"cat": "components", "filename": "ldr_sensor.jpg", "query": "photoresistor LDR light sensor", "name": "LDR Light Sensor Module"},
    {"cat": "components", "filename": "stepper_28byj.jpg", "query": "28BYJ-48 stepper motor 5V", "name": "28BYJ-48 Stepper Motor"},
    {"cat": "components", "filename": "l298n_driver.jpg", "query": "L298N dual H bridge motor driver board", "name": "L298N Motor Driver"},
    {"cat": "components", "filename": "a4988_driver.jpg", "query": "A4988 stepper motor driver carrier", "name": "A4988 Stepper Driver"},
    {"cat": "components", "filename": "uln2003_driver.jpg", "query": "ULN2003 stepper motor driver board", "name": "ULN2003 Stepper Driver"},
    {"cat": "components", "filename": "oled_096.jpg", "query": "SSD1306 0.96 inch I2C OLED display", "name": "0.96 inch I2C OLED"},
    {"cat": "components", "filename": "lcd_1602.jpg", "query": "16x2 character LCD display HD44780", "name": "16x2 I2C Character LCD"},
    {"cat": "components", "filename": "max7219_matrix.jpg", "query": "MAX7219 8x8 dot matrix LED display", "name": "MAX7219 8x8 LED Matrix"},
    {"cat": "components", "filename": "nrf24l01.jpg", "query": "NRF24L01 2.4GHz wireless transceiver", "name": "NRF24L01+ Wireless Transceiver"},
    {"cat": "components", "filename": "hc05_bluetooth.jpg", "query": "HC-05 Bluetooth module serial", "name": "HC-05 Bluetooth Module"},
    {"cat": "components", "filename": "lm2596_buck.jpg", "query": "LM2596 DC-DC step down converter module", "name": "LM2596 DC-DC Buck Converter"},
    {"cat": "components", "filename": "tp4056_charger.jpg", "query": "TP4056 lithium battery charger module", "name": "TP4056 1A Li-Ion Charger"},
    {"cat": "components", "filename": "jumper_wires.jpg", "query": "Dupont jumper wire ribbon cable", "name": "Dupont Jumper Wires"},
    # Projects
    {"cat": "projects", "filename": "robotic_arm_4dof.jpg", "query": "robotic arm acrylic servo prototype", "name": "4-DOF Robotic Arm"},
    {"cat": "projects", "filename": "macro_keypad_ble.jpg", "query": "mechanical keypad macropad custom", "name": "BLE Mechanical Macropad"},
    {"cat": "projects", "filename": "digital_sound_meter.jpg", "query": "digital sound level meter decibel", "name": "Digital Sound Level Meter"},
    {"cat": "projects", "filename": "mppt_charge_controller.jpg", "query": "MPPT solar charge controller circuit", "name": "MPPT Solar Charge Controller"},
    {"cat": "projects", "filename": "lora_environmental_node.jpg", "query": "LoRa weather station sensor node", "name": "LoRa Long-Range Environmental Node"},
    {"cat": "projects", "filename": "structural_vibration_monitor.jpg", "query": "structural health monitoring sensor accelerometer", "name": "Structural Vibration Monitor"}
]

headers = {'User-Agent': 'BuildBenchBot/1.0 (educational open source engineering; contact: dev@buildbench.engineering)'}
manifest = []

for item in NEW_IMAGES:
    dest = os.path.join(TARGET_DIR, item["cat"], item["filename"])
    if os.path.exists(dest) and os.path.getsize(dest) > 2000:
        print(f"[EXISTS] {item['filename']} ({os.path.getsize(dest)} bytes)")
        manifest.append({
            "filename": item["filename"],
            "category": item["cat"],
            "name": item["name"],
            "status": "ready",
            "bytes": os.path.getsize(dest)
        })
        continue
    
    try:
        q = urllib.parse.quote(item["query"])
        api_url = f"https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch={q}&gsrnamespace=6&gsrlimit=4&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=800&format=json"
        req = urllib.request.Request(api_url, headers=headers)
        with urllib.request.urlopen(req, timeout=12) as resp:
            data = json.loads(resp.read().decode('utf-8'))
        
        pages = data.get("query", {}).get("pages", {})
        found_url = None
        attribution = "Wikimedia Commons / CC-BY-SA"
        license_name = "CC-BY-SA"
        
        for pid, pinfo in pages.items():
            if "imageinfo" in pinfo and len(pinfo["imageinfo"]) > 0:
                iinfo = pinfo["imageinfo"][0]
                url = iinfo.get("thumburl") or iinfo.get("url")
                if url:
                    found_url = url
                    meta = iinfo.get("extmetadata", {})
                    if "LicenseShortName" in meta:
                        license_name = meta["LicenseShortName"].get("value", "CC-BY-SA")
                    if "Artist" in meta:
                        artist = meta["Artist"].get("value", "")
                        # strip html tags if any
                        import re
                        artist_clean = re.sub(r'<[^>]+>', '', artist).strip()
                        if artist_clean:
                            attribution = f"{artist_clean} / {license_name}"
                    break
        
        if found_url:
            img_req = urllib.request.Request(found_url, headers=headers)
            with urllib.request.urlopen(img_req, timeout=15) as img_resp, open(dest, 'wb') as f:
                f.write(img_resp.read())
            print(f"[DOWNLOADED] {item['filename']} ({os.path.getsize(dest)} bytes)")
            manifest.append({
                "filename": item["filename"],
                "category": item["cat"],
                "name": item["name"],
                "status": "downloaded",
                "bytes": os.path.getsize(dest),
                "attribution": attribution,
                "license": license_name
            })
        else:
            print(f"[NOT FOUND] {item['query']}")
            manifest.append({
                "filename": item["filename"],
                "category": item["cat"],
                "name": item["name"],
                "status": "not_found"
            })
    except Exception as e:
        print(f"[ERROR] {item['filename']}: {e}")
        manifest.append({
            "filename": item["filename"],
            "category": item["cat"],
            "name": item["name"],
            "status": "error",
            "error": str(e)
        })
    time.sleep(0.3)

with open(os.path.join(TARGET_DIR, "phase2_image_manifest.json"), "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)

print("\nFinished processing Phase 2 images.")
