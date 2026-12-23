"""Words wrong for the new texts: Whisper small.en.  python3 words.py <new.json> <folder> ..."""
import sys, json, glob, os, importlib, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../../tools'); ws = importlib.import_module('whisper-score'); T = {r['id']: r['text'] for r in json.load(open(sys.argv[1]))}
for d in sys.argv[2:]: F = sorted(glob.glob(d + '/*.wav')); I = [os.path.basename(f)[:-4] for f in F]; w = np.array(ws.score(F, [T[i] for i in I], model='small.en', condition='clean', jobs=1)); n = np.array([len(T[i].split()) for i in I]); print(d[-20:], len(F), 'words wrong %.1f %%' % (100 * (w * n).sum() / n.sum()), [i for i, v in zip(I, w) if v], flush=True)
