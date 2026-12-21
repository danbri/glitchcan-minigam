"""Word misses by position in the sentence (first word, middle words, last word), base run against a variant run,
four judges x clean/tel. A reference word counts as missed when the word-level alignment (Levenshtein on words) does
not match it to the same word. Record: docs/geckopeach-pitch-20261221.md.
  REPO=<repo> python3 -I position.py <base run> <run> <voice> [judges]
"""
import sys, os, json
R = os.environ.get('REPO', os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../..')))
sys.path.insert(0, os.path.join(R, 'geckopeach'))
from harness.text import normalise

def matched(ref, hyp):
    n, m = len(ref), len(hyp)
    D = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(n + 1): D[i][0] = i
    for j in range(m + 1): D[0][j] = j
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            D[i][j] = min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (ref[i - 1] != hyp[j - 1]))
    ok = [False] * n; i, j = n, m
    while i > 0 and j > 0:
        if D[i][j] == D[i - 1][j - 1] + (ref[i - 1] != hyp[j - 1]):
            ok[i - 1] = ref[i - 1] == hyp[j - 1]; i -= 1; j -= 1
        elif D[i][j] == D[i - 1][j] + 1: i -= 1
        else: j -= 1
    return ok

def count(d, v, J):
    M = json.load(open(os.path.join(d, 'manifest.json')))
    tot = {'first': [0, 0], 'middle': [0, 0], 'last': [0, 0]}
    for j in J:
        p = os.path.join(d, f'hyp-{j}.json')
        if not os.path.exists(p): continue
        H = json.load(open(p))
        if v not in H: continue
        for c in ['clean', 'tel']:
            for s, h in zip(M['sentences'], H[v][c]):
                r = normalise(s).split() if isinstance(normalise(s), str) else normalise(s)
                y = normalise(h).split() if isinstance(normalise(h), str) else normalise(h)
                ok = matched(r, y)
                for k, o in enumerate(ok):
                    pos = 'first' if k == 0 else 'last' if k == len(ok) - 1 else 'middle'
                    tot[pos][0] += not o; tot[pos][1] += 1
    return tot

if __name__ == '__main__':
    A, B, v = sys.argv[1:4]
    J = (sys.argv[4] if len(sys.argv) > 4 else 'whisper-small,parakeet-tdt,moonshine-base,hubert-large').split(',')
    a, b = count(A, v, J), count(B, v, J)
    print(f'{v}: misses / words, judges {",".join(J)} x clean, tel')
    for pos in ['first', 'middle', 'last']:
        print(f'  {pos:6s} {a[pos][0]:5d} -> {b[pos][0]:5d}  of {a[pos][1]}')
