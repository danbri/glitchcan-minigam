"""The men, their spread, and the engine's distance.  python3 -I study.py <dir with <set>.json.gz> <out dir>
Sets: bdl rms aew p311 p334 p345 p360 (reference), jmk (held out), p3xxm1 (VCTK mic1), e_man e_man168 e_old (ARCTIC sentences), e_manV (VCTK
sentences), e_manP (e_man at the planner's phone times), e_manF (rate 1.35). Writes table.json, reference.json. Rule: ../README.md, section 5.
Corrected 2026-12-22 after the independent check: a phone duration (dur.*) is a robust fault only if it is also a fault at the planner's phone times, because
PocketSphinx makes the engine's nasals 32 ms too long (../aligncheck.txt); reference.json names the faults that depend on the choice to leave jmk out."""
import importlib.util, json, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sp = importlib.util.spec_from_file_location('tb', HERE + '/table.py'); tb = importlib.util.module_from_spec(sp); sp.loader.exec_module(tb)
D, OUT = sys.argv[1:3]
MEN = 'bdl rms aew p311 p334 p345 p360'.split(); ENG = ['e_man', 'e_man168', 'e_old', 'e_manV', 'e_manP', 'e_manF']
LIM = 2.447 * np.sqrt(8 / 7); LIM6 = 2.571 * np.sqrt(7 / 6)
sets = MEN + ['jmk'] + [c + 'm1' for c in MEN if c[0] == 'p'] + ENG
A = sorted({i for c in ('bdl', 'rms', 'aew', 'jmk', 'e_man') for i in tb.load(f'{D}/{c}.json.gz').ids})
V, B, N = {}, {}, {}
for c in sets:
    f = f'{D}/{c}.json.gz'
    if not os.path.exists(f): print('missing', c); continue
    t = tb.load(f); V[c] = tb.values(t); N[c] = t.n
    B[c] = tb.boot(t, *(('A', A) if c in ('bdl', 'rms', 'aew', 'jmk', 'e_man', 'e_man168', 'e_old', 'e_manP', 'e_manF') else (c[:4], None)))
    print(c, len(t.ids), len(V[c]), flush=True)
keys = sorted({k for c in MEN + ['e_man'] for k in V[c]})
g = lambda c, k: V.get(c, {}).get(k, np.nan)
sd = lambda c, k: float(np.nanstd(B[c][k])) if c in B and k in B[c] else np.nan
R = {}
for k in keys:
    x = np.array([g(c, k) for c in MEN]); ok = np.isfinite(x)
    if ok.sum() < 5: continue
    y = x[ok]; m, s, lo, hi = y.mean(), y.std(ddof=1), y.min(), y.max(); se = np.array([sd(c, k) for c in MEN])[ok]
    r = dict(n_men=int(ok.sum()), mean=m, sd=s, lo=lo, hi=hi, men={c: g(c, k) for c in MEN}, se_man=float(np.sqrt(np.mean(se ** 2))), jmk=g('jmk', k), eng={}, tokens=[int(N[c].get(k, 0)) for c in MEN + ['e_man']])
    xm = np.array([g(c + 'm1' if c[0] == 'p' else c, k) for c in MEN]); r['mic1'] = [float(np.nanmin(xm)), float(np.nanmax(xm)), float(np.nanmean([xm[i] - x[i] for i in range(3, 7)]))]
    for e in ENG + ['jmk']:
        v = g(e, k)
        if not np.isfinite(v): continue
        q = dict(v=v, se=sd(e, k), d=(v - m) / s, side=int(v > hi) - int(v < lo))
        if q['side']:
            nr = [c for c in MEN if g(c, k) == (hi if q['side'] > 0 else lo)][0]; q['near'] = nr; q['gap'] = v - g(nr, k); q['gapse'] = float(np.nanstd(B[e][k] - B[nr][k])) if nr in ('bdl', 'rms', 'aew') and e != 'e_manV' else float(np.hypot(sd(e, k), sd(nr, k)))
            q['fault'] = bool(abs(q['d']) > LIM and abs(q['gap']) > 2 * q['gapse'])
        else: q['fault'] = False
        r['eng'][e] = q
    e = r['eng'].get('e_man')
    if e and e['side']:
        a = r['eng'].get('e_manV'); b = e['v'] > r['mic1'][1] if e['side'] > 0 else e['v'] < r['mic1'][0]
        r['robust'] = bool(e['fault'] and a and a['side'] == e['side'] and b)
        w = r['eng'].get('e_manP')
        if r['robust'] and k.startswith('dur.') and not (w and w['fault'] and w['side'] == e['side']): r['robust'] = False; r['aligner'] = True
    else: r['robust'] = False
    # after the first table: also outside all eight men (with jmk), and outside the four ARCTIC men (same sentences, same kind of recording)
    if e and e['side']:
        o = [g(c, k) for c in MEN + ['jmk']]; q = [g(c, k) for c in ('bdl', 'rms', 'aew', 'jmk')]; w = e['side'] * np.array([e['v']] * 8)
        r['out8'] = bool((w > e['side'] * np.array(o))[np.isfinite(o)].all()); r['out4'] = bool((w[:4] > e['side'] * np.array(q))[np.isfinite(q)].all())
    else: r['out8'] = r['out4'] = False
    # leave one out: each man against the other six
    r['loo'] = {}
    for i, c in enumerate(MEN):
        if not ok[i]: continue
        z = np.delete(x, i); z = z[np.isfinite(z)]
        if len(z) < 5: continue
        side = int(x[i] > z.max()) - int(x[i] < z.min()); d = (x[i] - z.mean()) / z.std(ddof=1); near = z.max() if side > 0 else z.min(); cn = [o for o in MEN if g(o, k) == near]
        r['loo'][c] = dict(d=d, side=side, fault=bool(side and abs(d) > LIM6 and abs(x[i] - near) > 2 * np.hypot(sd(c, k), sd(cn[0], k))))
    R[k] = r
def clean(o):
    if isinstance(o, dict): return {k: clean(v) for k, v in o.items()}
    if isinstance(o, (list, tuple)): return [clean(v) for v in o]
    if isinstance(o, (float, np.floating)): return None if not np.isfinite(o) else float(f'{o:.4g}')
    if isinstance(o, np.integer): return int(o)
    return o
def with_jmk(r):  # still a fault if jmk is the eighth man of the reference? limit t(7) = 2.365
    x = np.array([v for v in [*r['men'].values(), r['jmk']] if np.isfinite(v)]); return bool(abs(r['eng']['e_man']['v'] - x.mean()) > 2.365 * np.sqrt(1 + 1 / len(x)) * x.std(ddof=1))
FAULTS = sorted([k for k in R if R[k]['robust'] and R[k]['out8'] and '@' not in k], key=lambda k: -abs(R[k]['eng']['e_man']['d']))
NOTES = dict(voice='The man voice BEFORE the hiss repair (5114a1411, 2026-12-22, 16:39 UTC). Measure the present voice again before a fit uses this list.',
             removed_aligner_error={k: dict(aligner_ms=R[k]['eng']['e_man']['v'], planner_ms=R[k]['eng']['e_manP']['v'], lo_ms=R[k]['lo'], hi_ms=R[k]['hi']) for k in sorted(R) if R[k].get('aligner')},
             not_a_fault_with_jmk_in_the_reference=[k for k in FAULTS if not with_jmk(R[k])],
             F4='F4 values are Burg values. In back vowels of the engine Burg takes the larynx-tube resonance, not F4. Use the spectrum levels (band.*) and the closed-form F4 as targets.',
             source='No target for a fit: docs/geckopeach-source2-20261221.md tested more jitter, shimmer and noise and adopted nothing. Praat jitter does not follow the jitter of the engine.',
             check='geckopeach/research/swap2-20261222/independent-check.md')
os.makedirs(OUT, exist_ok=True)
json.dump(clean(R), open(OUT + '/table.json', 'w'), separators=(',', ':'))
json.dump(dict(about='Acoustic reference of seven US men (CMU ARCTIC bdl rms aew; VCTK p311 p334 p345 p360), 100 sentences each. Per measure: mean and SD between men, range, SE of one man, values. '
               'Made by scripts/study.py; names: README.md. No recordings. CMU ARCTIC: free licence, (c) 2003 Carnegie Mellon University. VCTK 0.92: CC BY 4.0, University of Edinburgh.',
               speakers=MEN, faults_of_man_20261222=FAULTS, notes_on_faults=clean(NOTES), measures={k: dict(mean=r['mean'], sd=r['sd'], lo=r['lo'], hi=r['hi'], n=r['n_men'], se1=r['se_man'], men=[r['men'][c] for c in MEN]) for k, r in clean(R).items()}), open(OUT + '/reference.json', 'w'), separators=(',', ':'))
# counts, only simple measures (no means of others, no check formant ceilings, no ratio copies)
simple = [k for k in R if '@' not in k and not k.startswith(('band.mean', 'band.front', 'band.back', 'durrel.', 'durratio', 'nasal.M-N', 'tract', 'space', 'tilt')) and '.mean' not in k]
def row(f, ks): q = [f(R[k]) for k in ks]; q = [v for v in q if v]; return f"{len(q)} measures: outside {100*np.mean([v['side'] != 0 for v in q]):.0f} %, fault {100*np.mean([v['fault'] for v in q]):.1f} %, median |d| {np.median([abs(v['d']) for v in q]):.2f}"
print('simple measures', len(simple), 'of', len(R))
for e in ENG + ['jmk']: print(e, row(lambda r: r['eng'].get(e), simple))
for c in MEN: print('one man against six:', c, row(lambda r: r['loo'].get(c), simple))
print('robust faults of e_man', sum(R[k]['robust'] for k in simple), ', also outside with jmk', sum(R[k]['robust'] and R[k]['out8'] for k in simple), ', also outside the four ARCTIC men', sum(R[k]['robust'] and R[k]['out8'] and R[k]['out4'] for k in simple))
for t in (4, 6, 8): print(f'share with |d| over {t}: engine', *(f"{e} {100*np.mean([abs(R[k]['eng'][e]['d']) > t for k in simple if e in R[k]['eng']]):.1f} %" for e in ('e_man', 'jmk')), ', one man against six', *(f"{100*np.mean([abs(R[k]['loo'][c]['d']) > t for k in simple if c in R[k]['loo']]):.1f}" for c in MEN))
