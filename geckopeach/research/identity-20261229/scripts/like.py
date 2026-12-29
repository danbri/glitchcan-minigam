"""Likeness of voices, three speaker-recognition models (../../natural-20261222/speakers/likeness.py).
  python3 like.py <out.json> <folder with one folder of wav files for each voice> [names ...]
References: the ten ARCTIC speakers, and `michael` = Kokoro am_michael, 20 dev sentences (made by kokoro.py). Prints for each voice: to michael, to the voices present and man3 if they are there, highest and mean over the ARCTIC men and women. --refs: the table of the references."""
import os, sys, json, itertools, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../natural-20261222/speakers')
from likeness import voice, like, cen, X, W
MEN, WOMEN = 'aew ahw bdl jmk rms'.split(), 'clb eey ljm lnh slt'.split()
R = {s: voice(W + 'real/' + s) for s in MEN + WOMEN}
def half(v, k): a, b = v[k][::2], v[k][1::2]; return float(cen(a) @ cen(b))
def refs(M):
    o = {}
    for k in X:
        p = lambda A, B, same: [like(R[a], R[b], k) for a, b in (itertools.combinations(A, 2) if same else itertools.product(A, B))]
        mm, ww, mw = p(MEN, MEN, 1), p(WOMEN, WOMEN, 1), p(MEN, WOMEN, 0); s = [half(R[a], k) for a in MEN + WOMEN]; am = [like(M, R[a], k) for a in MEN]
        o[k] = {'same person, halves, lowest': min(s), 'median': float(np.median(s)), 'michael, halves': half(M, k), 'men median': float(np.median(mm)), 'men highest': max(mm), 'women median': float(np.median(ww)), 'women highest': max(ww), 'man and woman median': float(np.median(mw)), 'man and woman highest': max(mw), 'michael to the men, highest': max(am), 'michael to the women, highest': max(like(M, R[a], k) for a in WOMEN)}
    return o
if __name__ == '__main__':
    show = '--refs' in sys.argv; A = [a for a in sys.argv[1:] if a != '--refs']; out, d, names = A[0], A[1], A[2:] or sorted(n for n in os.listdir(A[1]) if n != 'michael' and os.path.isdir(A[1] + '/' + n)); M = voice(os.environ.get('MICHAEL', d + '/michael')); N = {n: voice(d + '/' + n) for n in names}; J = {}
    if show: J['refs'] = refs(M); [print(q, ' '.join('%5.2f' % J['refs'][k][q] for k in X)) for q in J['refs']['resnet']]
    print('%-22s' % '', '| michael | present | man3 | highest man | highest woman | mean men | mean women   (resnet titanet eres2net)')
    for n in names:
        t = lambda f: [round(f(k), 3) for k in X]; q = {'michael': t(lambda k: like(N[n], M, k)), **{r: t(lambda k: like(N[n], N[r], k)) for r in ('present', 'man3') if r in N}, 'men': t(lambda k: max(like(N[n], R[a], k) for a in MEN)), 'women': t(lambda k: max(like(N[n], R[a], k) for a in WOMEN)), 'mean men': t(lambda k: np.mean([like(N[n], R[a], k) for a in MEN])), 'mean women': t(lambda k: np.mean([like(N[n], R[a], k) for a in WOMEN]))}
        q['others'] = {b: t(lambda k: like(N[n], N[b], k)) for b in names if b != n} if len(names) < 9 else {}; J[n] = q; print('%-22s' % n, ' | '.join(' '.join('%5.2f' % v for v in q[c]) for c in q if c != 'others'))
    json.dump(J, open(out, 'w'), indent=1)
