"""Speak with the controller network at given phone times and closure instants. The network file is an argument, so a newer one in the same format can take its place.
  python3 say.py <pros.json> <out folder> [--net best.pkl] [--ids file] [--save feats.pkl]        pros.json: {id: {text, phrased, phones: [{p, t0, t1}], gci: [s], dur}}  (no recording)
  python3 say.py --rec <out folder> [...]                                                      the times and the pitch of the recording (data.pkl), same renderer
Planner tracks at these times: front.mjs --tracks. Gaps of more than 20 ms between two phones become silence."""
import sys, os, json, argparse, pickle, subprocess, tempfile
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../ctrl', H + '/../diff/scripts']; W = '/home/user/wt-diff-dl/'
import numpy as np
def segments(ph, dur):
    al = []; e = 0.
    for i, p in enumerate(ph):
        if p['t0'] - e > .02: al.append(['_', [e, e, p['t0'], p['t0']], -1])
        elif al: al[-1][1][3] = p['t0']
        al.append([p['p'], [p['t0'] if p['t0'] - e > .02 or al else 0., 0, 0, p['t1']], i]); e = p['t1']
    if dur - e > .02: al.append(['_', [e, e, dur, dur], -1])
    return al
def assemble(J, tracks=None):
    """-> the data entries of cdata.py without the recording"""
    from cdata import features, words_of
    if tracks is None:
        with tempfile.TemporaryDirectory() as t:
            json.dump({i: dict(text=r['text'], phrased=r.get('phrased', r['text']), phones=r['phones']) for i, r in J.items()}, open(t + '/a.json', 'w')); subprocess.run(['nice', '-n', '10', 'node', H + '/front.mjs', '--tracks', t + '/a.json', t + '/b.json'], check=True); tracks = json.load(open(t + '/b.json'))
    D = {}
    for i, r in J.items():
        al = segments(r['phones'], r['dur']); g = np.array(r['gci']); idx, flt, pr = features(al, words_of(tracks[i], dict(id=i, phones=r['phones'])), g, None, tracks[i], r['dur']); D[i] = dict(dur=r['dur'], idx=idx, flt=flt, pr=pr, gci=g, al=al)
    return D
if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('pros'); ap.add_argument('out', nargs='?'); ap.add_argument('--rec', action='store_true'); ap.add_argument('--net', default=H + '/../ctrl/nets/n400.pkl'); ap.add_argument('--ids'); ap.add_argument('--save'); a = ap.parse_args(); ids = open(a.ids).read().split() if a.ids else None
    if a.rec: a.out = a.pros; D = pickle.load(open(W + 'ctrl/data.pkl', 'rb'))
    elif a.pros.endswith('.pkl'): D = pickle.load(open(a.pros, 'rb'))
    else: J = json.load(open(a.pros)); D = assemble({i: r for i, r in J.items() if ids is None or i in ids})
    if a.save: pickle.dump(D, open(a.save, 'wb'))
    from net import *; from render import renderer; import soundfile as sf
    q = pickle.load(open(a.net, 'rb')); b = q['args']; T = 480 if max(D[i]['dur'] for i in (ids or D)) < 4.7 else 640; c = M.Const(W + 'js/js.json'); go = renderer(c, jax.tree.map(jnp.asarray, q['SH']), dict(sm=tuple(int(v) for v in b['sm'].split(',')), resid=not b['noresid']), T=T); os.makedirs(a.out, exist_ok=True)
    for i in (ids or D):
        if D[i]['dur'] > T / 100 - .05: print('too long for the renderer', i, D[i]['dur']); continue
        y, _ = go(D[i]); sf.write(f'{a.out}/{i}.wav', np.clip(y, -1, 1), 16000)
