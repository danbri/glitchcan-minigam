"""All token tables -> targets.json and tables.md:  python3 -I targets.py <dir with *.json.gz> <sentences.json> <fit30.json> <outdir> [draws]
Sets: bdl rms aew jmk (same prompts), p311 p334 p345 p360 (own texts), eng (live man, own rate), eng135, engV (VCTK texts), engT / engN (engine with true / tracked formants, no token beside a nasal)."""
import os
for _k in ('OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS'): os.environ.setdefault(_k, '1')
import json, sys, warnings
import numpy as np
warnings.filterwarnings('ignore'); sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import measure as M
W, sj, fj, out = sys.argv[1:5]; nb = int(sys.argv[5]) if len(sys.argv) > 5 else 60
A = ['bdl', 'rms', 'aew', 'jmk']; V = ['p311', 'p334', 'p345', 'p360']; E = ['eng', 'eng135', 'engV']; has = lambda s: os.path.exists(f'{W}/{s}.json.gz')
V = [v for v in V if has(v)]; E = [e for e in E if has(e)]; T = {s: M.pack(M.load(f'{W}/{s}.json.gz')) for s in A + V + E}
G = float(np.mean([M.scale(T[s]) for s in A + V])); ids = [s['id'] for s in json.load(open(sj))]; fit = [s['id'] for s in json.load(open(fj))]
tri = {a: [[T[b] for b in A if b != a]] for a in A}; tri.update({e: [[T[b] for b in A if b != a] for a in A] for e in ('eng', 'eng135')})
rng = np.random.default_rng(11); R = {}
def val(s, w=None): t = T[s]; return M.numbers(M.take(t, w) if w is not None else t, tri.get(s, []), G)
draws = [list(rng.choice(ids, len(ids))) for _ in range(nb)]; fdraws = [list(rng.choice(fit, len(fit))) for _ in range(nb)]
for s in A + V + E:
    r = {'all': val(s)}; own = sorted(set(T[s]['s'])); r['n'] = len(own); dr = draws if s in A + ['eng'] else [list(np.random.default_rng(100 + q).choice(own, len(own))) for q in range(nb)]
    B = [val(s, w) for w in dr]; r['se'] = {k: float(np.nanstd([b.get(k, np.nan) for b in B])) for k in r['all']}; r['B'] = B
    if s in A + ['eng']: r['fit'] = val(s, fit); BF = [val(s, w) for w in fdraws]; r['fse'] = {k: float(np.nanstd([b.get(k, np.nan) for b in BF])) for k in r['fit']}; r['FB'] = BF
    R[s] = r; print(s, r['n'], flush=True)
err = {}
if has('engT') and has('engN'):
    X = {}
    for s in ('engT', 'engN'): T[s] = M.pack(M.load(f'{W}/{s}.json.gz')); X[s] = M.numbers(T[s], tri['eng'], G); X[s + 'f'] = M.numbers(M.take(T[s], fit), tri['eng'], G)
    err = {k: X['engN'][k] - X['engT'].get(k, np.nan) for k in X['engN']}
f = lambda v: None if v is None or not np.isfinite(v) else float(f'{v:.4g}')
O = {}
for k in sorted(set().union(*[R[s]['all'] for s in A + ['eng']]), key=str):
    g = lambda s, w='all': R[s].get(w, {}).get(k, np.nan) if s in R else np.nan
    a = np.array([g(s) for s in A]); v = np.array([g(s) for s in V]); e = g('eng'); c = [g(s) for s in A if s != 'aew']; m, sd = np.nanmean(a), np.nanstd(a, ddof=1)
    near = 0 if np.nanmin(a) <= e <= np.nanmax(a) else e - np.nanmax(a) if e > np.nanmax(a) else e - np.nanmin(a); p = [k in B_ for B_ in ()]
    aa = np.r_[a, v]; near8 = 0 if not np.isfinite(e) or np.nanmin(aa) <= e <= np.nanmax(aa) else e - np.nanmax(aa) if e > np.nanmax(aa) else e - np.nanmin(aa)
    ff = np.array([g(s, 'fit') for s in A]); fe = g('eng', 'fit'); fn = 0 if not np.isfinite(fe) or not np.isfinite(ff).any() or np.nanmin(ff) <= fe <= np.nanmax(ff) else fe - np.nanmax(ff) if fe > np.nanmax(ff) else fe - np.nanmin(ff)
    fs = np.nan
    if fn and np.isfinite(fn):
        q = A[int(np.nanargmin(np.abs(ff - fe)))]; fs = float(np.nanstd([x.get(k, np.nan) - y.get(k, np.nan) for x, y in zip(R['eng']['FB'], R[q]['FB'])]))
    O[k] = dict(men={s: f(g(s)) for s in A}, mean=f(m), sd=f(sd), se_men=f(np.nanmean([R[s]['se'].get(k, np.nan) for s in A])), vctk={s: f(g(s)) for s in V}, sd8=f(np.nanstd(aa, ddof=1)), mean8=f(np.nanmean(aa)), engine=f(e), se=f(R['eng']['se'].get(k, np.nan)), engine135=f(g('eng135')), engineV=f(g('engV')), tracker_error=f(err.get(k, np.nan)),
                to_nearest=f(near), to_nearest8=f(near8), d=f((e - m) / sd) if sd else None, fit=dict(men={s: f(g(s, 'fit')) for s in A}, mean=f(np.nanmean(ff)), lo=f(np.nanmin(ff)) if np.isfinite(ff).any() else None, hi=f(np.nanmax(ff)) if np.isfinite(ff).any() else None, engine=f(fe), to_nearest=f(fn), se=f(fs)))
L = {}
for s in A + V + E:
    L[s] = {}
    for k in (0, 1):
        z = M.locus(T[s], k, G)
        if s in A + ['eng']:
            own = sorted(set(T[s]['s'])); q = [M.locus(M.take(T[s], list(np.random.default_rng(300 + b).choice(own, len(own)))), k, G) for b in range(12)]
            z['se'] = {w: {p: f(np.std([x[w][p] for x in q])) for p in z[w]} for w in ('slope', 'pull', 'target') if all(set(x[w]) == set(z[w]) for x in q)}; z['se']['tau_ms'] = f(np.std([x['tau_ms'] for x in q]))
        L[s][f'F{k + 1}'] = json.loads(json.dumps(z), parse_float=lambda v: f(float(v)))
CT = {s: {f'{a}.{b}': int(((T[s]['p'] == a) & (T[s]['pos'] == b)).sum()) for a in M.GL for b in ('init', 'inter', 'stop', 'fric', 'coda')} | {v: int((T[s]['p'] == v).sum()) for v in sorted(M.VOW)} for s in A + V + E}
CF = {f'{a}.{b}': int(((T['bdl']['p'] == a) & (T['bdl']['pos'] == b) & np.isin(T['bdl']['s'], fit)).sum()) for a in M.GL for b in ('init', 'inter', 'stop', 'fric', 'coda')} | {v: int(((T['bdl']['p'] == v) & np.isin(T['bdl']['s'], fit)).sum()) for v in sorted(M.VOW)}
json.dump(dict(what='Movement targets, part "targets" of round 2: see README.md. Formants in Hz scaled to the mean man (exp(G - g)); half, t2080, D in ms; move, diph, open90, stress.F1 in % (100 x log ratio); long.speed in % per 10 ms; slopes, exponents, space (SD of log F over ten vowels) without unit.',
               G=G, g_men={s: float(np.exp(M.scale(T[s]))) for s in A + V + E}, sentences={s: R[s]['n'] for s in R}, counts=CT, counts_fit30=CF, numbers=O, vowel_model=L), open(out + '/targets.json', 'w'), indent=0, separators=(',', ':'))
print('G', np.exp(G), len(O), 'numbers')
