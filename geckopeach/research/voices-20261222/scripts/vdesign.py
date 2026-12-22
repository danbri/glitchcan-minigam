"""The random design of docs/geckopeach-loss-20261221.md for one voice and start setting: every render moves ALL knobs by +- A steps
(random signs), in pairs of opposite sign; two noise seeds, one for each pair. No ACOUSTIC knobs, no tract length.
  python3 vdesign.py table <voice> <start.json>          -> <work>/design-<voice>.json {start, steps, map, phones}
  python3 vdesign.py base <k/n> <voice>                  the start setting on the design sentences
  python3 vdesign.py run <k/n> <voice> <rounds a-b>      -> <work>/pairs-<voice>-<k>.jsonl {i, r, seed, f: [fp+, fp-]}"""
import json, os, subprocess, sys, time
import numpy as np
import common as c
A = 0.4; MS = ['w2v2-base|clean|w', 'w2v2-base|tel|w', 'utmos22']
EXTRA = {'VOICE.openR': (0.1, 0, 0.9), 'VOICE.aspiration': (0.015, 0, 0.16), 'VOICE.fricLevel': (0.25, 0.8, 3), 'VOICE.wall': (0.4, 0.4, 4), 'VOWEL_KNOBS.aPreC': (0.072, 0.35, 1.3), 'VOWEL_KNOBS.aPreVL': (0.072, 0.35, 1.3)}

def steps(voice, start):
    """{knob: [value at the start, minus, plus, lo, hi]}: the man's step sizes (equal audible change), a voice field in proportion."""
    o = {}
    for k, (m0, a, b, lo, hi) in {**c.STEPS, **{k: (None, None, None, lo, hi) for k, (h, lo, hi) in EXTRA.items()}}.items():
        if c.part(k) is None: continue
        v, now = c.value(voice, k, start), c.value(voice, k, {})
        if v is None or (k in EXTRA and not now): continue
        if now == 0 and m0 not in (0, None): continue  # a rule that is off in this voice stays off
        h = EXTRA[k][0] if k in EXTRA else max(x for x in (None if b is None else b - m0, None if a is None else m0 - a) if x is not None)
        if k.startswith('VOICE.') and k not in EXTRA: q = now / m0; h, lo, hi = h * q, lo * q, hi * q
        lo, hi = min(lo, v), max(hi, v); a, b = max(lo, v - h), min(hi, v + h)
        o[k] = [v, None if v - a < 0.3 * h else a, None if b - v < 0.3 * h else b, lo, hi]
    return o

def load(voice): return json.load(open(os.path.join(c.WORK, 'design-%s.json' % voice)))
def signs(r, i, K): return np.random.default_rng([r, i, 20261222]).choice([-1, 1], K)
def seed(r, i): return 7 + (r + i) % 2
def setting(D, s, a):
    o = dict(D['start'])
    for (k, (v, lo, hi, _, _)), q in zip(D['steps'].items(), s):
        x = hi if q > 0 else lo
        if x is not None: o[k] = v + a * (x - v)
    return o

if __name__ == '__main__':
    if sys.argv[1] == 'table':
        voice, start = sys.argv[2], json.load(open(sys.argv[3])); S = c.SETS['design']; T = steps(voice, start); t0 = time.time()
        j, o = (os.path.join(c.WORK, 'wm-%s-%s.json' % (voice, x)) for x in ('in', 'out')); json.dump({'voice': voice, 'start': start, 'steps': T, 'sentences': S}, open(j, 'w'))
        subprocess.run(['node', os.path.join(c.H, 'wordmap.mjs'), j, o], check=True); M = json.load(open(o))
        live = {k: np.mean([m == '*' or '1' in m for m in M['map'][k]]) for k in T}; off = [k for k in T if live[k] < 0.03 or k in M['dead']]
        for k in off: del T[k]; del M['map'][k]
        json.dump({'voice': voice, 'start': start, 'steps': T, 'map': M['map'], 'phones': M['phones'], 'left out': off}, open(os.path.join(c.WORK, 'design-%s.json' % voice), 'w'))
        print(voice, len(T), 'knobs; no effect:', off, '; one-sided:', [k for k, t in T.items() if None in t], round(time.time() - t0), 's')
        sys.exit()
    if sys.argv[1] == 'base':  # the start setting itself on the design sentences (level and curvature)
        k, n = map(int, sys.argv[2].split('/')); voice = sys.argv[3]; D = load(voice); R = c.lossrun.Runner('d%d' % k, voice)
        for i, t in enumerate(c.SETS['design']):
            if i % n == k: R.eval(D['start'], t, MS, seed(0, i))
        print(voice, 'base done', flush=True); sys.exit()
    k, n = map(int, sys.argv[2].split('/')); voice = sys.argv[3]; r0, r1 = map(int, sys.argv[4].split('-')); D = load(voice); S = c.SETS['design']
    R = c.lossrun.Runner('d%d' % k, voice); P = os.path.join(c.WORK, 'pairs-%s-%d.jsonl' % (voice, k)); t0 = time.time()
    done = {(d['r'], d['i']) for d in map(json.loads, open(P))} if os.path.exists(P) else set()
    for r in range(r0, r1):
        for i, t in enumerate(S):
            if i % n != k or (r, i) in done: continue
            s = signs(r, i, len(D['steps'])); f = [R.eval(setting(D, g * s, A), t, MS, seed(r, i))[0] for g in (1, -1)]
            with open(P, 'a') as h: h.write(json.dumps({'v': voice, 'i': i, 'r': r, 'seed': seed(r, i), 'f': f}) + '\n')
        print(voice, 'round', r, round(time.time() - t0), 's', flush=True)
