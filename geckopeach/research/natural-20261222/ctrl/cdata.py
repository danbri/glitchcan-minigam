"""Data of the controller: for each sentence the features at 100 Hz (phones, context, place in the phone, stress, pitch, planner tracks), the closure instants and the recording.
  prep: python3 cdata.py <dir with ref.json and wav> <al.json of align.py> <plan.json of plantracks.mjs> <out.pkl>"""
import sys, json, os, pickle, numpy as np, soundfile as sf
V = dict(AA=(0, .9, 0), AE=(.1, .1, 0), AH=(.4, .55, 0), AO=(.2, .95, .6), AW=(0, .6, 0, .85, .9, 1), AY=(0, .5, 0, .9, .1, 0), EH=(.35, .15, 0), ER=(.45, .5, .2), EY=(.5, .1, 0, .85, .05, 0), IH=(.75, .2, 0), IY=(1, 0, 0),
         OW=(.5, .9, .7, .85, .95, 1), OY=(.4, .95, .8, .85, .1, 0), UH=(.75, .8, .6), UW=(1, .85, 1))
TENSE = 'AA AO AW AY EY IY OW OY UW ER'.split()
PL = dict(lab='P B M W', ld='F V', den='TH DH', alv='T D S Z N L DX', pal='SH ZH CH JH R', y='Y', vel='K G NG W', glo='HH')
MA = dict(stop='P B T D K G DX', fric='F V TH DH S Z SH ZH HH', affr='CH JH', nas='M N NG', gli='W Y', lat='L', rho='R ER')
VOI = 'B D G DX V DH Z ZH JH M N NG L R W Y'.split(); SIB = 'S Z SH ZH CH JH'.split()
CONS = sorted({p for q in PL.values() for p in q.split()}); PHONES = ['_'] + sorted(V) + CONS
def fv(p):
    if p == '_': return [0.] * 28 + [1.]
    v = V.get(p); o = [1., *v[:3], float(p in TENSE), *(v[3:] or v[:3]), float(len(v) > 3)] if v else [0.] * 9
    return o + [float(p in CONS)] + [float(p in q.split()) for q in PL.values()] + [float(p in q.split()) for q in MA.values()] + [float(p in VOI), float(p in SIB), float(p == 'DX')] + [0.]
FV = np.array([fv(p) for p in PHONES], np.float32)
OUT = ['q0', 'q1', 'q2', 'q3', 'lipAp', 'lipLen', 'tipPlace', 'tipDeg', 'bodyPlace', 'bodyDeg', 'velum', 'lat', 'asp', 'hf', 'fr', 'fout', 'place', 'fc', 'pk', 'db', 'Rd', 'logA']; NM = 12
def bounds():
    import synth as S
    return {**S.ART, **S.COM, 'Rd': (.3, 2.7)}
def planner_raw(x, s, n):
    """Planner tracks (plantracks.mjs) -> raw values of the 22 outputs (synth.py). Levels are only roughly right: a learned bias corrects them."""
    B = bounds(); x, s = [np.asarray(a, np.float32) for a in (x, s)]; j = np.minimum(np.arange(n), len(x) - 1); x, s = x[j], s[j]; o = np.zeros((n, 22), np.float32); raw = lambda v, k: (lambda p: np.log(p / (1 - p)))(np.clip((v - B[k][0]) / (B[k][1] - B[k][0]), .02, .98))
    for i, k in enumerate(OUT[:10]): o[:, i] = raw(x[:, i], k)
    o[:, 10] = raw(1.2 * np.maximum(x[:, 10], 0) ** 2, 'velum'); o[:, 11] = raw(s[:, 5], 'lat'); vo, asp, ab, fg = np.maximum(s[:, :4].T, 0); L = lambda v, e=1e-3: np.log(v + e)
    o[:, 12] = raw(L(.6 * asp + .15 * ab), 'asp'); o[:, 13] = raw(L(.03 * vo), 'hf'); o[:, 14] = raw(L(.4 * fg), 'fr'); o[:, 15] = raw(L(.05 * fg), 'fout')
    lip = (1.4 - np.clip(x[:, 4], 0, 1.4)) / 1.4; tip, bod = x[:, 7], x[:, 9]; pl = np.where((lip > tip) & (lip > bod), 42., np.where(tip > bod, x[:, 6] * 43, x[:, 8] * 43)); o[:, 16] = raw(pl, 'place')
    o[:, 17] = raw(s[:, 6], 'fc'); o[:, 18] = raw(s[:, 7], 'pk'); o[:, 19] = raw(s[:, 8], 'db'); o[:, 20] = raw(s[:, 4], 'Rd'); o[:, 21] = np.log(.25 * vo * (1 - .8 * np.minimum(ab, 1)) + 3e-3); return o
def features(al, words, gci, vo, plan, dur):
    """al: [[phone, [t0, t1, t2, t3], ref index]] without gaps; words: stress and word data per ref phone. Returns idx (n, 5), flt (n, m), pr (n, 22)."""
    n = int(dur * 100) + 2; t = np.arange(n) * .01; P = [a[0] for a in al]; T0 = np.array([a[1][0] for a in al]); T1 = np.append(T0[1:], max(dur + .02, al[-1][1][3])); m = len(P); k = np.clip(np.searchsorted(T0, t, side='right') - 1, 0, m - 1)
    pid = np.array([PHONES.index(p) for p in P]); w = np.pad(pid, 2); idx = np.stack([w[k + j] for j in range(5)], 1); D = np.pad(T1 - T0, 1, constant_values=.1); a, b = t - T0[k], T1[k] - t; r = np.clip(a / D[k + 1], 0, 1)
    W = [words[a[2]] if a[2] >= 0 else dict(st=0, ini=0, fin=0, func=0, last=0) for a in al]; q = lambda key, off=0: np.array([W[min(max(z + off, 0), m - 1)][key] for z in range(m)], np.float32)[k]
    hat = [np.maximum(0, 1 - np.abs(r * 4 - j)) for j in range(5)]; f = np.interp(t, (gci[1:] + gci[:-1]) / 2, 1 / np.diff(gci)); g = np.convolve(np.pad(f, 3, 'edge'), np.hanning(9)[1:-1] / np.hanning(9).sum(), 'valid'); lf = np.log(g / 120) / .25
    v = np.array([p in V for p in P]); el = np.minimum(t, .5) * 4; en = np.clip(t[-1] - t, 0, .5) * 4
    flt = np.stack(hat + [np.exp(-np.maximum(a, 0) / .015), np.exp(-np.maximum(a, 0) / .05), np.exp(-np.maximum(b, 0) / .015), np.exp(-np.maximum(b, 0) / .05)] + [np.log(np.clip(D[k + j], .02, .5) / .08) for j in range(3)] + [lf, np.gradient(lf) * 5] + [q('st', j) for j in (-1, 0, 1)] + [q('ini'), q('fin'), q('func'), q('last'), el, en], 1).astype(np.float32)
    return idx, flt, planner_raw(plan['x'], plan['src'], n)
def words_of(plan, ref):
    """Stress of the syllable, word edges, function word and place before a pause, for each ref phone."""
    o = []
    for w in plan['w']:
        ph = w['phones']; vs = [i for i, p in enumerate(ph) if p[0] in V]
        for i, p in enumerate(ph): j = next((z for z in vs if z >= i), vs[-1] if vs else 0); o.append(dict(st=float(ph[j][1] == 1), ini=float(i == 0), fin=float(i == len(ph) - 1), func=float(w['func']), last=float(w['last'] > 0 and i >= (vs[-1] if vs else 0))))
    assert len(o) == len(ref['phones']), ref['id']; return o
def close(al):
    """No gaps between the segments; very short silences go to the neighbours."""
    o = [a for a in al if not (a[0] == '_' and a[1][3] - a[1][0] < .02)]
    for a, b in zip(o, o[1:]): m = (a[1][3] + b[1][0]) / 2; a[1][3] = b[1][0] = m
    o[0][1][0] = 0.; return o
if __name__ == '__main__':
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../diff/scripts'); d, al, pl, out = sys.argv[1:5]; A = json.load(open(al)); P = json.load(open(pl)); G = np.load(al.replace('.json', '') + '.npz'); D = {}
    for r in json.load(open(d + '/ref.json')):
        i = r['id']
        if i not in P: continue
        x, fs = sf.read(f'{d}/{i}.wav'); dur = len(x) / 16000; e = np.sqrt(np.convolve(x ** 2, np.ones(400) / 400, 'same')); x = x * .08 / np.sqrt(np.mean(x[e > e.max() * .05] ** 2)); a = close(A[i]); g, v = G[i + '|g'], G[i + '|v']
        idx, flt, pr = features(a, words_of(P[i], r), g, v, P[i], dur); D[i] = dict(x=x.astype(np.float32), dur=dur, idx=idx, flt=flt, pr=pr, gci=g, vo=v, al=a)
    pickle.dump(D, open(out, 'wb')); print(len(D), idx.shape, flt.shape, pr.shape)
