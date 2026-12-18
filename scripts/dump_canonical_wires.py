import re

with open(r"C:\Users\anupb\.gemini\antigravity\scratch\buildbench\lib\projectCircuits.ts", "r", encoding="utf-8") as f:
    text = f.read()

pattern = r'id:\s*"([a-z0-9-]+)",\s*title:\s*"([^"]+)",.*?wires:\s*\[(.*?)\]\s*,\s*verificationStatus:'
matches = re.findall(pattern, text, re.DOTALL)

for proj_id, title, w_block in matches:
    wire_pattern = r'\{\s*id:\s*"([^"]+)",\s*fromComponentId:\s*"([^"]+)",\s*fromPinId:\s*"([^"]+)",\s*toComponentId:\s*"([^"]+)",\s*toPinId:\s*"([^"]+)"'
    wires = re.findall(wire_pattern, w_block)
    print(f"\n=======================================================")
    print(f"CANONICAL PROJECT: {proj_id} ({title})")
    print(f"TOTAL WIRES: {len(wires)}")
    print(f"=======================================================")
    for idx, w in enumerate(wires):
        print(f"  {idx+1:02d}. [{w[0]}] {w[1]}.{w[2]}  ==>  {w[3]}.{w[4]}")
