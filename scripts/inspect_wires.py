import re

with open(r"C:\Users\anupb\.gemini\antigravity\scratch\buildbench\lib\projectCircuits.ts", "r", encoding="utf-8") as f:
    text = f.read()

projects = ["water-level-controller", "smart-irrigation", "line-follower"]

for proj_id in projects:
    print(f"\n=======================================================")
    print(f"CANONICAL WIRES: {proj_id}")
    print(f"=======================================================")
    
    # Extract wires block
    m = re.search(rf'id:\s*"{proj_id}".*?wires:\s*\[(.*?)\]\s*,\s*verificationStatus:', text, re.DOTALL)
    if m:
        w_block = m.group(1)
        wire_entries = re.findall(r'\{\s*id:\s*"([^"]+)",\s*from:\s*\{\s*instanceId:\s*"([^"]+)",\s*pinId:\s*"([^"]+)"\s*\},\s*to:\s*\{\s*instanceId:\s*"([^"]+)",\s*pinId:\s*"([^"]+)"\s*\}', w_block)
        print(f"Total wires parsed: {len(wire_entries)}")
        for w in wire_entries:
            print(f"  Wire {w[0]}: {w[1]}.{w[2]} --> {w[3]}.{w[4]}")
