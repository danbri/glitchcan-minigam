"""Where does the value of fault7 come from?  python3 fault.py <folder of our V at the recorded times> [out.json] [--up: parts of the recording into ours]
a. fault7 = mean over the frames (w1 . h) + spread over the frames (w2 . SD of h). Difference to the recording by phone class (exact for the mean, first order for the spread).
b. Exchange of one part in the WORLD vocoder: spectrum, noise share, by band, by speed of change, by phone class; every sound is scored with the four parts."""
import sys, os, json, pickle, glob
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../ctrl')
import numpy as np, jax, jax.numpy as jnp, soundfile as sf, pyworld as pw
from scipy.ndimage import gaussian_filter1d as gf
G = '/home/user/wt-gate/geckopeach/research'; sys.path.insert(0, G + '/controller-20261223/gate'); import score as SC
M_ = SC.models(); import wavlm
D = pickle.load(open('/home/user/wt-diff-dl/r3net/data-r.pkl', 'rb')); C = dict(vowel='AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW', stop='B D G DX P T K', nasal='M N NG', glide='L R W Y', fric='V DH Z ZH JH F TH S SH CH HH', sil='_'); cl = {p: k for k, v in C.items() for p in v.split()}
P, R = M_['E'].models('nobdl'); hid = jax.jit(lambda y: wavlm.apply(P, y, 9)[7]); s = M_['s'][0]; lo, hi = s[2]
def feat(x, fs): y = M_['E'].norm(x, fs, 1); y, m = M_['E'].pad(y); return np.asarray(hid(y)), np.asarray(m)
def sc(x):
    y = M_['E'].norm(x, 16000, 1); a = M_['f'](*M_['E'].pad(y))[0]; u = 5 - float(M_['ut'].score(y)); return (np.r_[np.asarray(a), u] - s[:, 0]) / (s[:, 1] - s[:, 0])
w1, w2 = np.split(np.asarray(R['w']), 2); out = {}; A = {k: [] for k in C}; AS = {k: [] for k in C}; tot = []
F = sorted(glob.glob(sys.argv[1] + '/*.wav')); ST = {}
def world(x): f0, t = pw.harvest(x, 16000, 60, 300, 5.); f0 = pw.stonemask(x, f0, t, 16000); return f0, pw.cheaptrick(x, f0, t, 16000, fft_size=1024), pw.d4c(x, f0, t, 16000, fft_size=1024)
for f in F:
    i = os.path.basename(f)[:-4]; d = D[i]; y, _ = sf.read(f); x = d['x'].astype(float); n = min(len(x), len(y)); x, y = x[:n], y[:n]; T0 = np.array([a[1][0] for a in d['al']]); c = [cl['AH' if a[0] == 'AX' else a[0]] for a in d['al']]
    h, m = feat(y, 16000); g, k = feat(x, 16000); q = min(len(h), len(g)); lab = np.array([c[max(0, np.searchsorted(T0, (j + .6) * .02, side='right') - 1)] for j in range(q)])
    # the clips are cut at their quiet ends by norm(): shift is under 1 frame here for most; classes are therefore approximate at the edges
    def parts(h, m): w = m / m.sum(); mu = (h * w[:, None]).sum(0); sd = np.sqrt((((h - mu) ** 2) * w[:, None]).sum(0) + 1e-8); return w, mu, sd
    wa, ma, sa = parts(h, m); wb, mb, sb = parts(g, k); tot.append([(ma - mb) @ w1 / (hi - lo), (sa - sb) @ w2 / (hi - lo)]); fa = (h - mb) @ w1 * wa / (hi - lo); fb = (g - mb) @ w1 * wb / (hi - lo); ga = (((h - ma) ** 2) / (sa + sb)) @ w2 * wa / (hi - lo); gb = (((g - mb) ** 2) / (sa + sb)) @ w2 * wb / (hi - lo)
    for z in C: A[z].append(fa[:q][lab == z].sum() - fb[:q][lab == z].sum()); AS[z].append(ga[:q][lab == z].sum() - gb[:q][lab == z].sum())
    f0, ex, ax = world(x); fy, ey, ay = world(y); K = min(len(f0), len(fy)); f0, ex, ax, ey, ay = f0[:K], ex[:K], ax[:K], ey[:K], ay[:K]; lx, ly = np.log(ex + 1e-9), np.log(ey + 1e-9); ly = ly + (np.log((ex.sum(1)).mean()) - np.log(ey.sum(1).mean())); syn = lambda l, a: pw.synthesize(f0, np.exp(l).copy(order='C'), a.copy(order='C'), 16000, 5.)
    hz = np.arange(513) * 16000 / 1024; b1 = 1 / (1 + np.exp(-(hz - 1500) / 100)); b2 = 1 / (1 + np.exp(-(hz - 4000) / 200)); sl = lambda l: gf(l, 8, axis=0); cep = lambda l, n: gf(l, n, axis=1)
    c5 = np.array([c[max(0, np.searchsorted(T0, j * .005, side='right') - 1)] for j in range(K)]); mix = lambda z: gf(np.isin(c5, z).astype(float), 1.5)[:, None]
    p_ = lambda l: .5 * np.log(np.maximum(np.exp(l)[:, 4:].sum(1), 1e-9))[:, None] * 2; dl = p_(lx) - p_(ly)
    V = {'recording': x, 'ours': y, 'W recording': syn(lx, ax), 'W ours': syn(ly, ay)}
    if '--up' in sys.argv:
        V |= {'W ours, level of rec': syn(ly + dl, ay), 'W ours, slow level of rec': syn(ly + gf(dl, 8, axis=0), ay), 'W ours, fast level of rec': syn(ly + dl - gf(dl, 8, axis=0), ay), 'W rec, level ours': syn(lx - dl, ax), 'W ours, <1.5k rec': syn(lx * (1 - b1) + ly * b1, ay), 'W ours, 1.5-4k rec': syn(ly + (lx - ly) * b1 * (1 - b2), ay), 'W ours, >4k rec': syn(lx * b2 + ly * (1 - b2), ay), 'W ours, slow part rec': syn(ly - sl(ly) + sl(lx), ay), 'W ours, fast part rec': syn(sl(ly) + lx - sl(lx), ay), 'W ours, fine spectrum rec': syn(cep(ly, 10) + lx - cep(lx, 10), ay), 'W ours, mean spectrum rec': syn(ly - ly.mean(0) + lx.mean(0), ay), 'W ours, fast part x 0.7': syn(sl(ly) + .7 * (ly - sl(ly)), ay), 'W ours, fast part x 1.3': syn(sl(ly) + 1.3 * (ly - sl(ly)), ay), 'W ours, smoothed 10 ms': syn(gf(ly, 2, axis=0), ay)}
        for z in ('vowel', 'fric', 'stop', 'nasal', 'glide', 'sil'): o = mix([z]); V['W ours, ' + z + ' rec'] = syn(ly * (1 - o) + lx * o, ay * (1 - o) + ax * o)
    else:
        V |= {'W ours, noise share of rec': syn(ly, ax), 'W rec, noise share of ours': syn(lx, ay), 'W rec, spectrum <1.5k ours': syn(ly * (1 - b1) + lx * b1, ax), 'W rec, 1.5-4k ours': syn(lx + (ly - lx) * b1 * (1 - b2), ax), 'W rec, >4k ours': syn(ly * b2 + lx * (1 - b2), ax), 'W rec, slow part (>80 ms) ours': syn(lx - sl(lx) + sl(ly), ax), 'W rec, fast part ours': syn(sl(lx) + ly - sl(ly), ax), 'W rec, fine spectrum (<300 Hz) ours': syn(cep(lx, 10) + ly - cep(ly, 10), ax), 'W rec, mean spectrum ours': syn(lx - lx.mean(0) + ly.mean(0), ax), 'W rec, level ours': syn(lx + (ly.mean(1) - lx.mean(1))[:, None], ax)}
        for z in ('vowel', 'fric', 'stop', 'nasal', 'glide', 'sil'): o = mix([z]); V['W rec, ' + z + ' ours'] = syn(lx * (1 - o) + ly * o, ax * (1 - o) + ay * o)
    for k_, v in V.items(): ST.setdefault(k_, []).append(sc(v))
    print(i, 'ours %.2f rec %.2f' % (ST['ours'][-1][2], ST['recording'][-1][2]), flush=True)
t = np.array(tot) * 100; se = lambda v: np.std(v, 0, ddof=1) / len(v) ** .5; print('\nfault7 x 100, ours minus recording: from the mean %+.0f +- %.0f, from the spread %+.0f +- %.0f' % (t[:, 0].mean(), se(t[:, 0]), t[:, 1].mean(), se(t[:, 1])))
for z in C: a, b = np.array(A[z]) * 100, np.array(AS[z]) * 100; print('  %-8s mean %+6.1f +- %4.1f   spread %+6.1f +- %4.1f' % (z, a.mean(), se(a), b.mean(), se(b)))
base = 'W ours' if '--up' in sys.argv else 'W recording'; print('\n%-42s %s' % ('x 100, minus "%s"' % base, '   '.join('%-12s' % q for q in ('near6', 'near9', 'fault7', 'utmos', 'EAR')))); b0 = np.array(ST[base])
for k_, v in ST.items(): e = (np.array(v) - b0) * 100; e = np.c_[e, e.mean(1)]; print('%-42s %s' % (k_, '   '.join('%+5.0f +- %2.0f ' % q for q in zip(e.mean(0), se(e)))))
if len(sys.argv) > 2 and sys.argv[2][0] != '-': json.dump({k: np.array(v).round(4).tolist() for k, v in ST.items()}, open(sys.argv[2], 'w'))
