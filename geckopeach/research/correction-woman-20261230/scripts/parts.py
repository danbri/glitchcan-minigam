"""Takes parts of a learned correction away, without learning.   python3 parts.py <root of make.mjs> <true|text> <net.pkl> <out folder> <noises> <ids> <variant>[@amount] ...   -> <out>/<variant>@<amount>/<noise>/<id>.wav
variants: whole; still (mean of each band over the learning sentences taken away); fast (sizes of the pulses less their mean over 60 ms on each side; phases and noise whole); fastall (the noise too); phase (only the phases); phasenoise (phases and noise); size (sizes and noise, no phases); fastN-M: fast over N ms, noise over M ms
STRETCH=0.971: the places of the correction for a body that is so much shorter (34 in place of 35 sections). BITS=8: the 8-bit numbers of the page"""
import os, re, sys; L = os.path.dirname(os.path.abspath(__file__)) + '/../../learned-correction-20261230/scripts'; sys.path.insert(0, L); A_ = sys.argv[1:]; sys.argv = ['apply.py', *A_[:5]]
import model; model.LATE, model.NP = 86, 320; old = model.features; model.features = lambda P, K, names, g, slack, level: old(P, K, names, g, slack, level + 4)
from model import *; import apply as AP, soundfile as sf; ST = float(os.environ.get('STRETCH', 1)); line = lambda n: np.linspace(mel(60.), mel(7600.), n); hz = lambda m: 700 * (10 ** (m / 2595) - 1); move = lambda n: np.stack([np.interp(mel(ST * hz(line(n))), line(n), np.eye(n)[j]) for j in range(n)]); root, kind, net, out, noises, ids = A_[:6]; N = AP.Net(net); P = N.P
if os.environ.get('BITS'):
    def q8(w): w = np.asarray(w, float); s = np.abs(w).max(0) / 127 + 1e-12; return np.round(w / s) * s
    def both(p): v = q8(np.r_[np.asarray(p['w']), np.asarray(p['b'])[None]]); return dict(w=jnp.asarray(v[:-1], jnp.float32), b=jnp.asarray(v[-1], jnp.float32))
    P = {k: both(v) if isinstance(v, dict) else jnp.asarray(q8(v), jnp.float32) if k == 's' else [dict(c=jnp.asarray(q8(b['c']), jnp.float32), a=both(b['a']), b=both(b['b'])) for b in v] for k, v in P.items()}
@jax.jit
def numbers(b): h = trunk(P, b['F']); e = jnp.concatenate([at(h, b['g'] / HOP + CTX), b['Q']], -1); return run(P['p2'], act(run(P['p1'], e))), run(P['n2'], act(run(P['n1'], e)))
hear = jax.jit(lambda A, H, b, n: sum(pulsed(A, H.reshape(*H.shape[:2], 4, NB), b['g'], b['T'], b['m'], b['v'], n)))
def near(x, t, w):
    """mean of the rows of x over w s on each side, weights of a hill"""
    W = np.maximum(0, 1 - np.abs(t[:, None] - t[None]) / w); return (W / W.sum(1, keepdims=True)) @ x
def change(A, H, t, v, M):
    A, H = A.copy(), H.copy(); q = re.fullmatch(r'fast(\d+)-(\d+)', v)
    if v == 'still': A[:, :BANDS] -= M[0]; H -= M[1]
    elif v in ('fast', 'fastall') or q:
        a, n = (int(q[1]) / 1e3, int(q[2]) / 1e3) if q else (.06, .06 if v == 'fastall' else 0); A[:, :BANDS] -= near(A[:, :BANDS], t, a) if a else 0
        if n: H -= near(H, t, n)
    elif v == 'phase': A[:, :BANDS] = 0; H[:] = 0
    elif v == 'phasenoise': A[:, :BANDS] = 0
    elif v == 'size': A[:, BANDS:] = 0
    else: assert v == 'whole', v
    if ST != 1: A[:, :BANDS] = A[:, :BANDS] @ move(BANDS); A[:, BANDS:] = A[:, BANDS:] @ move(PH); H = (H.reshape(-1, NB) @ move(NB)).reshape(H.shape)
    return A, H
M = None
if any(v.startswith('still') for v in A_[6:]):
    a, h = [], []
    for f in sorted(glob.glob(root + '/true/[!v]*.json'))[:150]: d = load(root, f.split('/')[-1][:-5], 'true'); x, y = numbers(AP.stack(P, N.Z, d, 1)); K = len(d['g']); on = d['Q'][:, 5] > .5; a.append(np.asarray(x)[0, :K][on, :BANDS]); h.append(np.asarray(y)[0, :K][on])
    M = np.concatenate(a).mean(0), np.concatenate(h).mean(0); print('mean of the sizes, dB:', (8.686 * M[0]).round(1))
for i in ids.split(','):
    d = load(root, i, kind); K = len(d['g']); n = len(d['x'][0]); b = AP.stack(P, N.Z, d, 1); x, y = (np.asarray(q)[0] for q in numbers(b)); o = np.zeros
    for a in A_[6:]:
        v, m = (a.split('@') + ['0.75'])[:2]; A2, H2 = x.copy(), y.copy(); A2[:K], H2[:K] = change(x[:K], y[:K], d['g'], v, M)
        for s in map(int, noises.split(',')): c = AP.stack(P, N.Z, d, s); z = np.asarray(hear(float(m) * jnp.asarray(A2)[None], float(m) * jnp.asarray(H2)[None], c, c['n1']))[0][:n]; assert np.isfinite(z).all(); os.makedirs(f'{out}/{a}/{s}', exist_ok=True); sf.write(f'{out}/{a}/{s}/{i}.wav', z, FS, subtype='FLOAT')
print(out, A_[6:])
