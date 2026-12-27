#!/usr/bin/env python3
"""ear parts, UTMOS22, DNSMOS (overall, P.808), vary.py and raw values of the sound for folders of WAV.   [REF=nobdl] python3 score.py <out.json> <folder> ...
raw values, before any preparation: level dBFS, peak, sec, band = frequency under which 99.5 % of the power of the loud frames is, hf = power 3.5 to 7 kHz against 0.1 to 3.5 kHz (dB), quiet = share of frames 30 dB under the 95 % level."""
import os; [os.environ.setdefault(k, v) for k, v in dict(XLA_FLAGS='--xla_cpu_multi_thread_eigen=false intra_op_parallelism_threads=1', OMP_NUM_THREADS='1', OPENBLAS_NUM_THREADS='1').items()]
import sys, glob, json, time, numpy as np, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/..', H + '/../../ear', H + '/../../../../..']; import jax, ear, vary; from geckopeach.harness import mos
def raw(x, fs):
    x = x.mean(1) if x.ndim > 1 else x; n = int(.02 * fs); f = x[:len(x) // n * n].reshape(-1, n); e = 10 * np.log10((f ** 2).mean(1) + 1e-12); q = e > np.percentile(e, 95) - 25; P = (np.abs(np.fft.rfft(f[q] * np.hanning(n), 4096)) ** 2).mean(0); F = np.fft.rfftfreq(4096, 1 / fs); c = np.cumsum(P) / P.sum(); b = lambda a, z: P[(F >= a) & (F < z)].sum() + 1e-15
    return dict(level=10 * np.log10((f[q] ** 2).mean() + 1e-12), peak=np.abs(x).max(), len=len(x) / fs, band=F[np.searchsorted(c, .995)], hf=10 * np.log10(b(3500, 7000) / b(100, 3500)), quiet=(e < np.percentile(e, 95) - 30).mean())
P, R = ear.models(os.environ.get('REF', '')); run = jax.jit(ear.raw); ut, dn = mos.get('utmos22', 1), mos.get('dnsmos-sig', 1); out = sys.argv[1]; J = json.load(open(out)) if os.path.exists(out) else {}; t = time.time(); n = 0
for f in [f for d in sys.argv[2:] for f in sorted(glob.glob(d + '/*.wav'))]:
    k = '/'.join(f.split('/')[-2:])
    if k in J: continue
    try: x, fs = sf.read(f); v = raw(x, fs); x = ear.norm(x, fs, 1)[:160000]
    except Exception as e: print('bad', k, e, flush=True); continue
    y, m = ear.pad(x); v.update(zip(('near6', 'near9', 'fault7'), map(float, run(P, R, y, m)))); v['utmos22'] = float(ut.score(x)); q = dn.scores(np.tile(x, 1 + 144160 // len(x))[:max(len(x), 144160)]); v['ovrl'], v['p808'] = q['dnsmos-ovrl'], q['dnsmos-p808']; v.update(vary.measure(x) or {})
    J[k] = {a: round(float(b), 4) for a, b in v.items()}; n += 1
    if n % 40 == 0: json.dump(J, open(out, 'w'), indent=0); print(n, k, '%.1f s for each file' % ((time.time() - t) / n), flush=True)
json.dump(J, open(out, 'w'), indent=0); print('done', out, len(J), flush=True)
