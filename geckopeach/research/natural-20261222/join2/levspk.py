"""The level input for the network of several speakers (../speakers, branch wip/geckopeach-r3-speakers).   python3 levspk.py [last id, usual b0148]
-> /home/user/wt-diff-dl/join2/lev-spk.pkl {id: values at 100 Hz, as long as flt}; levmean-spk.json (this folder): usual level (dB) of each vowel kind of each speaker, from his training sentences, and the SD of his vowel levels.
One speaker after the other (0.3 GB each). T20 and the sealed sentences are not read. Check: bdl against the level input of the man (levdata2.py)."""
import sys, os, json, pickle, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); LAST = sys.argv[1] if len(sys.argv) > 1 else 'b0148'; sys.argv = ['levspk', '/home/user/wt-diff-dl/vary']; sys.path[:0] = [H + '/../vary']
import data as DT, direct as D, levdata as LD
S = '/home/user/wt-diff-dl/'; O = {}; J = {}
for s in 'bdl rms slt clb'.split():
    Q = pickle.load(open(f'{S}r3spk/data/{s}.pkl', 'rb')); Q = {i: d for i, d in Q.items() if i[4:] <= LAST and d['split'] in ('train', 'V')}; L = {}
    for i, d in Q.items():
        x = D.prep(d['x'].astype(float), 16000); v = [(p, t[0], t[3], DT.colour(x, t[0], t[3])[0]) for p, t, _ in d['al'] if p in LD.VOW]; L[i] = ([q for q in v if np.isfinite(q[3])], len(d['flt']))
    a = {}
    for i, (v, _) in L.items():
        if Q[i]['split'] == 'train' and v: m = np.mean([q[3] for q in v]); [a.setdefault(q[0], []).append(q[3] - m) for q in v]
    m = {p: round(float(np.mean(z)), 3) for p, z in sorted(a.items())}; sd = []
    for i, (v, n) in L.items():
        if not v: O[i] = np.zeros(n, np.float32); continue
        e = np.array([q[3] - m.get(q[0], 0.) for q in v]); e -= e.mean(); sd += list(e); O[i] = LD.curve(np.arange(n) * .01, [q[1:3] for q in v], np.clip(e / 4, -3, 3)).astype(np.float32)
    J[s] = dict(mean=m, sd=round(float(np.std(sd)), 2), vowels=len(sd)); print(s, len(L), 'sentences', J[s]['vowels'], 'vowels, SD %.2f dB' % J[s]['sd'], flush=True); del Q
pickle.dump(O, open(S + 'join2/lev-spk.pkl', 'wb')); json.dump(J, open(H + '/levmean-spk.json', 'w'), indent=0); B = pickle.load(open(S + 'join2/lev.pkl', 'rb')); I = [i for i in B if i in O and len(O[i]) == len(B[i])]; print('bdl against levdata2.py:', len(I), 'of', len(B), 'sentences, correlation %.3f, mean difference %.3f' % (np.corrcoef(np.concatenate([O[i] for i in I]), np.concatenate([B[i] for i in I]))[0, 1], np.mean([np.abs(O[i] - B[i]).mean() for i in I])))
