"""Clips of the arm hear: recorded held-out sentences of bdl (set V, never trained), at the recorded times and pitch. Text alone is not enough for this arm, so the page's engine cannot make them; the training copy of the engine makes them, 16 kHz.
  python3 heard.py <ema.pkl> <folder>     -> <folder>/{recording,today,hear}/<id>.wav and texts.json
 recording = the real man; today = the network of the homepage (h1t.pkl) as bdl, same times, pitch and noise; hear = this leg. All three have the same band (16 kHz).
The eight sentences were chosen before any sound was made: the four of V that also have a full copy (../../research/natural-20261222/plansound/lack.py, fit B), and the first four others of V with 2 s or more."""
import json, os, pickle, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hear import *
from mdata import mdata
import pyarrow.parquet as pq, soundfile as sf
IDS = 'b0126 b0143 b0146 b0147 b0118 b0120 b0121 b0125'.split(); src, out = sys.argv[1:3]; DL = os.path.expanduser('~/.cache/geckospeach-sound/bdl.parquet')
D, tr, va, _ = mdata(['bdl']); assert {'bdl-' + i for i in IDS} <= set(va['bdl']) and not {'bdl-' + i for i in IDS} & set(tr['bdl']); z = norm(); new, old = (pickle.load(open(p, 'rb')) for p in (src, R + '/g4four/nets/h1t.pkl')); c = tube(SECT['bdl']); T = 480
[os.makedirs(f'{out}/{k}', exist_ok=True) for k in ('recording', 'today', 'hear')]
def speak(q):
    SH = fold(jax.tree.map(jnp.asarray, q['SH']), [float(s == 'bdl') for s in q['spk']]); f = jax.jit(lambda i, l, p, m, g, rel: engine3(c, net(hearing(SH['net'], m) if 'ha' in SH['net'] else SH['net'], i, l, p)[0], SH['g'], g, [jax.random.PRNGKey(99)], False, rel)[0][0])
    def one(d):
        n = len(d['idx']); j = np.minimum(np.arange(T), n - 1); g = d['gci']; g = g[g > .001]; N = 1300; g = np.append(g, g[-1] + .008 * np.arange(1, N - len(g) + 1)).astype(np.float32); return np.asarray(f(d['idx'][j][None], d['flt'][j][None], d['pr'][j][None], picture(d, z)[j][None], g, relpad([[a, r, 1e3, v, h, stopof(d, a)] for a, r, v, h in d['rel']])))[:len(d['x'])]
    return one
S_ = dict(today=speak(old), hear=speak(new))
for i in IDS:
    d = D['bdl-' + i]; sf.write(f'{out}/recording/{i}.wav', d['x'], 16000, subtype='FLOAT')
    for k, f in S_.items(): y = f(d); assert np.isfinite(y).all(), (k, i); sf.write(f'{out}/{k}/{i}.wav', y, 16000, subtype='FLOAT')
t = pq.read_table(DL, columns=['file', 'text']).to_pydict(); X = {f.replace('.wav', '')[-5:]: x for f, x in zip(t['file'], t['text'])}; json.dump({i: X[i] for i in IDS}, open(out + '/texts.json', 'w'), indent=1); print('heard:', len(IDS), 'sentences')
