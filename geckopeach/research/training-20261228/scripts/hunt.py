# Looks for sounds that are not finite: the trainer's own forward run, with the weights of a leg (8 bits) and the biases of man 3, on many crops.
import sys, json, struct, time, pickle, os
import numpy as np
binf, N, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
src = open('/home/user/wt-ci-sound/geckopeach/ci/sound/train.py').read().split('# ---- discriminators')[0].replace("assert len(T20) == 20","assert 1 or len(T20) == 20")
sys.argv = ['/home/user/wt-ci-sound/geckopeach/ci/sound/train.py', out, out + '/none', '0', 'control', '5', '--slow', '--plain']
G = dict(__file__=sys.argv[0], __name__='x'); exec(compile(src, 'train', 'exec'), G)
jax, jnp = G['jax'], G['jnp']; import model as M
print('module', M.__file__, 'LIB' in dir(M), flush=True)
b = open(binf, 'rb').read(); n = struct.unpack('<I', b[:4])[0]; h = json.loads(b[4:4 + n], parse_constant=lambda v: None); W = {}
for k, a in h['arrays'].items():
    c = a['inputs'] * a['outputs']; d = np.frombuffer(b, {8: 'i1', 32: '<f4'}[a['bits']], c, 4 + n + a['at']).reshape(a['outputs'], a['inputs']).astype(np.float64)
    W[k] = (d * np.array(a['scale'])[:, None] if a['scale'] else d).T
v = h['voices']['man']; Q = G['Q']; net = {k: np.asarray(x) for k, x in Q['net'].items()}; print({k: x.shape for k, x in net.items()}, {k: x.shape for k, x in W.items()}, {k: x.shape for k, x in Q['s'].items()})
net['f'] = net['f'] * 0; net['e'] = W['emb']
for k in 'abco': assert net[k].shape == W[k].shape; net[k] = W[k]
for k, q in dict(ab='a', bb='b', cb='c', ob='o').items(): net[k] = np.array(v['bias'][q])
net['gain'] = np.array(v['gain']); Q = dict(net={k: jnp.asarray(x, jnp.float32) for k, x in net.items()}, s={k: x * 0 for k, x in Q['s'].items()}, g=Q['g'])
hits = []; LIB = M.LIB
class Spy:
    tract_vjp = LIB.tract_vjp
    def tract_fwd(self, *a): return LIB.tract_fwd(*a)
wave, trb, I, spk = G['wave'], G['trb'], G['I'], G['spk']; from concurrent.futures import ThreadPoolExecutor
t = time.time(); bad = []; amp = []
def f(x): j, b, k = x; y = np.asarray(wave[j](Q, b, I[j], jax.random.PRNGKey(k))); return j, b, k, int((~np.isfinite(y)).sum()), float(np.nanmax(np.abs(y)))
with ThreadPoolExecutor(4) as p:
    for r in range(N // 40):
        for j, b_, k, c, m in p.map(f, [(i % 10, trb[i % 10].next(), r * 40 + i) for i in range(40)]):
            amp.append(m)
            if c: bad.append(dict(j=j, b={q: np.asarray(w) for q, w in b_.items()}, k=k, n=c)); print('BAD', spk[j], 'key', k, 'samples', c, 'largest', m, flush=True)
        if r % 25 == 0: print(r * 40 + 40, 'crops', len(bad), 'bad', round(time.time() - t), 's; largest', round(max(amp), 2), flush=True)
pickle.dump(dict(Q=jax.tree.map(np.asarray, Q), bad=bad), open(out + '/bad.pkl', 'wb'))
