"""python3 -I intract.py <dir> prep|cmp <ids>: prep writes the man's excitation with the envelope of our glottal source (level of our source); cmp compares the two ways."""
import json, os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import warnings; warnings.filterwarnings('ignore')
from cross import *
from meas import MB, db
d, c, ids = sys.argv[1:4]; L = {r['id']: r for r in json.load(open(d + '/lref.json'))}; os.makedirs(d + '/X', exist_ok=True)
for i in ids.split(','):
    r = L[i]; R = rd(f'{d}/{i}.wav'); N = len(R); fR = pitch(R); fG = fill(fR, r['phones'])
    if c == 'prep':
        # G is peak-normalised to 0.7; the LF pulse of the engine has its peak near 1 at voicing 1
        G = rd(f'{d}/G/{i}.wav'); G = np.pad(G, (0, max(0, N - len(G))))[:N]; EG = env(G, fG); vi = np.flatnonzero(fG > 0); EG = EG[vi]; EG = np.repeat(EG.mean(0)[None], len(fG), 0)
        x = colour(exc(R, env(R, fG)), EG); resample_poly(x, 3, 1).astype(np.float32).tofile(f'{d}/X/{i}.f32')
    else:
        sys.path.insert(0, ''); W = os.path.dirname(d); a, b, e = rd(f'{d}/I/{i}.wav')[:N], rd(f'{W}/st/env/{i}.wav'), rd(f'{d}/B/{i}.wav')[:N]
        M = lambda x: (lambda m: m - m[fG > 0].mean())(db(10 ** (env(np.pad(x, (0, N - len(x))), fG) / 10) @ MB.T)); A, B, E, Q = M(a), M(b), M(e), M(R); v = fG > 0
        q = lambda X, Y: float(np.sqrt(np.mean(((X - Y) - (X - Y)[v].mean(1, keepdims=True).mean())[v] ** 2)))
        from meas import measure
        m = [measure(x, r['phones']) for x in (np.pad(a, (0, N - len(a))), b)]
        print(i, 'mel spectrum in voiced frames, dB: two ways %.2f, tube against engine %.2f, against the man %.2f |' % (q(A, B), q(A, E), q(A, Q)), ' '.join('%s %.2f/%.2f' % (k, m[0][k], m[1][k]) for k in ('jitter', 'per_mid', 'per_hi', 'pulse_conc', 'ripple', 'noise_coh')), flush=True)
