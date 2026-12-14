#!/usr/bin/env python3
"""World relief for the #moglob globe: public/terrain/world-relief-1024x512.bin.

Reads Moglob's world terrain texture (danbri/londat
cwplans/docklands/data/world/terrain-4096x2048.png: ETOPO 2022, NOAA NCEI,
public domain; encoding in that folder's layers.json) and writes the height
the globe draws (land and lakes at their height, the sea at 0, metres above
the geoid) as 4 x 4 box means: Int16 little-endian, 1024 x 512, row 0 at
90 N, column 0 at 180 W (cell centres at half steps). 1,048,576 bytes.

Run: python3 scripts/build-world-relief.py [/home/user/londat]
Uses Pillow. Why and how the engine reads it: docs/globe-frame-20261214.md.
"""
import sys, struct, pathlib
from PIL import Image

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/home/user/londat')
src = root / 'cwplans/docklands/data/world/terrain-4096x2048.png'
out = pathlib.Path(__file__).resolve().parent.parent / 'public/terrain/world-relief-1024x512.bin'
img = Image.open(src).convert('RGB')
W, H = img.size
assert (W, H) == (4096, 2048), (W, H)
px = img.load()
F = 4


def decode(r):
    # R: 128 + 127 sqrt(h / 8848) for h >= 0, 127 - 127 sqrt(-h / 11000) below.
    if r >= 128:
        return 8848.0 * ((r - 128) / 127.0) ** 2
    return -11000.0 * ((127 - r) / 127.0) ** 2


lut = [decode(r) for r in range(256)]
rows = []
for y in range(H // F):
    row = []
    for x in range(W // F):
        acc = 0.0
        for j in range(F):
            for i in range(F):
                r, g, b = px[x * F + i, y * F + j]
                h, land = lut[r], g / 255.0
                # What Moglob's globe draws: land (and lakes) at their height, the sea at 0.
                acc += land * h + (1 - land) * max(h, 0.0)
        row.append(max(-32768, min(32767, round(acc / (F * F)))))
    rows.append(struct.pack('<%dh' % len(row), *row))
out.write_bytes(b''.join(rows))
print(out, out.stat().st_size, 'bytes')
