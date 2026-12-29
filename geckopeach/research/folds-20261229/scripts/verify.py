"""Is the LF part really 2 % of the pulse of man 3?   python3 verify.py <out.json>
Own LF formula (Fant 1995, parameters found with a numerical solver, not the closed form of the engine) beside the source that the browser engine made (dump.mjs) and beside the training model (diff/scripts/model.py, 32-bit JAX)."""
import json, sys, glob, os
import numpy as np
from scipy.optimize import brentq
W = '/home/user/wt-diff-dl/folds/'; FS = 48000; O = {}
VO = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW L R W Y M N NG'.split())
def load(d, i):
    q = json.load(open(f'{W}{d}/{i}.json')); s = np.fromfile(f'{W}{d}/{i}.src.f32', np.float32).reshape(3, -1); return q, s
def own(Rd, rp):
    """Te, Tp, Ta of the Rd model, and the growth rate for zero net flow (None = there is no such pulse in one period)."""
    Ra = max(.002, (-1 + 4.8 * Rd) / 100 * rp); Rk = (22.4 + 11.8 * Rd) / 100; Rg = 1 / (4 * (.11 * Rd / (.5 + 1.2 * Rk) - Ra) / Rk); Tp = 1 / (2 * Rg); Te = Tp * (1 + Rk)
    if Te >= 1: return Te, Tp, Ra, None
    e = brentq(lambda e: e * Ra - 1 + np.exp(-e * (1 - Te)), 1e-3 / Ra, 5 / Ra) if Ra < 1 - Te else 1 / Ra
    w = np.pi / Tp; t = np.linspace(0, Te, 2001); tr = np.linspace(Te, 1, 2001); ret = np.trapezoid(-(np.exp(-e * (tr - Te)) - np.exp(-e * (1 - Te))) / (e * Ra), tr)
    f = lambda a: np.trapezoid(-np.exp(a * (t - Te)) * np.sin(w * t) / np.sin(w * Te), t) + ret
    try: return Te, Tp, Ra, brentq(f, -60, 120)
    except ValueError: return Te, Tp, Ra, None
def voiced(q):
    g = np.array(q['gci']); a = np.array(q['logA']); m = np.zeros(len(g), bool)
    for p, s, e in q['phones']:
        if p in VO: m |= (g >= s) & (g < e)
    T = np.diff(g, append=g[-1] + .05); return m & (a > -4) & (T < .025) & (T > .002)
for d in ('text', 'man3rec', 'fit', 'newrec'):
    E = np.zeros(4); te, no, rd, own_no, ph, B = [], [], [], [], [], np.zeros((3, 4)); J = []
    for f in sorted(glob.glob(W + d + '/*.json')):
        i = os.path.basename(f)[:-5]; q, (lf, st, fl) = load(d, i); g = np.array(q['gci']); v = voiced(q); t = np.array(q['Te']); te += list(t[v]); no += list(np.array(q['noSolution'])[v]); rd += list(np.array(q['Rd'])[v])
        own_no += [own(r, q['returnPhase'])[3] is None for r in np.array(q['Rd'])[v]]
        m = np.zeros(len(lf), bool)
        for k in np.flatnonzero(v[:-1] & v[1:]): m[int(g[k] * FS):int(g[k + 1] * FS)] = True
        E += [np.sum(lf[m] ** 2), np.sum(st[m] ** 2), np.sum((lf + st)[m] ** 2), 0]
        # by band: Hann windows of 30 ms that are voiced all over
        w = np.hanning(1440)
        for a in range(0, len(lf) - 1440, 720):
            if m[a:a + 1440].all():
                L, S, A = (np.abs(np.fft.rfft(x[a:a + 1440] * w)) ** 2 for x in (lf, st, lf + st)); fr = np.fft.rfftfreq(1440, 1 / FS)
                for b, (lo, hi) in enumerate(((0, 500), (500, 1000), (1000, 2500), (2500, 8000))): s = (fr >= lo) & (fr < hi); B[:, b] += [L[s].sum(), S[s].sum(), A[s].sum()]
        # where in the period, closure to closure, is the largest step of the LF part from one sample to the next
        for k in np.flatnonzero(v[:-1] & v[1:]):
            x = np.diff(lf[int(np.ceil(g[k] * FS)) - 4:int(g[k + 1] * FS) - 4]); ph.append(np.argmax(np.abs(x)) / len(x)); J.append(np.abs(x).max() / np.exp(q['logA'][k]))
    te, rd, ph = map(np.array, (te, rd, ph)); O[d] = o = dict(returnPhase=round(q['returnPhase'], 3), periods=len(te), Rd_5_50_95=[round(float(x), 2) for x in np.percentile(rd, (5, 50, 95))], Te_5_50_95=[round(float(x), 3) for x in np.percentile(te, (5, 50, 95))], closes_after_the_end_pct=round(100 * np.mean(te >= 1), 1), no_solution_pct=round(100 * np.mean(no), 1), no_solution_own_program_pct=round(100 * np.mean(own_no), 1),
        energy_LF_pct=round(100 * E[0] / E[2], 2), energy_curves_pct=round(100 * E[1] / E[2], 2), cross_pct=round(100 * (E[2] - E[0] - E[1]) / E[2], 2), LF_share_by_band_pct={n: round(100 * a / c, 1) for n, a, c in zip(('0-500', '500-1000', '1000-2500', '2500-8000'), B[0], B[2])}, curves_share_by_band_pct={n: round(100 * a / c, 1) for n, a, c in zip(('0-500', '500-1000', '1000-2500', '2500-8000'), B[1], B[2])},
        place_of_largest_step_LF={'median': round(float(np.median(ph)), 3), 'pct within 5 % of the closure': round(100 * np.mean((ph < .05) | (ph > .95)), 1), 'pct at .30 to .40': round(100 * np.mean((ph > .3) & (ph < .4)), 1)})
    print(d, json.dumps(o, indent=0), flush=True)
# training model against the browser engine, the same pulses
os.environ['TRACT_SO'] = '/home/user/wt-diff-dl/tract.so'; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../natural-20261222/diff/scripts'); import model as M, jax.numpy as jnp
for i in ('t1', 'k3'):
    q, (lf, st, fl) = load('text', i); y, f2 = M.pulses(jnp.asarray(q['gci'], jnp.float32), 0., jnp.asarray(q['Rd'], jnp.float32), jnp.clip(jnp.asarray(q['logA'], jnp.float32), -12, 3), q['returnPhase'], len(lf)); y = np.asarray(y); e = np.sum((y - lf) ** 2) / np.sum(lf ** 2); c = np.corrcoef(y, lf)[0, 1]; O['training model against browser, ' + i] = dict(error_dB=round(10 * np.log10(e), 1), correlation=round(float(c), 5)); print(i, O['training model against browser, ' + i])
json.dump(O, open(sys.argv[1], 'w'), indent=1, default=float)
