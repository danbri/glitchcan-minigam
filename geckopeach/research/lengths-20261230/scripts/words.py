"""How much does a reader lengthen a word more or less than the network says (by the meaning, or by chance), and is the word then higher too?   python3 words.py <net.pkl> <bias.pkl> <sex.json> <readers .pkl,...> [ours .pkl,... with sex from the name]"""
import json, pickle, sys, os, tempfile, numpy as np; from train import table, run, stored; from base import jnp
def look(R, sex, N, bias, say):
    T = table(R, bias, tempfile.mkdtemp()); z = (T['speed'] - N['mean'])[T['i']] / .2; g = np.array([sex(q['reader']) == 'F' for q in T['S']])[T['i']] * 1.; f = np.log(.08) + .5 * run(N['w'], np.c_[T['X'], z, g].astype(np.float32), T['i'])[:, 0]; e = np.where((T['w'] > 0) & T['m'], T['y'] - f, np.nan); j = 0; out = {}; V = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()); from compare import places
    for r, o in zip(R, places(R)):
        k = 0; hz = r['hz10']; p = np.array([np.nan if hz is None else (lambda h: 12 * np.log2(np.median(h[h > 0]) / 100) if (h > 0).sum() > 1 else np.nan)(hz[max(0, int(a * 100)):int(b * 100) + 1]) for a, b in r['b']])
        for s in o['S']:
            n = len(s['p']); q = e[j:j + n]; q = q - np.nanmean(q); w = np.array(s['w']); fu = np.array(s['func']); ac = np.array(s['ac']) * np.array([x in V for x in s['p']]); h = p[k:k + n]; t = np.arange(n); m = np.isfinite(h) & np.isin(s['p'], list(V)); h = h - np.polyval(np.polyfit(t[m], h[m], 1), t) if m.sum() > 5 else h * np.nan; j += n; k += n
            if n < 12: continue
            for x in np.unique(w):
                a = q[(w == x) & np.isfinite(q)]
                if len(a) < 2: continue
                c = h[(w == x) & (ac == 1)]; out.setdefault(r['reader'], []).append((a.mean(), a.var(ddof=1) / len(a), len(a), fu[w == x][0], c[0] if len(c) and np.isfinite(c[0]) else np.nan))
    A = {}
    for g in 'FM':
        v = [np.array(x) for n, x in out.items() if sex(n) == g and len(x) > 20]; tr = lambda x, k: np.sign(d := x[x[:, 3] == k, 0].var() - x[x[:, 3] == k, 1].mean()) * abs(d) ** .5; c = lambda x: (lambda q: np.corrcoef(q[:, 0], q[:, 4])[0, 1])(x[(x[:, 3] == 0) & np.isfinite(x[:, 4])])
        if v: A[g] = [np.median([tr(x, 0) for x in v]), np.median([tr(x, 1) for x in v]), np.median([c(x) for x in v]) if np.isfinite([c(x) for x in v]).any() else np.nan]; print(f'{say} {g}: {len(v)} persons; SD of the length of a content word that the network does not explain {A[g][0]:.3f}, small words {A[g][1]:.3f} (noise of single sounds taken away); r with the pitch of its strong vowel {A[g][2]:.2f}', flush=True)
if __name__ == '__main__':
    N = pickle.load(open(sys.argv[1], 'rb')); N['w'] = {k: jnp.asarray(v) for k, v in N['w'].items()}; bias = pickle.load(open(sys.argv[2], 'rb')); S = json.load(open(sys.argv[3])); L = lambda a: [r for f in a.split(',') for r in pickle.load(open(f, 'rb'))]; look(L(sys.argv[4]), S.get, N, bias, 'readers')
    for a in sys.argv[5:]: look(L(a), lambda n: 'F' if n.startswith(('woman', 'af_')) else 'M', N, bias, os.path.basename(a))
