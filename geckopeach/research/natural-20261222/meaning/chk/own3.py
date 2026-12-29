"""Step 3 again, from the SOUND, with another fold split (README.md, rule C).
  python3 own3.py files        timing files today/new for 5 folds, W/f3/{k,n}<fold>.json      (then the page's code speaks 400 sentences of bdl: own3.py speak; the others: speak rest)
  python3 own3.py table [rest|all] pitch of our sound and of the recordings by Praat, main word, end, slope"""
import sys, os, json, pickle, subprocess, warnings; warnings.simplefilter('ignore'); H = os.path.dirname(os.path.abspath(__file__)); CMD = sys.argv[1]; REST = sys.argv[2:]; sys.argv = sys.argv[:1]; sys.path[:0] = [H + '/..', H + '/../../g4women']
import numpy as np, four; W = '/home/user/wt-diff-dl/meanchk'; D3 = W + '/f3'; os.makedirs(D3, exist_ok=True)
Q = {k: four.Spk(k) for k in four.SPK}; IDS = sorted({i[4:] for k in four.SPK for i in Q[k].train}); perm = np.random.default_rng(20261224).permutation(len(IDS)); FO = {IDS[j]: n % 5 for n, j in enumerate(perm)}
four.fold = lambda i, K=5: FO[i[4:]]; s = Q['bdl']; ALL4 = sorted(set.intersection(*[{i[4:] for i in Q[k].train} for k in four.SPK]))
PICK = sorted(np.random.default_rng(20261224).permutation(ALL4)[slice(400, None) if 'rest' in REST else slice(None, None if 'all' in REST else 400)]); PART = 'r' if 'rest' in REST else ''; FR = json.load(open(four.S + '/bdl/front.json'))
def files():
    import folds, new; old = json.load(open(H + '/../../../../data/prosody-man.json')); TR = four.TR; MED = 12 * np.log2(125.3 / 100) / 3
    D1 = four.rows([s], [s.train]); D = four.rows([Q[k] for k in four.SPK], [Q[k].train for k in four.SPK], list(four.SPK)); new.PL = new.places(s); nb = len(D1['Yf']); np_ = len(D1['Y'])
    for k in range(5):
        if os.path.exists(f'{D3}/n{k}.json'): continue
        I = [i for i in s.train if four.fold(i) != k]; r = lambda: np.random.default_rng(k); m, mf = D1['g'] != k, D1['gf'] != k
        nd = [TR.fit(D1['X'][m], D1['Y'][m], np.ones_like(D1['Y'][m]), seed=300 + x, **TR.HP['dur']) for x in range(2)]; nf = [TR.fit(D1['Xf'][mf], D1['Yf'][mf], D1['Wf'][mf], seed=300 + x, **TR.HP['f0']) for x in range(2)]
        # the deviations of the bank: here from the networks of this fold on their own training sentences would be too small, so the ones out of the 6 folds of the checked work are used
        e1 = folds.split(s, s.train, D1['Yf'] - four.cached('bdl-f0', None)); e4 = folds.split(s, s.train, D1['Yf'] - np.load(new.O + 'f0-bdl-rms-slt-clb-a.npy')[:nb])
        for w in nf: w['ob'] = w['ob'] + np.float32(MED)
        a = {**old, 'dur': TR.pack(nd), 'f0': TR.pack(nf), 'bank': folds.bank(s, I, e1, r())}; json.dump(a, open(f'{D3}/k{k}.json', 'w'))
        q = new.nets(D, k); XD = D1['X']; tot = lambda q: np.log(np.bincount(np.repeat(np.arange(len(s.train)), [len(s.F[i]['ph']) for i in s.train]), .08 * np.exp(.5 * TR.run(q['dur'], XD)[:, 0]))); t = float((tot(a) - tot(q)).mean())
        for w in q['dur']: w['ob'] = [w['ob'][0] + 2 * t]
        for w in q['f0']: w['ob'] = [v - .48 / 3 for v in w['ob']]
        b = {**old, **q, 'base': new.base(s, q, I, D1['Xf'][mf]), 'bank': folds.bank(s, I, e4, r()), 'choice': {**old['choice'], 'gain': 1.6, 'spread': [0, 1, 0, 0]}}; json.dump(b, open(f'{D3}/n{k}.json', 'w')); print(k, 'lengths x %.3f' % np.exp(t), flush=True)
def speak():
    for k in range(5):
        T = {i: FR['bdl-' + i]['text'] for i in PICK if FO[i] == k}; json.dump(T, open(f'{D3}/{PART}t{k}.json', 'w'))
        for c, n in (('k', 'today'), ('n', 'new')):
            o = f'{D3}/{PART}{n}{k}'
            if not os.path.exists(o + '/info.json'): subprocess.run(['nice', 'node', H + '/../../join/say.mjs', H + '/../../../../data/net-man3.bin', f'{D3}/{PART}t{k}.json', o, 'voice=man', 'seed=0', 'rate=1.3', 'pitch=0.8', f'pros={D3}/{c}{k}.json'], check=True)
def table():
    from measure import pitch, syllables, look, top; R = {}
    for k in ('bdl', 'rms'):
        for i in PICK: M, F = Q[k].M[f'{k}-{i}'], Q[k].F[f'{k}-{i}']; R[k, i] = look(F['syl'], F['ph'], M['t'], np.where(M['ok'] > .5, M['y'], np.nan))
    for n in ('today', 'new'):
        for k, part in [(k, p) for p in ('', 'r') for k in range(5) if p == PART or 'all' in REST]:
            J = json.load(open(f'{D3}/{part}{n}{k}/info.json'))
            for i, q in J.items():
                F = s.F['bdl-' + i]; P = [p for p in q['phones'] if p[0] != '_']; assert len(P) == len(F['ph']), i; t = np.array([p[1:] for p in P], float); g = pitch(f'{D3}/{part}{n}{k}/{i}.wav'); R[n, i] = look(F['syl'], F['ph'], t, syllables(F['syl'], F['ph'], t, *g), 1.3)
    I = [i for i in PICK if all(R[k, i] for k in ('bdl', 'rms', 'today', 'new')) and len({len(R[k, i]['line']) for k in ('bdl', 'rms', 'today', 'new')}) == 1 and len(R['bdl', i]['line']) >= 4]; print(len(I), 'sentences not seen by the timing file; man 3, rate 1.3, pitch 0.8, seed 0; pitch from the sound'); se = lambda v: np.nanstd(v) / np.isfinite(v).sum() ** .5
    for key, name in (('line', 'highest over a straight line'), ('near', 'largest step over the neighbour words')):
        same = lambda a, b: np.array([top(R[a, i], key, R['bdl', i]['con']) == top(R[b, i], key, R['bdl', i]['con']) for i in I], float); print('main word =', name, '| by chance %.0f %% | bdl with rms %.1f %%' % (100 * np.mean([1 / len(R['bdl', i]['con']) for i in I]), 100 * same('bdl', 'rms').mean())); a, b = ((same(n, 'bdl') + same(n, 'rms')) / 2 for n in ('today', 'new')); print('   today %.1f (%.1f bdl, %.1f rms), new %.1f (%.1f, %.1f), new minus today %+.1f +- %.1f' % (100 * a.mean(), 100 * same('today', 'bdl').mean(), 100 * same('today', 'rms').mean(), 100 * b.mean(), 100 * same('new', 'bdl').mean(), 100 * same('new', 'rms').mean(), 100 * (b - a).mean(), 100 * se(b - a))); print('   today and new have the same main word in %.0f %%' % (100 * same('today', 'new').mean()))
    for key in ('end', 'move', 'slope', 'step', 'sd', 'body'):
        v = {k: np.array([R[k, i][key] for i in I]) for k in ('bdl', 'rms', 'today', 'new')}; men = np.nanmean([v['bdl'], v['rms']], 0); d = abs(v['new'] - men) - abs(v['today'] - men); print('%-6s' % key, ' '.join('%s %.2f+-%.2f' % (k, np.nanmean(x), se(x)) for k, x in v.items()), '| new minus today %+.2f +- %.2f | error in a sentence today %.2f new %.2f (%+.2f +- %.2f)' % (np.nanmean(v['new'] - v['today']), se(v['new'] - v['today']), np.nanmean(abs(v['today'] - men)), np.nanmean(abs(v['new'] - men)), np.nanmean(d), se(d)))
    f = {n: np.mean([R[n, i]['func'][np.argmax(R[n, i]['line'])] for i in I]) for n in ('bdl', 'rms', 'today', 'new')}; print('highest word is a function word:', {k: round(100 * float(v)) for k, v in f.items()}, '%')
{'files': files, 'speak': speak, 'table': table}[CMD]()
