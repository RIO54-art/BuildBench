import os
import urllib.request
import json

TARGET_DIR = r"C:\Users\anupb\.gemini\antigravity\scratch\buildbench\public\assets"
os.makedirs(os.path.join(TARGET_DIR, "components"), exist_ok=True)
os.makedirs(os.path.join(TARGET_DIR, "projects"), exist_ok=True)

IMAGE_MANIFEST = [
    {
        "id": "arduino-uno",
        "category": "components",
        "filename": "arduino_uno.jpg",
        "title": "Arduino Uno R3",
        "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/Arduino_Uno_-_R3.jpg/640px-Arduino_Uno_-_R3.jpg",
        "attribution": "Wikimedia Commons / CC-BY-SA 3.0",
        "license": "CC-BY-SA 3.0"
    },
    {
        "id": "esp32",
        "category": "components",
        "filename": "esp32.jpg",
        "title": "ESP32 DevKit WROOM",
        "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/0/05/ESP32_Espressif_ESP-WROOM-32.jpg/640px-ESP32_Espressif_ESP-WROOM-32.jpg",
        "attribution": "Wikimedia Commons / CC-BY-SA 4.0",
        "license": "CC-BY-SA 4.0"
    },
    {
        "id": "raspberry-pi-4",
        "category": "components",
        "filename": "raspberry_pi_4.jpg",
        "title": "Raspberry Pi 4 Model B",
        "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/1/10/Raspberry_Pi_4_Model_B_-_Side.jpg/640px-Raspberry_Pi_4_Model_B_-_Side.jpg",
        "attribution": "Wikimedia Commons / CC-BY-SA 4.0",
        "license": "CC-BY-SA 4.0"
    },
    {
        "id": "hc-sr04",
        "category": "components",
        "filename": "hc_sr04.jpg",
        "title": "HC-SR04 Ultrasonic Distance Sensor",
        "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b3/HC-SR04_ultrasonic_sensor.jpg/640px-HC-SR04_ultrasonic_sensor.jpg",
        "attribution": "Wikimedia Commons / Public Domain",
        "license": "Public Domain"
    },
    {
        "id": "sg90",
        "category": "components",
        "filename": "sg90_servo.jpg",
        "title": "SG90 Micro 9g Servo Motor",
        "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/3/30/Micro_servo_9g_SG90.jpg/640px-Micro_servo_9g_SG90.jpg",
        "attribution": "Wikimedia Commons / CC-BY-SA 4.0",
        "license": "CC-BY-SA 4.0"
    },
    {
        "id": "dc-motor",
        "category": "components",
        "filename": "dc_motor.jpg",
        "title": "Micro DC Gearmotor",
        "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/6/69/Small_DC_motor.jpg/640px-Small_DC_motor.jpg",
        "attribution": "Wikimedia Commons / CC-BY-SA 3.0",
        "license": "CC-BY-SA 3.0"
    },
    {
        "id": "stepper-motor",
        "category": "components",
        "filename": "nema17_stepper.jpg",
        "title": "NEMA 17 Bipolar Stepper Motor",
        "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/2/29/Stepper_motor_bipolar_NEMA17.jpg/640px-Stepper_motor_bipolar_NEMA17.jpg",
        "attribution": "Wikimedia Commons / CC-BY-SA 3.0",
        "license": "CC-BY-SA 3.0"
    },
    {
        "id": "l298n",
        "category": "components",
        "filename": "l298n_driver.jpg",
        "title": "L298N Dual H-Bridge Motor Driver Module",
        "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/0/02/L298N_dual_H-bridge_motor_driver_board.jpg/640px-L298N_dual_H-bridge_motor_driver_board.jpg",
        "attribution": "Wikimedia Commons / CC-BY-SA 4.0",
        "license": "CC-BY-SA 4.0"
    },
    {
        "id": "breadboard",
        "category": "components",
        "filename": "solderless_breadboard.jpg",
        "title": "Half-Size Solderless Breadboard",
        "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/7/73/Breadboard_half.jpg/640px-Breadboard_half.jpg",
        "attribution": "Wikimedia Commons / Public Domain",
        "license": "Public Domain"
    },
    {
        "id": "resistor",
        "category": "components",
        "filename": "resistor.jpg",
        "title": "Metal Film Through-Hole Resistor",
        "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/7/75/Electronic-Component-Resistor.jpg/640px-Electronic-Component-Resistor.jpg",
        "attribution": "Wikimedia Commons / CC-BY-SA 3.0",
        "license": "CC-BY-SA 3.0"
    },
    {
        "id": "capacitor",
        "category": "components",
        "filename": "capacitor.jpg",
        "title": "Electrolytic Radial Capacitor",
        "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/Capacitors_%287189788094%29.jpg/640px-Capacitors_%287189788094%29.jpg",
        "attribution": "Flickr / CC-BY 2.0",
        "license": "CC-BY 2.0"
    },
    {
        "id": "led",
        "category": "components",
        "filename": "led_5mm.png",
        "title": "5mm Diffused Indicator LED",
        "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c9/LED%2C_5mm%2C_green_%28en%29.svg/640px-LED%2C_5mm%2C_green_%28en%29.svg.png",
        "attribution": "Wikimedia Commons / CC-BY-SA 3.0",
        "license": "CC-BY-SA 3.0"
    },
    {
        "id": "oled-display",
        "category": "components",
        "filename": "oled_096.jpg",
        "title": "0.96 inch I2C Monochrome OLED Display",
        "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2b/OLED_Display_Module_0.96_inch_I2C.jpg/640px-OLED_Display_Module_0.96_inch_I2C.jpg",
        "attribution": "Wikimedia Commons / CC-BY-SA 4.0",
        "license": "CC-BY-SA 4.0"
    },
    {
        "id": "relay-module",
        "category": "components",
        "filename": "relay_module.jpg",
        "title": "5V Optocoupled Single-Channel Relay Module",
        "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/6/64/Solid_state_relay_module.jpg/640px-Solid_state_relay_module.jpg",
        "attribution": "Wikimedia Commons / CC-BY-SA 4.0",
        "license": "CC-BY-SA 4.0"
    },
    {
        "id": "bme280",
        "category": "components",
        "filename": "bme280_sensor.jpg",
        "title": "BME280 Environmental Sensor Breakout",
        "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e0/BME280_Breakout_board.jpg/640px-BME280_Breakout_board.jpg",
        "attribution": "Wikimedia Commons / CC-BY-SA 4.0",
        "license": "CC-BY-SA 4.0"
    },
    {
        "id": "mpu6050",
        "category": "components",
        "filename": "mpu6050_gyro.jpg",
        "title": "MPU-6050 6-DoF Accelerometer & Gyroscope",
        "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/3/36/MPU-6050_breakout_board.jpg/640px-MPU-6050_breakout_board.jpg",
        "attribution": "Wikimedia Commons / CC-BY-SA 4.0",
        "license": "CC-BY-SA 4.0"
    },
    {
        "id": "mini-cnc-plotter",
        "category": "projects",
        "filename": "mini_cnc_plotter.jpg",
        "title": "Mini CNC 2.5D Plotter",
        "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9f/Small_CNC_Mill.jpg/640px-Small_CNC_Mill.jpg",
        "attribution": "Wikimedia Commons / CC-BY-SA 3.0",
        "license": "CC-BY-SA 3.0"
    },
    {
        "id": "wireless-weather-station",
        "category": "projects",
        "filename": "wireless_weather_station.jpg",
        "title": "Wireless Telemetry Weather Station",
        "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/3/39/Davis_Vantage_Pro2_weather_station.jpg/640px-Davis_Vantage_Pro2_weather_station.jpg",
        "attribution": "Wikimedia Commons / CC-BY-SA 3.0",
        "license": "CC-BY-SA 3.0"
    },
    {
        "id": "automatic-water-level",
        "category": "projects",
        "filename": "water_level_controller.jpg",
        "title": "Automatic Water Level Controller",
        "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8c/Water_tank_level_indicator.jpg/640px-Water_tank_level_indicator.jpg",
        "attribution": "Wikimedia Commons / CC-BY-SA 3.0",
        "license": "CC-BY-SA 3.0"
    }
]

headers = {'User-Agent': 'BuildBenchEngineeringBot/1.0 (educational hardware open-source directory)'}

download_results = []

for item in IMAGE_MANIFEST:
    dest_path = os.path.join(TARGET_DIR, item["category"], item["filename"])
    success = False
    
    if os.path.exists(dest_path) and os.path.getsize(dest_path) > 1000:
        print(f"Already exists: {item['filename']}")
        success = True
    else:
        try:
            req = urllib.request.Request(item["url"], headers=headers)
            with urllib.request.urlopen(req, timeout=10) as response, open(dest_path, 'wb') as out_file:
                out_file.write(response.read())
            print(f"Downloaded: {item['filename']} ({os.path.getsize(dest_path)} bytes)")
            success = True
        except Exception as e:
            print(f"Failed to download {item['filename']}: {e}")
            success = False
            
    download_results.append({
        "id": item["id"],
        "title": item["title"],
        "localPath": f"/assets/{item['category']}/{item['filename']}",
        "success": success,
        "attribution": item["attribution"],
        "license": item["license"],
        "originalUrl": item["url"]
    })

# Write attribution manifest
manifest_path = os.path.join(TARGET_DIR, "image_manifest.json")
with open(manifest_path, "w", encoding="utf-8") as f:
    json.dump(download_results, f, indent=2)

print(f"Manifest written to {manifest_path}")
