"""The mean melody and the mean rhythm of the ARCTIC readers in the units of the engine: ../README.md, section 2.
  python3 forms.py <table prefix tab/arctic> <num/arctic.pkl> <numbers of say.mjs> <folder with wT48/5, mT48/5> <texts.json> <forms.json>      prints the numbers of the log; writes only means of eight or more readers"""
import json, os, pickle, re, sys, types, numpy as np, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../../reader-melody-20261231/scripts', H + '/../../real-rhythm-20261230/scripts']; from tables import Table
quiet = lambda x: (lambda e: e < e.max() - 40)(10 * np.log10(np.add.reduceat(np.asarray(x, float) ** 2, np.arange(0, len(x) // 240 * 240, 240)) / 240 + 1e-12)); sys.modules['lay'] = types.SimpleNamespace(read=None, lay=None, good=None, quiet=quiet, FS=48000); import borders
tab, pkl, numbers, sounds, texts, out = sys.argv[1:]; T = Table(tab, scale=False); F = T.first; N = json.load(open(numbers)); TX = json.load(open(texts)); WHO = dict(w=('womanask2', 'F'), m=('manask2', 'M')); IDS = sorted(TX)
# ---- melody
row = {}; [row.setdefault(q['id'].split('_')[1], {}).__setitem__(q['reader'], j) for j, q in enumerate(T.S)]; Z = {}; SEEN = {}; each = {}; FAR = []; LONG = {}
for i in IDS:
    A, O = [], []
    for r, j in row[i].items():
        y = T.y[F[j]:F[j + 1]].reshape(-1) / T.who[r][1]; o = T.o[F[j]:F[j + 1]].reshape(-1) > 0; A.append(np.interp(np.arange(len(y)), np.flatnonzero(o), y[o])); O.append(o)
    A, O = np.array(A), np.array(O); assert len(A) >= 8; mid = np.nanmedian(np.where(O, A, np.nan), 0); far = O & (np.abs(A - mid) > 2.5); FAR.append(far.sum() / O.sum()); O &= ~far # creak and octave faults: 2.5 spreads from the middle reader at this point
    A = np.array([np.interp(np.arange(len(a)), np.flatnonzero(o), a[o]) for a, o in zip(A, O)]); n = O.sum(0); Z[i] = np.where(n >= 5, (A * O).sum(0) / np.maximum(n, 1), A.mean(0)); SEEN[i] = n >= len(A) / 2; each[i] = (A, O); LONG[i] = np.mean([[b - a for a, b in T.S[j]['times']] for j in row[i].values()], 0)
print('points taken out as faults of the tool: %.1f %%' % (100 * np.mean(FAR)))
k = np.concatenate([SEEN[i] for i in IDS]); z = np.concatenate([Z[i] for i in IDS])[k]; FORM = {}; print('readers', {r: [round(float(v), 1) for v in w] for r, w in T.who.items()}); print('usual spread, semitones', {g: round(v, 2) for g, v in T.width.items()}, '| SD of the mean curves, in spreads of a reader: %.3f, factor %.3f' % (z.std(), 1 / z.std()))
# What depends only on the place in the sentence (the common slide) and the rest, which belongs to this sentence: README, log 02:10.
def X(n): s, p = np.repeat(np.arange(n), 4), np.tile(np.arange(4), n); return np.array([np.ones(4 * n), (s + (p + .5) / 4) / n - .5, s == 0, s == 1, *[(s == n - 1) & (p == q) for q in range(4)], s == n - 2], float).T
def split(C): A = np.concatenate([X(len(C[i]) // 4)[SEEN[i]] for i in IDS]); th = np.linalg.lstsq(A, np.concatenate([C[i][SEEN[i]] for i in IDS]), rcond=None)[0]; c = {i: X(len(C[i]) // 4) @ th for i in IDS}; return c, {i: C[i] - c[i] for i in IDS}
al = lambda C: np.concatenate([C[i][SEEN[i]] for i in IDS])
for p, (who, g) in WHO.items():
    Y = {i: 3 * np.ravel(N[who][i][0]['pitch']) for i in IDS}; t = al(Y); mid = np.median(t); ct, rt = split(Y); cz, rz = split({i: Z[i] * T.width[g] for i in IDS}); h = lambda C: {i: np.repeat(C[i].reshape(-1, 4).mean(1), 4) for i in IDS}; ht, hz = h(rt), h(rz); mt, mz = [{i: a[i] - b[i] for i in IDS} for a, b in ((rt, ht), (rz, hz))]; calm = {i: np.repeat(np.minimum(1, LONG[i] / .1), 4) for i in IDS}; f = al(ht).std() / al(hz).std(); fm = min(f, al(mt).std() / al(mz).std()); M = {i: cz[i] + f * hz[i] + fm * calm[i] * mz[i] for i in IDS}; print(p, 'the rest: height of the syllables x %.2f (T %.2f, mean %.2f), movement inside them x %.2f (T %.2f, mean %.2f)' % (f, al(ht).std(), al(hz).std(), fm, al(mt).std(), al(mz).std())); q = np.median(al(M)); M = {i: v - q + mid for i, v in M.items()}; m = al(M); inside = lambda C: np.median([C[i][SEEN[i]].std() for i in IDS])
    print(p, 'common slide SD: T %.2f, M %.2f | rest SD: T %.2f, mean of the readers %.2f, factor %.2f | inside a sentence: T %.2f, M %.2f | middle T %.2f, M %.2f | all points SD T %.2f, M %.2f; M - T RMS %.2f semitones, r %.2f' % (al(ct).std(), al(cz).std(), al(rt).std(), al(rz).std(), f, inside(Y), inside(M), mid, np.median(m), t.std(), m.std(), np.sqrt(np.mean((m - t) ** 2)), np.corrcoef(m, t)[0, 1])); FORM[p] = M
# what is common to all readers: wider than in one reader?
def ends(v): v = v.reshape(-1, 4); s = v.mean(1); return s[-1] - s.mean(), v[-1, 3] - v[-1, 0], s[:3].mean() - s.mean()
W = T.width; one = lambda g: [np.array([ends(a * W[g]) for a in each[i][0]]) for i in IDS]
for p, (who, g) in WHO.items():
    R = np.array([np.median(a, 0) for a in one(g)]); allr = np.concatenate(one(g)); print(p, 'last syllable less the mean, fall inside it, first three syllables less the mean | usual reader', allr.mean(0).round(2), 'SD', allr.std(0).round(2), '| M', np.mean([ends(FORM[p][i]) for i in IDS], 0).round(2), '| T', np.mean([ends(3 * np.ravel(N[who][i][0]['pitch'])) for i in IDS], 0).round(2))
# ---- rhythm
VW = set('AA AE AH AO AW AX AY EH ER EY IH IY OW OY UH UW'.split()); KIND = [({'P', 'T', 'K'}, 'ptk'), ({'B', 'D', 'G', 'DX'}, 'bdg'), ({'CH', 'JH'}, 'ch'), ({'F', 'TH', 'S', 'SH'}, 'fs'), ({'V', 'DH', 'Z', 'ZH'}, 'vz'), ({'HH'}, 'h'), ({'M', 'N', 'NG'}, 'mn'), ({'L', 'R', 'W', 'Y'}, 'lr')]
L = {}; [L.setdefault(r['id'].split('_')[1], {}).__setitem__(r['reader'], r) for r in pickle.load(open(pkl, 'rb'))]; PH = {i: [q[2] for q in next(iter(L[i].values()))['phones']] for i in IDS}
def kinds(i): return ['end' if k == len(PH[i]) - 1 else ('strong' if s[-1] in '12' else 'weak') if re.sub(r'\d', '', s) in VW else next(n for S, n in KIND if s in S) for k, s in enumerate(PH[i])]
LEN = {i: {r: np.array([b - a for a, b, _ in q['phones']]) for r, q in L[i].items()} for i in IDS}; GAP = {i: {r: np.array([q['phones'][k + 1][0] - q['phones'][k][1] for k in range(len(q['phones']) - 1)]) for r, q in L[i].items()} for i in IDS}
S = {r: [] for r in T.who}; [S[r].append(LEN[i][r].sum() / np.mean([v.sum() for v in LEN[i].values()])) for i in IDS for r in LEN[i]]; S = {r: float(np.mean(v)) for r, v in S.items()}; print('speed of the readers (1 = the mean)', {r: round(v, 2) for r, v in S.items()})
MEAN = {i: np.mean([v / S[r] for r, v in LEN[i].items()], 0) for i in IDS}; P = {}
for i in IDS:
    g = np.array([v / S[r] for r, v in GAP[i].items()]); q = (g >= .08).mean(0) >= .5; P[i] = np.array([g[g[:, k] >= .08, k].mean() if q[k] else 0. for k in range(g.shape[1])])
OUT = {}
for p, (who, g) in WHO.items():
    B = {}; PS = {}; gaps = []
    for i in IDS:
        x, fs = sf.read(f'{sounds}/{p}T48/5/{i}.wav'); w = N[who][i][0]; words = [[] for _ in w['words']]; [words[v].append(re.sub(r'\d', '', s)) for v, s in zip(w['of'], PH[i])]; b = borders.sphinx(x, words)
        if not b: print('no borders', p, i); continue
        true = np.array([q['t1'] - q['t0'] for q in w['phones']]); b = np.array(b); [B.setdefault(n, []).append(t - a) for n, t, a in zip(kinds(i), true, b[:, 1] - b[:, 0])]; PS[i] = b; gaps.append(np.sum(b[1:, 0] - b[:-1, 1] >= .08) - np.sum(w['pauses']))
    bias = {n: float(np.mean(v)) for n, v in B.items()}; print(p, 'our true length less PocketSphinx on our sound, ms (SE):', {n: '%+.0f (%.0f)' % (1e3 * np.mean(v), 1e3 * np.std(v) / len(v) ** .5) for n, v in B.items()}, '| pauses found too many', int(np.sum(gaps)))
    OUT[p + 'T'] = dict(person=who); m, r, c = {}, {}, {}
    for i in IDS:
        w = N[who][i][0]; q = w['phones']; n = len(q); a = np.maximum(.03, MEAN[i] + [bias[v] for v in kinds(i)]); total = q[-1]['t1'] - q[0]['t0']; f = total / (a.sum() + P[i].sum()); t = q[0]['t0'] + f * np.r_[0, np.cumsum(a[:-1] + P[i])]; ph = [dict(t0=float(u), t1=float(u + f * v)) for u, v in zip(t, a)]
        last = {}; [last.__setitem__(v, k) for k, v in enumerate(w['of'])]; pa = [int(last[v] < n - 1 and P[i][last[v]] > 0) for v in range(len(w['words']))]; y = (FORM[p][i] / 3).reshape(-1, 4).tolist()
        m[i] = dict(pitch=y); r[i] = dict(pitch=y, phones=ph, pauses=pa); c[i] = dict(pitch=w['pitch'], phones=[dict(t0=v['t0'], t1=v['t1']) for v in q], pauses=w['pauses'])
    OUT[p + 'M'] = dict(person=who, given=m); OUT[p + 'R'] = dict(person=who, given=r); OUT[p + 'C'] = dict(person=who, given=c)
json.dump(OUT, open(out, 'w'))
# ---- the differences by sentence, for the choice: M - T over places where T has a voice, R - M in the starts of the sounds
RES = {}
for p, (who, g) in WHO.items():
    for i in IDS:
        w = N[who][i][0]; t = np.array([v[0] for v in w['points']]); dt = .005; s = np.arange(t[0], t[-1], dt); von = np.array([w['voiced'][min(len(w['voiced']) - 1, int((u + .004) / .0125))] for u in s]) > 0; a = np.interp(s, t, 3 * np.ravel(w['pitch'])); b = np.interp(s, t, FORM[p][i]); x = np.array([q['t0'] for q in w['phones']]); y = np.array([q['t0'] for q in OUT[p + 'R']['given'][i]['phones']])
        RES[p + i] = dict(melody=round(float(np.sqrt(np.mean((a - b)[von] ** 2))), 2), largest=round(float(np.abs(a - b)[von].max()), 1), times=round(1e3 * float(np.sqrt(np.mean((x - y) ** 2)))), lengths=round(1e3 * float(np.sqrt(np.mean((np.array([q['t1'] - q['t0'] for q in w['phones']]) - [q['t1'] - q['t0'] for q in OUT[p + 'R']['given'][i]['phones']]) ** 2)))), pauses=[sum(w['pauses']), sum(OUT[p + 'R']['given'][i]['pauses'])], seconds=round(w['phones'][-1]['t1'] - w['phones'][0]['t0'], 2))
json.dump(RES, open(os.path.splitext(out)[0] + '-differences.json', 'w'), indent=0)
for p in WHO: print(p, 'M - T, middle of the sentences %.2f semitones (%.2f to %.2f); R - M %.0f ms (%.0f to %.0f)' % (*[f([RES[p + i]['melody'] for i in IDS]) for f in (np.median, min, max)], *[f([RES[p + i]['times'] for i in IDS]) for f in (np.median, min, max)]))
