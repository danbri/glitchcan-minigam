"""README.md section 1b: harmonics 1 to 8 of voiced sound, ours against the man at the same pulses (V, recorded times), Rd of the network, change from one period to the next.
  python3 harm.py <man folder> <name>=<folder>:<net.pkl> ...      dB and degrees, mean +- SE over the sentences"""
import sys, os, glob, pickle, numpy as np, soundfile as sf
H_ = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H_ + '/../r3net', H_ + '/../ctrl']; from scipy.signal import resample_poly
D = pickle.load(open('/home/user/wt-diff-dl/signal/data-rel2.pkl', 'rb')); VO = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW L R W Y M N NG'.split()); NH = 8
def an(x, d):
    """complex harmonics of each good period, (n, 8) and the number of the period; two periods round the pulse with a Hann window"""
    g, v = d['gci'], d['vo']; T0 = np.array([a[1][0] for a in d['al']]); P = [a[0] for a in d['al']]; X = resample_poly(x, 4, 1); o, w = [], np.hanning(257)[:-1]; e = []
    for k in range(2, len(g) - 4):
        if v[k - 2:k + 4].min() <= 0 or P[max(0, np.searchsorted(T0, g[k], side='right') - 1)] not in VO or np.abs(np.diff(np.log(np.diff(g[k - 2:k + 4])))).max() > .06 or g[k + 3] * 64000 + 2 > len(X): continue
        t = np.interp(np.linspace(-1, 1, 257)[:-1], [-1, 0, 1], [g[k - 1], g[k], g[k + 1]]); s = np.interp(t * 64000, np.arange(len(X)), X); F = np.fft.fft(np.roll(s * w, -128)) / 128; o.append(np.r_[k, F[2:2 * NH + 2:2]]); q = s * w; e.append((np.abs(np.fft.rfft(q))[4:].__pow__(2)).sum())
    return np.array(o), np.array(e)
db = lambda a: 20 * np.log10(np.abs(a) + 1e-9); ms = lambda v: (v.mean(0), v.std(0, ddof=1) / len(v) ** .5); row = lambda n, v, f='%+6.1f(%.1f)': print('%-34s' % n, ' '.join(f % q for q in zip(*ms(np.array(v)))), flush=True)
man = {}
for f in sorted(glob.glob(sys.argv[1] + '/*.wav')): i = os.path.basename(f)[:-4]; man[i] = an(sf.read(f)[0].astype(float), D[i])
def low(o):   # relative phase of harmonic k: free of a delay
    p = np.angle(o[:, 1:]); return np.exp(1j * (p - np.arange(1, NH + 1) * p[:, :1]))
def step(o): c = np.diff(o[:, 0].real) == 1; return np.abs(np.diff(db(o[:, 1:]), axis=0))[c].mean(0), np.abs(np.angle(low(o)[1:] / low(o)[:-1]))[c].mean(0) * 57.3
print('%-34s' % '', ' '.join('%9s' % f'H{k}' for k in range(1, NH + 1))); row('man: step of level, dB', [step(o)[0] for o, _ in man.values()], '%6.2f(%.2f)'); row('man: step of relative phase, deg', [step(o)[1] for o, _ in man.values()])
row('man: H1-Hk dB', [(db(o[:, 1:2]) - db(o[:, 1:])).mean(0) for o, _ in man.values()])
for a in sys.argv[2:]:
    n, r = a.split('='); p, net = r.split(':'); L, C, R, S1, S2, E1 = [], [], [], [], [], []
    for i, (o, _) in man.items():
        x = np.pad(sf.read(f'{p}/{i}.wav')[0].astype(float), (0, 800))[:len(D[i]['x'])]; y, _ = an(x, D[i]); d = db(y[:, 1:]) - db(o[:, 1:]); ref = np.median(d[:, 3:]); L.append(d.mean(0) - ref); E1.append(np.abs(d - d.mean(0)).mean(0)); z = low(y) / low(o); c = z.mean(0); C.append(np.angle(c) * 57.3); R.append(np.abs(np.angle(z)).mean(0) * 57.3); s = step(y); S1.append(s[0]); S2.append(s[1])
    print(n); row('  level, ours - man (H4-H8 = 0)', L); row('  its error without the mean', E1); row('  relative phase, ours - man, deg', C); row('  size of the phase error, deg', R); row('  step of level, dB', S1, '%6.2f(%.2f)'); row('  step of relative phase, deg', S2)
    q = pickle.load(open(net, 'rb'))
    from net3 import netz; import jax, jax.numpy as jnp
    w = jax.tree.map(jnp.asarray, q['SH']['net']); rd = []
    for i in man:
        d = D[i]; nf = w['a'].shape[0] - 80; r = np.asarray(netz(w, d['idx'][None], d['flt'][None, :, :nf - 22 * (nf > 40)], d['pr'][None])[0]); g = d['gci'][d['vo'] > 0]; k = np.clip((g * 100).astype(int), 0, len(r) - 1); rd.append(.3 + 2.4 / (1 + np.exp(-r[k, 20])))
    v = np.concatenate(rd); print('  Rd at the pulses: mean %.2f, SD %.2f, 5 25 50 75 95 %%:' % (v.mean(), v.std()), np.percentile(v, [5, 25, 50, 75, 95]).round(2), 'share within 0.05 of a limit %.2f' % ((v < .35) | (v > 2.65)).mean())
