"""Medians, slopes and errors of the token tables (measure.py), the men's mean and spread, and the engine's distance.
  used by study.py (the men and the engine) and compare.py (one voice against reference.json). Decision rule: ../README.md, section 5."""
import gzip, json, os, sys, warnings
import numpy as np
warnings.filterwarnings('ignore')
V11 = 'IY IH EY EH AE AH ER AA AO OW UW'.split()
V12 = V11 + ['UH']
CV = 'B D G P T K M N'.split()
TT = [4, 8, 12, 16, 20, 25, 30, 40, 50, 60]
BN = ['%.1f-%.1f' % (1 + .5 * k, 1.5 + .5 * k) for k in range(10)]
NB = ['100-400', '400-700', '700-1000', '1000-1300', '1300-1700', '1700-2200', '2200-3000', '3000-4000']
VL = set('P T K F S TH SH CH'.split()); VD = set('B D G V Z DH JH ZH'.split())
MINN = 5
nan = float('nan')


class T:
    """Simple measures: name -> (sentence index, value) or (sentence index, x, y); composed ones in comp()."""
    def __init__(s, rows):
        s.ids = sorted({r['s'] for r in rows}); ix = {k: i for i, k in enumerate(s.ids)}; s.m = {}; s.sl = {}; A = {}
        def add(n, r, v):
            if v is not None and v == v: A.setdefault(n, []).append((ix[r['s']], v))
        def pair(n, r, x, y):
            if x is not None and y is not None: A.setdefault('~' + n, []).append((ix[r['s']], x, y))
        vt = {}
        for r in rows:
            if r['k'] == 'V' and r['p'] in V12: vt.setdefault(r['s'], []).append(r['pt'])
        vt = {k: np.median(v) for k, v in vt.items()}
        for r in rows:
            k = r['k']
            if k == 'V':
                p, st = r['p'], r['st']
                if p in V12 and st and r['dur'] >= .05:
                    for b, v in zip(BN, r['b']): add(f'band.{p}.{b}', r, v)
                    for c in ('5000', '4700', '5300'):
                        for j, v in enumerate(r['F' + c]): add(f'F{j+1}.{p}' + ('' if c == '5000' else '@' + c), r, v)
                    for j, v in enumerate(r['B']): add(f'B{j+1}.{p}', r, v)
                    for n in ('h12', 'h12c', 'h1a3', 'h1a3c', 'h1a1', 'cpp'): add('src.' + n, r, r.get(n))
                    for n in ('hnr', 'hnrhf'): add('src.' + n, r, r[n] if r[n] is not None and r[n] > -100 else None)
                    for n, v in zip(('0-0.5', '0.5-1', '1-2.5'), r.get('con') or ()): add('contrast.' + n, r, v)
                    add('move.F1speed', r, r.get('v1')); add('move.F2speed', r, r.get('v2'))
                if p in ('AH', 'AX') and st == 0:
                    for j, v in enumerate(r['F5000']): add(f'F{j+1}.schwa', r, v)
            elif k == 'dur':
                p, d = r['p'], 1000 * r['dur']; add('dur.all', r, d)
                if p in V12 + ['AX', 'AY', 'AW', 'OY']:
                    c = 'func' if r['f'] else 'str' if r['st'] else 'unstr'
                    if r['last']: add('dur.V.final.' + ('str' if r['st'] and not r['f'] else 'other'), r, d)
                    else:
                        add('dur.V.' + c, r, d)
                        if c == 'str': add('dur.V.str.' + ('lax' if p in ('IH', 'EH', 'UH', 'AH') else 'tense'), r, d)
                        if c == 'str' and r['nx'] in VL: add('dur.V.str.preVL', r, d)
                        if c == 'str' and r['nx'] in VD: add('dur.V.str.preVD', r, d)
                elif not r['last']: add('dur.C.' + p, r, d)
            elif k == 'CV':
                c, m = r['c'], r['mid']
                if m[1] is None: continue
                pair('locus.' + c, r, m[1], r['F2'][1] if c not in 'PTK' else r['on'][1])
                for t in (8, 20, 40): add(f'cv.{c}.dF2.{t}', r, None if r['F2'][TT.index(t)] is None else 100 * abs(r['F2'][TT.index(t)] / m[1] - 1))
                if r['on'][1] is not None: add(f'cv.{c}.dF2.on', r, 100 * abs(r['on'][1] / m[1] - 1))
                if m[0] and r['F1'][4]: add(f'cv.{c}.F1rel.20', r, r['F1'][4] / m[0])
                for t in (8, 20, 40): add(f'cv.{c}.lev.{t}', r, r['lev'][TT.index(t)])
                if None not in (r['on'][1], r['on'][2], m[2]) and c in 'GKTD' and m[2] > m[1] + 100: add(f'cv.{c}.F3F2on', r, (r['on'][2] - r['on'][1]) / (m[2] - m[1]))
            elif k == 'VC':
                if r['mid'][1]:
                    for t, v in zip((8, 20), r['F2']): add(f'vc.{r["c"]}.dF2.{t}', r, None if v is None else 100 * abs(v / r['mid'][1] - 1))
            elif k == 'ST':
                c = r['c']; q = r['pos']; ok = r['rise'] >= 6
                if c in 'TD' and q == 'med' and r['nst'] == 0 and 'clo' in r:  # the place of a flap in US English: its own measures
                    if ok: add(f'flap.{c}.closure', r, 1000 * r['clo']); add(f'flap.{c}.closelevel', r, r['lev'])
                    continue
                if 'clo' in r:
                    if ok and q != 'fin': add(f'stop.{c}.closure', r, 1000 * r['clo'])
                    if q != 'fin' and c in 'BDG': add(f'stop.{c}.voicebar', r, r['bar']); add(f'stop.{c}.voiced', r, 100 * r['vs'])
                    if q != 'fin': add(f'stop.{c}.closelevel', r, r['lev'])
                if q == 'fin': add('stop.final.release', r, 100. * (r['rise'] >= 10))
                if q != 'fin' and c in 'BDG': add(f'stop.{c}.release', r, r['rise'])
                if ok and q != 'fin':
                    for n, v in zip(('level', 'cog', 'peak', 'slope', 'b12', 'b24', 'b48'), r['burst']): add(f'burst.{c}.{n}', r, v)
                    for n, v in zip(('level', 'cog'), r.get('asp') or ()): add(f'asp.{c}.{n}', r, v)
                    if q == 'ini' and r['nst'] is not None and r.get('vot'): add(f'vot.{c}', r, 1000 * r['vot'])
            elif k == 'G':
                n = 'diph' if r['p'] in ('AY', 'AW', 'OY', 'EY', 'OW') else 'mono'
                for j, v in enumerate(r['g']): add(f'glide.{n}.F{j+1}', r, v)
            elif k == 'N':
                for b, v in zip(NB, r['P']): add(f'nasal.{r["p"]}.{b}', r, v - vt.get(r['s'], nan))
            elif k == 'nas':
                for t, o in zip((15, 35, 55), r['o']):
                    if o:
                        for n, v in zip(('A1P0', 'A1P1'), o): add(f'_nas.{r["side"]}.{n}.{t}.{int(r["nas"])}', r, v)
            elif k == 'S':
                for a, b in (('f0', 'f0.median'), ('rng', 'f0.range'), ('f0fall', 'f0.fall'), ('jit', 'src.jitter'), ('shim', 'src.shimmer'), ('vsd', 'level.vowelSD'), ('vfall', 'level.fall'), ('rate', 'dur.rate')): add(b, r, r[a])
            elif k == 'OB':
                c = r['c']
                for n, v in zip(('level', 'cog', 'peak', 'slope', 'b01', 'b12', 'b24', 'b48'), r.get('fr') or ()): add(f'fric.{c}.{n}', r, v)
        for n, a in A.items():
            a = np.array(a, float); i = a[:, 0].astype(int)
            if n[0] == '~': s.sl[n[1:]] = (i, a[:, 1], a[:, 2])
            else: s.m[n] = (i, a[:, 1])
        s.n = {**{k: len(v[0]) for k, v in s.m.items()}, **{k + '.slope': len(v[0]) for k, v in s.sl.items()}}


def med(v, w):
    if w is not None: v = np.repeat(v, w)
    return float(np.median(v)) if len(v) >= MINN else nan


def values(t, w=None):
    """w: how many times each sentence is drawn (bootstrap), or None."""
    o = {n: med(v, None if w is None else w[i]) if t.n[n] >= MINN else nan for n, (i, v) in t.m.items()}
    for n, (i, x, y) in t.sl.items():
        if t.n[n + '.slope'] < 8: continue
        if w is not None: x, y = np.repeat(x, w[i]), np.repeat(y, w[i])
        # two passes: tokens with a residual over 2.5 robust SD are tracking errors
        try:
            for _ in range(2):
                a, b = np.polyfit(x, y, 1); e = y - a * x - b; k = abs(e - np.median(e)) < 2.5 * 1.483 * np.median(abs(e - np.median(e))) + 1e-9; x, y = x[k], y[k]
            a, b = np.polyfit(x, y, 1)
        except Exception: a = b = nan
        o[n + '.slope'] = float(a); o[n + '.at1500'] = float(a * 1500 + b)
    g = lambda n: o.get(n, nan)
    # share, not a median
    if 'stop.final.release' in t.m:
        i, v = t.m['stop.final.release']; o['stop.final.release'] = float(np.average(v, weights=None if w is None else w[i] + 1e-9))
    for c in 'BDG':
        if f'stop.{c}.voiced' in t.m: i, v = t.m[f'stop.{c}.voiced']; o[f'stop.{c}.voiced'] = float(np.average(v, weights=None if w is None else w[i] + 1e-9)) if len(v) >= MINN else nan
    for b in BN: o['band.mean.' + b] = float(np.mean([g(f'band.{v}.{b}') for v in V11])); o['band.front.' + b] = float(np.mean([g(f'band.{v}.{b}') for v in 'IY IH EY EH AE'.split()])); o['band.back.' + b] = float(np.mean([g(f'band.{v}.{b}') for v in 'AH ER AA AO OW UW'.split()]))
    o['tilt.1-4kHz'] = float(np.polyfit(np.arange(6) * .5 + 1.25, [o['band.mean.' + b] for b in BN[:6]], 1)[0]) if o['band.mean.1.0-1.5'] == o['band.mean.1.0-1.5'] else nan
    for a in ('', '@4700', '@5300'):
        M = {j: np.array([g(f'F{j}.{v}{a}') for v in V11]) for j in (1, 2, 3, 4)}
        for j in (1, 2, 3, 4): o[f'F{j}.mean{a}'] = float(np.exp(np.mean(np.log(M[j]))))
        fm = np.array([np.mean(M[j]) for j in (1, 2, 3, 4)]); h = np.array([.5, 1.5, 2.5, 3.5]); o['tract.cm.F1-F4' + a] = float(35000 / 2 / (np.sum(fm * h) / np.sum(h * h)))
        for j in (3, 4): o[f'tract.cm.F{j}' + a] = float(35000 * (2 * j - 1) / 4 / np.mean(M[j]))
        if not a:
            o['space.sdF1'] = float(100 * np.std(np.log(M[1]), ddof=1)); o['space.sdF2'] = float(100 * np.std(np.log(M[2]), ddof=1)); o['F4.sdvowels'] = float(100 * np.std(np.log(M[4]), ddof=1))
    for j in (1, 2, 3): o[f'B{j}.mean'] = float(np.mean([g(f'B{j}.{v}') for v in V11]))
    for b in NB: o['nasal.M-N.' + b] = g('nasal.M.' + b) - g('nasal.N.' + b)
    for sd in ('N>V', 'V>N'):
        for n in ('A1P0', 'A1P1'):
            for tm in (15, 35, 55): o[f'nasality.{sd}.{n}.{tm}'] = g(f'_nas.{sd}.{n}.{tm}.0') - g(f'_nas.{sd}.{n}.{tm}.1')
    A = g('dur.all')
    for n in [n for n in o if n.startswith('dur.C.') or n in ('dur.V.str', 'dur.V.unstr', 'dur.V.func')]: o[n.replace('dur.', 'durrel.', 1)] = o[n] / A
    o['durratio.unstr/str'] = g('dur.V.unstr') / g('dur.V.str'); o['durratio.func/str'] = g('dur.V.func') / g('dur.V.str'); o['durratio.final/str'] = g('dur.V.final.str') / g('dur.V.str')
    o['durratio.preVL/preVD'] = g('dur.V.str.preVL') / g('dur.V.str.preVD'); o['durratio.lax/tense'] = g('dur.V.str.lax') / g('dur.V.str.tense')
    return {k: v for k, v in o.items() if k[0] != '_'}


def load(f): return T(json.load(gzip.open(f, 'rt')))


def boot(t, tag, order=None, B=300):
    """Bootstrap over sentences; sets with the same tag and the same sentence list (order) get the same draws."""
    r = np.random.default_rng([ord(c) for c in tag]); order = order or t.ids; n = len(order); at = [order.index(i) for i in t.ids]; S = []
    for _ in range(B): S.append(values(t, np.bincount(r.integers(0, n, n), minlength=n)[at]))
    return {k: np.array([s.get(k, nan) for s in S]) for k in values(t)}
