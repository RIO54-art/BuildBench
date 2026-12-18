"""Download generated asset photos to their target paths.

Usage: python scripts/fetch_generated.py <target> <url> [<target> <url> ...]
"""
import os
import sys
import urllib.request

ROOT = r"C:\Users\anupb\.gemini\antigravity\scratch\buildbench\public\assets"


def main(argv):
    pairs = list(zip(argv[0::2], argv[1::2]))
    for target, url in pairs:
        dest = os.path.join(ROOT, target.replace("/", os.sep))
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        req = urllib.request.Request(url, headers={"User-Agent": "BuildBench/1.0"})
        with urllib.request.urlopen(req, timeout=90) as r:
            data = r.read()
        with open(dest, "wb") as f:
            f.write(data)
        print("OK", target, len(data) // 1024, "KB")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
