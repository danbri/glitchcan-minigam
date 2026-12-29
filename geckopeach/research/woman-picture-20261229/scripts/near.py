"""How near is a voice to real readers and to its teacher? Three speaker models as in ../../identity-20261229/scripts/like.py (ResNet34 / TitaNet / ERes2Net).
  python3 near.py <out.json> <folder with one folder of wav files for each voice> <voices ...>      af_heart: <folder>/heart; am_michael: MICHAEL (his 20 dev sentences)
Prints: to clb, to slt, the highest of the ten ARCTIC speakers, to af_heart, to am_michael, and the mean to the five women less the mean to the five men."""
import json, os, sys, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../natural-20261222/speakers'); from likeness import voice, like, X, W
MEN, WOMEN = 'aew ahw bdl jmk rms'.split(), 'clb eey ljm lnh slt'.split(); R = {s: voice(W + 'real/' + s) for s in MEN + WOMEN}; out, d, *N = sys.argv[1:]; A, M = voice(d + '/heart'), voice(os.environ['MICHAEL']); J = json.load(open(out)) if os.path.exists(out) else {}
print('%-14s' % '', '|      clb       |      slt       |   highest of ten                | af_heart       | am_michael     | women less men')
for n in N:
    V = voice(d + '/' + n); t = {s: [like(V, R[s], k) for k in X] for s in R}; o = {**{s: [round(v, 3) for v in t[s]] for s in R}, 'highest': [max((round(t[s][j], 3), s) for s in R) for j in range(3)], 'af_heart': [round(like(V, A, k), 3) for k in X], 'am_michael': [round(like(V, M, k), 3) for k in X], 'women_less_men': [round(float(np.mean([t[s][j] for s in WOMEN]) - np.mean([t[s][j] for s in MEN])), 3) for j in range(3)]}; J[n] = o; f = lambda v: ' '.join('%5.2f' % x for x in v)
    print('%-14s' % n, '|', f(o['clb']), '|', f(o['slt']), '|', ' '.join('%.2f %s' % q for q in o['highest']), '|', f(o['af_heart']), '|', f(o['am_michael']), '|', f(o['women_less_men']), flush=True)
json.dump(J, open(out, 'w'), indent=1)
