import os
import urllib.request
import urllib.parse
import json
import time

TARGET_DIR = r"C:\Users\anupb\.gemini\antigravity\scratch\buildbench\public\assets"

HIGHRES_TARGETS = [
    {
        "dest": os.path.join(TARGET_DIR, "projects", "smart_irrigation.jpg"),
        "query": "drip irrigation soil garden plants agriculture",
        "title": "Smart Irrigation System High-Res",
        "min_size": 20000
    },
    {
        "dest": os.path.join(TARGET_DIR, "projects", "line_follower.jpg"),
        "query": "mobile robot autonomous rover wheels chassis",
        "title": "Line Following Robot Car High-Res",
        "min_size": 20000
    },
    {
        "dest": os.path.join(TARGET_DIR, "projects", "solar_tracking.jpg"),
        "query": "solar photovoltaic tracker panels sun renewable",
        "title": "Solar Tracking System High-Res",
        "min_size": 20000
    },
    {
        "dest": os.path.join(TARGET_DIR, "simulation", "cad_wireframe.jpg"),
        "query": "CAD wireframe 3D model mechanical gear motor engineering",
        "title": "3D CAD Simulation Wireframe High-Res",
        "min_size": 15000
    },
    {
        "dest": os.path.join(TARGET_DIR, "discovery", "have_components.jpg"),
        "query": "electronic components circuit board workbench soldering",
        "title": "Have Components Discovery High-Res",
        "min_size": 20000
    },
    {
        "dest": os.path.join(TARGET_DIR, "discovery", "want_to_build.jpg"),
        "query": "incandescent light bulb glowing filament invention idea",
        "title": "Want to Build Idea High-Res",
        "min_size": 20000
    },
    {
        "dest": os.path.join(TARGET_DIR, "discovery", "explore_projects.jpg"),
        "query": "robotics tracked vehicle chassis engineering prototype",
        "title": "Explore Projects High-Res",
        "min_size": 20000
    },
    {
        "dest": os.path.join(TARGET_DIR, "discovery", "explore_components.jpg"),
        "query": "microcontroller breakout board electronic module pcb",
        "title": "Explore Components High-Res",
        "min_size": 20000
    }
]

headers = {'User-Agent': 'BuildBenchBot/1.0 (educational open source engineering; contact: dev@buildbench.engineering)'}

for target in HIGHRES_TARGETS:
    dest = target["dest"]
    print(f"Searching high-res for: {target['title']}...")
    try:
        q = urllib.parse.quote(target["query"])
        api_url = f"https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch={q}&gsrnamespace=6&gsrlimit=5&prop=imageinfo&iiprop=url&iiurlwidth=1000&format=json"
        req = urllib.request.Request(api_url, headers=headers)
        with urllib.request.urlopen(req, timeout=10) as resp:
            data = json.loads(resp.read().decode('utf-8'))
        
        pages = data.get("query", {}).get("pages", {})
        found_url = None
        for pid, pinfo in pages.items():
            if "imageinfo" in pinfo and len(pinfo["imageinfo"]) > 0:
                u = pinfo["imageinfo"][0].get("thumburl") or pinfo["imageinfo"][0].get("url")
                if u and any(u.lower().endswith(ext) or ext in u.lower() for ext in ['.jpg', '.jpeg', '.png']):
                    found_url = u
                    break
        
        if found_url:
            img_req = urllib.request.Request(found_url, headers=headers)
            with urllib.request.urlopen(img_req, timeout=15) as img_r, open(dest, 'wb') as f:
                f.write(img_r.read())
            size = os.path.getsize(dest)
            print(f"  [SUCCESS] {os.path.basename(dest)}: {size} bytes from {found_url[:65]}...")
        else:
            print(f"  [WARN] No URL found for {target['query']}")
    except Exception as e:
        print(f"  [ERROR] {e}")
    time.sleep(0.4)

print("High-res replacement complete!")
