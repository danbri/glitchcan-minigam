"""Medial "a" (not the first word) right or not, per run and voice, split by the previous word's spelling: DN = ends in
d, n, de or ne (a /d n/ before the "a", roughly), VC = other voiced-looking ending, VL = voiceless-looking ending
(p t k f s x h c, as awcount.py). Also what the judges heard in its place. Word alignment: the ops() of awcount.py (copied).
  REPO=<repo> python3 -I acount.py <run dir> [...] [--voices man,woman] [--judges ...] [--word a]
Copy of research/dh2-20261221/scripts. Record: docs/geckopeach-avoiced-20261221.md.
"""
import sys, os, json, collections, argparse
R = os.environ.get('REPO', os.getcwd()); sys.path.insert(0, os.path.join(R, 'geckopeach'))
from harness.text import normalise
ap = argparse.ArgumentParser(); ap.add_argument('dirs', nargs='+'); ap.add_argument('--voices', default='man,woman')
ap.add_argument('--judges', default='whisper-small,parakeet-tdt,moonshine-base,hubert-large'); ap.add_argument('--word', default='a')
a = ap.parse_args()

def ops(r, h):
    n, m = len(r), len(h); D = [[0]*(m+1) for _ in range(n+1)]
    for i in range(n+1): D[i][0] = i
    for j in range(m+1): D[0][j] = j
    for i in range(1, n+1):
        for j in range(1, m+1): D[i][j] = min(D[i-1][j]+1, D[i][j-1]+1, D[i-1][j-1]+(r[i-1] != h[j-1]))
    st = ['ok']*n; sub = [None]*n; i, j = n, m
    while i > 0 or j > 0:
        if i > 0 and j > 0 and D[i][j] == D[i-1][j-1] + (r[i-1] != h[j-1]):
            if r[i-1] != h[j-1]: st[i-1] = 'sub'; sub[i-1] = h[j-1]
            i -= 1; j -= 1
        elif i > 0 and D[i][j] == D[i-1][j]+1: st[i-1] = 'del'; i -= 1
        else: j -= 1
    return st, sub

def cls(w):
    if w.endswith(('d', 'n', 'de', 'ne')): return 'DN'
    return 'VL' if w[-1] in 'ptkfsxhc' else 'VC'

for d in a.dirs:
    M = json.load(open(os.path.join(d, 'manifest.json'))); S = M['sentences']
    for v in a.voices.split(','):
        tot = collections.Counter(); miss = collections.Counter(); heard = collections.Counter()
        for j in a.judges.split(','):
            p = os.path.join(d, f'hyp-{j}.json')
            if not os.path.exists(p): continue
            H = json.load(open(p))
            if v not in H: continue
            for c in ('clean', 'tel'):
                if c not in H[v]: continue
                for i, s in enumerate(S):
                    r = normalise(s); h = normalise(H[v][c][i])
                    st, sub = ops(r, h)
                    for k, w in enumerate(r):
                        if w != a.word or k == 0: continue
                        q = cls(r[k-1]); tot[q] += 1; tot['all'] += 1
                        if st[k] != 'ok':
                            miss[q] += 1; miss['all'] += 1; heard[sub[k] or '-'] += 1
        print(f"{os.path.basename(d.rstrip('/'))} {v}: medial '{a.word}' missed {miss['all']}/{tot['all']}; "
              + ', '.join(f"{q} {miss[q]}/{tot[q]}" for q in ('DN', 'VC', 'VL')) + '; heard ' + ' '.join(f'{k}:{n}' for k, n in heard.most_common(6)))
