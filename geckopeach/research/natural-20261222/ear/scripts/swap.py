"""swap.py <work dir>: hybrids of our live voice and a real recording of the same sentence (World, 5 ms), to find which property gives the voice away.
Time axes are joined with DTW on WavLM layer 9. Every condition also exists with a SECOND HUMAN in the place of our voice (control: what a mixture costs by itself).
<work>/norm/swap-<base>-<donor>-<code>/<id>.wav. code = 4 letters for envelope, periodicity (voicing and aperiodicity), f0 contour, timing: r = base (real), o = donor (ours or human).
f0 of the donor is moved to the median of the base. Then parts of the envelope at real timing, all else real (d-*: donor part into the real one; u-*: real part into the donor one)."""
import json, os, sys, zlib
os.environ.setdefault('XLA_FLAGS', '--xla_cpu_multi_thread_eigen=false intra_op_parallelism_threads=1')
import numpy as np, soundfile as sf
from numba import njit
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import jax, wavlm, faults as F
from norm import norm
from feats import embed
W = sys.argv[1]; IDS = [s['id'] for s in json.load(open(H + '/../sentences.json'))][2::5]
P = wavlm.load(W + '/m/wavlm-base-plus-pytorch_model.bin'); L = lambda s, i: sf.read(f'{W}/norm/{s}/{i}.wav')[0]
@njit(cache=False)
def dtw(C):
    n, m = C.shape; D = np.full((n + 1, m + 1), 1e18); D[0, 0] = 0; T = np.zeros((n + 1, m + 1), np.int8)
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            a, b, c = D[i - 1, j - 1], D[i - 1, j] + .02, D[i, j - 1] + .02; k = 0
            if b < a: a = b; k = 1
            if c < a: a = c; k = 2
            D[i, j] = a + C[i - 1, j - 1]; T[i, j] = k
    p = []; i, j = n, m
    while i > 0 and j > 0:
        p.append((i - 1, j - 1)); k = T[i, j]
        if k == 0: i -= 1; j -= 1
        elif k == 1: i -= 1
        else: j -= 1
    return p[::-1]
def path(x, y):
    """For each 5 ms frame of x the (real valued) frame of y."""
    n = lambda h: (h[9] - h[9].mean(0)) / np.linalg.norm(h[9] - h[9].mean(0), axis=1, keepdims=True)
    a, b = n(embed(P, x)[0]), n(embed(P, y)[0]); p = np.array(dtw((1 - a @ b.T).astype(np.float64))); u = np.arange(len(a)); v = np.array([p[p[:, 0] == i, 1].mean() for i in u]); v = np.convolve(np.pad(v, 1, 'edge'), [.25, .5, .25], 'valid')
    return np.interp((np.arange(len(x) // 80 + 1) * 80 - 200) / 320, u, np.maximum.accumulate(v)) * 4 + 2.5
def an(x): f, s, a = F.an(x); v = f > 0; g = np.interp(np.arange(len(f)), np.flatnonzero(v), np.log(f[v])); return dict(e=np.log(s), v=v, a=a, g=g)
def warp(A, t):
    i = np.clip(np.round(t).astype(int), 0, len(A['v']) - 1); j = np.clip(t, 0, len(A['v']) - 1.001); k = j.astype(int); w = (j - k)[:, None]
    return dict(e=A['e'][k] * (1 - w) + A['e'][k + 1] * w, v=A['v'][i], a=A['a'][i], g=A['g'][i])
def syn(e, v, a, g): return F.syn(np.where(v, np.exp(g), 0.), np.exp(e), a)
fr = np.arange(513) * 16000 / 1024; BANDS = [('0-1k', 0, 1000), ('1-2.5k', 1000, 2500), ('2.5-4k', 2500, 4000), ('4-8k', 4000, 8001)]
def mask(lo, hi): r = lambda c: np.clip((fr - c) / 200 + .5, 0, 1) if 0 < c < 8000 else (np.ones(513) if c <= 0 else np.zeros(513)); return r(lo) * (1 - r(hi))
def lift(e, k): c = np.fft.irfft(e, axis=1); w = np.zeros(c.shape[1]); w[:k] = 1; w[-k + 1:] = 1; return np.fft.rfft(c * w, axis=1).real
def put(n, i, y): p = f'{W}/norm/{n}/{i}.wav'; os.makedirs(os.path.dirname(p), exist_ok=True); sf.write(p, norm(y, 16000, zlib.crc32((n + i).encode())), 16000, 'PCM_16')
def job(base, donor, tag, ids):
    for i in ids:
        if os.path.exists(f'{W}/norm/swap-{tag}-u-slow/{i}.wav'): continue
        x, y = L(base, i), L(donor, i); A, B = an(x), an(y); sh = np.median(A['g'][A['v']]) - np.median(B['g'][B['v']]); B['g'] = B['g'] + sh
        for T, (Ax, Bx) in (('r', (A, warp(B, path(x, y)[:len(A['v'])]))), ('o', (warp(A, path(y, x)[:len(B['v'])]), B))):
            if T == 'o' and tag.endswith('hum'): continue
            n = min(len(Ax['v']), len(Bx['v'])); a, b = ({k: v[:n] for k, v in q.items()} for q in (Ax, Bx))
            for c in range(8): E, S, G = ((a, b)[c >> k & 1] for k in (2, 1, 0)); put(f'swap-{tag}-' + ''.join('ro'[c >> k & 1] for k in (2, 1, 0)) + T, i, syn(E['e'], S['v'], S['a'], G['g']))
            if T == 'o': continue
            pa, pb = a['e'].mean(1, keepdims=True), b['e'].mean(1, keepdims=True); act = pa[:, 0] > np.percentile(pa, 95) - 25 * .23; la, lb = (q['e'][act].mean(0) for q in (a, b)); pb2 = pb - pb[act].mean() + pa[act].mean(); eb = b['e'] - pb + pb2
            sm = lambda q: F.smooth(q, 100)
            parts = {'ltas': (a['e'] - la + lb, b['e'] - lb + la), 'gain': (a['e'] - pa + pb2, eb - pb2 + pa), 'fine': (lift(a['e'], 18) + eb - lift(eb, 18), lift(eb, 18) + a['e'] - lift(a['e'], 18)), 'slow': (a['e'] - sm(a['e']) + sm(eb), eb - sm(eb) + sm(a['e']))}
            for nm, lo, hi in BANDS: m = mask(lo, hi); parts[nm] = (a['e'] * (1 - m) + eb * m, eb * (1 - m) + a['e'] * m)
            un = ~a['v'] & ~b['v'] & act; vo = a['v'] & b['v']; g = np.exp(F.smooth(vo * 1., 15))[:, None]; g = F.smooth(vo * 1., 15)[:, None]; parts['voiced'] = (a['e'] * (1 - g) + eb * g, eb * (1 - g) + a['e'] * g)
            for nm, (d, u) in parts.items(): put(f'swap-{tag}-d-{nm}', i, syn(d, a['v'], a['a'], a['g'])); put(f'swap-{tag}-u-{nm}', i, syn(u, a['v'], a['a'], a['g']))
        print(tag, i, flush=True)
if __name__ == '__main__':
    for b, d, t, n in (('real-bdl', 'man-now', 'bdl-us', 12), ('real-bdl', 'real-rms', 'bdl-hum', 12), ('real-slt', 'woman-now', 'slt-us', 12), ('real-slt', 'real-clb', 'slt-hum', 12)): job(b, d, t, IDS[:n])
