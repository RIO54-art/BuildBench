import os
import urllib.request
import urllib.parse
import json
import time

TARGET_DIR = r"C:\Users\anupb\.gemini\antigravity\scratch\buildbench\public\assets"

RETRY_IMAGES = [
    {"cat": "components", "filename": "pir_motion.jpg", "query": "PIR sensor", "name": "PIR Motion Sensor HC-SR501"},
    {"cat": "components", "filename": "soil_moisture.jpg", "query": "soil moisture sensor", "name": "Capacitive Soil Moisture Sensor"},
    {"cat": "components", "filename": "stepper_28byj.jpg", "query": "stepper motor small", "name": "28BYJ-48 Stepper Motor"},
    {"cat": "components", "filename": "l298n_driver.jpg", "query": "L298", "name": "L298N Motor Driver"},
    {"cat": "components", "filename": "a4988_driver.jpg", "query": "A4988", "name": "A4988 Stepper Driver"},
    {"cat": "components", "filename": "oled_096.jpg", "query": "SSD1306", "name": "0.96 inch I2C OLED"},
    {"cat": "components", "filename": "max7219_matrix.jpg", "query": "MAX7219", "name": "MAX7219 8x8 LED Matrix"},
    {"cat": "components", "filename": "nrf24l01.jpg", "query": "NRF24L01", "name": "NRF24L01+ Wireless Transceiver"},
    {"cat": "components", "filename": "lm2596_buck.jpg", "query": "buck converter", "name": "LM2596 DC-DC Buck Converter"},
    {"cat": "components", "filename": "tp4056_charger.jpg", "query": "TP4056", "name": "TP4056 1A Li-Ion Charger"},
    {"cat": "components", "filename": "jumper_wires.jpg", "query": "jumper cable breadboard", "name": "Dupont Jumper Wires"},
    {"cat": "projects", "filename": "macro_keypad_ble.jpg", "query": "macro keyboard", "name": "BLE Mechanical Macropad"}
]

headers = {'User-Agent': 'BuildBenchBot/1.0 (educational open source engineering; contact: dev@buildbench.engineering)'}

for item in RETRY_IMAGES:
    dest = os.path.join(TARGET_DIR, item["cat"], item["filename"])
    if os.path.exists(dest) and os.path.getsize(dest) > 2000:
        continue
    
    try:
        q = urllib.parse.quote(item["query"])
        api_url = f"https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch={q}&gsrnamespace=6&gsrlimit=5&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=800&format=json"
        req = urllib.request.Request(api_url, headers=headers)
        with urllib.request.urlopen(req, timeout=12) as resp:
            data = json.loads(resp.read().decode('utf-8'))
        
        pages = data.get("query", {}).get("pages", {})
        found_url = None
        for pid, pinfo in pages.items():
            if "imageinfo" in pinfo and len(pinfo["imageinfo"]) > 0:
                iinfo = pinfo["imageinfo"][0]
                url = iinfo.get("thumburl") or iinfo.get("url")
                if url:
                    found_url = url
                    break
        
        if found_url:
            img_req = urllib.request.Request(found_url, headers=headers)
            with urllib.request.urlopen(img_req, timeout=15) as img_resp, open(dest, 'wb') as f:
                f.write(img_resp.read())
            print(f"[RETRY SUCCESS] {item['filename']} ({os.path.getsize(dest)} bytes)")
        else:
            print(f"[RETRY NOT FOUND] {item['query']}")
    except Exception as e:
        print(f"[RETRY ERROR] {item['filename']}: {e}")
    time.sleep(0.3)

print("Retry completed.")
