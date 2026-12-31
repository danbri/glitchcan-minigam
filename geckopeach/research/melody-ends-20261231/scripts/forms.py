"""The trials of ../README.md, for one statement at a time: as the engine makes them (numbers of ../../melody-rule-20261231/data/even.json), in semitones round the middle of the person.
Module: statement(words' ends, of, accent, p, m, vote) ; make(name, q, who, P) ; P = the chosen numbers (../data/ends.json)."""
import json, os, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); EVEN = json.load(open(H + '/../../melody-rule-20261231/data/even.json')); J4 = np.arange(4) / 3; GROUPS = (8, 15, 999)
group = lambda n: next(k for k, g in enumerate(GROUPS) if n <= g)
class St:
    def __init__(s, ends, of, accent, p, m=None, vote=None): s.ends, s.of, s.accent, s.p, s.m, s.vote, s.n = ends, of, np.asarray(accent, bool), np.asarray(p, float), None if m is None else np.asarray(m, float), vote, len(of)
def raw(q, who, base, amount, start=1.):
    """-> the melody before the common width, and the numbers of this base"""
    n = EVEN[who][base]; v = q.p if base == 'p' else n['own'] * q.p + n['mean'] * q.m + n['shift']; L = q.n - 1; lev = np.zeros(q.n); mv = np.where(q.accent, n['strongMove'], n['otherMove']); cut = [i for i in range(L) if q.of[i] != q.of[i + 1] and q.ends[q.of[i]] == ',']; P = list(zip([0] + [c + 1 for c in cut], cut + [L])); lev += q.accent * n['strong']
    for i in range(min(3, q.n)): lev[i] += start * n['start'][i]
    for k, (a, b) in enumerate(P):
        if k:
            for i in range(1, min(3, b - a + 1)): lev[a + i] += n['afterComma'][i]
        if k < len(P) - 1: lev[b] += n['beforeComma']
        if len(P) > 1 and b > a: lev[a:b + 1] += n['line'] * (np.arange(b - a + 1) / (b - a) - .5)
    lev[L] += n['end']; mv[L] += n['endMove']; return v + amount * (lev[:, None] + mv[:, None] * (J4 - .5)), n
def even(q, who, base='mp', amount=1, wide=None, start=1.):
    if q.n < 2: return q.p.copy()
    u, n = raw(q, who, base, amount, start); f, d = wide or (n['%g' % amount]['wide'], n['%g' % amount]['down']); return n['middle'] + f * (u - n['middle'] - d)
move = lambda y: y[3] - y[0]
def cap(z, p, most=None):
    """the last syllable not more upward than `most` (usual: level, or the rise of p); its start stays"""
    z = z.copy(); own = max(0, move(p[-1])) if most is None else most; over = move(z[-1]) - own
    if over > 0: z[-1] -= over * J4
    return z
