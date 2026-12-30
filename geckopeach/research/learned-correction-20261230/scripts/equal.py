"""python3 equal.py <root> <kind> <net.pkl> <amount> <ids> <folder of equal.mjs>: difference of the numbers (network) and of the sound, against apply.py. BITS=8: Python also uses the 8-bit numbers, so only the difference of the programs is left"""
import sys; root, kind, net, much, ids, out = sys.argv[1:]; sys.argv = ['x', root, kind, net, out, '1', '--much=' + much]; import apply as A; from model import *
N = A.Net(net); Z, P, M = N.Z, N.P, float(much)
if os.environ.get('BITS'):
    def q(w): w = np.asarray(w, float); s = np.abs(w).max(0) / 127 + 1e-12; return np.round(w / s) * s
    def both(p): v = q(np.r_[np.asarray(p['w']), np.asarray(p['b'])[None]]); return dict(w=jnp.asarray(v[:-1], jnp.float32), b=jnp.asarray(v[-1], jnp.float32))
    P = {k: both(v) if isinstance(v, dict) else jnp.asarray(q(v), jnp.float32) if k == 's' else [dict(c=jnp.asarray(q(b['c']), jnp.float32), a=both(b['a']), b=both(b['b'])) for b in v] for k, v in P.items()}
for i in ids.split(','):
    d = load(root, i, kind); b = A.stack(P, Z, d, 1); K = len(d['g']); v = np.fromfile(f'{out}/{i}.f32', np.float32); a, y = v[:144 * K].reshape(K, 144), v[144 * K:]
    h = trunk(P, b['F']); e = jnp.concatenate([at(h, b['g'] / HOP + CTX), b['Q']], -1); u = np.asarray(jnp.concatenate([run(P['p2'], act(run(P['p1'], e))), run(P['n2'], act(run(P['n1'], e)))], -1))[0][:K] * M; w = np.array(soft(u)); w[:, 32:48] = 3 * u[:, 32:48]; D = np.abs(a - w)[1:-1]; s = np.asarray(correct(P, b, b['n1'], jnp.zeros((1, b['g'].shape[1], 0)), Z['form'], Z['fine'], M))[0][:len(y)]; db = lambda p, q: 10 * np.log10((p ** 2).mean() / (q ** 2).mean()); g = slice(1600, len(y) - 1600)
    t = np.asarray(b['v'] + b['n1'])[0][:len(y)]; print(i, 'numbers: mean difference %.4f, largest %.4f (middle size %.3f); sound: %.1f dB (the whole change is %.1f dB)' % (D.mean(), D.max(), np.abs(w).mean(), db((y - s)[g], s[g]), db((t - s)[g], s[g])))
