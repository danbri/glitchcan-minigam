"""Share of wrong words, old against new form, from the output of real-readers-20261229/scripts/check/words.py.   python3 wrong-words.py <texts.json> <out of words.py> <old> <new>"""
import importlib, json, os, sys, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../../tools'); ws = importlib.import_module('whisper-score')
T, R = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])); o, n = sys.argv[3:5]
for c in R[o]:
    I = sorted(set(R[o][c]) & set(R[n][c])); k = np.array([len(ws.normalise(T[i])) for i in I]); e = np.array([[ws.edits(ws.normalise(T[i]), ws.normalise(R[x][c][i])) for i in I] for x in (o, n)]); g = np.random.default_rng(1).integers(0, len(I), (4000, len(I))); d = 100 * (e[1][g].sum(1) - e[0][g].sum(1)) / k[g].sum(1)
    print(f'{c:9s} {len(I)} sentences, {k.sum()} words: {o} {100 * e[0].sum() / k.sum():.1f} %, {n} {100 * e[1].sum() / k.sum():.1f} %; change {100 * (e[1] - e[0]).sum() / k.sum():+.1f} ({np.quantile(d, .025):+.1f} to {np.quantile(d, .975):+.1f})')
