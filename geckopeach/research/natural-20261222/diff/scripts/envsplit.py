"""Which part of the envelope error of a fit makes it sound like a machine? WORLD, f0 and aperiodicity of the target in all files.
Error = log envelope(fit) - log envelope(target). static: its mean over the speech frames; slow: low-pass at about 4 Hz (Gaussian, sd 40 ms) minus static; fast: the rest.
  python3 envsplit.py <target dir> <fit dir> cond,cond <out dir> [ids]     writes <out>/w-rec, w-<cond>-{all,static,slow,fast}/<id>.wav"""
import json, os, sys
import numpy as np, soundfile as sf, pyworld as W
from scipy.ndimage import gaussian_filter1d as G
ref, fit, conds, out = sys.argv[1:5]; ids = sys.argv[5].split(',') if len(sys.argv) > 5 else None
def w(t, i, x): os.makedirs(f'{out}/{t}', exist_ok=True); sf.write(f'{out}/{t}/{i}.wav', x / max(1, abs(x).max() * 1.02), 16000)
E_ = {}
for r in json.load(open(ref + '/ref.json')):
    i = r['id']
    if ids and i not in ids: continue
    x, _ = sf.read(f'{ref}/{i}.wav'); f0, t = W.harvest(x, 16000, f0_floor=60, f0_ceil=300); f0 = W.stonemask(x, f0, t, 16000)
    A = W.d4c(x, f0, t, 16000); X = np.log(W.cheaptrick(x, f0, t, 16000)); m = X.max() - 60 / 4.343; w('w-rec', i, W.synthesize(f0, np.exp(X), A, 16000)[:len(x)])
    sp = np.zeros(len(X), bool)
    for p in r['phones']: sp[int(p['t0'] * 200):int(p['t1'] * 200)] = True
    for c in conds.split(','):
        try: y, _ = sf.read(f'{fit}/{c}/{i}.wav')
        except Exception: continue
        y = np.pad(y, (0, max(0, len(x) - len(y))))[:len(x)]; y = y * np.sqrt((x ** 2).mean() / (y ** 2).mean())
        Y = np.log(W.cheaptrick(y.copy(), f0, t, 16000)); d = np.maximum(Y, m) - np.maximum(X, m)
        st = d[sp].mean(0)[None]; sl = G(d - st, 8, axis=0); fa = d - st - sl
        for n, e in (('all', d), ('static', st), ('slow', sl), ('fast', fa)):
            w(f'w-{c}-{n}', i, W.synthesize(f0, np.exp(X + e), A, 16000)[:len(x)]); E_.setdefault((c, n), []).append(4.343 * np.sqrt((np.broadcast_to(e, d.shape)[sp] ** 2).mean()))
print({f'{c}|{n}': round(float(np.mean(v)), 2) for (c, n), v in E_.items()})
