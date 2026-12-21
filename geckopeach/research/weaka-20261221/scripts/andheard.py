"""What the judges heard for "and a" (the words aligned to "and" and "a"), per voice, base run against a run.
  REPO=<repo> python3 -I andheard.py <base run> <run> [--voices ...] [--judges ...]   Record: docs/geckopeach-weaka-20261221.md."""
import sys, os, json, collections, argparse
R = os.environ.get('REPO', os.getcwd()); sys.path.insert(0, os.path.join(R, 'geckopeach'))
from harness.text import normalise
ap = argparse.ArgumentParser(); ap.add_argument('dirs', nargs='+'); ap.add_argument('--voices', default='man,woman,boy,girl')
ap.add_argument('--judges', default='parakeet-tdt,moonshine-base'); a = ap.parse_args()
def align(r, h):
    n, m = len(r), len(h); D = [[0]*(m+1) for _ in range(n+1)]
    for i in range(n+1): D[i][0] = i
    for j in range(m+1): D[0][j] = j
    for i in range(1, n+1):
        for j in range(1, m+1): D[i][j] = min(D[i-1][j]+1, D[i][j-1]+1, D[i-1][j-1]+(r[i-1] != h[j-1]))
    i, j, out = n, m, [None]*n
    while i > 0 or j > 0:
        if i > 0 and j > 0 and D[i][j] == D[i-1][j-1] + (r[i-1] != h[j-1]): out[i-1] = h[j-1]; i -= 1; j -= 1
        elif i > 0 and D[i][j] == D[i-1][j]+1: out[i-1] = '-'; i -= 1
        else: j -= 1
    return out
for d in a.dirs:
    S = json.load(open(os.path.join(d, 'manifest.json')))['sentences']
    for v in a.voices.split(','):
        c = collections.Counter()
        for jn in a.judges.split(','):
            H = json.load(open(os.path.join(d, f'hyp-{jn}.json')))[v]
            for cond in ('clean', 'tel'):
                for i, s in enumerate(S):
                    r = normalise(s)
                    for k in range(len(r) - 1):
                        if r[k] == 'and' and r[k+1] == 'a':
                            al = align(r, normalise(H[cond][i])); c[f'{al[k]} {al[k+1]}'] += 1
        print(os.path.basename(d.rstrip('/')), v, ' '.join(f'"{k}":{n}' for k, n in c.most_common(6)))
