"""Speech of Kokoro -> data of a person in the form of ../../natural-20261222/speakers/make.py and mdata.py, so that the network and the engine can use it.
  python3 person.py <say.pkl> <out.pkl> [--procs 4] [--shift s]
Phone times: labels.py. Pulse instants: instants(). Planner tracks: ctrl/plantracks.mjs. Releases: mdata.rels. --shift: the pitch feature is moved so that its median is that of bdl; without it the shift is measured here and printed.
Prints how well the pulse instants agree with Kokoro's own pitch."""
import inspect, json, os, pickle, subprocess, sys, tempfile
os.environ.setdefault('OMP_NUM_THREADS', '1'); os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
import numpy as np
from multiprocessing import Pool
H = os.path.dirname(os.path.abspath(__file__)); N = H + '/../../natural-20261222'; sys.path[:0] = [N + '/ctrl', N + '/pros', N + '/diff/scripts', N + '/speakers']
from cdata import features, words_of, close
from mdata import rels, release
import epochs as E
W_, S_T, S_G = 100, .01, .0005
_ns = dict(vars(E)); exec(inspect.getsource(E.epochs).replace('6 * np.log(dT)', f'{W_} * np.log(dT)'), _ns)
def instants(d, x, sgn):
    """Pulse instants of Kokoro's sound: his own pitch gives the periods (1 % free), the peaks of the residual give the phase (0.5 ms free). epochs.py alone finds only 55 % of the periods inside half a semitone of that pitch: his voice is noisy."""
    hz = np.array(d['hz']); tk = (np.arange(len(hz)) + .5) * .0125 - .004; on = hz > 0; n = int(len(x) / 160); t = np.arange(n) * .01; f = np.where(np.interp(t, tk, on.astype(float)) > .5, np.interp(t, tk[on], hz[on]), 0.)
    _ns['yin'] = lambda _: f; g, v, _, s = _ns['epochs'](x, sgn); h = g.copy(); i = 0
    while i < len(g):
        if not v[i]: i += 1; continue
        j = i
        while j + 1 < len(g) and v[j + 1]: j += 1
        m = j - i + 1
        if m >= 4:
            q = g[i:j + 1]; T = 1 / np.interp((q[1:] + q[:-1]) / 2, tk[on], hz[on]); D = np.diff(np.eye(m), axis=0); u = np.ones(m); wT = 1 / (S_T * T) ** 2
            for _ in range(8): A = D.T @ (wT[:, None] * D) + np.diag(u) / S_G ** 2; z = np.linalg.solve(A, D.T @ (wT * T) + u * q / S_G ** 2); u = 1 / np.maximum(1, np.abs(z - q) / S_G)
            h[i:j + 1] = z
        i = j + 1
    k = np.where(v > 0)[0]
    if k[0]: h[:k[0] + 1] = np.linspace(h[0], h[k[0]], k[0] + 1)
    for a, b in zip(k[:-1], k[1:]):
        if b - a > 1: h[a:b + 1] = np.linspace(h[a], h[b], b - a + 1)
    if k[-1] < len(h) - 1: h[k[-1]:] = np.linspace(h[k[-1]], h[-1], len(h) - k[-1])
    return h, v, s, np.abs(h - g)[v > 0]
def text_of(d): return ' '.join(w['text'] + ('' if k + 1 < len(p['words']) else p['end']) for p in d['phrases'] for k, w in enumerate(p['words']))
def ref(i, d):
    W = [w['text'] for p in d['phrases'] for w in p['words']]; hz = np.array(d['hz']); return dict(id=i, text=d['text'], phrased=text_of(d), phones=[dict(p=p, t0=a, t1=b, word=W[w]) for p, w, a, b in zip(d['p'], d['w'], d['t0'], d['t1'])], f0=[[round((k + .5) * .0125 - .004, 4), float(v)] for k, v in enumerate(hz)])
def plans(L):
    with tempfile.TemporaryDirectory() as t:
        json.dump(L, open(t + '/r.json', 'w')); q = subprocess.run(['node', N + '/ctrl/plantracks.mjs', t + '/r.json', t + '/p.json'], capture_output=True, text=True); assert q.returncode == 0, q.stderr[-600:]; return json.load(open(t + '/p.json'))
def one(a):
    i, d, P = a
    try:
        x = d['x'].astype(float); dur = len(x) / 16000; e = np.sqrt(np.convolve(x ** 2, np.ones(400) / 400, 'same')); h, v, sg, mv = instants(d, x / np.abs(x).max() * .5, SGN); y = x * .08 / np.sqrt(np.mean(x[e > e.max() * .05] ** 2))
        if np.diff(h).min() < .0015 or not np.isfinite(h).all(): return i, None, 'order of the instants', None
        al, t = [], 0.
        for k, (p, a0, a1) in enumerate(zip(d['p'], d['t0'], d['t1'])):
            if a0 - t > .02 or not k: al.append(['_', [t, t, a0, a0], -1])
            elif al: a0 = t
            al.append([p, [a0, 0, 0, a1], k]); t = a1
        al.append(['_', [t, t, max(dur, t + .02), max(dur, t + .02)], -1]); al = close(al); r = ref(i, d); idx, flt, pr = features(al, words_of(P, r), h, v, P, dur); o = dict(x=y.astype(np.float32), dur=dur, idx=idx, flt=flt, pr=pr, gci=h, vo=v, al=al, polarity=sg, moved=mv)
        k = (v[:-1] > 0) & (v[1:] > 0); tm = ((h[1:] + h[:-1]) / 2)[k]; hz = np.array(d['hz']); tk = (np.arange(len(hz)) + .5) * .0125 - .004; on = hz > 0; j = np.clip(np.searchsorted(tk, tm), 1, len(tk) - 1); ok = on[j] & on[j - 1]; st = 12 * np.log2(1 / np.diff(h)[k][ok] / np.interp(tm[ok], tk[on], hz[on]))
        # share of the time that Kokoro calls voiced and that has pulses
        vt = np.interp(tk[on], np.r_[-1, tm], np.r_[0, np.ones(len(tm))]) if len(tm) else np.zeros(on.sum()); near = np.array([np.abs(tm - t).min() < .0125 if len(tm) else False for t in tk[on]])
        rel, _ = rels(o); return i, {**o, 'rel': rel, 'flt0': flt}, st, near
    except Exception as z: return i, None, str(z)[:90], None
SGN = None
def build(D, procs=4, shift=None, log=print):
    """{id: fields of say.py} -> {id: fields of mdata}, shift"""
    global SGN; ids = list(D); R = [ref(i, D[i]) for i in ids]; pool = Pool(procs); P = {}; [P.update(q) for q in pool.map(plans, [R[k::procs] for k in range(procs) if R[k::procs]])]; pool.close()
    if SGN is None:
        SGN = 1  # the skew of the residual gives no clear polarity (8 to 7 in 15 texts); magnitudes do not depend on it
    pool = Pool(procs); O, S, V, bad = {}, [], [], {}
    for i, o, st, near in pool.imap(one, [(i, D[i], P[i]) for i in ids if i in P], 4):
        if o is None: bad[i] = st; continue
        O[i] = o; S.append(st); V.append(near)
    pool.close(); S, V = np.concatenate(S), np.concatenate(V); med = float(np.median(np.concatenate([o['flt0'][:, 12] for o in O.values()])))
    if shift is None: shift = med - BDLMED()
    for o in O.values(): f = o.pop('flt0').copy(); f[:, 12] -= shift; o['flt'] = np.concatenate([f, release(o['rel'], len(f))], 1).astype(np.float32); o['x'] = o['x'] * SGN; o['speaker'] = 'mic'; o['split'] = 'train'
    log(len(O), 'texts, %.1f min;' % (sum(o['dur'] for o in O.values()) / 60), 'no plan', len(ids) - len(P), 'faults', bad); log('pulses against Kokoro\'s pitch: inside 0.5 semitone %.1f %%, over 3 semitones %.1f %%, median %+.2f; share of the voiced time with pulses %.1f %%; median pitch %.1f Hz, shift %.4f; moved from the residual peaks: median %.2f ms, 90 %% %.2f ms' % (100 * np.mean(np.abs(S) < .5), 100 * np.mean(np.abs(S) > 3), np.median(S), 100 * V.mean(), 120 * np.exp(.25 * med), shift, *(1e3 * np.percentile(np.concatenate([o['moved'] for o in O.values()]), [50, 90])))); return O, shift
def BDLMED(): D = pickle.load(open('/home/user/wt-diff-dl/r3spk/data/bdl.pkl', 'rb')); return float(np.median(np.concatenate([d['flt'][:, 12] for i, d in D.items() if i[4:] <= 'b0148' and d['split'] == 'train'])))
if __name__ == '__main__':
    A = sys.argv; D = pickle.load(open(A[1], 'rb')); O, s = build(D, int(A[A.index('--procs') + 1]) if '--procs' in A else 4, float(A[A.index('--shift') + 1]) if '--shift' in A else None); pickle.dump(dict(D=O, shift=s), open(A[2], 'wb'), protocol=4)
