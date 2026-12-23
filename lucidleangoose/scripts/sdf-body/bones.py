"""Depth of the bones under the skin in the test poses: node scripts/sdf-body/bones.mjs <folder>, then python3 scripts/sdf-body/bones.py <folder> [least depth mm] [pose ...]
One line for each bone that has a point nearer to the skin than the least depth (2 mm): depth (below 0: outside), share of its points, place at rest."""
import json, os, sys, numpy as np
from look import Body
D = sys.argv[1]; need = float(sys.argv[2]) if len(sys.argv) > 2 else 2.; names = sys.argv[3:] or sorted((f[:-11] for f in os.listdir(D) if f.endswith('-bones.json')), key=lambda n: (n != 'rest', n))
rest = {k: np.array(v).reshape(-1, 3) for k, v in json.load(open(D + '/rest-bones.json')).items()}; bad = 0
for n in names:
    B = Body(json.load(open(D + '/%s.json' % n)), sys.argv[1] + '/head.json', 0); print(n)
    for k, v in json.load(open(D + '/%s-bones.json' % n)).items():
        d = -B(np.array(v).reshape(-1, 3))[0]; i = d.argmin()
        if d[i] < need: bad += 1; print('   %-18s %6.1f  %5.1f %%  at %s' % (k, d[i], 100 * (d < need).mean(), rest[k][i].round().astype(int).tolist()))
print('bones nearer than %.1f mm: %d' % (need, bad))
