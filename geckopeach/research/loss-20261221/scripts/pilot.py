"""How far may all knobs move at once: loss level and pair-difference spread against the step scale A (12 sentences)."""
import sys
import numpy as np
import lossrun, sets, rdesign
T = rdesign.knobs(); R = lossrun.Runner('p'); I = rdesign.SENT[:12]
print(len(T), 'knobs')
L = lambda v: (v['w2v2-base|clean'][0] + v['w2v2-base|tel'][0]) / 2
b = [R.eval({}, sets.S150[i], rdesign.MS)[1] for i in I]
print('base %.3f utmos %.3f' % (np.mean([L(x) for x in b]), np.mean([x['utmos22'] for x in b])), flush=True)
for A in (0.15, 0.3, 0.6, 1.0):
    P = [[R.eval(rdesign.setting(T, sg * rdesign.signs(999, i, len(T)), A), sets.S150[i], rdesign.MS)[1] for sg in (1, -1)] for i in I]
    l = np.array([[L(x) for x in p] for p in P]); u = np.array([[x['utmos22'] for x in p] for p in P])
    print('A %.2f: loss %.3f, half pair difference sd %.3f; utmos %.3f, sd %.3f' % (A, l.mean(), ((l[:, 0] - l[:, 1]) / 2).std(), u.mean(), ((u[:, 0] - u[:, 1]) / 2).std()), flush=True)
