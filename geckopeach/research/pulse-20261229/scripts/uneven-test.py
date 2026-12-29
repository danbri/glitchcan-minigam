"""Uneven of new-voice.js against rule.py: the same normal numbers must give the same pulses, for the two sizes of the page; and the normal numbers of the page have the correct size.   python3 uneven-test.py"""
import json, os, subprocess, tempfile
import numpy as np
from rule import uneven
H = os.path.dirname(os.path.abspath(__file__)); R = json.load(open(H + '/../data/rule.json')); r = np.random.default_rng(3); n = 400; T, v, A, z = r.uniform(.006, .012, n), r.random(n) > .1, r.uniform(-6, -1, n), r.normal(size=(3, n)); v[0] = False; p = tempfile.mkdtemp()
json.dump(dict(T=T.tolist(), v=v.tolist(), A=A.tolist(), z=z.T.ravel().tolist()), open(p + '/a.json', 'w'))
open(p + '/a.mjs', 'w').write(f"""import {{ readFileSync }} from 'node:fs'
import {{ Uneven }} from '{os.path.abspath(H + '/../../../new-voice.js')}'
import {{ randomFrom }} from '{os.path.abspath(H + '/../../../geckospeach.js')}'
const q = JSON.parse(readFileSync('{p}/a.json'))
const run = (weak) => {{ let k = 0; const u = new Uneven(weak); u.normal = () => q.z[k++]; const o = q.T.map((_, i) => u.next(i ? q.T[i - 1] : 0, q.A[i], q.v[i])); return {{ d: o.map((x) => x.late), a: o.map((x) => x.stronger) }} }}
const w = new Uneven(13, randomFrom('Hello there.')); const N = Array.from({{ length: 40000 }}, () => w.normal()); const m = N.reduce((s, x) => s + x, 0) / N.length
console.log(JSON.stringify({{ 13: run(13), 20: run(20), m, s: Math.sqrt(N.reduce((s, x) => s + (x - m) ** 2, 0) / N.length) }}))""")
o = json.loads(subprocess.run(['node', p + '/a.mjs'], capture_output=True, text=True, check=True).stdout); print('normal numbers of the page: mean %.3f, spread %.3f' % (o['m'], o['s'])); assert abs(o['s'] - 1) < .02 and abs(o['m']) < .02
for w in (13, 20): d, a, _ = uneven(T, v, A, z, dict(R, weak=w)); e = max(np.abs(np.array(o[str(w)]['d']) - d).max(), np.abs(np.array(o[str(w)]['a']) - a).max()); print('weak %d: largest difference %.1e; latest pulse %.2f ms' % (w, e, 1e3 * np.abs(d).max())); assert e < 1e-12
