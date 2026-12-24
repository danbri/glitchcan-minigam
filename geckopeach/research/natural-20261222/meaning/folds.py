"""Today's timing model for sentences that it did not see: 6 timing files, each trained (lengths, pitch, bank of real deviations) without one fold of the sentences of bdl.
  python3 folds.py <out folder>      -> k0.json ... k5.json, gen-usual.json, gen-s0.json ... (times and pitch of all training sentences, rate 1)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../g4women')
from four import *
import subprocess
def bank(s, ids, e, rng, n=600):
    """real deviations e {id: [syllables, 4]} of n sentences"""
    keep = sorted(rng.permutation(len(ids))[:n]); I = [ids[j] for j in keep]; B = np.clip(cat([e[i] for i in I]), -2.2, 2.2); sc = np.abs(B).max(0) / 127
    return dict(len=[len(s.F[i]['syl']) for i in I], s=[float('%.5g' % x) for x in sc], r=TR.b64(np.round(B / sc)), g=TR.b64(TR.packsig(np.array(cat([s.sig[i] for i in I])))))
def split(s, ids, a): n = np.r_[0, np.cumsum([len(s.F[i]['syl']) for i in ids])]; return {i: a[x:y] for i, x, y in zip(ids, n, n[1:])}
def gen(files, s, out, sets, H=H):
    """files: one timing file for each fold; sets: {name: (choice, options)}"""
    R = {}
    for n, (ch, o) in sets.items():
        R = {}
        for k, f in enumerate(files):
            ids = [i for i in s.train if fold(i) == k]; json.dump(ids, open(out + '/ids.json', 'w')); subprocess.run(['node', H + '/gen4.mjs', f, f'{S}/{s.k}/front.json', out + '/ids.json', out + '/tmp.json', json.dumps(ch), json.dumps(o)], check=True); R.update({i: dict(t=r['t'], y=np.array(r['y'])[:, 1].reshape(-1, 4).tolist(), b=r['breaks']) for i, r in json.load(open(out + '/tmp.json')).items()})
        json.dump(R, open(f'{out}/gen-{n}.json', 'w')); print(n, len(R), 'sentences', flush=True)
SETS = {'usual': (dict(spread=[0, 0, 0]), {}), **{f's{k}': ({}, dict(seed=k)) for k in range(4)}}
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); s = Spk('bdl'); q0 = json.load(open(H + '/../../../data/prosody-man.json')); q0.pop('level', None); D = rows([s], [s.train]); MED = 12 * np.log2(125.3 / 100) / 3; e = split(s, s.train, D['Yf'] - cached('bdl-f0', None)); files = []
    for k in range(6):
        p = f'{out}/k{k}.json'; files.append(p)
        if os.path.exists(p): continue
        m, mf = D['g'] != k, D['gf'] != k; nd = [TR.fit(D['X'][m], D['Y'][m], np.ones_like(D['Y'][m]), seed=100 + x, **TR.HP['dur']) for x in range(2)]; nf = [TR.fit(D['Xf'][mf], D['Yf'][mf], D['Wf'][mf], seed=100 + x, **TR.HP['f0']) for x in range(2)]
        for w in nf: w['ob'] = w['ob'] + np.float32(MED)
        json.dump({**q0, 'dur': TR.pack(nd), 'f0': TR.pack(nf), 'bank': bank(s, [i for i in s.train if fold(i) != k], e, np.random.default_rng(k))}, open(p, 'w'), separators=(',', ':')); print(p, flush=True)
    gen(files, s, out, SETS)
