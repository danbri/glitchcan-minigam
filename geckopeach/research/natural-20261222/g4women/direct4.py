"""Timing files against the recordings of the women, from the text alone, no sound of ours (README.md, rule D).
  python3 direct4.py [--t20] [--seeds 4] <name>=<timing file>[@{choice as JSON}[@{options}]] ...        the first name = the one all others are paired with
Each number: mean over the sentences of slt and clb (V, or T20 with --t20), +- SE. Pitch from the curve of each file (st), voiced phones only; of the recordings from Praat."""
from four import *
import subprocess; from speed import speed
VO = set(VOW + 'B D G DX V DH Z ZH JH M N NG L R W Y'.split()); A = [x for x in sys.argv[1:] if '=' in x.split('@')[0]]; NS = int(sys.argv[sys.argv.index('--seeds') + 1]) if '--seeds' in sys.argv else 4; WHO = ['slt', 'clb']; WHO = sys.argv[sys.argv.index('--who') + 1].split(',') if '--who' in sys.argv else WHO
Q = {k: Spk(k) for k in WHO}; N = ('len', 'len0', 'whole', 'pitch', 'usual', 'spread', 'range', 'speed', 'endpitch', 'endmove', 'endlen', 'pauses', 'evenness'); PM = {}
allp = cat([ln(Q[k].M[i]['t'])[:, 0] / 2 for k in WHO for i in Q[k].train]); lab = cat([[p['p'] for p in Q[k].F[i]['ph']] for k in WHO for i in Q[k].train]); PM = {p: allp[lab == p].mean() for p in set(lab)}
def feats(p, t, y, ok, syl, g, v, seedless=None):
    """spread, range, speed, pitch of the last syllable over the sentence mean, movement in it, length of the last vowel (over the mean of its phone), evenness"""
    l = ln(t)[:, 0] / 2 - np.array([PM[q] for q in p]); m = (y * ok).sum() / ok.sum(); f = g[v]; f = f[np.abs(f - np.median(f)) < 7]; s = speed(g, v); k = [q['v'] for q in syl if q['v'] >= 0][-1]
    return [np.sqrt((((y - m) ** 2) * ok).sum() / ok.sum()), np.subtract(*np.percentile(f, [90, 10])) / 2.563, s.mean() if len(s) else np.nan, y[-1].mean() - m, y[-1, 3] - y[-1, 0], l[k], l[:-1].std()]
rec = {}; 
for k in WHO:
    for i in (Q[k].T20 if '--t20' in sys.argv else Q[k].V):
        s = Q[k]; M = s.M[i]; f = s.F[i]; p = [q['p'] for q in f['ph']]; rec[k, i] = dict(p=p, t=M['t'], y=M['y'], ok=M['ok'] + 1e-3, br=np.array(s.br[i][:-1]), f=feats(p, M['t'], M['y'], M['ok'] + 1e-3, f['syl'], M['f0'][1], np.isfinite(M['f0'][1])))
def gen(mod, ch, opt, seed):
    o = {}
    for k in WHO:
        ids = [i for q, i in rec if q == k]; json.dump(ids, open(S + '/g-ids.json', 'w')); subprocess.run(['node', os.path.dirname(os.path.abspath(__file__)) + '/gen4.mjs', mod, f'{S}/{k}/front.json', S + '/g-ids.json', S + '/g-out.json', ch or '{}', json.dumps({**json.loads(opt or '{}'), 'seed': seed})], check=True)
        for i, r in json.load(open(S + '/g-out.json')).items(): o[k, i] = r
    return o
def score(a):
    n, _, m = a.partition('='); m, ch, opt = (m.split('@') + ['', ''])[:3]; R = {q: [] for q in rec}
    us = gen(m, json.dumps({**json.loads(ch or '{}'), 'spread': [0, 0, 0]}), opt, 0)
    for s in range(NS):
        for q, r in gen(m, ch, opt, s).items():
            c = rec[q]; f = Q[q[0]].F[q[1]]; assert r['p'] == c['p']; t = np.array(r['t']); y = np.array(r['y'])[:, 1].reshape(-1, 4); ok = c['ok']; W = lambda y: y - (y * ok).sum() / ok.sum(); e = (ln(t) - ln(c['t']))[:-1, 0] / 2; st = np.array(r['st']); v = np.zeros(len(st), bool)
            for p, (x, z) in zip(r['p'], r['t']): v |= (p in VO) & (st[:, 0] >= x) & (st[:, 0] < z)
            rm = lambda y: np.sqrt(((W(y) - W(c['y'])) ** 2 * ok).sum() / ok.sum()); span = lambda t: np.log(t[-1, 1] - t[0, 0]); uy = np.array(us[q]['y'])[:, 1].reshape(-1, 4)
            R[q].append([np.sqrt(np.mean(e ** 2)), np.sqrt(np.mean((e - DM.get((n, q[0]), 0)) ** 2)), span(t) - span(c['t']), rm(y), rm(uy), *feats(r['p'], t, y, ok, f['syl'], st[:, 1], v), np.sum(np.array(r['breaks'][:-1]) != c['br'])]); DE.setdefault((n, q[0]), []).append(e.mean())
    return n, {q: np.mean(v, 0) for q, v in R.items()}
DM = {}; DE = {}; se = lambda v: np.nanstd(v, 0, ddof=1) / np.sqrt(len(v)); cols = ('RMS length', '-tempo', 'whole ln', 'RMS pitch', 'usual', 'spread', 'range', 'speed', 'end pitch', 'end move', 'end len', 'evenness', 'pause err')
print('%-12s' % '', ' '.join('%13s' % c for c in cols)); z = np.array([r['f'] for r in rec.values()]); print('%-12s' % 'recordings', ' ' * 69 + ' '.join('%6.2f +-%5.2f' % q for q in zip(z.mean(0), se(z)))); out = {}
for a in A:
    DE.clear(); score_ = score(a); [DM.__setitem__(k, np.mean(v)) for k, v in DE.items()]; n, r = score(a); out[n] = np.array([r[q] for q in rec]); print('%-12s' % n, ' '.join('%6.3f +-%5.3f' % q if j < 3 else '%6.2f +-%5.2f' % q for j, q in enumerate(zip(np.nanmean(out[n], 0), se(out[n])))), flush=True)
b = out[A[0].split('=')[0]]
for n, v in list(out.items())[1:]:
    for w, m in [('both', np.ones(len(rec), bool))] + [(k, np.array([q[0] == k for q in rec])) for k in WHO]:
        d = v[m][:, [0, 1, 3, 4]] - b[m][:, [0, 1, 3, 4]]; print('%-12s %-4s minus %s: length %+.3f +- %.3f, without tempo %+.3f +- %.3f; pitch %+.2f +- %.2f, usual %+.2f +- %.2f' % ((n, w, A[0].split('=')[0]) + tuple(x for q in zip(d.mean(0), se(d)) for x in q)))
    far = lambda v: np.abs(np.nanmean(v[:, 5:12], 0) - z.mean(0)); print('%-12s distance to the women, then %s: ' % (n, A[0].split('=')[0]), ' '.join('%s %.2f (%.2f)' % q for q in zip(cols[5:12], far(v), far(b))))
