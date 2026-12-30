"""Forms against the goal.   python3 trial.py <goal.json> <folder of say.sh> <forms ...>      SHOW='V: L ...'   GOAL=p|l|goal
Each value: our middle less the goal, dB (levels of check/levels.py). * = outside the range of both kinds of recording. weak, loud: 5 and 95 % of the loudness of single sounds against all single sounds of the readers (the nearer of the two kinds)."""
import glob, json, os, sys, numpy as np; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../real-readers-20261229/scripts/check')
from levels import person, E; from lay import ours; from goal import tab
def measure(d, texts=None):
    return person({i: ours(d, i) for i in sorted(os.path.basename(f)[:-4] for f in glob.glob(d + '/*.wav')) if texts is None or i in texts})
def show(name, r, G, kinds):
    t = tab(r['sounds']); g = os.environ.get('GOAL', 'goal'); print('\n%-14s' % name + ''.join('%6g' % (e / 1000) for e in E[:-1]) + '  loud   weak  loud   | over 1 2 4 8 kHz', r['over'])
    for k in kinds:
        if k not in t or k not in G['goal']: continue
        m = np.median(t[k], 0); c = np.array(G[g][k] if g == 'goal' else G[g][k]['middle']); R = [G[p][k] for p in 'pl' if k in G[p]]; s = ''
        for j in range(14):
            Q = R[:1] if j in (11, 12) else R; out = all(m[j] > q['high'][j] + .05 or m[j] < q['low'][j] - .05 for q in Q); s += '%5.0f%s' % (m[j] - c[j], '*' if out and abs(m[j] - c[j]) >= 3 else ' ')
        w = max(np.quantile(t[k][:, 13], .05) - q['weak'] for q in R); l = min(np.quantile(t[k][:, 13], .95) - q['loud'] for q in R); print('  %-4s%4d    ' % (k, len(t[k])) + s + '%7.1f%6.1f' % (w, l))
if __name__ == '__main__':
    G = json.load(open(sys.argv[1])); K = os.environ.get('SHOW', 'V: L R W M N NG G V DH S SH Z F T+ T- K+ K-').split()
    for n in sys.argv[3:]: show(n, measure(f'{sys.argv[2]}/{n}'), G, K)
