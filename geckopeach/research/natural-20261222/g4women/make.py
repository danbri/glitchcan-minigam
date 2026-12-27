"""The timing file of the women, in the form of data/prosody-man.json (src/prosody.js reads it).   python3 make.py <man's file> <out.json> [--dur two|four] [--f0 two|four] [--who slt,clb] [--name women]
Pauses, lengths, pitch, bank of real pitch deviations and pitch curves of the consonants from the training sentences of --who; the melody of questions stays that of the man's file (LibriTTS), its spread x (SD of the women / SD of the man).
A network that knows the speaker gets the middle of --who here (its inputs are folded into the biases). The pitch is moved to the median of the man's file: the voice moves it to its own (tools/export-net.py: pitch)."""
import argparse
from four import *
a = argparse.ArgumentParser(); a.add_argument('man'); a.add_argument('out'); a.add_argument('--dur', default='four'); a.add_argument('--f0', default='two'); a.add_argument('--who', default='slt,clb'); a.add_argument('--bank', type=int, default=600); a.add_argument('--irr'); a.add_argument('--gain', type=float); a.add_argument('--even', type=float, default=0, help='factor of rule F2 (even.py)'); a.add_argument('--only', action='store_true', help='only the lengths change in the file <man>'); a.add_argument('--hd', type=int, default=96); a.add_argument('--hf', type=int, default=72); a.add_argument('--pre', help='lengths from choose3.py: h,pre,ep,lr,p,wd'); a = a.parse_args()
WHO = a.who.split(','); SETS = dict(two=['slt', 'clb'], four=list(SPK), own=WHO); need = {'bdl'} | (set(SPK) if a.pre else set()) | set(WHO) | set(SETS[a.dur]) | set(SETS[a.f0]); Q = {k: Spk(k) for k in SPK if k in need}; q0 = json.load(open(a.man)); rng = np.random.default_rng(1)
def fold_in(w, n):
    """the last n inputs (speakers) -> biases, in the middle of WHO"""
    if not n[0]: return w
    c = np.array([1. / len(WHO) if k in WHO else 0. for k in n[1]], np.float32); m = len(c); w = dict(w); w['ab'] = w['ab'] + c @ w['a'][-m:]; w['ob'] = w['ob'] + c @ w['l'][-m:]; w['a'] = w['a'][:-m]; w['l'] = w['l'][:-m]; return w
nets = {}; T = {}
for what, form in (('dur', a.dur), ('f0', a.f0))[:1 if a.only else 2]:
    if what == 'dur' and a.pre:
        import choose3 as C3
        h, pe, ep, lr, p_, wd = (float(v) for v in a.pre.split(',')); X, D = C3.four(Q); n = X.shape[1] - 246; c = np.zeros(n, np.float32); c[[SPK.index(k) for k in WHO]] = 1 / len(WHO); nets['dur'] = []
        for s in range(2):
            w = C3.fit2(C3.pre(int(h), int(pe), s), X, D['Y'], np.ones_like(D['Y']), int(ep), lr, p_, wd, 100 + s); w['ab'] = w['ab'] + c @ w['a'][-n:]; w['ob'] = w['ob'] + c @ w['l'][-n:]; w['a'], w['l'] = w['a'][:-n], w['l'][:-n]; nets['dur'].append(w)
        T['dur'] = X[:12, :-n]; print('lengths', a.pre, flush=True); continue
    ks = SETS[form]; code = ks if len(ks) > 1 else None; D = rows([Q[k] for k in ks], [Q[k].train for k in ks], code); X, Y, W = (D['X'], D['Y'], np.ones_like(D['Y'])) if what == 'dur' else (D['Xf'], D['Yf'], D['Wf']); hp = dict(TR.HP[what]); hp['h'] = a.hd if what == 'dur' else a.hf
    nets[what] = [fold_in(TR.fit(X, Y, W, seed=100 + s, **hp), (len(code or ()), code)) for s in range(2)]; T[what] = X[:12, :X.shape[1] - len(code or ())]; print(what, form, X.shape, flush=True)
PH = 'AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW B CH D DH DX F G HH JH K L M N NG P R S SH T TH V W Y Z ZH'.split()
def even():
    """rule F2: usual length of each phone (ln over 0.08 s, / 0.5), the mean of --who"""
    d = [rows([Q[k]], [Q[k].train]) for k in WHO]; return dict(by=a.even, mean=[round(float(np.mean([x['Y'][x['pid'] == p].mean() if (x['pid'] == p).any() else 0. for x in d])), 4) for p in PH])
if a.only:
    q = dict(q0); q['dur'] = TR.pack(nets['dur']); q |= dict(even=even()) if a.even else {}; json.dump(q, open(a.out, 'w'), separators=(',', ':')); print(a.out, os.path.getsize(a.out), 'bytes, only the lengths'); json.dump({**json.load(open(H + '/../pros/data/prosody-man-test.json')), 'dur': dict(x=T['dur'].tolist(), y=TR.run(q['dur'], T['dur']).tolist())}, open(a.out.replace('.json', '-test.json'), 'w')); sys.exit()
# the pitch: units of 3 semitones, median of the man's file
MED = 12 * np.log2(125.3 / 100) / 3
for w in nets['f0']: w['ob'] = w['ob'] + np.float32(MED)
# pauses
F = [(Q[k].F[i], Q[k].M[i]) for k in WHO for i in Q[k].train]; X = cat([np.array(f['pause'], np.float32) for f, _ in F]); p = cat([m['pause'][:-1] for _, m in F]); g = cat([np.full(len(f['pause']), fold(i)) for (f, _), i in zip(F, [i for k in WHO for i in Q[k].train])]); y = (p > 0)[:, None] * 1.; one = np.ones_like(y); o = oof(X, y, one, g, TR.HP['pause']); print('pause', TR.report('pause', [X, y, one, g], o)); j = p > 0; Yl = np.log(p[j] / .1)[:, None]; ol = oof(X[j], Yl, one[j], g[j], TR.HP['plen']); print('pause length R2', r2(Yl, one[j], ol), 'median %.0f ms' % (1000 * np.median(p[j])), 'n', j.sum())
nets['pause'] = [TR.fit(X, y, one, seed=100 + s, **TR.HP['pause']) for s in range(3)]; nets['plen'] = [TR.fit(X[j], Yl, one[j], seed=100 + s, **TR.HP['plen']) for s in range(3)]; T |= dict(pause=X[:12], plen=X[:12])
# as many pauses as the women make: the limit of the pause network, from the predictions out of the folds
v = np.sort(o[:, 0])[::-1]; lim = float(v[int(j.sum())]); print('limit for a pause %.2f gives %d of %d' % (lim, (o[:, 0] > lim).sum(), j.sum()), 'right', int(((o[:, 0] > lim) & j).sum()))
# the bank: rest of the pitch (from the folds), the signature
D = rows([Q[k] for k in WHO], [Q[k].train for k in WHO], WHO if len(WHO) > 1 else None); ef = D['Yf'] - cached('two+-f0' if len(WHO) == 2 else WHO[0] + '-f0', lambda: None); B = np.clip(ef, -2.2, 2.2); L = [len(f['syl']) for f, _ in F]; at = np.r_[0, np.cumsum(L)]; keep = np.sort(rng.permutation(len(F))[:a.bank]); m = cat([np.arange(at[k], at[k + 1]) for k in keep]); sc = np.abs(B[m]).max(0) / 127; ids = [(k, i) for k in WHO for i in Q[k].train]; G = np.array(cat([Q[ids[k][0]].sig[ids[k][1]] for k in keep])); print('bank', len(m), 'syllables, SD (semitones)', (3 * B[m].std(0)).round(2))
# pitch curves in the consonants: real pitch minus the lines through the four values
json.dump({}, open(S + '/ef-in.json', 'w')); import subprocess; E = {}
for k in WHO:
    s = Q[k]; json.dump({i: dict(sdur=TR.syldur(s.F[i], s.M[i]['t']).tolist(), y=(s.M[i]['y'] / 3).tolist(), t=s.M[i]['t'].tolist()) for i in s.train}, open(S + '/ef-in.json', 'w')); subprocess.run(['node', H + '/../vary/efeats.mjs', f'{S}/{k}/front.json', f'{S}/{k}/breaks.json', S + '/ef-in.json', S + '/ef.json'], check=True); E |= {i: v['dip'] for i, v in json.load(open(S + '/ef.json')).items()}
U = (.1, .3, .5, .7, .9); Z = []; P = []; C = []
for k, i in ids:
    f, r = Q[k].F[i], Q[k].M[i]; t = cat([anchors(*rime(s, f['ph'], r['t'])) for s in f['syl']]); tt, g = r['f0']; e = g - np.interp(tt, t, r['y'].ravel()); Z += [[e[np.abs(tt - x - (y - x) * u).argmin()] for u in U] for x, y in r['t']]; P += [p['p'] for p in f['ph']]; C += E[i]
Z = np.clip(np.array(Z), -5, 5); P = np.array(P); C = np.array(C); real = {}
for p in 'B D G P T K CH JH DH V Z ZH TH F S SH HH M N NG L R W Y'.split():
    k = np.where((P == p) & np.isfinite(Z).any(1))[0]; q = np.array([np.interp(np.arange(5), np.where(np.isfinite(z))[0], z[np.isfinite(z)]) for z in Z[k]]); j = np.sort(rng.permutation(len(k))[:40]); real[p] = dict(c=C[k[j]].tolist(), d=TR.b64(np.round(q[j] / 5 * 127))); print('  %-2s n %4d usual curve %s  SD of its mean %.2f' % (p, len(k), np.median(q, 0).round(2), q.mean(1).std()))
sd = lambda ks: float(np.sqrt(np.mean(cat([((y := Q[k].M[i]['y']) - y.mean()).ravel()[Q[k].M[i]['ok'].ravel() > 0] ** 2 for k in ks for i in Q[k].train])))); SDW = sd(WHO); SDM = sd(['bdl']); print('SD of the pitch in a sentence %.2f semitones (man: %.2f)' % (SDW, SDM))
pk = lambda ws: TR.pack(ws); q = dict(q0); q.pop('level', None); q['melody'] = {**q0['melody'], 'gain': round(q0['melody']['gain'] * SDW / SDM, 3)}
q.update({k: pk(v) for k, v in nets.items()}, about='Timing and pitch of two women together (CMU ARCTIC slt and clb, free licence, Carnegie Mellon University). Made by research/natural-20261222/g4women/make.py; read by src/prosody.js. The part `melody` (questions and commas): see there.', plenSd=round(float((Yl - ol).std()), 4), bank=dict(len=[L[k] for k in keep], s=[float('%.5g' % x) for x in sc], r=TR.b64(np.round(B[m] / sc)), g=TR.b64(TR.packsig(G))), dips=dict(smooth=.006, s=round(5 / 127, 6), real=real), choice={**q0['choice'], 'pause': round(lim, 3), **({'gain': a.gain} if a.gain else {})})
if a.even: q['even'] = even()
if a.irr: q['irr'] = json.load(open(a.irr))
json.dump(q, open(a.out, 'w'), separators=(',', ':')); print(a.out, os.path.getsize(a.out), 'bytes'); json.dump({k: dict(x=np.asarray(x).tolist(), y=TR.run(q[k], x).tolist()) for k, x in T.items()}, open(a.out.replace('.json', '-test.json'), 'w'))
