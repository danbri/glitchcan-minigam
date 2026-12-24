"""Lengths: the four speakers together with 302 readers of LibriTTS (libri.py).   python3 choose2.py <hidden values> <epochs> [weight of the readers]     6 folds by text over the four speakers, the readers always in the training
More inputs: speaker (4), reader (1), and the phone when it is a reader (39: the other aligner cuts some phones in another way)."""
from four import *
import time

PH = 'AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW B CH D DH DX F G HH JH K L M N NG P R S SH T TH V W Y Z ZH'.split()
def libri():
    z = np.load(S + '/libri.npz'); n = len(z['y']); c = np.zeros((n, 5 + len(PH)), np.float16); c[:, 4] = 1; c[np.arange(n), 5 + np.array([PH.index(p) for p in z['pid']])] = 1; return np.concatenate([z['X'], c], 1).astype(np.float32), z['y'][:, None]
def four(Q): D = rows([Q[k] for k in SPK], [Q[k].train for k in SPK], list(SPK)); return np.c_[D['X'], np.zeros((len(D['X']), 1 + len(PH)), np.float32)], D
if __name__ == '__main__':
    h, ep = int(sys.argv[1]), int(sys.argv[2]); wl = float(sys.argv[3]) if len(sys.argv) > 3 else 1.
    Q = {k: Spk(k) for k in SPK}; X, D = four(Q); XL, YL = libri(); Y, g, sp = D['Y'], D['g'], D['sp']; q = np.zeros_like(Y); t = time.time(); name = f'lib{h}e{ep}w{wl:g}'
    for k in range(6):
        m = g == k; w = TR.fit(np.r_[X[~m], XL], np.r_[Y[~m], YL], np.r_[np.ones_like(Y[~m]), np.full_like(YL, wl)], seed=10 * k, **{**TR.HP['dur'], 'h': h, 'ep': ep, 'B': 512}); q[m] = np.asarray(TR.fwd(w, X[m])); print(k, '%.0f s' % (time.time() - t), flush=True)
        if k == 0: print('fold 0, RMS:', {s: round(float(.5 * np.sqrt(((Y - q)[m & (sp == s)] ** 2).mean())), 4) for s in SPK}, flush=True)
    pickle.dump(q, open(f'{S}/oof-four+{name}-dur.pkl', 'wb')); print(name, ' | '.join('%s RMS %.4f R2 %s' % (s, .5 * np.sqrt(((Y - q)[sp == s] ** 2).mean()), r2(Y[sp == s], np.ones_like(Y[sp == s]), q[sp == s])) for s in SPK))
