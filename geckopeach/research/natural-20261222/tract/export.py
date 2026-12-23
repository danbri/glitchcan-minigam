"""Fits (space a) -> input files for render.mjs, one Python process for all: frame controls, the sources as samples, and every version of the shape that the exchange tests need.
  python3 export.py <js.json> <fit dir> <tag> <out dir> [id,id] [--key 99]
Same source samples as in the copy (same random key), so a difference between the renders comes only from the tract. Format of <id>.bin (float32): see NAMES; <id>.json has the lengths.
Also <id>-eq.npy (the equaliser of the fit) and, for the copy: <out>/copy/<id>.wav (the copy rendered again) and copyq (the copy with a whole number of sections, as the live engine)."""
import argparse, copy, glob, json, os, pickle, sys
import numpy as np, soundfile as sf, jax, jax.numpy as jnp
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../diff/scripts')
import model as M, synth as S
ap = argparse.ArgumentParser(); ap.add_argument('js'); ap.add_argument('fit'); ap.add_argument('tag'); ap.add_argument('out'); ap.add_argument('ids', nargs='?'); ap.add_argument('--key', type=int, default=99); ap.add_argument('--consts', default='/home/user/wt-diff-dl/tract/consts'); a = ap.parse_args()
c = M.Const(a.js); os.makedirs(a.out + '/copy', exist_ok=True); os.makedirs(a.out + '/copyq', exist_ok=True)
def filt(x, Hf, T):
    L = T * M.HOP; Y = np.asarray(M.spec(x, T) * Hf); F = np.zeros((T, M.NF // 2 + 1), complex); F[:, :M.NB - 1] = Y[:, :M.NB - 1]
    y = np.fft.irfft(F, M.NF); o = np.zeros(L + 2 * M.NF)
    for t in range(T): o[t * M.HOP:t * M.HOP + M.NF] += y[t]
    return o[M.HOP:M.HOP + L]
ren = jax.jit(lambda P, g, k: S.synth(c, 'a', P, g, 680, k)[0])
CQ = {}
def copyq(q, P, g, k):
    """The copy with n = round(43 x length) sections of the engine's fixed length: the shape from the articulators at n places."""
    n = int(round(c.n * q['G']['length']))
    if n not in CQ:
        cn = M.Const(f'{a.consts}/{n}.json'); cn._k = c
        def f(P, g, k):
            P = {**P, 'g': {**P['g'], 'length': jnp.asarray(S.inv(1.0, *S.GL['length'][:2]))}}
            sc = {**P['t']}; old = S.COM['place']
            S.COM['place'] = tuple((v + .5) / c.n * n - .5 for v in old)
            try: return S.synth(cn, 'a', P, g, 680, k)[0]
            finally: S.COM['place'] = old
        CQ[n] = (cn, jax.jit(f))
    return CQ[n][1](P, g, k)
for f in sorted(glob.glob(f'{a.fit}/{a.tag}/*.pkl')):
    i = os.path.basename(f)[:-4]
    if a.ids and i not in a.ids.split(','): continue
    q = pickle.load(open(f, 'rb')); T = q['T']; L = T * M.HOP; P, G = jax.tree.map(jnp.asarray, q['P']), q['G']; g = jnp.asarray(q['gci'], jnp.float32); p = S.pulse(P['p'], g)
    v, flow = M.pulses(g, .0012 * jnp.tanh(p['dt']), .3 + 2.4 * jax.nn.sigmoid(p['Rd']), jnp.clip(p['logA'], -12, 3), G['rp'], L)
    fr = {k: np.asarray(S.at_frames(jnp.asarray(x), T)) for k, x in q['X'].items() if k != 'd'}
    k1, k2, k3, k4 = jax.random.split(jax.random.PRNGKey(a.key), 4); n1, n2, n3 = (jax.random.uniform(k, (L,), minval=-1, maxval=1) for k in (k1, k2, k3))
    lv = jnp.interp(jnp.arange(L) / M.FS, g, jnp.clip(jnp.exp(p['logA']) * 5, 0, 1)); gate = 1 - lv + lv * (.3 + .7 * flow)
    src = np.asarray(v) + filt(n1 * gate, c.aspH * np.exp(fr['asp'])[:, None], T) + filt(n2 * gate, c.hfH * np.exp(fr['hf'])[:, None], T)
    col = np.asarray(M.fric_colour(c, jnp.asarray(fr['fc']), jnp.asarray(fr['pk']), jnp.asarray(fr['db']))); nz = n3 * (1 - .25 * lv * (1 - flow))
    nt, no = filt(nz, col * np.exp(fr['fr'])[:, None], T), filt(nz, col * np.exp(fr['fout'])[:, None], T)
    bar = filt(v, np.asarray(c.bar)[None] * np.exp(G['bar']) * np.ones((T, 1)), T)
    fl = filt(jax.random.uniform(k4, (L,), minval=-1, maxval=1), np.asarray(c.floorH)[None] * np.exp(G['floor']) * np.ones((T, 1)), T)  # after the equaliser in the copy
    n = int(round(c.n * G['length'])); u = (np.arange(n) + .5) / n
    Al = np.stack([np.interp(u, c.u, x) for x in q['A']])
    B = dict(Alin=Al, velum=fr['velum'], lat=fr['lat'], place=fr['place'], src=src, nt=nt, no=no, bar=bar, **{k: np.asarray(q['X'][k]) for k in S.ART}, floor=fl)
    np.concatenate([np.ravel(x) for x in B.values()]).astype(np.float32).tofile(f'{a.out}/{i}.bin')
    json.dump(dict(T=T, n=n, n0=c.n, lam=G['length'], dur=int(round(q['dur'] * 16000)), len={k: int(np.size(x)) for k, x in B.items()}), open(f'{a.out}/{i}.json', 'w'))
    np.save(f'{a.out}/{i}-eq.npy', np.exp(np.clip(np.asarray(P['g']['eq']) @ np.asarray(S.EQB), -2.5, 2.5)))
    d = int(round(q['dur'] * 16000)); w = lambda t, y: sf.write(f'{a.out}/{t}/{i}.wav', np.clip(np.asarray(y)[:d], -1, 1), 16000, subtype='FLOAT')
    w('copy', ren(P, g, jax.random.PRNGKey(a.key))); w('copyq', copyq(q, P, g, jax.random.PRNGKey(a.key))); print(i, n, round(G['length'] * 43, 2), flush=True)
