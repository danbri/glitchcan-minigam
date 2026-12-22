"""Movement numbers of one voice (recordings or renders; the same code for both).
  python3 -I measure.py tokens <dir> <out.json.gz> [--planned] [--truth] [--nonasal]
     <dir>/ref.json (phone times, prep.py align) + 16 kHz WAV -> one row for each vowel and /l r w y/ and one for each change between two of them.
     --planned: the planner's phone times. --truth: the known formants of the engine (truth.json of render.mjs) in place of the tracked ones.
  Import: load(file) and numbers(tok, men) -> {name: value}. targets.py makes targets.json, score.py compares one render with it.
Definitions: README.md, part "targets". Formants are natural logs inside; the output is in Hz (scaled to the mean man), ms, % or ratios."""
import os
for _k in ('OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS'): os.environ.setdefault(_k, '1')
import gzip, json, sys
import numpy as np
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import track as T

MONO = 'IY IH EH AE AH AA AO OW UH UW'.split()      # the ten vowels of the speaker scale and of the vowel space
DIPH = 'EY AY AW OY OW'.split(); LONG = 'IY IH EH AE AH AA AO UW UH ER'.split(); GL = 'L R W Y'.split()
VOW = set(MONO) | {'ER', 'EY', 'AY', 'AW', 'OY', 'AX'}; SON = VOW | set(GL)
PLACES = 'lab cor pal vel L R W'.split()
PL = {**{p: 'lab' for p in 'P B M F V'.split()}, **{p: 'cor' for p in 'T D N S Z TH DH DX'.split()}, **{p: 'pal' for p in 'SH CH ZH JH Y'.split()}, **{p: 'vel' for p in 'K G NG'.split()}, 'L': 'L', 'R': 'R', 'W': 'W', 'ER': 'R'}
STOP = set('P T K B D G'.split()); FRIC = set('F V TH DH S Z SH ZH HH CH JH'.split()); NAS = {'M', 'N', 'NG'}
GMEN = None  # mean g (log Hz) of the men, from targets.json; the scale of the output


def tokens(d, planned=False, truth=False, nonasal=False):
    import soundfile as sf
    ref = json.load(open(d + '/ref.json')); tr = json.load(open(d + '/truth.json')) if truth else None; rows = []; rn = lambda v: [None if not np.isfinite(u) else round(float(u), 4) for u in v]
    for r in ref:
        ph = r['phones']
        if planned:
            if 'pt0' not in ph[0]: continue
            for p in ph: p['t0'], p['t1'] = p['pt0'], p['pt1']
        if not truth: x, fs = sf.read(f"{d}/{r['id']}.wav", dtype='float64'); assert fs == 16000
        adj = lambda i: 0 < i < len(ph) and ph[i]['t0'] - ph[i - 1]['t1'] < .02
        runs, own = [], {}
        for i, p in enumerate(ph):
            if p['p'] not in SON: continue
            if adj(i) and ph[i - 1]['p'] in SON: runs[-1][1] = p['t1']
            else: runs.append([p['t0'], p['t1']])
            own[i] = len(runs) - 1
        if truth: q = np.array(tr[r['id']]); TK = [(q[:, 0], np.log(q[:, 1:4]))] * len(runs)
        else: TK = [(t, np.log(F)) for t, F in T.track(x, runs)]
        def at(i, u):
            t, L = TK[own[i]]; u = np.clip(u, t[0], t[-1]) if len(t) else u
            return np.stack([np.interp(u, t, L[:, k]) for k in range(3)], -1) if len(t) > 1 else np.full(np.shape(u) + (3,), np.nan)
        cen = {}
        for i in own:
            p = ph[i]; du = p['t1'] - p['t0']; cen[i] = np.median(at(i, p['t0'] + du * np.linspace(.4, .6, 9)), 0)
        for i in own:
            p = ph[i]; du = p['t1'] - p['t0']; pv = ph[i - 1]['p'] if adj(i) else 'sil'; nx = ph[i + 1]['p'] if adj(i + 1) else 'sil'
            if nonasal and (pv in NAS or nx in NAS or (i > 1 and ph[i - 2]['p'] in NAS) or (i + 2 < len(ph) and ph[i + 2]['p'] in NAS)): continue
            iw, nw = p['j'] == 0, p['j'] == p['nj'] - 1
            if p['p'] in GL and nx in VOW: pos = 'init' if iw else 'inter' if pv in VOW and not nw else 'stop' if pv in STOP and not nw else 'fric' if pv in FRIC and not nw else 'other'
            elif p['p'] in 'LR' and pv in VOW and not iw: pos = 'coda'
            else: pos = 'v' if p['p'] in VOW else 'other'
            o = dict(s=r['id'], i=i, p=p['p'], pos=pos, st=p['s'], f=int(bool(p['f'])), pv=pv, nx=nx, d=round(du, 4), F=[rn(v) for v in at(i, p['t0'] + du * np.array([.1, .2, .3, .5, .7, .8, .9]))], c=rn(cen[i]))
            if p['p'] in GL and i + 1 in own and adj(i + 1): o['v'] = [rn(v) for v in at(i + 1, p['t1'] + np.array([.02, .04]))]
            rows.append(o)
            if i + 1 in own and adj(i + 1) and (p['p'] in GL or nx in GL):
                n = ph[i + 1]; a, b = p['t0'] + du / 2, (n['t0'] + n['t1']) / 2; t = np.arange(a, b, .002)
                if len(t) < 10: continue
                Y = at(i, t); h = []
                for k in range(3):
                    c0, c1 = cen[i][k], cen[i + 1][k]; dl = c1 - c0; z = [round(float(dl), 4) if np.isfinite(dl) else None, None, None]
                    if np.isfinite(dl) and abs(dl) > .04 and np.isfinite(Y[:, k]).all():
                        y = (Y[:, k] - c0) / dl; j = int(np.argmax(y >= .5))
                        if y[j] >= .5:
                            q0 = np.flatnonzero(y[:j + 1] < .2); q1 = np.flatnonzero(y[j:] >= .8); z[1] = round(float(t[j] - p['t1']) * 1000, 1)
                            if len(q1): z[2] = round(float(t[j + q1[0]] - (t[q0[-1]] if len(q0) else t[0])) * 1000 + 2 * (len(q0) > 0) * 0, 1)
                    h.append(z)
                rows.append(dict(s=r['id'], i=i, k='x', a=p['p'], b=n['p'], pos=pos if p['p'] in GL else 'toC', D=round(b - a, 4), h=h))
    return rows


def load(f):
    return json.load(gzip.open(f, 'rt'))


def pack(rows):
    """Arrays for numbers(): one set for the phones, one for the changes."""
    f = lambda v: np.array(v, float); P = [r for r in rows if 'k' not in r]; X = [r for r in rows if 'k' in r]; n3 = [None] * 3
    return dict(s=np.array([r['s'] for r in P]), i=np.array([r['i'] for r in P]), p=np.array([r['p'] for r in P]), pos=np.array([r['pos'] for r in P]), pv=np.array([r['pv'] for r in P]), nx=np.array([r['nx'] for r in P]),
                st=np.array([(r['st'] or 0) > 0 and not r['f'] for r in P]), d=f([r['d'] for r in P]), F=f([r['F'] for r in P]), c=f([r['c'] for r in P]), v=f([r.get('v') or [n3, n3] for r in P]),
                xs=np.array([r['s'] for r in X]), xi=np.array([r['i'] for r in X]), a=np.array([r['a'] for r in X]), b=np.array([r['b'] for r in X]), xp=np.array([r['pos'] for r in X]), D=f([r['D'] for r in X]), h=f([r['h'] for r in X]))


PK = 's i p pos pv nx st d F c v'.split(); XK = 'xs xi a b xp D h'.split()


def take(t, w):
    """Tokens of the sentences w (a list, may repeat: bootstrap)."""
    o = {}
    for ks, s in ((PK, 's'), (XK, 'xs')):
        ix = {}; [ix.setdefault(v, []).append(j) for j, v in enumerate(t[s])]; j = np.concatenate([ix.get(v, []) for v in w]).astype(int); u = np.concatenate([[q] * len(ix.get(v, [])) for q, v in enumerate(w)]).astype(int)
        for k in ks: o[k] = t[k][j]
        o['u' + s] = u
    return o


med = lambda x, n=4: float(np.nanmedian(x)) if np.isfinite(x).sum() >= n else np.nan
EXP = dict(lo=.12)
TH = (.15, .12, .08)


def scale(t):
    return np.mean([[med(t['c'][t['p'] == v, k], 2) for k in range(3)] for v in MONO if (t['p'] == v).sum() >= 2])


def keyed(t, by='c'):
    return {(a, b): k for k, (a, b) in enumerate(zip(t['s'], t['i']))}


def dev(t):
    """Deviation of each vowel's centre from the median of that vowel (same stress class) in this voice."""
    o = np.full(t['c'].shape, np.nan)
    for v in VOW:
        for st in (0, 1):
            j = (t['p'] == v) & (t['st'] == st)
            if j.sum() >= 4: o[j] = t['c'][j] - np.nanmedian(t['c'][j], 0)
    return np.where(np.abs(o) > .5, np.nan, o)


def move(t):
    """Movement of /l r w y/ to the vowel: log F 40 ms after the boundary minus log F at 30 % of the consonant."""
    return t['v'][:, 1] - t['F'][:, 2]


def align(t, u, q):
    """Values q of the tokens of u in the order of t (nan = none)."""
    m = keyed(u); j = np.array([m.get(k, -1) for k in zip(t['s'], t['i'])]); o = q[j].astype(float); o[j < 0] = np.nan; return o


def slope(x, y):
    k = np.isfinite(x) & np.isfinite(y)
    if k.sum() < 12: return np.nan, np.nan
    x, y = x[k] - x[k].mean(), y[k] - y[k].mean(); return float((x * y).sum() / (x * x).sum()), float((x * y).sum() / np.sqrt((x * x).sum() * (y * y).sum()))


def within(v, g, m):
    """v minus the mean of its group g (tokens m; groups of 3 or more)."""
    k = m & np.isfinite(v); o = np.full(len(v), np.nan); n = np.unique(g, return_inverse=True)[1]; c = np.bincount(n, k, minlength=n.max() + 1); mu = np.bincount(n, np.where(k, v, 0), minlength=n.max() + 1) / np.maximum(c, 1)
    j = k & (c[n] >= 3); o[j] = v[j] - mu[n][j]; return o


def expo(D, T_, g, Z=None):
    """Slope of log T on log D, one intercept for each group g; Z = instrument for log D."""
    x, y = np.log(D), np.log(np.maximum(T_, 4)); k = np.isfinite(x) & np.isfinite(y)
    if Z is not None: z = np.log(Z); k &= np.isfinite(z)
    if k.sum() < 30: return np.nan
    x, y, g = x[k], y[k], g[k]; z = z[k] if Z is not None else x; n = np.unique(g, return_inverse=True)[1]; c = np.bincount(n); dm = lambda v: v - (np.bincount(n, v) / c)[n]
    x, y, z = dm(x), dm(y), dm(z); return float((z * y).sum() / (z * x).sum())


def numbers(t, triples, G, full=True):
    """All numbers of a voice. triples: list of lists of OTHER men (packed tokens) for the paired numbers ([] = none). G: mean g of the men."""
    N = {}; g = scale(t); sc = G - g; hz = lambda v: float(np.exp(v + sc)); N['scale.g'] = float(np.exp(g)); p, pos = t['p'], t['pos']; S3 = range(3)
    # 1. l r w y
    for q in GL:
        for ps in ('init', 'inter', 'stop', 'fric', 'coda'):
            j = (p == q) & (pos == ps); x = (t['a'] == q) & (t['xp'] == ps)
            if j.sum() < 4: continue
            for k in S3:
                for m, u in zip((10, 30, 50, 70, 90), (0, 2, 3, 4, 6)): N[f'glide.{q}.{ps}.F{k + 1}.{m}'] = hz(med(t['F'][j, u, k]))
                for m, u in ((20, 0), (40, 1)): N[f'glide.{q}.{ps}.F{k + 1}.v{m}'] = hz(med(t['v'][j, u, k]))
                y = x & (np.abs(t['h'][:, k, 0]) > TH[k]); N[f'glide.{q}.{ps}.half.F{k + 1}'] = med(t['h'][y, k, 1]); N[f'glide.{q}.{ps}.t2080.F{k + 1}'] = med(t['h'][y, k, 2])
    on = np.isin(pos, ['init', 'inter', 'stop', 'fric']) & np.isin(p, GL); xo = np.isin(t['xp'], ['init', 'inter', 'stop', 'fric', 'other']) & np.isin(t['a'], GL)
    for k in S3:
        y = xo & (np.abs(t['h'][:, k, 0]) > TH[k]); N[f'glide.all.half.F{k + 1}'] = med(t['h'][y, k, 1]); N[f'glide.all.t2080.F{k + 1}'] = med(t['h'][y, k, 2])
        y = (t['xp'] == 'toC') & (np.abs(t['h'][:, k, 0]) > TH[k]); N[f'glide.VC.half.F{k + 1}'] = med(t['h'][y, k, 1]); N[f'glide.VC.t2080.F{k + 1}'] = med(t['h'][y, k, 2])
    y = np.concatenate([t['h'][xo & (np.abs(t['h'][:, k, 0]) > TH[k]), k, 1] for k in S3]); N['glide.all.half'] = med(y)
    for q, k, sg in (('L', 1, 1), ('W', 1, 1), ('R', 2, 1), ('Y', 1, -1)):  # place of the extreme between 10 and 90 %, in % of the phone; share of the way back at 90 %
        j = on & (p == q); v = sg * t['F'][j][:, [0, 2, 3, 4, 6], k]; ok = np.isfinite(v).all(1)
        if ok.sum() >= 4: N[f'glide.{q}.extreme.F{k + 1}'] = float(np.mean(np.array([10, 30, 50, 70, 90])[v[ok].argmin(1)])); N[f'glide.{q}.open90.F{k + 1}'] = float(100 * np.median(v[ok][:, 4] - v[ok][:, 2]))
    # 2. vowels
    C = {}
    for v in MONO + ['ER', 'EY', 'AY', 'AW', 'OY', 'AX']:
        j = p == v
        if j.sum() >= 3:
            C[v] = np.array([med(t['c'][j, k], 3) for k in S3]); N.update({f'vowel.{v}.F{k + 1}': hz(C[v][k]) for k in S3})
    A = np.array([C[v] for v in MONO if v in C]); N['space.F1'], N['space.F2'] = float(np.nanstd(A[:, 0])), float(np.nanstd(A[:, 1]))
    z = [C.get(v, [np.nan] * 3) for v in ('IY', 'AE', 'AA', 'UW')]; z = np.array(z)[:, :2]; N['space.area'] = float(abs(sum(z[a][1] * z[(a + 1) % 4][0] - z[(a + 1) % 4][1] * z[a][0] for a in range(4))) / 2)
    dv = dev(t); vj = np.isin(p, list(VOW)); N['ctx.sd.F1'], N['ctx.sd.F2'] = (float(1.4826 * np.nanmedian(np.abs(dv[vj, k]))) for k in (0, 1))
    if triples:
        R = {}
        mv = move(t); mk = on; cv = np.char.add(np.char.add(p, '-'), t['nx'])
        for tri in triples:
            X = np.nanmean([align(t, u, dev(u)) for u in tri], 0); M = np.nanmean([align(t, u, move(u)) for u in tri], 0); L = np.array([align(t, u, u['d']) for u in tri]); L = np.exp(np.nanmean(np.log(L), 0))
            pr = np.array([PL.get(a, '-') for a in t['pv']]); nr = np.array([PL.get(a, '-') for a in t['nx']])
            for k in (0, 1):
                s, r = slope(X[vj, k], dv[vj, k]); R.setdefault(f'ctx.slope.F{k + 1}', []).append(s); R.setdefault(f'ctx.r.F{k + 1}', []).append(r)
                cs = vj & t['st']; s, r = slope(X[cs, k], dv[cs, k]); R.setdefault(f'ctx.stressed.slope.F{k + 1}', []).append(s); R.setdefault(f'ctx.stressed.r.F{k + 1}', []).append(r)
                for pl in PLACES: R.setdefault(f'ctx.{pl}.slope.F{k + 1}', []).append(slope(X[vj & ((pr == pl) | (nr == pl)), k], dv[vj & ((pr == pl) | (nr == pl)), k])[0])
            for k in S3:
                s, r = slope(M[mk, k], mv[mk, k]); R.setdefault(f'glide.move.slope.F{k + 1}', []).append(s); R.setdefault(f'glide.move.r.F{k + 1}', []).append(r)
                s, r = slope(within(M[:, k], cv, mk), within(mv[:, k], cv, mk)); R.setdefault(f'glide.within.slope.F{k + 1}', []).append(s); R.setdefault(f'glide.within.r.F{k + 1}', []).append(r)
            m = [{(a, b): c for a, b, c in zip(u['xs'], u['xi'], u['D'])} for u in tri]; Z = np.array([np.exp(np.mean([np.log(q[k]) for q in m if k in q] or [np.nan])) for k in zip(t['xs'], t['xi'])])
            gr = np.array([f'{a}{b}' if b in GL else f'{a}>{c}' for a, b, c in zip(t['a'], t['b'], t['xp'])])
            D_, T_, G_, Z_ = [], [], [], []
            for k in S3:
                y = np.abs(t['h'][:, k, 0]) > TH[k]; D_.append(t['D'][y]); T_.append(t['h'][y, k, 2]); G_.append(np.char.add(gr[y], str(k))); Z_.append(Z[y]); R.setdefault(f'speed.exp.iv.F{k + 1}', []).append(expo(D_[k], T_[k], G_[k], Z_[k]))
            R.setdefault('speed.exp.iv', []).append(expo(*map(np.concatenate, (D_, T_, G_, Z_))))
        N.update({k: float(np.mean(v)) for k, v in R.items()})
    # 3. speed
    gr = np.array([f'{a}{b}' if b in GL else f'{a}>{c}' for a, b, c in zip(t['a'], t['b'], t['xp'])]); D_, T_, G_ = [], [], []
    for k in S3:
        y = np.abs(t['h'][:, k, 0]) > TH[k]; D_.append(t['D'][y]); T_.append(t['h'][y, k, 2]); G_.append(np.char.add(gr[y], str(k))); N[f'speed.exp.F{k + 1}'] = expo(D_[k], T_[k], G_[k])
    D_, T_, G_ = map(np.concatenate, (D_, T_, G_)); N['speed.exp'] = expo(D_, T_, G_); N['speed.D'] = med(D_) * 1000; N['speed.t2080'] = med(T_); N['speed.rel'] = med(T_ / D_ / 1000)
    # 4. movement in vowels, stress
    j = np.isin(p, LONG) & t['st'] & (t['d'] >= .08)
    for k in (0, 1): N[f'long.move.F{k + 1}'] = 100 * med(np.abs(t['F'][j, 5, k] - t['F'][j, 1, k])); N[f'long.speed.F{k + 1}'] = med(np.abs(t['F'][j, 5, k] - t['F'][j, 1, k]) / t['d'][j] / .6)  # % in 10 ms
    N['long.dur'] = med(t['d'][j]) * 1000
    for v in DIPH:
        j = (p == v) & (t['d'] >= .06)
        if j.sum() >= 4:
            for k in (0, 1): N[f'diph.{v}.F{k + 1}'] = 100 * med(t['F'][j, 5, k] - t['F'][j, 1, k])
    q = []; dr = []
    for v in MONO:
        a, b = (p == v) & t['st'], (p == v) & ~t['st']
        if a.sum() >= 4 and b.sum() >= 4: q.append((np.nanmedian(t['c'][a], 0), np.nanmedian(t['c'][b], 0))); dr.append(med(t['d'][b]) / med(t['d'][a]))
    if len(q) >= 3: q = np.array(q); N['stress.space.F1'], N['stress.space.F2'] = (float(slope(q[:, 0, k], q[:, 1, k])[0] if len(q) >= 12 else np.polyfit(q[:, 0, k], q[:, 1, k], 1)[0]) for k in (0, 1)); N['stress.F1'] = float(100 * np.median(q[:, 1, 0] - q[:, 0, 0])); N['stress.dur'] = float(np.median(dr))
    return N


def locus(t, k, G, tau=None):
    """The vowel centre model for formant k (0, 1): targets, slopes at zero time, loci, tau."""
    from scipy.optimize import least_squares
    V = [v for v in MONO + ['ER'] if (t['p'] == v).sum() >= 5]; j = np.isin(t['p'], V) & np.isfinite(t['c'][:, k]); y = t['c'][j, k] + G - scale(t); vi = np.array([V.index(v) for v in t['p'][j]]); d = t['d'][j]
    y0 = np.array([np.median(y[vi == a]) for a in range(len(V))]); ok = np.abs(y - y0[vi]) < .5; y, vi, d = y[ok], vi[ok], d[ok]; n = len(V); m = len(PLACES); E = np.zeros((len(y), m))
    for nb in ('pv', 'nx'):
        for q, pl in enumerate(PLACES): E[:, q] += np.array([PL.get(a) == pl for a in t[nb][j][ok]])
    c = y0.mean()
    def un(z): return z[:n], z[n:n + m], z[n + m:n + 2 * m], np.exp(z[-1])
    def f(z):
        T0, s, b, ta = un(z); e = E * np.exp(-(d / 2) / ta)[:, None]; r = y - T0[vi] - (e * (b - s * (T0[vi][:, None] - c))).sum(1)
        return np.r_[r / .06, .3 * s, 2 * b, (z[-1] - np.log(.04)) / .5]
    z = least_squares(f, np.r_[y0, np.full(m, .3), np.zeros(m), np.log(tau or .04)], loss='soft_l1').x; T0, s, b, ta = un(z); r = f(z)[:len(y)] * .06
    return dict(n=int(len(y)), tau_ms=1000 * float(ta), rms=float(np.sqrt(np.mean(np.minimum(np.abs(r), .3) ** 2))), rms0=float(np.sqrt(np.mean(np.minimum(np.abs(y - y0[vi]), .3) ** 2))), target={v: float(np.exp(a)) for v, a in zip(V, T0)},
                slope={p: float(a) for p, a in zip(PLACES, s)}, locus={p: float(np.exp(c + bb / a)) if a > .1 else None for p, a, bb in zip(PLACES, s, b)}, pull={p: float(a) for p, a in zip(PLACES, b)})


if __name__ == '__main__':
    a = sys.argv[1:]; fl = [x for x in a if x.startswith('--')]; _, d, out = [x for x in a if not x.startswith('--')]
    r = tokens(d, '--planned' in fl, '--truth' in fl, '--nonasal' in fl); h = gzip.GzipFile(out, 'wb', mtime=0); h.write(json.dumps(r, separators=(',', ':')).encode()); h.close(); print(d, len(r), 'rows')
