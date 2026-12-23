"""Machine distance WITHOUT the target speaker in the reference: mean distance of each 20 ms speech frame to its nearest frame of two OTHER real men (rms, aew), WavLM base+
layers 6 and 9 (the method and code of the branch wip/geckopeach-ear, ear.py; only the reference frames are new, 9000 frames from 100 sentences for each man, none of the 12 tests).
  python3 near_others.py <ear dir> <data dir> <ref.json> <out.json> <name=folder> ...      Needs the network cache for WavLM base+ (CC BY-SA 3.0)."""
import io, json, os, sys, zlib
import numpy as np, soundfile as sf, pyarrow.parquet as pq
ear, data, ref, out = sys.argv[1:5]; sys.path.insert(0, ear)
import ear as E, jax, jax.numpy as jnp, wavlm
P, R = E.models(); f = jax.jit(lambda y: wavlm.apply(P, y, 9)); V = {l: (R[f'm{l}'], R[f'V{l}']) for l in (6, 9)}
def feats(x, fs):
    y, m = E.pad(E.norm(x, fs, 1)); h = f(y); return {l: np.asarray((h[l] - V[l][0]) @ V[l][1])[m > 0] for l in V}
key = lambda s: ''.join(ch for ch in s.lower() if ch.isalnum())
T = json.load(open(ref)); test = {key(r['text']) for r in T}; rng = np.random.default_rng(1); B = {6: [], 9: []}
cache = data + '/near-ref.npz'
if os.path.exists(cache): z = np.load(cache); B = {6: z['a'], 9: z['b']}
else:
    for s in ('rms', 'aew'):
        t = pq.read_table(f'{data}/{s}.parquet').to_pydict(); ok = [i for i in range(len(t['text'])) if key(t['text'][i]) not in test]
        for i in rng.choice(ok, 100, False):
            h = feats(*sf.read(io.BytesIO(t['audio'][i]['bytes']))); [B[l].append(h[l]) for l in B]
    B = {l: np.concatenate(v) for l, v in B.items()}; q = rng.choice(len(B[6]), 9000, False); B = {l: v[q] for l, v in B.items()}; np.savez(cache, a=B[6], b=B[9])
near = jax.jit(lambda x, b: jnp.sqrt(jnp.maximum((x ** 2).sum(1)[:, None] + (b ** 2).sum(1)[None] - 2 * x @ b.T, 1e-6).min(1)))
res = json.load(open(out)) if os.path.exists(out) else {}
for a in sys.argv[5:]:
    n, d = a.split('=')
    for r in T:
        p = f'{d}/{r["id"]}.wav'
        if not os.path.exists(p): continue
        h = zlib.crc32(open(p, 'rb').read()); k = f'{n}|{r["id"]}'
        if k in res and res[k][2] == h: continue
        q = feats(*sf.read(p)); res[k] = [float(near(q[l], B[l]).mean()) for l in (6, 9)] + [h]
json.dump(res, open(out, 'w'), indent=0)
for a in sys.argv[5:]:
    n = a.split('=')[0]; v = np.array([res[k][:2] for k in res if k.split('|')[0] == n])
    if len(v): print('%-14s n=%2d near6 %.3f +- %.3f  near9 %.3f +- %.3f' % (n, len(v), *np.ravel(np.stack([v.mean(0), v.std(0, ddof=1) / len(v) ** .5]).T)), flush=True)
