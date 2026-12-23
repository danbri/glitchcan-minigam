"""From text only: phone times and pitch of our planner (textplan.mjs), mouth and source from the network.  python3 fromtext.py <text.json> <best.pkl> <out folder> [<id,id>]
No value comes from a recording. Periods get 0.6 % jitter, as in the live man."""
import sys, json, os, pickle
from net import *
from cdata import features, words_of
from render import renderer
import soundfile as sf
if __name__ == '__main__':
    P = json.load(open(sys.argv[1])); q = pickle.load(open(sys.argv[2], 'rb')); out = sys.argv[3]; os.makedirs(out, exist_ok=True); a = q['args']; c = M.Const('/home/user/wt-diff-dl/js/js.json'); go = renderer(c, jax.tree.map(jnp.asarray, q['SH']), dict(sm=tuple(int(v) for v in a['sm'].split(',')), resid=not a['noresid']), T=700); rng = np.random.default_rng(0)
    for i in (sys.argv[4].split(',') if len(sys.argv) > 4 else P):
        p = P[i]; dur = p['dur']; f0 = np.array(p['f0']); g = [0.]
        while g[-1] < dur + .02: g.append(g[-1] + (1 + .006 * rng.normal()) / np.interp(g[-1], np.arange(len(f0)) * .01, f0))
        al = []; e = 0.
        for k, s in enumerate(p['phones']):
            if s['t0'] - e > .02: al.append(['_', [e, e, s['t0'], s['t0']], -1])
            al.append([s['p'], [s['t0'], 0, 0, s['t1']], k]); e = s['t1']
        if dur - e > .02: al.append(['_', [e, e, dur, dur], -1])
        for z in al:
            if z[0] == 'AX': z[0] = 'AH'
        idx, flt, pr = features(al, words_of(p, dict(phones=p['phones'], id=i)), np.array(g), None, p, dur); y, _ = go(dict(idx=idx, flt=flt, pr=pr, gci=np.array(g), dur=dur)); sf.write(f'{out}/{i}.wav', np.clip(y, -1, 1), 16000)
