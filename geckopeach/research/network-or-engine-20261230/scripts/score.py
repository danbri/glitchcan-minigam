"""The measures of ../README.md, section 4, on equally prepared sounds (norm.py: 70 to 7200 Hz, silence cut, one level, one noise floor), and the shares of section 5.
  NISQA=<nisqa_tts.tar> HUBERT=<pytorch_model.bin> python3 score.py run <ref.npz of where-lost score.py> <out.json> name=<folder> ... [IDS=f1,f2 in the environment]
  python3 score.py table <out.json> <teacher> <now> <arm> ...      a name like page/now and copy/now: the engine and the arm"""
import json, os, sys; os.environ.update(JAX_PLATFORMS='cpu', XLA_FLAGS='--xla_cpu_multi_thread_eigen=true intra_op_parallelism_threads=2'); import numpy as np
H = os.path.dirname(os.path.abspath(__file__)); L = H + '/../../where-lost-20261230/scripts'; KEYS = ('utmos', 'nisqa', 'near', 'depth_low', 'depth_mid', 'depth_high', 'depth_top')
def run(ref, out, sets):
    sys.path.insert(0, L); from score import Ears, load, phys, jnp, jax, norm; from harness import mos; from nisqa import Nisqa
    Z = np.load(ref); B = jnp.asarray(Z['wavlm6b']); bb = (B ** 2).sum(1); near = jax.jit(lambda x: jnp.sqrt(jnp.maximum(((x ** 2).sum(1)[:, None] + bb[None] - 2 * x @ B.T).min(1), 0))); E, U, Q = Ears(), mos.get('utmos22', 2), Nisqa(os.environ['NISQA']); O = json.load(open(out)) if os.path.exists(out) else {}
    for a in sets:
        n, p = a.split('='); o = O.setdefault(n, {})
        for f in sorted(os.listdir(p)):
            i, e = os.path.splitext(f)
            if e not in ('.wav', '.flac') or i in o or (os.environ.get('IDS') and i not in os.environ['IDS'].split(',')): continue
            y = norm(load(f'{p}/{f}'), 16000, 1).astype(np.float64); h = (E(y)[0] - Z['wavlm6m']) @ Z['wavlm6V']; k = len(h); M = (k + 99) // 100 * 100; o[i] = dict(utmos=float(U.score(y.astype(np.float32))), nisqa=float(Q(y / np.sqrt((y ** 2).mean()) * .05)), near=100 * float(np.asarray(near(jnp.asarray(np.pad(h, ((0, M - k), (0, 0))))))[:k].mean()), **{q: v for q, v in phys(y).items() if q.startswith('depth')})
        json.dump(O, open(out, 'w'), indent=0); print('%-14s %d ' % (n, len(o)) + ' '.join('%s %.3f' % (k, np.mean([v[k] for v in o.values()])) for k in KEYS), flush=True)
def pair(O, a, b, k, ids): d = np.array([O[a][i][k] - O[b][i][k] for i in ids]); return d.mean(), d.std(ddof=1) / len(d) ** .5 if len(d) > 1 else np.nan
def table(out, t, now, *arms):
    O = json.load(open(out)); ids = sorted(set.intersection(*[set(O[n]) for n in (t, now, *arms)]) - {'s0'}) or ['s0']; rng = np.random.default_rng(0); print(len(ids), 'sentences;', t, ' '.join('%s %.2f' % (k, np.mean([O[t][i][k] for i in ids])) for k in KEYS)); R = {}
    for n in (now, *arms): print('%-12s against the teacher: ' % n + '  '.join('%s %+.2f (%.2f)' % (k, *pair(O, n, t, k, ids)) for k in KEYS))
    for n in arms:
        s = {}
        for k in ('utmos', 'nisqa'):
            g, l = (np.array([O[a][i][k] - O[b][i][k] for i in ids]) for a, b in ((n, now), (t, now))); j = rng.integers(len(ids), size=(4000, len(ids))); s[k] = (g.mean() / l.mean(), g[j].mean(1) / l[j].mean(1))
        m = np.mean([s[k][0] for k in s]); e = np.mean([s[k][1] for k in s], 0); print('%-12s against %s: ' % (n, now) + '  '.join('%s %+.2f (%.2f)' % (k, *pair(O, n, now, k, ids)) for k in KEYS) + '\n             share: UTMOS22 %.2f, NISQA %.2f, mean %.2f (16 to 84 %%: %.2f to %.2f)' % (s['utmos'][0], s['nisqa'][0], m, *np.percentile(e, [16, 84])))
if __name__ == '__main__': run(sys.argv[2], sys.argv[3], sys.argv[4:]) if sys.argv[1] == 'run' else table(*sys.argv[2:])
