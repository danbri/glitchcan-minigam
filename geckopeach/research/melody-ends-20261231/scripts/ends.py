"""make(name, statement, who): the trials of ../README.md.   python3 ends.py <table> <dump F> <dump M>      chooses the numbers of `line` and `vote` on dev.clean -> ../data/ends.json"""
import json, os, sys, numpy as np; from forms import *
FILE = os.path.dirname(os.path.abspath(__file__)) + '/../data/ends.json'; NUM = json.load(open(FILE)) if os.path.exists(FILE) else {}
WIDE7 = {w: (1 + .7 * (EVEN[w]['mp']['1']['wide'] - 1), .7 * EVEN[w]['mp']['1']['down']) for w in EVEN}
SHORT = 3 # statements of one to three words: the corrections of the start and of the end lie on top of each other there; `c5cap` is the nearest to the readers (shape.py)
WHAT = os.environ.get('SHORTAS', 'c5cap')
def line(z, a, b): z = z.copy(); e = z[-1]; z[-1] = e.mean() + (e - e.mean()) + (a + (b - 1) * move(e)) * (J4 - .5); return z
def vote(z, q, limit, rise):
    if q.vote <= limit: # not up: under 2 semitones over the lowest point of the last two syllables, or the rise that today's melody has
        z = cap(z, q.p); most = max(1.9, q.p[-1, 3] - q.p[-2:].min()); over = lambda: z[-1, 3] - z[-2:].min() - most
        if over() > 0 and q.n > 1: z[-1] -= min(over(), max(0, z[-1].min() - z[-2].min())) # as a whole, not lower than the lowest point before it
        for _ in range(4):
            if over() > 0: z[-1] -= over() / (1 - z[-1].argmin() / 3 if z[-1].min() <= z[-2].min() and z[-1].argmin() < 3 else 1) * J4
        return z
    z = z.copy(); z[-1] += max(0, rise - move(z[-1])) * (J4 - .5); return z
def make(name, q, who, num=None):
    num = num or NUM
    if q.n < 2 or name == 'today': return q.p.copy()
    if len(q.ends) <= SHORT and name not in ('c5', 'mpc1') and WHAT: name = WHAT
    if name == 'c5': return even(q, who, 'p', .5)
    if name == 'c5cap': return cap(even(q, who, 'p', .5), q.p)
    if name == 'cap7': return cap(even(q, who, 'mp', .7, WIDE7[who]), q.p)
    if name == 'pend': z = q.p.copy(); n = EVEN[who]['p']; z[-1] += n['end'] + n['endMove'] * (J4 - .5); return cap(z, q.p)
    z = even(q, who)
    if name == 'mpc1': return z
    if name == 'cap': return cap(z, q.p)
    if name == 'line': return line(z, *num[who]['line'][group(q.n)])
    if name == 'vote': return vote(z, q, *num[who]['vote'][group(q.n)])
    raise ValueError(name)
if __name__ == '__main__':
    from tables import Table; from trial import dump, one
    T = Table(sys.argv[1]); F = T.first; O = {}
    for f, who in zip(sys.argv[2:4], ('woman', 'man')):
        R = []
        for i, _, q in dump(f):
            a, b = F[int(i)], F[int(i) + 1]; r = one(np.where(T.o[a:b] > 0, T.y[a:b], np.nan)) if b - a > 1 else None
            if r and len(q.ends) > SHORT: R.append((group(b - a), r, even(q, who), q))
        O[who] = dict(line=[], vote=[])
        for g in range(len(GROUPS)):
            S = [r for r in R if r[0] == g]; goal = np.mean([r[1][0] for r in S]); want = np.mean([r[1][1] for r in S]); mv = np.array([move(r[2][-1]) for r in S]); best = None
            for b in np.arange(0, 1.51, .05): a = want - b * mv.mean(); s = np.mean([one(line(r[2], a, b))[0] for r in S]); best = min(best or (9,), (abs(s - goal), a, b, s))
            O[who]['line'].append([round(float(v), 2) for v in best[1:3]]); rise = float(np.median([r[1][1] for r in S if r[1][0]])); bv = None
            for l in np.arange(0, 33) / 32: s = np.mean([one(vote(r[2], r[3], l, rise))[0] for r in S]); bv = min(bv or (9,), (abs(s - goal), l, s))
            O[who]['vote'].append([float(bv[1]), round(rise, 2)]); print(who, g, len(S), f'readers up {goal:.2f}, movement {want:+.2f}, mpc1 {np.mean([one(r[2])[0] for r in S]):.2f} {mv.mean():+.2f} SD {mv.std():.1f} (readers {np.std([r[1][1] for r in S]):.1f}) | line a {best[1]:+.2f} b {best[2]:.2f}: {best[3]:.2f} | vote over {bv[1]:.2f}, rise {rise:.1f}: {bv[2]:.2f}; votes over it {np.mean([r[3].vote > bv[1] for r in S]):.2f}')
    json.dump(O, open(FILE, 'w'), indent=1)
