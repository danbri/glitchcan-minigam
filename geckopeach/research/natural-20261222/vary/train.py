"""Timing, pitch, effort and pitch dips of the man, and the bank of his real deviations, into the voice file.   python3 train.py <prosody-man.json in> <out.json> [--bank n sentences]
In: the scratch folder (data.py, recorded.py + play.mjs -> rec0, link.py -> rec0/lev.pkl). Kept from <in>: pauses, melody of questions, period irregularity.
All deviations come from networks that did not see the sentence (6 folds). Length: two aligners measure each phone; the deviation is the best estimate of the part that both see."""
import os; os.environ.setdefault('XLA_FLAGS', '--xla_cpu_multi_thread_eigen=false intra_op_parallelism_threads=1'); os.environ.setdefault('OMP_NUM_THREADS', '1')
import sys, json, pickle, subprocess, numpy as np, importlib.util
H = os.path.dirname(os.path.abspath(__file__)); S = '/home/user/wt-diff-dl/vary'; sys.path.insert(0, H + '/../pros')
sp = importlib.util.spec_from_file_location('TR', H + '/../pros/train.py'); TR = importlib.util.module_from_spec(sp); sp.loader.exec_module(TR)
from pdata import rime, anchors
NB = int(sys.argv[sys.argv.index('--bank') + 1]) if '--bank' in sys.argv else 600; q0 = json.load(open(sys.argv[1])); F = json.load(open(S + '/feats.json')); M = pickle.load(open(S + '/man.pkl', 'rb')); LV = pickle.load(open(S + '/rec0/lev.pkl', 'rb')); SIG = json.load(open(S + '/sig.json')); VOW = 'AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split(); I = [i for i in F if M[i]['split'] == 'train']
cat = np.concatenate; G = cat([np.full(len(F[i]['ph']), n) for n, i in enumerate(I)]); GS = cat([np.full(len(F[i]['syl']), n) for n, i in enumerate(I)]); o0 = np.r_[0, np.cumsum([len(F[i]['syl']) for i in I])]; PS = cat([[p['s'] + o for p in F[i]['ph']] for i, o in zip(I, o0)]); RO = cat([[p['role'] for p in F[i]['ph']] for i in I]); P = np.array([p['p'] for i in I for p in F[i]['ph']]); n = len(GS)
r2 = lambda Y, W, q: np.round(1 - ((Y - q) ** 2 * W).sum(0) / ((Y - (Y * W).sum(0) / W.sum(0)) ** 2 * W).sum(0), 3)
def oof(X, Y, W, g, hp, K=6): return TR.oof([X, Y, W, g], hp, K)
def cached(name, f):
    p = f'{S}/oof-{name}.pkl'
    if not os.path.exists(p): pickle.dump(f(), open(p, 'wb'))
    return pickle.load(open(p, 'rb'))
# 1 lengths
X = cat([np.array(F[i]['dur'], np.float32) for i in I]); t, t2 = (cat([M[i][k] for i in I]) for k in ('t', 't2')); ln = lambda t: (np.log(np.maximum(t[:, 1] - t[:, 0], .01) / .08) / .5)[:, None]; Y = ln(t); both = np.isfinite(t2[:, 0]); one = np.ones_like(Y)
qd = cached('dur', lambda: oof(X, Y, one, G, TR.HP['dur'])); qd2 = cached('dur2', lambda: oof(X, ln(np.nan_to_num(t2)), both[:, None] * 1., G, TR.HP['dur'])); e1 = (Y - qd)[:, 0]; e2 = (ln(np.nan_to_num(t2)) - qd2)[:, 0]; C = np.cov(e1[both], e2[both]); c = C[0, 1]; w = np.linalg.solve(C, [c, c]); ed = np.where(both, w[0] * e1 + w[1] * e2, c / C[0, 0] * e1); print('length R2', r2(Y, one, qd), 'second aligner', r2(ln(np.nan_to_num(t2))[both], one[both], qd2[both]), 'covariance of the rests (ln)', (C / 4).round(4).tolist(), 'weights', w.round(2), 'SD of the real part %.3f, of the estimate %.3f' % (c ** .5 / 2, ed.std() / 2)); sl = float(c ** .5 / ed.std())
# 2 pitch
XF = cat([np.array(F[i]['f0'], np.float32) for i in I]); sd = cat([TR.syldur(F[i], M[i]['t']) for i in I]); L = np.log(np.maximum(.03, sd) / .18); nx = np.r_[GS[1:] == GS[:-1], False]; XF[:, TR.PL] = L; XF[1:, TR.PL + 1] = np.where(nx[:-1], L[:-1], 0); XF[:-1, TR.PL + 2] = np.where(nx[:-1], L[1:], 0); YF = cat([M[i]['y'] for i in I]) / 3; WF = cat([M[i]['ok'] for i in I]) + 1e-3
qf = cached('f0', lambda: oof(XF, YF, WF, GS, TR.HP['f0'])); ef = YF - qf; print('pitch R2', r2(YF, WF, qf), 'SD of the rest (semitones)', (3 * ef.std(0)).round(2))
# 3 effort: the man minus the voice of the network at the same times and pitch
D = []; WD = []
for i in I:
    d = M[i]['lev'] - LV[i]['lev']; z = [d[s['v']] if s['v'] >= 0 else np.nan for s in F[i]['syl']]; z = np.array(z); g = np.isfinite(z); z = np.clip(np.where(g, z - np.mean(z[g]), 0), -12, 12); D.append(z); WD.append(g * 1.)
D, WD = cat(D)[:, None] / 3, cat(WD)[:, None]; json.dump({i: dict(sdur=TR.syldur(F[i], M[i]['t']).tolist(), y=(M[i]['y'] / 3).tolist(), t=M[i]['t'].tolist()) for i in I}, open(S + '/ef-in.json', 'w')); subprocess.run(['node', H + '/efeats.mjs', S + '/front.json', S + '/breaks.json', S + '/ef-in.json', S + '/ef.json'], check=True); E = json.load(open(S + '/ef.json')); XE = cat([np.array(E[i]['x'], np.float32) for i in I]); HE = dict(h=16, ep=60, wd=.1, p=.3)
qe = cached('effort', lambda: oof(XE, D, WD + 1e-6, GS, HE)); ee = (D - qe)[:, 0] * (WD[:, 0] > 0); print('effort: SD of man minus voice %.2f dB, R2 %s, rest %.2f dB' % (3 * np.sqrt((D ** 2 * WD).sum() / WD.sum()), r2(D, WD, qe), 3 * np.sqrt((ee ** 2).sum() / WD.sum())))
# 4 dips: real pitch minus the lines through the four values, in the consonants
U = (.1, .3, .5, .7, .9); Z = np.full((len(P), 5), np.nan); a = 0
for i in I:
    f, m = F[i], M[i]; T = cat([anchors(*rime(s, f['ph'], m['t'])) for s in f['syl']]); tt, g = m['f0']; e = g - np.interp(tt, T, m['y'].ravel())
    for k, (x, y) in enumerate(m['t']): Z[a + k] = [e[np.abs(tt - x - (y - x) * u).argmin()] for u in U]
    a += len(m['t'])
CO = 'B D G P T K CH JH DH V Z ZH TH F S SH HH M N NG L R W Y'.split(); CX = cat([E[i]['dip'] for i in I]); rng = np.random.default_rng(1); real = {}; ND = 40; Z = np.clip(Z, -5, 5); V1 = np.full(len(P), np.nan)
for p in CO:
    k = np.where((P == p) & np.isfinite(Z).any(1))[0]; q = np.array([np.interp(np.arange(5), np.where(np.isfinite(z))[0], z[np.isfinite(z)]) for z in Z[k]]); V1[k] = q.mean(1) - q.mean(); j = np.sort(rng.permutation(len(k))[:ND]); real[p] = dict(c=CX[k[j]].tolist(), d=TR.b64(np.round(q[j] / 5 * 127))); print('  %-2s n %4d usual dip %s  SD of its mean %.2f' % (p, len(k), np.median(q, 0).round(2), q.mean(1).std()))
j = np.where(np.isfinite(V1))[0]; same = np.diff(PS[j]) <= 1; x = np.c_[V1[j][:-1], V1[j][1:]][same]; print('dips: correlation of the deviation of a consonant with the next consonant %.2f (n %d)' % (np.corrcoef(x.T)[0, 1], len(x)), ' with the deviations of its syllable: length %.2f pitch %.2f %.2f level %.2f' % tuple(np.corrcoef(V1[j], v[j])[0, 1] for v in (ed, ef[PS, 0], ef[PS, 3], ee[PS])))
# the bank
mean = lambda e, m: np.where((c := np.bincount(PS[m], minlength=n)) > 0, np.bincount(PS[m], e[m], n) / np.maximum(1, c), 0.)
B = np.c_[mean(ed, RO == 0), mean(ed, RO == 1), mean(ed, RO == 2), ef, ee]; B = np.clip(B, [-2.] * 3 + [-2.2] * 4 + [-2.8], [2.] * 3 + [2.2] * 4 + [2.8]); print('SD of the bank', B.std(0).round(3)); names = 'onset vowel coda f1 f2 f3 f4 level'.split(); print('correlation of the deviations of one syllable\n', '      ' + ' '.join('%5s' % x for x in names)); [print('%5s ' % x + ' '.join('%5.2f' % v for v in r)) for x, r in zip(names, np.corrcoef(B.T))]
if '--report' in sys.argv: sys.exit()
keep = np.sort(rng.permutation(len(I))[:NB]); m = np.isin(GS, keep); sc = np.abs(B[m]).max(0) / 127
fit = lambda X, Y, W, hp, k, ns=2: TR.pack([TR.fit(X, Y, W, seed=k + s, **hp) for s in range(ns)]); nets = dict(dur=fit(X, Y, one, TR.HP['dur'], 100), f0=fit(XF, YF, WF, TR.HP['f0'], 100)); en = fit(XE, D, WD + 1e-6, HE, 300, 2)
q = dict(q0); q.update(nets, bank=dict(len=[len(F[I[k]]['syl']) for k in keep], s=[float('%.5g' % v) for v in sc], r=TR.b64(np.round(B[m] / sc)), g=TR.b64(TR.packsig(np.array(cat([SIG[I[k]] for k in keep]))))), effort=dict(about='dB that the man gives more than the network voice, for each vowel; / 3', net=en, spread=3, db=6.3, rd=-1, noise=.55, cons=.45), dips=dict(smooth=.006, s=round(5 / 127, 6), real=real), choice={**q0['choice'], 'spread': [round(sl, 3), .6, 1]})
json.dump(q, open(sys.argv[2], 'w'), separators=(',', ':')); print(os.path.getsize(sys.argv[2]), 'bytes', m.sum(), 'syllables'); T = dict(dur=X, f0=XF, effort=XE); T0 = json.load(open(H + '/../pros/data/prosody-man-test.json')); json.dump({**{k: v for k, v in T0.items() if k in ('pause', 'plen')}, **{k: dict(x=x[:12].tolist(), y=TR.run(q[k]['net'] if k == 'effort' else q[k], x[:12]).tolist()) for k, x in T.items()}}, open(sys.argv[2].replace('.json', '-test.json'), 'w'))
