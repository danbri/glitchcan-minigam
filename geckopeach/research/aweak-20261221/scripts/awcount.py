"""Confusions of chosen function words, per run and voice: for each target word, tokens, misses, and what the judges
heard, split by position (sentence-initial / after a voiced sound / after a voiceless one; by the reference text).
  REPO=<repo> python3 -I awcount.py <run dir> [<run dir> ...] [--voices man,woman] [--words a,the,at,but,that] [--judges ...]
Run dirs: largeset style (manifest.json, hyp-<judge>.json). Alignment: function-20261221 fwerr.py (word Levenshtein).
Record: docs/geckopeach-aweak-20261221.md.
"""
import sys, os, json, collections, argparse
R = os.environ.get('REPO', os.getcwd()); sys.path.insert(0, os.path.join(R, 'geckopeach'))
from harness.text import normalise
ap = argparse.ArgumentParser(); ap.add_argument('dirs', nargs='+'); ap.add_argument('--voices', default='man,woman')
ap.add_argument('--words', default='a,the,at,in,but,that'); ap.add_argument('--judges', default='whisper-small,parakeet-tdt,moonshine-base,hubert-large')
a = ap.parse_args()
VL = set('ptkfsxhc')  # voiceless-final letters (rough: by spelling of the previous word's last letter)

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

W = a.words.split(',')
for d in a.dirs:
    M = json.load(open(os.path.join(d, 'manifest.json'))); S = M['sentences']
    for v in a.voices.split(','):
        C = {w: {pos: [0, 0, collections.Counter()] for pos in ('init', 'vcd', 'vls')} for w in W}; nj = 0
        for jn in a.judges.split(','):
            p = os.path.join(d, f'hyp-{jn}.json')
            if not os.path.exists(p): continue
            H = json.load(open(p))
            if v not in H: continue
            nj += 1
            for c, hs in H[v].items():
                for s, h in zip(S, hs):
                    r = normalise(s); st, sub = ops(r, normalise(h))
                    for i, w in enumerate(r):
                        if w not in C: continue
                        pos = 'init' if i == 0 else ('vls' if r[i-1][-1] in VL else 'vcd')
                        e = C[w][pos]; e[0] += 1
                        if st[i] != 'ok': e[1] += 1; e[2][sub[i] or '<del>'] += 1
        if not nj: continue
        print(f'== {os.path.basename(d.rstrip("/"))} {v} ({nj} judges)')
        for w in W:
            tot = [sum(C[w][p][k] for p in C[w]) for k in (0, 1)]
            if not tot[0]: continue
            allc = sum((C[w][p][2] for p in C[w]), collections.Counter())
            print(f'  {w:5s} {tot[1]:4d}/{tot[0]:<5d} ' + '  '.join(f'{p} {C[w][p][1]}/{C[w][p][0]}' for p in C[w]) + '  heard: ' + ', '.join(f'{k} {n}' for k, n in allc.most_common(5)))
