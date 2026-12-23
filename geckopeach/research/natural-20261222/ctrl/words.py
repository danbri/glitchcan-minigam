"""Words: python3 words.py <folder> [<folder> ...]   Whisper base.en and small.en, word error rate for each folder on the same sentences (texts from ref.json)."""
import sys, json, glob, os, importlib, numpy as np
sys.path.insert(0, '/home/user/wt-ctrl/geckopeach/tools'); ws = importlib.import_module('whisper-score'); T = {r['id']: r['text'] for r in json.load(open('/home/user/wt-diff-dl/bdl400/ref.json'))}
for m in ('base.en', 'small.en'):
    for d in sys.argv[1:]:
        F = sorted(glob.glob(d + '/*.wav')); I = [os.path.basename(f)[:-4] for f in F]; w = np.array(ws.score(F, [T[i] for i in I], model=m, condition='clean', jobs=1)); n = np.array([len(T[i].split()) for i in I]); print('%-9s %-34s n %d  word errors %.1f %%  (+- %.1f)' % (m, d[-34:], len(F), 100 * (w * n).sum() / n.sum(), 100 * w.std() / len(w) ** .5), flush=True)
