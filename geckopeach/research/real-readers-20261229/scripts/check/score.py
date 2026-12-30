"""Words of words.py: wrong words for each condition, paired difference to the old form, and the 74 words that differ in one sound.
  python3 score.py <texts.json> <pairs.json> <old>=<new> ... -- <result.json> ..."""
import json, re, sys, numpy as np
SAME = [s.split() for s in ['see sea c', 'sew so sow', 'some sum', 'sun son', 'shoe shoo', 'mass mas', 'base bass', 'vale veil vail', 'peace piece', 'peas pease', 'sell cell', 'sent cent scent', 'seat seed' * 0, 'very vary', 'fare fair', 'thin', 'race', 'tee tea t', 'key quay', 'pea pee p', 'sees seas seize', 'leased least', 'wait weight', 'pair pear pare', 'bare bear', 'neighbour neighbor', 'harbour harbor', 'grey gray', 'colour color', 'high hi', 'no know', 'new knew', 'to too two', 'four for', 'their there', 'by buy', 'right write', 'hole whole', 'chews choose', 'lynx links', 'sheik chic', 'jeep', 'wrote rote', 'shoot chute', 'ate eight', 'bee be b', 'dee d', 'zip', 'sioux sue', 'shoo shoe']]
rep = {w: s[0] for s in SAME for w in s}; NUM = dict(zip('0 1 2 3 4 5 6 7 8 9 10 11 12 90'.split(), 'zero one two three four five six seven eight nine ten eleven twelve ninety'.split()))
def words(t): return [rep.get(w, w) for w in re.sub(r"[^a-z0-9' ]", ' ', t.lower().replace('-', ' ')).replace("'", '').split() for w in [NUM.get(w, w)]]
def dist(a, b):
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1): p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != y))
    return d[-1]
if __name__ == '__main__':
    k = sys.argv.index('--'); T = json.load(open(sys.argv[1])); Pw = json.load(open(sys.argv[2]))['words']; C = [a.split('=') for a in sys.argv[3:k]]; R = {}
    for f in sys.argv[k + 1:]:
        for n, v in json.load(open(f)).items(): R[n] = v
    n = sum(len(words(t)) for t in T.values()); print('words in the texts', n)
    for o, w in C:
        if o not in R or w not in R: continue
        E = {f: {c: np.array([dist(words(T[i]), words(R[f][c][i])) for i in T]) for c in R[f]} for f in (o, w)}; print(f'{o} -> {w}'); tot = 0
        for c in R[o]: d = E[w][c] - E[o][c]; print('   %-9s wrong %4d -> %4d   difference %+4d, standard error %4.1f' % (c, E[o][c].sum(), E[w][c].sum(), d.sum(), d.std(ddof=1) * len(d) ** .5))
        d = sum(E[w][c] - E[o][c] for c in R[o] if c != 'clear'); print('   all noises: %+d, standard error %.1f, %.1f %% of the words' % (d.sum(), d.std(ddof=1) * len(d) ** .5, 100 * d.sum() / n / 6))
        for c in [c for c in ('clear 0', 'speech 5', 'speech 0') if 'w_see' in R[o].get(c, {})]:
            ok = {f: {a: rep.get(a, a) in words(R[f][c]['w_' + a]) for a in Pw} for f in (o, w)}; print('   74 words, %-9s right %d -> %d; lost: %s; won: %s' % (c, sum(ok[o].values()), sum(ok[w].values()), *[' '.join(f"{a}({' '.join(words(R[w][c]['w_' + a])[3:5])})" for a in Pw if ok[x][a] and not ok[y][a]) for x, y in ((o, w), (w, o))]))
