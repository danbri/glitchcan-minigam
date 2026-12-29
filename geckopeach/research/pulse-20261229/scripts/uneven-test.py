"""src/uneven.js against rule.py: the same random numbers must give the same pulses; and the random numbers of the page have the correct size.   python3 uneven-test.py [pitch=0.63]"""
import json, os, subprocess, sys, tempfile
import numpy as np
from rule import uneven
H = os.path.dirname(os.path.abspath(__file__)); R = dict(json.load(open(H + '/../data/rule.json')), **{a.split('=')[0]: float(a.split('=')[1]) for a in sys.argv[1:]}); r = np.random.default_rng(3); n = 400; T, v, A, z = r.uniform(.006, .012, n), r.random(n) > .1, r.uniform(-6, -1, n), r.normal(size=(3, n)); d, a, _ = uneven(T, v, A, z, R); p = tempfile.mkdtemp()
json.dump(dict(T=T.tolist(), v=v.tolist(), A=A.tolist(), z=z.T.ravel().tolist(), R=R), open(p + '/a.json', 'w'))
open(p + '/a.mjs', 'w').write(f"""import {{ readFileSync }} from 'node:fs'
import {{ Uneven, UNEVEN }} from '{os.path.abspath(H + '/../../../src/uneven.js')}'
import {{ makeRng }} from '{os.path.abspath(H + '/../../../src/tract-core.js')}'
const q = JSON.parse(readFileSync('{p}/a.json')); let k = 0; const u = new Uneven(null, q.R, () => q.z[k++]); const o = q.T.map((_, i) => u.next(i ? q.T[i - 1] : 0, q.A[i], q.v[i]))
const w = new Uneven(makeRng(5)); const N = Array.from({{ length: 40000 }}, () => w.normal()); const m = N.reduce((s, x) => s + x, 0) / N.length
console.log(JSON.stringify({{ d: o.map((x) => x.late), a: o.map((x) => x.dA), m, s: Math.sqrt(N.reduce((s, x) => s + (x - m) ** 2, 0) / N.length), same: Object.entries(UNEVEN).every(([k, x]) => q.R[k] === x) }}))""")
o = json.loads(subprocess.run(['node', p + '/a.mjs'], capture_output=True, text=True, check=True).stdout); e = max(np.abs(np.array(o['d']) - d).max(), np.abs(np.array(o['a']) - a).max()); print('largest difference %.1e; normal numbers of the page: mean %.3f, spread %.3f; latest pulse %.2f ms; the same numbers in both files: %s' % (e, o['m'], o['s'], 1e3 * np.abs(d).max(), o['same'])); assert e < 1e-12 and abs(o['s'] - 1) < .02 and abs(o['m']) < .02 and (o['same'] or len(sys.argv) > 1)
