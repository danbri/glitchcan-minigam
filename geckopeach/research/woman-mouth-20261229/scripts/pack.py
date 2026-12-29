"""The trained person as one more speaker beside those of the start network, in the form of hear.npz (ci/sound).
  python3 pack.py <hear.npz of the start> <ema.pkl of voice.py> <name> <out.npz>
The weights are the new ones for all persons. The bias of the shared network and the conditions and constants of the old persons stay; the new row holds the difference, so the mix { name: 1 } is exactly the trained network."""
import json, pickle, sys, numpy as np
BIAS = dict(a='ab', c='cb', b='bb', o='ob', g='gain'); src, ema, name, out = sys.argv[1:]; z = np.load(src); q = pickle.load(open(ema, 'rb')); n, g = q['SH']['net'], q['SH']['g']; about = json.loads(str(z['about'])); O = {}
for k in z.files:
    if k == 'about': continue
    s, v = k.split('/')
    if s == 'net': O[k] = z[k] if v in BIAS.values() else np.asarray(n[v], np.float32)
    elif s == 's': O[k] = np.concatenate([z[k], np.asarray(n[BIAS[v]], np.float32)[None] - z['net/' + BIAS[v]][None]])
    else: O[k] = np.concatenate([z[k], np.asarray(g[v], np.float32).reshape(1, *z[k].shape[1:])])
assert set(n) == {k[4:] for k in z.files if k.startswith('net/')}; about.update(persons=about['persons'] + [name], sections={**about.get('sections', {}), name: q['sections']} if isinstance(about.get('sections', {}), dict) else about['sections'], more=f"{name}: {q['step']} steps on 24.5 minutes of Kokoro-82M (Apache-2.0), voice af_heart, a synthetic woman; geckopeach/research/woman-mouth-20261229")
np.savez_compressed(out, about=json.dumps(about), **O); print(about, {k: v.shape for k, v in O.items() if k[:2] == 's/'})
