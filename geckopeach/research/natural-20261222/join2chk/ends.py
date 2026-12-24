"""Pitch at the end of each text, from the closure instants.   python3 ends.py <root> <voices>
For each seed: the end (median of the last 60 ms of voice) minus the lowest point of the last 0.6 s before it, and minus the median of the text; semitones. r = rises, f = falls."""
import json, sys, numpy as np
VC = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW M N NG L R W Y V DH Z ZH B D G JH DX'.split()); YN = ('q1', 'q2', 'q3')
def end(q, upto=None):
    g = np.array(q['gci']); T = np.diff(g); c = (g[1:] + g[:-1]) / 2; st = -12 * np.log2(T); ph = [p for p in q['phones'] if upto is None or p[2] <= upto + 1e-6]; m = np.zeros(len(c), bool)
    for p, a, b in ph:
        if p in VC: m |= (c >= a) & (c < b)
    c, st = c[m], st[m]; st = np.array([np.median(st[max(0, i - 2):i + 3]) for i in range(len(st))]); e = np.median(st[c > c[-1] - .06]); w = st[c > c[-1] - .6]; return e - w.min(), e - np.median(st), w.max() - w.min()
if __name__ == '__main__':
    R = {v: [json.load(open(f'{sys.argv[1]}/{v}/s{s}/info.json')) for s in range(4)] for v in sys.argv[2].split(',')}
    print('text   ' + '   '.join('%-46s' % (v + ': over lowest / over median, seeds 0-3') for v in R)); bad = {v: 0 for v in R}
    for i in R[next(iter(R))][0]:
        o = []
        for v in R:
            z = [end(r[i]) for r in R[v]]; up = [a > 2 and b > 0 for a, b, _ in z]; w = [u != (i in YN) for u in up]; bad[v] += sum(w); o.append(' '.join('%4.1f/%+5.1f%s' % (a, b, '!' if k else ' ') for (a, b, _), k in zip(z, w)))
        print('%-5s %s' % (i, '   '.join('%-46s' % x for x in o)))
    print('wrong ends (!), of 80:', bad)
    print('q6 before "or":'); 
    for v in R:
        z = []
        for r in R[v]: q = r['q6']; n = sum(k for _, k in q['words'][:6]); z.append(end(q, [p for p in q['phones'] if p[0] != '_'][n - 1][2]))
        print('  ', v, ' '.join('%.1f/%+.1f' % x[:2] for x in z))
