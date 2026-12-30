"""The lengths of the sounds from many readers: the network of today learns on.   python3 train.py <out.pkl> <minutes> <bias.pkl> <dev sex.json> <dev readers.pkl,...> <learn .pkl,...> [start network: json bin]
Inputs: those of the page (246), the speed of the sentence (ln, against the mean of all readers) and the sex. Goal: ln(length) of the aligner, less the constant error of the aligner on our own voices (bias.py)."""
import json, os, pickle, sys, glob, numpy as np; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../real-rhythm-20261230/repair'); import base; from base import *; from compare import places
base.SIZES = np.array([16, 24, 36, 60, 90, 120, 200]) # sounds in a sentence
def table(R, bias, tmp):
    f = tmp + '/x.f32'; O = places(R, f); n = O[0]['S'][0]['inputs']; X = np.fromfile(f, np.float32).reshape(-1, n); os.remove(f); y, w, i, m, u, s = [], [], [], [], [], []; j = 0
    for r, o in zip(R, O):
        k = 0
        for q in o['S']:
            c = len(q['p']); b = np.asarray(r['b'][k:k + c], float); k += c; d = b[:, 1] - b[:, 0]; ok = (d > .012) & (d < .45) & np.isfinite(d); L = np.log(np.maximum(.01, d)); y.append(L); w.append(ok * (.0 if c < 6 or ok.mean() < .85 else 1.)); i.append(np.full(c, j)); m.append(np.array(q['last']) == 0); u.append(np.array(q['usual'])); s.append(dict(id=r['id'], reader=r['reader'], p=q['p'])); j += 1
    y, w, i, m, u = map(np.concatenate, (y, w, i, m, u)); y = y - (X @ bias['c'] + bias['k']); e = np.where(m & (w > 0), y - u, np.nan); sp = np.array([np.nan_to_num(np.nanmean(v)) if np.isfinite(v).any() else 0. for v in np.split(e, np.flatnonzero(np.diff(i)) + 1)]); return dict(X=X, y=y, w=w.astype(np.float32), i=i, m=m, u=u, S=s, speed=sp)
def sex_of(R): return {n: 'F' if np.median(np.concatenate([r['hz10'][r['hz10'] > 0] for r in R if r['reader'] == n])) > 155 else 'M' for n in {r['reader'] for r in R}}
if __name__ == '__main__':
    out, mins, bf, sx, dv, tr, *net = sys.argv[1:]; mins = float(mins); bias = pickle.load(open(bf, 'rb')); load = lambda a: [r for g in a.split(',') for f in sorted(glob.glob(g)) for r in pickle.load(open(f, 'rb'))]; tmp = os.path.dirname(os.path.abspath(out)); RD, RT = load(dv), load(tr); D, T = table(RD, bias, tmp), table(RT, bias, tmp); SD, ST = json.load(open(sx)), sex_of(RT); mid = {g: float(np.median([v for v, s in zip(T['speed'], T['S']) if ST[s['reader']] == g])) for g in 'FM'}; print('learn: readers', len(ST), 'women', sum(v == 'F' for v in ST.values()), 'sentences', len(T['S']), 'sounds', len(T['y']), '; dev', len(SD), len(D['S']), len(D['y']), 'speed (ln, against the network of today)', mid, flush=True); mean = float(np.mean(T['speed']))
    for t, s in ((D, SD), (T, ST)): z = (t['speed'] - mean)[t['i']]; g = np.array([s[q['reader']] == 'F' for q in t['S']])[t['i']] * 1.; t['x'] = np.c_[t['X'], z / .2, g].astype(np.float32); t['v'] = ((t['y'] - np.log(.08)) / .5)[:, None].astype(np.float32); t['W'] = t['w'][:, None]
    def say(n, f):
        o = []
        for g in 'FM': k = (D['w'] > 0) & np.array([SD[q['reader']] == g for q in D['S']])[D['i']]; e = (f - D['y']) * (k); mm = k & D['m']; c = np.bincount(D['i'], e * mm) / np.maximum(1, np.bincount(D['i'], mm)); e = (e - c[D['i']])[k]; o.append(f'{g}: SD {e.std():.4f}, vowels {e[(D["X"][k][:, IV] > 0)].std():.4f}')
        print(f'{n:28s} error of ln length against the readers of dev, speed of each sentence taken away: ' + '; '.join(o), flush=True)
    IV = -1; G = '/../../../data/'; js, bn = net or (H + G + 'new-voice.json', H + G + 'new-voice.bin'); w = stored(js, bn, 'length')
    vow = np.array([[p in {*'AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()} for p in q['p']] for q in D['S']], object); D['X'] = np.c_[D['X'], np.concatenate([np.array(v, float) for v in vow])]
    say('network of today (man)', D['u']); f0 = run(w, D['x'][:, :-2], D['i'])[:, 0]; say('start network', np.log(.08) + .5 * f0); w = fit(wider(w, 2), T['x'], T['v'], T['W'], T['i'], 'mse', mins, 1.5e-3, .1, .03, B=6000, test=(D['x'], D['v'], D['W'], D['i']), say='lengths'); f = np.log(.08) + .5 * run(w, D['x'], D['i'])[:, 0]; say('new', f)
    pickle.dump(dict(w=put(w), mean=mean, mid=mid), open(out, 'wb'))
