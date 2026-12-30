"""One axis for the arms of ../constants.md and the dose of ../groups.md (../check.md, test F): the losses of fit.py for sounds of any origin.
  python3 axis.py make <person.pkl> <folder: <arm>/<noise>/<id>.wav> <out folder> <id,...> <how,...>     our `now` with a part of the teacher (parts2.hybrid; dose:0.5 and so on) -> <out>/<how>/<noise>/<id>.wav
  python3 axis.py loss <person.pkl> <folder or folders with +> <out.json> <id,...> <arm,...>             spectrum loss, size, phase, noise of each sound, mean of four noises"""
import sys; J, P0_, W_, OUT_, IDS, ARMS = sys.argv[1:]; H2 = __file__.rsplit('/', 1)[0]; sys.argv = ['fit2.py', 'none', P0_, '-', '-', IDS]; __file__ = H2 + '/fit2.py'
exec(open(__file__).read().split("if __name__ == '__main__'")[0]); from parts2 import hybrid; NO = (99, 1, 2, 3); LS = np.arange(-8, 25) / 1e4
@jax.jit
def four(y, b, l): gl = b['g'] + l; si, ph = harmonics(y, b['Fx'], (gl, b['g']), b['on']); d = irregular(y, gl, b['pm']) - b['ix']; w = b['pm'][:, None] / (b['pm'].sum() + 1); return jnp.stack([specloss_(b['mx'], lms(y, b['fl']), mk, b['ok'], T).mean(), si, ph, jnp.sum((jnp.sqrt(d * d + 1) - 1) * w) / 7])
def lag_(y, b): return float(LS[int(np.argmin([float(lagof(y, b, l)) for l in LS]))])
O = json.load(open(OUT_)) if J == 'loss' and os.path.exists(OUT_) else {}
for i in IDS.split(','):
    b, n, NG, keep, d = prepare(i); x = np.asarray(b['x'], float); m = int(d['dur'] * 16000); get = lambda arm, s: (lambda p: jnp.asarray(np.pad(sf.read(p)[0][:m], (0, len(x) - m)), jnp.float32))(next(f'{w}/{arm}/{s}/{i}.wav' for w in W_.split('+') if os.path.exists(f'{w}/{arm}/{s}/{i}.wav')))
    if J == 'make':
        g = np.asarray(d['gci'], float)
        for s in NO:
            y = get('now', s); k = int(round(16000 * lag_(y, b))) if s == 99 else k; y = np.roll(np.asarray(y, float), -k); y *= np.sqrt((x ** 2).sum() / (y ** 2).sum())
            for h in ARMS.split(','): z = hybrid(y[:m], x[:m], g, h); os.makedirs(f'{OUT_}/{h}/{s}', exist_ok=True); sf.write(f'{OUT_}/{h}/{s}/{i}.wav', z.astype(np.float32), 16000, subtype='FLOAT')
        print(i, 'delay', k, flush=True)
    else:
        for arm in ARMS.split(','):
            v = []
            for s in NO: y = get(arm, s); l = lag_(y, b) if s == 99 else l; v.append(np.asarray(four(y, b, l)).tolist())
            O.setdefault(arm, {})[i] = np.mean(v, 0).round(4).tolist()
        json.dump(O, open(OUT_, 'w')); print(i, flush=True)
if J == 'loss':
    ids = IDS.split(','); w = np.array([O['now'][i] for i in ids]) if 'now' in O else None
    for arm in ARMS.split(','): v = np.array([O[arm][i] for i in ids]); print('%-12s spec %.3f size %.2f phase %.3f noise %.2f' % (arm, *v.mean(0)), '' if w is None else '| part of the error of `now` that is gone: size %.0f %%, phase %.0f %%' % tuple(100 * (1 - v.mean(0)[1:3] / w.mean(0)[1:3])))
