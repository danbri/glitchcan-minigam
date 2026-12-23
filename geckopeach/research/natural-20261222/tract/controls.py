"""Fits (space a) -> control files for src/control-voice.js.  python3 controls.py <js.json> <fit dir/tag> <out dir> [id,id]"""
import glob, json, os, pickle, sys
import numpy as np
c = json.load(open(sys.argv[1]))['consts']; os.makedirs(sys.argv[3], exist_ok=True)
sg = lambda x, lo, hi: lo + (hi - lo) / (1 + np.exp(-np.asarray(x, float)))
def at(x, t):  # synth.py at()
    m = x['m']; g = np.minimum(np.diff(m, prepend=m[0] - .1), np.diff(m, append=m[-1] + .1)); m = m + .4 * g * np.tanh(x['sh']); j = np.clip(np.searchsorted(m, t) - 1, 0, len(m) - 2)
    u = .5 - .5 * np.cos(np.pi * np.clip((t - m[j]) / (m[j + 1] - m[j]), 0, 1)); return x['ph'][j] * (1 - u) + x['ph'][j + 1] * u
for f in sorted(glob.glob(sys.argv[2] + '/*.pkl')):
    i = os.path.basename(f)[:-4]
    if len(sys.argv) > 4 and i not in sys.argv[4].split(','): continue
    q = pickle.load(open(f, 'rb')); p = {k: at(v, q['gci']) if isinstance(v, dict) else v for k, v in q['P']['p'].items()}; G = q['G']
    X = {k: v for k, v in q['X'].items() if k != 'd'}; X['place'] = (X['place'] + .5) / c['n']
    r = lambda v: [float('%.6g' % x) for x in v]
    json.dump(dict(n=int(round(c['n'] * G['length'])), hop=.01, dur=q['dur'], tracks={k: r(v) for k, v in X.items()}, pulses=dict(t=r(np.asarray(q['gci'], float) + .0012 * np.tanh(p['dt'])), Rd=r(sg(p['Rd'], .3, 2.7)), logA=r(p['logA'])),
        returnPhase=G['rp'], bar=G['bar'], floor=G['floor'], eq=r(q['P']['g']['eq'])), open(f'{sys.argv[3]}/{i}.json', 'w'))
