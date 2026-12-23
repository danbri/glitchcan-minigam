"""Take parts of a fit away, or put parts of the recording on the planner sound, and render again (then near_others.py, score.py).
  python3 variants.py <js.json> <fit dir> <ref dir> <out dir> <tag of the fit> id,id
From the fit <tag>: base; nodt (regular pulses); Rd1 (one Rd per sentence); smA (pulse levels smoothed over 9 periods); noasp (no breath noise); noall = nodt + Rd1 + smA + noasp.
From condition B (planner at recorded times and f0): B-eq (best fixed equaliser), B-en (energy contour of the recording, 25 ms), B-eqen (both)."""
import copy, os, pickle, sys
import numpy as np, soundfile as sf, jax, jax.numpy as jnp, model as M, synth as S, measure as D
from scipy.signal import firwin2
js, fit, ref, out, tag, ids = sys.argv[1:7]; c = M.Const(js); T = 680
f = jax.jit(lambda P, g, k: S.synth(c, 'a', P, g, T, k)[0]); fb = jax.jit(lambda P, g, k: S.synth(c, 'b', P, g, T, k)[0])
def w(t, i, y): os.makedirs(f'{out}/{t}', exist_ok=True); sf.write(f'{out}/{t}/{i}.wav', y / max(1, abs(y).max() * 1.02), 16000)
sm = lambda v, n: np.convolve(np.pad(v, n // 2, mode='edge'), np.ones(n) / n, 'valid').astype(np.float32)
def nodt(P, vo): P['p']['dt'] = P['p']['dt'] * 0
def rd1(P, vo): P['p']['Rd'] = np.full_like(P['p']['Rd'], np.median(P['p']['Rd'][vo > 0]))
def sma(P, vo): P['p']['logA'] = sm(P['p']['logA'], 9)
def noasp(P, vo):
    for n in ('asp', 'hf'): P['t'][n]['s1'] = P['t'][n]['s1'] * 0 - 8; P['t'][n].update({k: v * 0 for k, v in P['t'][n].items() if k != 's1'})
def al(P, vo): [h(P, vo) for h in (nodt, rd1, sma, noasp)]
for i in ids.split(','):
    q = pickle.load(open(f'{fit}/{tag}/{i}.pkl', 'rb')); n = int(q['dur'] * 16000); g = jnp.asarray(q['gci'], jnp.float32)
    for name, h in dict(base=None, nodt=nodt, Rd1=rd1, smA=sma, noasp=noasp, noall=al).items():
        P = copy.deepcopy(q['P']); h and h(P, q['vo'])
        w(f'{tag}-{name}', i, np.asarray((f if q['cond'] == 'a' else fb)(jax.tree.map(jnp.asarray, P), g, jax.random.PRNGKey(99)))[:n])
    if tag != 'plan': continue
    x, _ = sf.read(f'{ref}/{i}.wav'); y, _ = sf.read(f'{fit}/B/{i}.wav'); y = np.pad(y, (0, max(0, len(x) - len(y))))[:len(x)]
    def eq(y):
        X, Y = D.lm(x), D.lm(y); v = X.max(1) > X.max() - 30; e = (np.maximum(X, X.max() - 60)[v]).mean(0) - (np.maximum(Y, Y.max() - 60)[v]).mean(0); e -= e.mean()
        fr = np.linspace(0, 8000, 257); h = firwin2(511, fr / 8000, 10 ** (np.interp(fr, D.mid, e) / 20)); return np.convolve(y, h)[255:255 + len(y)]
    def en(y):
        k = np.hanning(400); a = lambda s: np.sqrt(np.convolve(s ** 2, k / k.sum(), 'same') + 1e-7); r = a(x) / a(y); return y * np.clip(r, 0, 10)
    w('B-eq', i, eq(y)); w('B-en', i, en(y)); w('B-eqen', i, en(eq(y)))
