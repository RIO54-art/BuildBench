import os

circles = ""
for row in range(8):
    for col in range(8):
        cx = 80 + col * 32
        cy = 90 + row * 32
        fill = "#ff2200" if (row + col) % 3 == 0 else "#330000"
        circles += f'<circle cx="{cx}" cy="{cy}" r="10" fill="{fill}" />\n  '

svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
  <rect width="400" height="400" fill="#1a1a1a" rx="8"/>
  <text x="200" y="30" fill="#666" font-family="monospace" font-size="14" text-anchor="middle">MAX7219 8x8 LED Matrix</text>
  <rect x="40" y="50" width="320" height="300" fill="#1a3a2a" rx="4" stroke="#2a5a3a" stroke-width="2"/>
  {circles}
  <rect x="140" y="320" width="120" height="20" fill="#333" rx="2"/>
  <text x="200" y="334" fill="#aaa" font-family="monospace" font-size="10" text-anchor="middle">MAX7219</text>
</svg>'''

dest = r"C:\Users\anupb\.gemini\antigravity\scratch\buildbench\public\assets\components\max7219_matrix.svg"
with open(dest, "w") as f:
    f.write(svg)
print("SVG written, size:", os.path.getsize(dest))
