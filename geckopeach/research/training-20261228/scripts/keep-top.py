"""A network file whose fixed filters (equaliser, breath, hiss, floor) above 7 kHz are those of another file: new below 6.2 kHz, a smooth change between.
The training hears recordings with 16,000 samples per second, so it cannot learn anything over 8 kHz, and it pulled the filters down there.   python3 keep-top.py <new.bin> <top from this.bin> <out.bin>"""
import json, struct, sys
import numpy as np
def load(p): b = open(p, 'rb').read(); n = struct.unpack('<I', b[:4])[0]; return json.loads(b[4:4 + n], parse_constant=lambda v: None), b[4 + n:]
new, old, out = sys.argv[1:]; H, blob = load(new); O, _ = load(old); mel = lambda f: np.log10(1 + f / 700); F = np.linspace(0, 8000, 801); x = mel(F) / mel(8000); w = np.clip((F - 6200) / 800, 0, 1); w = w * w * (3 - 2 * w)
for name, v in H['voices'].items():
    for k, first in dict(eq=1, breath=0, hiss=0, floorShape=0).items():
        a, b = np.array(v['voice'][k]), np.array(O['voices'][name]['voice'][k]); B = np.stack([np.cos(np.pi * (j + first) * x) for j in range(24)], 1); y = (1 - w) * (B[:, :len(a)] @ a) + w * (B[:, :len(b)] @ b)
        c = np.linalg.lstsq(np.vstack([B, 1e-2 * np.eye(24)]), np.r_[y, np.zeros(24)], rcond=None)[0]; print(name, k, len(a), 'largest error of the fit %.2f dB, at 8 kHz %.2f dB' % (8.686 * np.abs(B @ c - y).max(), 8.686 * (B @ c - y)[-1])); v['voice'][k] = [float('%.8g' % q) for q in c]
h = json.dumps(H, separators=(',', ':')).encode(); h += b' ' * (-(4 + len(h)) % 4); open(out, 'wb').write(struct.pack('<I', len(h)) + h + blob)
