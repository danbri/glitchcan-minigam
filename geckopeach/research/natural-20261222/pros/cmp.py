"""Table and paired differences of folders with the same sentences.  python3 cmp.py <base folder> <folder> ...
ear and its parts from <folder>/score.json (made by ../../controller-20261223/gate/score.py --sets, reference without bdl), word errors by Whisper base.en and small.en (kept in <folder>/words.json)."""
import sys, os, json, glob, importlib, zlib, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../../tools'); sys.path.insert(0, H + '/../../controller-20261223/gate')
T = {r['id']: r['text'] for r in json.load(open('/home/user/wt-diff-dl/bdl400/ref.json'))}
def words(d):
    f = d + '/words.json'; J = json.load(open(f)) if os.path.exists(f) else {}; F = sorted(glob.glob(d + '/*.wav')); h = {p: str(zlib.crc32(open(p, 'rb').read())) for p in F}
    todo = [p for p in F if J.get(os.path.basename(p)[:-4], {}).get('crc') != h[p]]
    if todo:
        ws = importlib.import_module('whisper-score'); I = [os.path.basename(p)[:-4] for p in todo]
        w = [ws.score(todo, [T[i] for i in I], model=m, condition='clean', jobs=1) for m in ('base.en', 'small.en')]
        for k, i in enumerate(I): J[i] = dict(crc=h[todo[k]], w=[float(v[k]) for v in w])
        json.dump(J, open(f, 'w'))
    return {i: v['w'] for i, v in J.items()}
def load(d, ids=None):
    import score; s = score.folder(d); w = words(d); return {i: 100 * np.array([np.mean(s[i][0]), *s[i][0], *w[i], np.mean(w[i])]) for i in s if i in w}
if __name__ == '__main__':
    D = {d: load(d) for d in sys.argv[1:]}; I = sorted(set.intersection(*[set(v) for v in D.values()])); n = np.array([len(T[i].split()) for i in I]); K = 'ear near6 near9 fault7 utmos WERbase WERsmall WERmean'.split(); print('n =', len(I), '  WER in % of the words; ear x 100'); print('%-22s' % '' + ''.join('%14s' % k for k in K)); B = None
    for d, v in D.items():
        X = np.array([v[i] for i in I]); m = X.mean(0); m[5:] = (X[:, 5:] * n[:, None]).sum(0) / n.sum(); se = X.std(0, ddof=1) / len(I) ** .5; print('%-22s' % os.path.basename(d.rstrip('/')) + ''.join('%7.1f +-%4.1f' % q for q in zip(m, se)))
        if B is None: B = X
        else: Q = X - B; print('%-22s' % '   minus the first' + ''.join('%+7.1f +-%4.1f' % q for q in zip(Q.mean(0), Q.std(0, ddof=1) / len(I) ** .5)))
