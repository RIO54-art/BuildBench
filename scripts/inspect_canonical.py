import re

with open(r"C:\Users\anupb\.gemini\antigravity\scratch\buildbench\lib\projectCircuits.ts", "r", encoding="utf-8") as f:
    text = f.read()

projects = ["water-level-controller", "smart-irrigation", "line-follower"]

for proj_id in projects:
    print(f"\n=======================================================")
    print(f"CANONICAL PROJECT: {proj_id}")
    print(f"=======================================================")
    
    # Extract components
    pattern = rf'id:\s*"{proj_id}".*?components:\s*\[(.*?)\]\s*,\s*nets:'
    m = re.search(pattern, text, re.DOTALL)
    if m:
        comp_block = m.group(1)
        comps = re.findall(r'instanceId:\s*"([^"]+)",\s*catalogueId:\s*"([^"]+)",\s*designator:\s*"([^"]+)",\s*name:\s*"([^"]+)"', comp_block)
        print(f"Components ({len(comps)}):")
        for c in comps:
            print(f"  - [{c[2]}] {c[3]} (instanceId: {c[0]}, catalogueId: {c[1]})")

    # Extract wires
    w_pattern = rf'id:\s*"{proj_id}".*?wires:\s*\[(.*?)\]\s*,\s*verificationStatus:'
    wm = re.search(w_pattern, text, re.DOTALL)
    if wm:
        wire_block = wm.group(1)
        wires = re.findall(r'id:\s*"([^"]+)",\s*from:\s*\{[^}]*instanceId:\s*"([^"]+)",\s*pinId:\s*"([^"]+)"[^}]*\},\s*to:\s*\{[^}]*instanceId:\s*"([^"]+)",\s*pinId:\s*"([^"]+)"', wire_block)
        print(f"Wires ({len(wires)}):")
        for w in wires:
            print(f"  - Wire {w[0]}: {w[1]}.{w[2]} --> {w[3]}.{w[4]}")
