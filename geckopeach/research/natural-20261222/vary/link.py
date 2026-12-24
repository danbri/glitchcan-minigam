"""Part B: how the spectrum of a vowel changes when it is louder, in the recordings and in the voice.   python3 link.py x <folder of the voice> [...]
Slope = dB of a band for each dB of level, the vowel kind and the sentence mean removed. 1 = only a volume knob; over 1 in the high bands = flatter spectrum. SE by sentence.
Bands (Hz): 5 equal steps on the mel scale, 70 to 7000. Also saves the level and the bands of the voice: <folder>/lev.pkl"""
import sys, json, pickle, os, numpy as np, soundfile as sf
import data as DT, direct as D
S = '/home/user/wt-diff-dl/vary'; M = pickle.load(open(S + '/man.pkl', 'rb')); F = json.load(open(S + '/feats.json')); VOW = 'AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split(); I = [i for i in M if M[i]['split'] == 'train']
def of(d):
    c = d + '/lev.pkl'
    if os.path.exists(c): return pickle.load(open(c, 'rb'))
    info = json.load(open(d + '/info.json')); o = {}
    for i in info: x, fs = sf.read(f'{d}/{i}.wav'); x = D.prep(x, fs); t0 = info[i]['phones'][0][1] - M[i]['t'][0, 0]; L = [DT.colour(x, a + t0, b + t0) for a, b in M[i]['t']]; o[i] = dict(lev=np.array([l[0] for l in L]), col=np.array([l[1] for l in L]))
    pickle.dump(o, open(c, 'wb')); return o
def table(q, I, name, sub=None):
    L = []; C = []; P = []; G = []; f0 = []
    for n, i in enumerate(I):
        ph = [p['p'] for p in F[i]['ph']]; k = [j for j, p in enumerate(ph) if p in VOW and np.isfinite(q[i]['lev'][j]) and M[i]['voi'][j] > .8 and M[i]['t'][j, 1] - M[i]['t'][j, 0] > .04]
        if len(k) < 4: continue
        l = q[i]['lev'][k]; c = q[i]['col'][k]; 
        if sub: l = l - sub[i]['lev'][k]; c = c - sub[i]['col'][k]
        L.append(l - l.mean()); C.append(c - c.mean(0)); P += [ph[j] for j in k]; G.append(np.full(len(k), n)); y = np.array([M[i]['y'][F[i]['ph'][j]['s']].mean() for j in k]); f0.append(y - y.mean())
    L, C, G, f0 = map(np.concatenate, (L, C, G, f0)); P = np.array(P)
    for p in set(P): m = P == p; L[m] -= L[m].mean(); C[m] -= C[m].mean(0); f0[m] -= f0[m].mean()
    k = np.abs(L) < 4 * L.std(); L, C, G, f0 = L[k], C[k], G[k], f0[k]; b = (L[:, None] * C).sum(0) / (L ** 2).sum(); g = np.random.default_rng(0); n = G.max() + 1; u = np.array([np.bincount(G, L * C[:, j], n) for j in range(5)]).T; v = np.bincount(G, L ** 2, n); q = g.integers(n, size=(200, n)); e = (u[q].sum(1) / v[q].sum(1)[:, None]).std(0)
    X = np.c_[L, f0]; w = np.linalg.lstsq(X, C, rcond=None)[0]; print('%-22s n %5d  SD of the level %.2f  slope %s +- %.2f | with the pitch held: %s, for each semitone %s | level for each semitone %.2f' % (name, len(L), L.std(), ' '.join('%.2f' % z for z in b), e.max(), ' '.join('%.2f' % z for z in w[0]), ' '.join('%+.2f' % z for z in w[1]), (L * f0).sum() / (f0 ** 2).sum())); return b
if __name__ == '__main__':
    print('bands', DT.ED.round()); table(M, I, 'recordings'); V = {d: of(d.rstrip('/')) for d in sys.argv[2:]}; f = sys.argv[2] if len(sys.argv) > 2 else None
    for d in V: K = [i for i in I if i in V[d]]; table(V[d], K, d.split('/')[-1]); table(M, K, '  person minus voice', V[d])
