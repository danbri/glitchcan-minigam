"""Variation of folders of join/say.mjs, by the phone times that the voice knows (no aligner), against all training recordings.   python3 own.py <folder> ... [--v]   (--v: only the 20 texts of V, and his recordings of them)
level: SD of the vowel levels (dB; vowel kind and sentence removed); len: SD of ln length (phone kind removed, all but the last phone); speed: semitones/s; range: SD of the pitch in the sentence; lag: correlation of neighbours (level, length)"""
import sys, json, pickle, os, numpy as np, soundfile as sf
import data as DT, direct as D
from speed import speed
S = '/home/user/wt-diff-dl/vary'; M = pickle.load(open(S + '/man.pkl', 'rb')); F = json.load(open(S + '/feats.json')); VOW = 'AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split(); A = [a for a in sys.argv[1:] if a[0] != '-']; V = '--v' in sys.argv
def man(ids): return {i: ([p['p'] for p in F[i]['ph']], M[i]['t'], M[i]['lev'], M[i]['f0'][1]) for i in ids}
def voice(d):
    c = d.rstrip('/') + '/own.pkl'
    if os.path.exists(c): return pickle.load(open(c, 'rb'))
    J = json.load(open(d + '/info.json')); o = {}
    for i in J: x, fs = sf.read(f'{d}/{i}.wav'); x = D.prep(x, fs); t = np.array([p[1:] for p in J[i]['phones']]); g = DT.pitch(x)[1]; o[i] = ([p[0] for p in J[i]['phones']], t, np.array([DT.colour(x, a, b)[0] for a, b in t]), g)
    pickle.dump(o, open(c, 'wb')); return o
T = man([i for i in F if M[i]['split'] == 'train']); ml, md = {}, {}
for p, t, l, _ in T.values():
    v = np.isin(p, VOW) & np.isfinite(l); m = l[v].mean()
    for k, q in enumerate(p):
        md.setdefault(q, []).append(np.log(max(.01, t[k, 1] - t[k, 0])))
        if v[k]: ml.setdefault(q, []).append(l[k] - m)
ml, md = ({k: np.mean(v) for k, v in q.items()} for q in (ml, md))
def show(n, R):
    L = []; E = []; W = []; r = []; cl = []; cd = []
    for p, t, l, g in R.values():
        v = np.isin(p, VOW) & np.isfinite(l)
        if v.sum() < 3: continue
        e = np.array([a - ml[q] for a, q in zip(l[v], np.array(p)[v])]); e -= e.mean(); L.append(e); cl.append(np.c_[e[1:], e[:-1]]); d = np.array([np.log(max(.01, b - a)) - md.get(q, 0) for q, (a, b) in zip(p, t)])[:-1]; d -= d.mean(); E.append(d); cd.append(np.c_[d[1:], d[:-1]]); f = np.isfinite(g); s = speed(g, f); W.append(s.mean() if len(s) else np.nan); r.append(np.subtract(*np.percentile(g[f], [90, 10])) / 2.563)
    c = lambda q: np.corrcoef(np.concatenate(q).T)[0, 1]; q = np.concatenate(L); z = np.concatenate(E); print('%-14s n %3d  level %.2f  len %.3f  speed %.1f +- %.1f  range %.2f   neighbours: level %+.2f length %+.2f' % (n, len(L), np.sqrt((q ** 2).sum() / (len(q) - len(L))), z.std(), np.nanmean(W), np.nanstd(W) / len(W) ** .5, np.nanmedian(r), c(cl), c(cd)))
show('recordings', man([i for i in F if M[i]['split'] == 'V']) if V else T)
for d in A: q = voice(d); show('/'.join(d.rstrip('/').split('/')[-2:]), {i: v for i, v in q.items() if i in M} if V else q)
