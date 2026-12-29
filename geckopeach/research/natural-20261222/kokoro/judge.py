"""Part A4: distance of each rhythm to Kokoro on held-out texts and to bdl and rms on T20 + V (40 texts; bdl's timing file did not learn from them).
  python3 judge.py <labels.jsonl> <texts.json> <name>=<timing.json>[;{...}] ...        the first name is the reference; SE: paired, over the sentences
A name=labels:<l50.json> puts Kokoro itself (its labels) and the other human reader in the tables of bdl and rms: this is what a PERFECT pupil of Kokoro, or a second person, would get.
length: RMS of ln(length) after one common factor for the whole set; pitch: RMS in semitones of the four values of each syllable after one common shift for the set; level: dB of the vowels inside a sentence; pauses: F1 of the places."""
import json, os, subprocess, sys, numpy as np
from labels import HALF
H = os.path.dirname(os.path.abspath(__file__)); S = '/home/user/wt-diff-dl/r3spk/'; TMP = '/home/user/wt-diff-dl/kokoro/'; F = [f for f in sys.argv[3:] if '=labels:' not in f]; LB = [f.split('=labels:') for f in sys.argv[3:] if '=labels:' in f]; N = [f.split('=')[0] for f in F]; T = json.load(open(sys.argv[2])); SON = {'M', 'N', 'NG', 'L', 'R'}; RIME = np.array([.04, .35, .65, .96])
K = {q['id']: q for q in map(json.loads, open(sys.argv[1])) if q['id'][0] == 'h'}; KS = json.load(open(sys.argv[1] + '.kinds.json')); from swap import kinds, rel, levels, VOW; from kok import phrases; import soundfile as sf
def pitch(sy, P, t0, t1, tt, st):
    o = []
    for v, _, _, a, b in sy:
        e = v = v if v >= 0 else a
        while e + 1 <= b and P[e + 1] in SON: e += 1
        q = t0[v] + (t1[e] - t0[v]) * RIME; i = np.clip(np.searchsorted(tt, q), 1, len(tt) - 1); near = np.minimum(np.abs(q - tt[i - 1]), np.abs(q - tt[i])) < .03; o.append(np.where(near, np.interp(q, tt, st), np.nan))
    return np.array(o)
def said(ph, name): json.dump(ph, open(TMP + f'j-{name}.json', 'w')); subprocess.run(['node', H + '/say.mjs', TMP + f'j-{name}.json', TMP + f'o-{name}.json', *F], check=True); return json.load(open(TMP + f'o-{name}.json'))
def compare(name, ph, ref, more={}):
    """ref: id -> t0, t1, pitch, levels, breaks. more: name -> the same form, for a reader in place of a rhythm file"""
    O = said(ph, name)
    for n, r in more.items(): O[n] = {i: dict(t0=r[i]['t0'], t1=r[i]['t1'], br=r[i]['br'], syl=O[N[0]][i]['syl'], y=pitch(O[N[0]][i]['syl'], r[i]['p'], np.array(r[i]['t0']), np.array(r[i]['t1']), r[i]['tt'], r[i]['st']), lev=[r[i]['lev'][x[0]] / 4 if x[0] >= 0 else None for x in O[N[0]][i]['syl']]) for i in ph}
    NN = N + list(more); I = [i for i in ph if i in ref]; print(f'\n{name}: {len(I)} texts'); R = {}
    for n in NN:
        D = {}; pp = np.zeros(3); L = {i: np.log((np.array(O[n][i]['t1']) - O[n][i]['t0']) / np.maximum(.01, np.array(ref[i]['t1']) - ref[i]['t0'])) for i in I}; m = np.mean(np.concatenate(list(L.values()))); Y = {i: np.array(O[n][i]['y']) - pitch(O[n][i]['syl'], ref[i]['p'], np.array(ref[i]['t0']), np.array(ref[i]['t1']), ref[i]['tt'], ref[i]['st']) for i in I}; my = np.nanmean(np.concatenate([y.ravel() for y in Y.values()]))
        for i in I:
            v = np.array([p in VOW for p in ref[i]['p']]); d = L[i] - m; q = O[n][i]; y = Y[i] - my; z = [np.mean(d ** 2), np.mean(d[v] ** 2), np.nanmean(y ** 2)]; s = np.array(q['y'], float); r = s - Y[i]; z += [np.nanmean((y - np.nanmean(y)) ** 2)]
            l = np.array([np.nan if x is None else 4 * x for x in q['lev']]); w = np.array([ref[i]['lev'][x[0]] if x[0] >= 0 else np.nan for x in q['syl']]); z += [np.nanmean((l - np.nanmean(l) - w + np.nanmean(w)) ** 2) if np.isfinite(l).any() else np.nan, np.nanstd(s), np.nanstd(r), np.nanstd(d + 0)]; D[i] = z; a, b = np.array(q['br'][:-1]), np.array(ref[i]['br'][:-1]); pp += [(a * b).sum(), a.sum(), b.sum()]
        R[n] = np.array([D[i] for i in I]); R[n + 'p'] = pp
    r0 = R[N[0]]
    for n in NN:
        x = R[n]; f = lambda c: np.sqrt(np.nanmean(x[:, c])); g = np.sqrt(np.nanmean(r0, 0)); B = np.random.default_rng(0).integers(len(x), size=(400, len(x))); se = [np.std([np.sqrt(np.nanmean(x[b, c]) / np.nanmean(r0[b, c])) for b in B]) * 100 for c in range(5)]; pp = R[n + 'p']
        ch = lambda c: '%.3f (%+.0f +- %.0f %%)' % (f(c), 100 * (f(c) / g[c] - 1), se[c]) if n != N[0] else '%.3f' % f(c)
        print(f'  {n:14s} length {ch(0)}; vowels {ch(1)}; pitch {ch(2)}, inside a sentence {ch(3)}; level {ch(4)}; pitch SD {np.nanmean(x[:, 5]):.2f}, reference {np.nanmean(x[:, 6]):.2f}; pauses: said {pp[1]:.0f}, reference {pp[2]:.0f}, both {pp[0]:.0f}')
    return R
if __name__ == '__main__':
    ref = {}
    for i, q in K.items(): hz = np.array(q['hz']); k = hz > 0; ref[i] = dict(p=[z[0] for p in q['phrases'] for w in p['words'] for z in w['phones']], t0=q['t0'], t1=q['t1'], tt=((np.arange(len(hz)) + .5) * HALF)[k], st=12 * np.log2(hz[k] / 100), lev=[np.nan if v is None else 4 * v for v in q['en']], br=[int(v > 0) for v in q['pause'][:-1]] + [1])
    compare('Kokoro, held out', {i: dict(phrases=T[i]['phrases']) for i in K}, ref)
    X = json.load(open(H + '/texts50.json')); X = dict(list(X.items())[:40]); P = phrases(X)
    AL = {}
    for n, f in LB: J = json.load(open(f)); z = dict(); [z.__setitem__(i, (lambda q, hz: dict(p=q['p'], t0=q['t0'], t1=q['t1'], tt=((np.arange(len(hz)) + .5) * HALF)[hz > 0], st=12 * np.log2(hz[hz > 0] / 100), br=[int(v > 0) for v in q['pause'][:-1]] + [1], en=np.array([4.343 * np.array(q['en'])[int(a / HALF):max(int(a / HALF) + 1, int(b / HALF))].mean() if p in VOW else np.nan for p, a, b in zip(q['p'], q['t0'], q['t1'])])))(J[i], np.array(J[i]['hz']))) for i in X]; [z[i].__setitem__('lev', rel(z[i]['en'], z[i]['p'], KS)) for i in z]; AL[n] = z
    for s in ('bdl', 'rms'):
        A = json.load(open(S + s + '/al.json')); import pickle; D = pickle.load(open(S + f'data/{s}.pkl', 'rb')); ref = {}; E = []; PP = []
        for i in X:
            p = [z[0] for a in P[i] for w in a['words'] for z in w['phones']]; W = [k for k, w in enumerate(w for a in P[i] for w in a['words']) for _ in w['phones']]; q = {z[2]: z[1] for z in A[f'{s}-{i}'] if z[2] >= 0}; t0 = np.array([q[k][0] for k in range(len(p))]); t1 = np.array([q[k][3] for k in range(len(p))]); br = [0] * W[-1] + [1]
            for k in range(len(p) - 1):
                if W[k] != W[k + 1] and t0[k + 1] - t1[k] >= .05: br[W[k]] = 1
                else: t1[k] = t0[k + 1] = (t1[k] + t0[k + 1]) / 2
            g, v = D[f'{s}-{i}']['gci'], D[f'{s}-{i}']['vo']; k = (v[1:] > 0) & (v[:-1] > 0); f = 12 * np.log2(1 / np.diff(g)[k] / 100); f = np.array([np.median(f[max(0, j - 3):j + 4]) for j in range(len(f))]); x, fs = sf.read(f'{S}{s}/wav/{s}-{i}.wav'); ref[i] = dict(p=p, t0=t0, t1=t1, tt=((g[1:] + g[:-1]) / 2)[k], st=f, br=br); E.append(levels(x, fs, p, t0, t1)); PP.append(p)
        kd = kinds(E, PP)
        for i, e, p in zip(X, E, PP): ref[i]['lev'] = rel(e, p, kd)
        AL[s] = ref
    for s in ('bdl', 'rms'): compare(s, {i: dict(phrases=P[i]) for i in X}, AL[s], {n: r for n, r in AL.items() if n != s})
