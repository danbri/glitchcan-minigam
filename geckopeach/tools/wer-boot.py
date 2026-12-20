"""Four-judge mean WER and UTMOS22 differences with paired bootstrap SE over sentences (2000 resamples).
  python3 -I geckopeach/tools/wer-boot.py <dir> <cond,...> <base,...>
<dir>: copysynth-score.py output (hyp-<cond>.json, ref.json). Used by docs/geckopeach-freearea-20261220.md."""
import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
from geckopeach.harness import text
d = sys.argv[1]; conds = sys.argv[2].split(','); bases = sys.argv[3].split(',')
refs = json.load(open(os.path.join(d, 'ref.json')))
cells = [f'{j}|{a}' for j in 'parakeet-tdt,whisper-small.en,moonshine-base,hubert-large'.split(',') for a in ['clean', 'phone']]
def load(c):
    H = json.load(open(os.path.join(d, f'hyp-{c}.json')))
    E = np.array([[text.edits(text.normalise(r['text']), text.normalise(h)) for r, h in zip(refs, H[k]['hyp'])] for k in cells], float)
    return E, np.array(H['utmos22']['score'])
N = np.array([len(text.normalise(r['text'])) for r in refs], float)
D = {c: load(c) for c in set(conds + bases)}
rng = np.random.default_rng(1)
idx = rng.integers(0, len(refs), (2000, len(refs)))
def wer(E, ii): return 100 * np.mean(E[:, ii].sum(1) / N[ii].sum())
for b in bases:
    for c in conds:
        if c == b: continue
        dm = wer(D[c][0], slice(None)) - wer(D[b][0], slice(None))
        bs = [wer(D[c][0], ii) - wer(D[b][0], ii) for ii in idx]
        du = D[c][1].mean() - D[b][1].mean(); bu = [D[c][1][ii].mean() - D[b][1][ii].mean() for ii in idx]
        print(f'{c} vs {b}: mean WER {dm:+.2f} +- {np.std(bs):.2f}   UTMOS22 {du:+.3f} +- {np.std(bu):.3f}')
