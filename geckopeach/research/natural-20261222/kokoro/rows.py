"""Shards of mklabels.py -> labels.jsonl for feats.mjs.   python3 rows.py <texts.json> <label folder> <out.jsonl>
Vowel level inside Kokoro: 4.343 x mean energy over the vowel (dB), minus the mean of its kind, minus the mean of the sentence, in units of 4 dB. The kinds go to <out>.kinds.json (the held-out texts do not count)."""
import glob, json, sys, numpy as np
from kok import Kokoro; from labels import label, HALF; from swap import VOW, kinds, rel
T = json.load(open(sys.argv[1])); K = Kokoro.__new__(Kokoro); from huggingface_hub import hf_hub_download as get; from kok import REPO; K.vocab = json.load(open(get(REPO, 'tokenizer.json')))['model']['vocab']; Q = {}; drop = 0
def lev(l): ft = (np.arange(len(l['en'])) + .5) * HALF; e = np.array(l['en']); return np.array([4.343 * e[(ft >= a) & (ft < max(b, a + .0126))].mean() if p in VOW else np.nan for p, a, b in zip(l['p'], l['t0'], l['t1'])])
for f in sorted(glob.glob(sys.argv[2] + '/?-????.npz')):
    z = np.load(f)
    for i in sorted({k.split('|')[0] for k in z.files}):
        l = label(K.units(T[i]['phrases']), T[i]['phrases'], z[i + '|d'].astype(int), z[i + '|f'] / 10., z[i + '|n'] / 100.)
        if max(np.array(l['t1']) - np.array(l['t0'])) > .8 or sum(h > 0 for h in l['hz']) < 8: drop += 1; continue
        Q[i] = (l, lev(l))
KD = kinds([v for i, (l, v) in Q.items() if i[0] == 'c'][:3000], [l['p'] for i, (l, v) in Q.items() if i[0] == 'c'][:3000]); json.dump(KD, open(sys.argv[3] + '.kinds.json', 'w'))
with open(sys.argv[3], 'w') as g:
    for i, (l, v) in Q.items(): g.write(json.dumps(dict(id=i, phrases=T[i]['phrases'], t0=l['t0'], t1=l['t1'], pause=l['pause'], hz=l['hz'], step=HALF, en=[None if not np.isfinite(x) else round(float(x) / 4, 3) for x in rel(v, l['p'], KD)])) + '\n')
s = sum(l['t1'][-1] - l['t0'][0] for l, _ in Q.values()); print(len(Q), 'texts (left out: %d with a phone over 0.8 s or without voice), %.1f hours of speech, %d phones, held out %d' % (drop, s / 3600, sum(len(l['p']) for l, _ in Q.values()), sum(i[0] == 'h' for i in Q)))
