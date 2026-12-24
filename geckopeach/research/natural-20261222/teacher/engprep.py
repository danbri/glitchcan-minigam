"""A new speaker for the engine test: about 100 sentences of W/src/<name> in the form of ../speakers (phones, closure instants, planner tracks, features).   python3 engprep.py <name> <code of 3 letters> <fmin> <fmax>
The programs of ../speakers are used without a change: the sentences go into a file of the form of ARCTIC (16 kHz), then prep.py, epo.py, ../ctrl/align.py (HMM of this speaker), plan.mjs. Out: W/eng/<code>/data.pkl {id: fields of ../r3net/data-rel2.pkl}; ids.json {id: name of the clip}."""
import sys, os, io, json, pickle, subprocess, numpy as np, soundfile as sf, pyarrow as pa, pyarrow.parquet as pq
os.environ['OMP_NUM_THREADS'] = '1'; H = os.path.dirname(os.path.abspath(__file__)); N = H + '/..'; W = '/home/user/wt-diff-dl/teacher/'
sys.path[:0] = [N + '/ctrl', N + '/pros', N + '/diff/scripts', N + '/speakers', N + '/r3net']
from scipy.signal import resample_poly
name, code, lo, hi = sys.argv[1:5]; d = W + f'eng/{code}/'; os.makedirs(d + 'ref', exist_ok=True); s = W + f'src/{name}/'; T = json.load(open(s + 'texts.json')); R, ids = [], {}
for k, c in enumerate(sorted(T)):
    x, fs = sf.read(s + c + '.wav'); g = np.gcd(fs, 16000); x = resample_poly(x, 16000 // g, fs // g); x = np.pad(x, 800) * min(1, .9 / np.abs(x).max()); b = io.BytesIO(); sf.write(b, x, 16000, 'PCM_16', format='WAV'); i = f'{code}-a{k + 1:04d}'; ids[i] = c; R.append(dict(file=i + '.wav', text=T[c], audio=dict(bytes=b.getvalue(), path=i)))
json.dump(ids, open(d + 'ids.json', 'w')); pq.write_table(pa.Table.from_pylist(R), d + 'in.parquet'); run = lambda *a: subprocess.run(['nice', '-n', '10', *a], check=True)
if not os.path.exists(d + 'plan-man.json'):
    run('python3', N + '/speakers/prep.py', d + 'in.parquet', d + 'wav', '--fmin', lo, '--fmax', hi, '--fresh', '50'); run('python3', N + '/speakers/epo.py', d + 'wav', d + 'al.npz', lo, hi); run('python3', N + '/ctrl/align.py', d + 'wav', d + 'al.json')
    A = json.load(open(d + 'al.json')); Q = json.load(open(d + 'wav/ref.json')); Q = [r for r in Q if r['id'] in A]
    for r in Q:
        a = {q[2]: q[1] for q in A[r['id']] if q[2] >= 0}
        for i, p in enumerate(r['phones']): p['t0'], p['t1'] = a[i][0], a[i][3]
    json.dump(Q, open(d + 'ref/ref.json', 'w')); run('node', N + '/speakers/plan.mjs', 'man', d + 'ref/ref.json', d + 'plan-man.json')
from cdata import features, words_of, close
from jitter import refine
from mdata import rels, release
A = json.load(open(d + 'al.json')); G = np.load(d + 'al.npz'); P = json.load(open(d + 'plan-man.json')); po = json.load(open(d + 'polarity.json'))['polarity']; D = {}
for r in json.load(open(d + 'ref/ref.json')):
    i = r['id']
    if i not in P or i + '|g' not in G: continue
    x, _ = sf.read(f'{d}wav/{i}.wav'); x = x * po; dur = len(x) / 16000; e = np.sqrt(np.convolve(x ** 2, np.ones(400) / 400, 'same')); x = x * .08 / np.sqrt(np.mean(x[e > e.max() * .05] ** 2)); a = close(A[i]); g, v = G[i + '|g'], G[i + '|v']; h = g
    try:
        h = refine(x, g, v)
        if np.diff(h).min() < .002 or not np.isfinite(h).all(): h = g
    except Exception: h = g
    idx, flt, pr = features(a, words_of(P[i], r), h, v, P[i], dur); D[i] = dict(x=x.astype(np.float32), dur=dur, idx=idx, flt=flt, pr=pr, gci=h, vo=v, al=a, speaker=code, split='train'); D[i]['rel'] = rels(D[i])[0]
B = pickle.load(open('/home/user/wt-diff-dl/r3spk/data/bdl.pkl', 'rb')); md = lambda D: float(np.median(np.concatenate([q['flt'][:, 12] for q in D.values()]))); sh = md(D) - md({i: q for i, q in B.items() if q['split'] == 'train'})
for q in D.values(): q['flt'][:, 12] -= sh; q['flt'] = np.concatenate([q['flt'], release(q['rel'], len(q['flt']))], 1).astype(np.float32)
pickle.dump(D, open(d + 'data.pkl', 'wb')); print(name, len(D), 'sentences, %.1f min' % (sum(q['dur'] for q in D.values()) / 60), 'polarity', po, 'pitch against bdl %.3f (ln/.25)' % sh, 'median %.0f Hz' % (120 * np.exp(.25 * (md(D) + sh))))
