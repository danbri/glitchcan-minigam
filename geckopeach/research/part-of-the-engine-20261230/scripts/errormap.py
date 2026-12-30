"""The error that remains, by kind of sound, band, place in the period and speed (../constants.md, section 5). Each number minus the same number for our own sound with another noise.
  python3 errormap.py <person.pkl> <folder: <arm>/<noise>/<id>.wav of fit2.py render> <arm,arm> <id,id,...> <out.json>"""
import sys; P0_, W_, ARMS, IDS, OUT_ = sys.argv[1:]; sys.argv = ['fit2.py', 'none', P0_, '-', '-', IDS]; __file__ = __file__.rsplit('/', 1)[0] + '/fit2.py'
exec(open(__file__).read().split("if __name__ == '__main__'")[0])
from cdata import V as VOW
KIND = {**{p: 'vowels' for p in VOW}, **{p: 'M N NG' for p in ('M', 'N', 'NG')}, **{p: 'L R W Y' for p in 'LRWY'}, **{p: 'B D G V DH Z ZH JH' for p in ('B', 'D', 'G', 'DX', 'V', 'DH', 'Z', 'ZH', 'JH')}, **{p: 'S SH F TH CH' for p in ('S', 'SH', 'F', 'TH', 'CH')}, **{p: 'P T K HH' for p in ('P', 'T', 'K', 'HH')}, '_': 'silence'}
KINDS = ['vowels', 'L R W Y', 'M N NG', 'B D G V DH Z ZH JH', 'S SH F TH CH', 'P T K HH', 'silence']; EDGES = np.array([0, 300, 600, 1000, 1700, 2700, 3800, 5500, 8000]); PHB_ = np.array([0, 500, 1000, 2000, 3500, 7000])
read = lambda arm, s, i, x: (lambda y: jnp.asarray(np.pad(y, (0, max(0, len(x) - len(y))))[:len(x)], jnp.float32))(sf.read(f'{W_}/{arm}/{s}/{i}.wav')[0]); seen = jax.jit(lambda y, fl: lms(y, fl)); cel = jax.jit(cells); tw = jax.jit(two); centre = [np.array([(np.asarray(W) * np.arange(W.shape[1])).sum(1) / np.asarray(W).sum(1)])[0] * 16000 / n for W, (n, _, _) in zip(S.BANK, S.RES)]
def parts(y, x, b, d):
    """sums and weights of one sound against one target"""
    o = {}; t0 = np.array([q[1][0] for q in d['al']]); kd = np.array([KINDS.index(KIND[q[0]]) for q in d['al']]); LY, LX = seen(y, b['fl']), seen(x, b['fl']); ok = np.asarray(b['ok'])
    for r, (u, v, m, (n, nm, h)) in enumerate(zip(LY, LX, mk, S.RES)):
        e = np.asarray(u - v); w = np.asarray(m) * np.repeat(ok, 160 // h); t = np.arange(len(e)) * h / 16000; j = np.clip(np.searchsorted(t0, t, side='right') - 1, 0, len(kd) - 1); k = kd[j]; near = np.minimum(t - t0[j], np.append(t0[1:], 1e3)[j] - t) < .02; bd = np.clip(np.searchsorted(EDGES, centre[r], side='right') - 1, 0, 7); rho = np.sqrt(e * e + 1) - 1
        for z in range(7):
            for g in range(8): c_ = bd == g; q = w * (k == z); o.setdefault('loss', np.zeros((7, 8)))[z, g] += (rho[:, c_] * q[:, None]).sum() / nm / w.sum() / 4; o.setdefault('abs', np.zeros((7, 8, 2)))[z, g] += [(np.abs(e[:, c_]) * q[:, None]).sum() / max(c_.sum(), 1) if c_.any() else 0, q.sum() if c_.any() else 0]; o.setdefault('sign', np.zeros((7, 8, 2)))[z, g] += [(e[:, c_] * q[:, None]).sum() / max(c_.sum(), 1) if c_.any() else 0, q.sum() if c_.any() else 0]
            for s in (0, 1): q = w * (k == z) * (near == bool(s)); o.setdefault('edge', np.zeros((7, 2, 2)))[z, s] += [(rho.mean(1) * q).sum(), q.sum()]
        if n == 512:  # how fast and how fine: power of the error by its speed (Hz) and by its width over the scale of the ear, in voiced and other time
            q = (w > 0) & (np.arange(len(e)) * h / 16000 < d['dur']); z = e[q]; z = z - z.mean(0) * 0; c2 = np.cos(np.pi * np.outer(np.arange(nm), np.arange(nm) + .5) / nm) * np.sqrt(2 / nm); c2[0] /= 2 ** .5; q2 = np.abs(np.fft.rfft(z @ c2.T, axis=0)) ** 2 / len(z); q2[1:] *= 2; hz = np.fft.rfftfreq(len(z), h / 16000); T_ = [0, .01, 2, 6, 15, 40, 101]; C_ = [0, 1, 3, 8, 20, 64]; o['speed'] = np.array([[q2[(hz >= a) & (hz < b_)][:, u:v].sum() / nm / len(z) for u, v in zip(C_, C_[1:])] for a, b_ in zip(T_, T_[1:])])
    g = b['g']; pm = b['pm']; a, v = np.asarray(cel(y, g, pm)), np.asarray(cel(x, g, pm)); q = np.asarray(pm); o['cell'] = np.stack([np.stack([(np.abs(a - v) * q[None, :, None, None]).sum(1), ((a - v) * q[None, :, None, None]).sum(1)], -1), np.full((2, 5, 5, 2), q.sum())], -1)
    best = max((float(f.sum()), k_) for k_ in range(-8, 25) for f in [np.zeros(1)]) if False else None; Fx = np.asarray(tw(x, g)); on = np.asarray(b['on']) > 0; T_ = np.append(np.diff(np.asarray(g)), .008); f = np.arange(1, NB_ + 1) / T_[:, None]; R = []
    for l in np.arange(-8, 25) / 1e4: Fy = np.asarray(tw(y, g + l)); co = (Fy * np.conj(Fx)).real / (np.abs(Fy) * np.abs(Fx) + 1e-9); strong = np.abs(Fx) > .0168 * np.abs(Fx).max(1, keepdims=True); R.append([[((1 - co) * (on[:, None] & strong & (f >= u) & (f < v_))).sum(), (on[:, None] & strong & (f >= u) & (f < v_)).sum()] for u, v_ in zip(PHB_, PHB_[1:])])
    R = np.array(R); o['phase'] = R[int(np.argmin(R[:, 0, 0] / np.maximum(R[:, 0, 1], 1)))]; return o
NOISES = (99, 1, 2, 3); O = {}
for i in IDS.split(','):
    b, n, NG, keep, d = prepare(i); x = b['x']
    for arm in ARMS.split(','):
        own = read(arm, 7, i, x)
        for who, target in (('teacher', x), ('own', own)):
            for s in NOISES:
                for k, v in parts(read(arm, s, i, x), target, b, d).items(): D_ = O.setdefault(arm, {}).setdefault(who, {}); D_[k] = D_.get(k, 0) + v
    print(i, flush=True)
json.dump(dict(kinds=KINDS, bands=EDGES.tolist(), phase_bands=PHB_.tolist(), cell_bands=CB.tolist(), cell_parts=CP.tolist(), sounds=len(IDS.split(',')) * len(NOISES), arms={a: {w: {k: np.asarray(v).round(5).tolist() for k, v in q.items()} for w, q in z.items()} for a, z in O.items()}), open(OUT_, 'w'))
