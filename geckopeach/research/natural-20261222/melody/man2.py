"""The man's four pitch values again, with the tracker of the corpus (Praat) in place of the closure instants.   python3 man2.py <man.pkl> <out.pkl>
The first targets (pros/pdata.py) come from picked closure instants, which often fail in the weak voice at the end of a sentence: there the pitch jumped up."""
from mel import *
import soundfile as sf, parselmouth
from pdata import rime, anchors
s = open(H + '/collect.py').read(); exec(s[s.index('def pitch'):s.index('def level')])
M = pickle.load(open(sys.argv[1], 'rb')); a = []; b = []
for o in M:
    x, fs = sf.read(f'/home/user/wt-diff-dl/bdl400/{o["id"]}.wav'); t0, f = pitch(x, fs); T = t0 + .01 * np.arange(len(f)); f = f - 3.88; i = np.flatnonzero(np.isfinite(f)); m = np.array([np.median(f[i[(i > k - 20) & (i < k + 20)]]) for k in i]); f[i[np.abs(f[i] - m) > 9]] = np.nan; v = np.isfinite(f); ph = [dict(p=p) for p in o['ph']]
    y = np.zeros_like(o['y']); ok = np.zeros_like(y)
    for k, q in enumerate(o['syl']): z = anchors(*rime(q, ph, o['t'])); y[k] = np.interp(z, T[v], f[v]); ok[k] = [np.abs(T[v] - u).min() < .02 for u in z]
    a.append(o['y'].ravel()); b.append(y.ravel()); o['y0'] = o['y']; o['ok0'] = o['ok']; o['y'] = y; o['ok'] = ok
a = np.concatenate(a); b = np.concatenate(b); d = b - a; print('Praat minus the first targets: median %.2f, share over 2 semitones %.3f, over 5: %.3f' % (np.median(d), np.mean(abs(d) > 2), np.mean(abs(d) > 5)), 'SD', a.std().round(2), b.std().round(2)); ss = float(np.concatenate([o['y'][o['ok'] > 0] for o in M]).std())
for o in M: o['ssd'] = ss
pickle.dump(M, open(sys.argv[2], 'wb')); L = np.array([o['y'][-2:].ravel() for o in M if len(o['y']) > 2]); print('last 8 values: median', np.median(L, 0).round(1))
if '--cv' in sys.argv:
    import train as TR
    for nm, ky, ko in (('first targets', 'y0', 'ok0'), ('Praat', 'y', 'ok')):
        T = [o for o in M if not o['val']]; q = []; Z = []
        def R(D): return [np.concatenate(v).astype(np.float32) for v in ([o['x'][:, :134] for o in D], [o[ky] / 3 for o in D], [o[ko] + 1e-3 for o in D])]
        for f in range(3): w = TR.fit(*R([o for i, o in enumerate(T) if i % 3 != f]), seed=f, **TR.HP['f0']); X, Y, W = R([o for i, o in enumerate(T) if i % 3 == f]); q.append(np.asarray(TR.fwd(w, X))); Z.append((Y, W))
        q = np.concatenate(q); Y = np.concatenate([z[0] for z in Z]); W = np.concatenate([z[1] for z in Z]); print(nm, 'R2', np.round(1 - ((Y - q) ** 2 * W).sum(0) / ((Y - (Y * W).sum(0) / W.sum(0)) ** 2 * W).sum(0), 3), 'RMS of the rest %.2f semitones' % (3 * np.sqrt(((Y - q) ** 2 * W).sum() / W.sum())), flush=True)
