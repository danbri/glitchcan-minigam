"""Step 3, the map by a random design (simultaneous perturbation): every render moves ALL live knobs at once by +- A steps
(random signs), in antithetic pairs, so each render informs every knob. A regression of the pair differences on the signs
gives every slope at the same time (rmap-report.py). Finite differences of one knob at a time spend 2 renders per knob and
sentence and each difference carries the full render-noise (the loss moves by about 0.12 per sentence for a new noise seed).
  python3 rdesign.py <shard> <of> <rounds> [A]     one round = one pair on each of 100 screen sentences.
One-sided knobs (at a hard end of the range): on in one member of the pair, at its present value in the other.
Out: <WORK>/pairs-<shard>.jsonl {i, r, A, f: [fp+, fp-]}; signs are rebuilt from (r, i) with signs()."""
import json, os, sys, time
import numpy as np
import lossrun, sets
SENT = sets.MAP + sets.VAL[40:] + sets._o[110:]  # 100; the 50 LINE sentences stay out
MS = ['w2v2-base|clean|w', 'w2v2-base|tel|w', 'utmos22']

DROP = ('RATE_KNOBS.pause',)  # after the last phrase only silence

def knobs(scaled=True):
    """{knob: [value, minus, plus, lo, hi]}: the live knobs with steps of about equal audibility: the 8 % step times
    2 dB / (its local log-mel change, audible.py), between x0.5 and x3, cut at the range ends. Timing knobs keep 8 %."""
    p = os.path.join(lossrun.WORK, 'steps.json')
    if scaled and os.path.exists(p): return json.load(open(p))
    T = json.load(open(os.path.join(lossrun.WORK, 'knobtable.json'))); live = json.load(open(os.path.join(lossrun.WORK, 'live.json')))
    T = {k: t for k, t in T.items() if live[k] >= 0.03 and k not in DROP}
    if not scaled: return T
    aud = {**json.load(open(os.path.join(lossrun.WORK, 'aud-0.json'))), **json.load(open(os.path.join(lossrun.WORK, 'aud-1.json')))}
    o = {}
    for k, (v, a, b, lo, hi) in T.items():
        d, _, dt = aud[k]
        m = 1 if dt > 0.002 else float(np.clip(2 / max(d, 0.01), 0.5, 3))
        h = m * (0.05 if k.startswith('SHAPE') and not k.endswith('.4') else 0.15 if k.startswith('SHAPE') else 0.08 * (hi - lo))
        a, b = max(lo, v - h), min(hi, v + h)
        o[k] = [v, None if v - a < 0.3 * h else a, None if b - v < 0.3 * h else b, lo, hi]
    json.dump(o, open(p, 'w'), indent=0)
    return o

def signs(r, i, K):
    return np.random.default_rng([r, i, 20261221]).choice([-1, 1], K)

def setting(T, s, A):
    """Knob values for the sign vector s; one-sided knobs move only where the sign points into the range."""
    o = {}
    for (k, (v, a, b, lo, hi)), q in zip(T.items(), s):
        x = b if q > 0 else a
        if x is not None: o[k] = v + A * (x - v)
    return o

if __name__ == '__main__':
    k, n, rounds = int(sys.argv[1]), int(sys.argv[2]), [int(x) for x in sys.argv[3].split('-')]
    A = float(sys.argv[4]) if len(sys.argv) > 4 else 0.5
    T = knobs(); R = lossrun.Runner('r%d' % k)
    path = os.path.join(lossrun.WORK, 'pairs-%d.jsonl' % k)
    done = {(d['r'], d['i'], d['A']) for d in map(json.loads, open(path))} if os.path.exists(path) else set()
    t0 = time.time()
    if k == 0: print(len(T), 'knobs', flush=True)
    for r in range(rounds[0], rounds[1]):
        for q, i in enumerate(SENT):
            if q % n != k or (r, i, A) in done: continue
            s = signs(r, i, len(T)); f = []
            for sg in (1, -1): f.append(R.eval(setting(T, sg * s, A), sets.S150[i], MS)[0])
            with open(path, 'a') as h: h.write(json.dumps({'i': i, 'r': r, 'A': A, 'f': f}) + '\n')
        print('round', r, round(time.time() - t0), flush=True)
