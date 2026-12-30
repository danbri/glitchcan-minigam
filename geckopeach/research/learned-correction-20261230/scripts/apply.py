"""Corrected sounds of whole sentences.   python3 apply.py <root of make.mjs> <true|text|...> <net.pkl of train.py | now | teacher> <out folder> <noise,noise,...> [ids] [--swap] [--much=0.5]
Writes <out>/<noise>/<id>.wav (16 kHz, float). --swap: each sentence gets the correction that the network knows for the next one. --much: this part of the correction."""
import sys; from model import *; import pickle, soundfile as sf
A = [x for x in sys.argv[1:] if x[:2] != '--']; MUCH = float(next((x[7:] for x in sys.argv if x[:7] == '--much='), 1)); SWAP = '--swap' in sys.argv; root, kind, net, out, noises = A[:5]; ids = A[5].split(',') if len(A) > 5 else sorted(f.split('/')[-1][:-5] for f in glob.glob(f'{root}/{kind}/*.json')); G = 160
def stack(P, Z, d, noise):
    n = len(d['x'][0]) // HOP; N = -(-n // G) * G; i = np.clip(np.arange(-CTX, N + CTX), 0, len(d['F']) - 1); g = d['g'] * FS; per = np.diff(g, append=g[-1] + 140); NPP = -(-len(g) // 100) * 100; pad = lambda v, r: jnp.asarray(np.concatenate([v, np.full((NPP - len(v), *v.shape[1:]), r)]).astype(np.float32)[None]); cut = lambda x: jnp.asarray(np.pad(x, (0, max(0, N * HOP - len(x))))[:N * HOP].astype(np.float32)[None] / 8192)
    return dict(F=jnp.asarray(np.clip((d['F'][i] - Z['m']) / Z['s'], -4, 4)[None], jnp.float32), Q=pad(d['Q'] * (not Z.get('still')), 0.), g=pad(g, 1e6), T=pad(per, 140.), m=pad(np.ones(len(g)), 0.), v=cut(d['x'][0]), n1=cut(d['x'][noise]), t=cut(d['t'] if d['t'] is not None else d['x'][0]))
class Net:
    def __init__(s, f): s.Z = pickle.load(open(f, 'rb')); s.P = jax.tree.map(jnp.asarray, s.Z['P']); s.f = jax.jit(lambda P, b, z: correct(P, b, b['n1'], z, s.Z['form'], s.Z['fine'], MUCH))
    def __call__(s, d, noise, seed=0):
        b = stack(s.P, s.Z, d, noise); shape = (1, 2 * (b['F'].shape[1] - 2 * CTX) if s.Z['form'] == 'filter' else b['g'].shape[1], s.Z['chance']); return np.asarray(s.f(s.P, b, jax.random.normal(jax.random.PRNGKey(1000 * noise + seed), shape)))[0]
if __name__ == '__main__':
    N = Net(net) if net.endswith('.pkl') else None
    for k, i in enumerate(ids):
        d = load(root, i, kind); n = len(d['x'][0])
        if SWAP: e = load(root, ids[(k + 1) % len(ids)], kind); j = np.arange(len(d['F'])) % len(e['F']); d['F'] = e['F'][j]; q = np.arange(len(d['Q'])) % len(e['Q']); d['Q'] = e['Q'][q]
        for s in map(int, noises.split(',')):
            y = d['t'] / 8192 if net == 'teacher' else (d['x'][0] + 0. + d['x'][s]) / 8192 if net == 'now' else N(d, s)
            os.makedirs(f'{out}/{s}', exist_ok=True); assert np.isfinite(y).all(); sf.write(f'{out}/{s}/{i}.wav', y[:n], FS, subtype='FLOAT')
    print(out, len(ids), 'sentences')
