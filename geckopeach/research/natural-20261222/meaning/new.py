"""New timing files for man 3 (README.md, section 4): lengths and pitch from the networks of all four speakers, middle of the two men; the line of the place; the bank of bdl against the new networks.
  python3 new.py folds <out folder>              six files, each without one fold (n0.json ...), then grid.py
  python3 new.py final <old file> <out.json> '<choice as JSON>' [semitones to add]     from all training sentences"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from folds import *
MEN = np.array([.5, .5, 0, 0], np.float32); O = '/home/user/wt-diff-dl/meaning/oof/'
def men(w): w = dict(w); w['ab'] = w['ab'] + MEN @ w['a'][-4:]; w['ob'] = w['ob'] + MEN @ w['l'][-4:]; w['a'] = w['a'][:-4]; w['l'] = w['l'][:-4]; return w
def nets(D, k):
    m, mf = D['g'] != k, D['gf'] != k; MED = 12 * np.log2(125.3 / 100) / 3
    nd = [men(TR.fit(D['X'][m], D['Y'][m], np.ones_like(D['Y'][m]), seed=100 + x, **{**TR.HP['dur'], 'h': 96})) for x in range(2)]; nf = [men(TR.fit(D['Xf'][mf], D['Yf'][mf], D['Wf'][mf], seed=100 + x, **{**TR.HP['f0'], 'h': 96})) for x in range(2)]
    for w in nf: w['ob'] = w['ob'] + np.float32(MED)
    return dict(dur=TR.pack(nd), f0=TR.pack(nf))
def places(s):
    """placeFeatures of src/prosody.js for the training sentences"""
    p = O + '../place.json'
    if not os.path.exists(p): subprocess.run(['node', '--input-type=module', '-e', f"""import {{ readFileSync as r, writeFileSync as w }} from 'node:fs'; import {{ analyse, placeFeatures }} from '{os.path.abspath(H + '/../../../src/prosody.js')}'; const F = JSON.parse(r('{S}/bdl/front.json')), B = JSON.parse(r('{S}/bdl/breaks.json')); w('{p}', JSON.stringify(Object.fromEntries(Object.entries(B).map(([i, b]) => [i, placeFeatures(analyse(F[i].w, b))]))))"""], check=True)
    return json.load(open(p))
def base(s, q, ids, Xf):
    X = cat([np.array(PL[i]) for i in ids]); Y = TR.run(q['f0'], Xf); mx = X.mean(0); w = np.linalg.solve((X - mx).T @ (X - mx) + 1e-2 * len(X) / 100 * np.eye(X.shape[1]), (X - mx).T @ (Y - Y.mean(0))); r = Y - Y.mean(0) - (X - mx) @ w; print('line of the place: part of the variance of the usual pitch %.2f' % (1 - r.var() / (Y - Y.mean(0)).var()), flush=True); return dict(w=w.round(4).tolist(), b=(Y.mean(0) - mx @ w).round(4).tolist())
if __name__ == '__main__':
    Q = {k: Spk(k) for k in SPK}; s = Q['bdl']; D = rows([Q[k] for k in SPK], [Q[k].train for k in SPK], list(SPK)); PL = places(s); nb = sum(len(s.F[i]['syl']) for i in s.train); XB = D['Xf'][:nb, :-4]; gb = D['gf'][:nb]; e = split(s, s.train, D['Yf'][:nb] - np.load(O + 'f0-bdl-rms-slt-clb-a.npy')[:nb])
    if sys.argv[1] == 'folds':
        out = sys.argv[2]; os.makedirs(out, exist_ok=True); q0 = json.load(open(H + '/../../../data/prosody-man.json')); q0.pop('level', None)
        for k in range(6):
            p = f'{out}/n{k}.json'
            if os.path.exists(p): continue
            I = [i for i in s.train if fold(i) != k]; q = nets(D, k); json.dump({**q0, **q, 'base': base(s, q, I, XB[gb != k]), 'bank': bank(s, I, e, np.random.default_rng(k))}, open(p, 'w'), separators=(',', ':')); print(p, flush=True)
    else:
        q0 = json.load(open(sys.argv[2])); q = nets(D, -1); q0['choice'].update(json.loads(sys.argv[4])); out = sys.argv[3]
        # the middle of the two men speaks 10 % slower than bdl; the owner chose rate 1.3 with the tempo of today, so the tempo stays
        n = np.cumsum([len(s.F[i]['ph']) for i in s.train]); XD = D['X'][:n[-1], :-4]; tot = lambda q: np.add.reduceat(.08 * np.exp(.5 * TR.run(q['dur'], XD)[:, 0]), np.r_[0, n[:-1]]); t = float(np.mean(np.log(tot(q0) / tot(q)))); print('tempo held: all lengths x %.3f' % np.exp(t))
        for w in q['dur']: w['ob'] = [w['ob'][0] + 2 * t]
        if len(sys.argv) > 5:  # semitones, from height.mjs: the owner chose the height of the voice too
            for w in q['f0']: w['ob'] = [v + float(sys.argv[5]) / 3 for v in w['ob']]
        json.dump({**q0, **q, 'about': 'Timing and pitch of the middle of two men (CMU ARCTIC bdl and rms; networks from four speakers; free licence, Carnegie Mellon University). Made by research/natural-20261222/meaning/new.py; read by src/prosody.js. Pauses, bank, consonants, melody of questions: of data/prosody-man.json or made like it.', 'base': base(s, q, s.train, XB), 'bank': bank(s, s.train, e, np.random.default_rng(1))}, open(out, 'w'), separators=(',', ':')); print(out, os.path.getsize(out), 'bytes')
        T0 = json.load(open(H + '/../pros/data/prosody-man-test.json')); json.dump({**{k: v for k, v in T0.items() if k in ('pause', 'plen')}, **{k: dict(x=x[:12].tolist(), y=TR.run(q[k], x[:12]).tolist()) for k, x in (('dur', D['X'][:, :-4]), ('f0', D['Xf'][:, :-4]))}}, open(out.replace('.json', '-test.json'), 'w'))
