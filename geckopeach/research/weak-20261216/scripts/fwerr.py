# python3 -I fwerr.py <dirA> <dirB> [judges] : per function word of the weak table, how often each judge gets it right
# (word-level Levenshtein alignment of normalised ref/hyp), A vs B; also total errors on words next to it.
import sys, os, json, collections
R = os.environ['REPO']; sys.path.insert(0, os.path.join(R, 'geckopeach'))
from harness.text import normalise
A, B = sys.argv[1:3]
J = (sys.argv[3] if len(sys.argv) > 3 else 'whisper-small,parakeet-tdt,moonshine-base,hubert-large').split(',')
FW = set('a an the and but that than his her your him them us at for from of to as some there can could have has had shall should must do does am are was were'.split())
def align(r, h):
    n, m = len(r), len(h); D = [[0]*(m+1) for _ in range(n+1)]
    for i in range(n+1): D[i][0] = i
    for j in range(m+1): D[0][j] = j
    for i in range(1, n+1):
        for j in range(1, m+1): D[i][j] = min(D[i-1][j]+1, D[i][j-1]+1, D[i-1][j-1]+(r[i-1] != h[j-1]))
    ok = [False]*n; i, j = n, m
    while i > 0 and j > 0:
        if D[i][j] == D[i-1][j-1] + (r[i-1] != h[j-1]): ok[i-1] = r[i-1] == h[j-1]; i -= 1; j -= 1
        elif D[i][j] == D[i-1][j]+1: i -= 1
        else: j -= 1
    return ok
M = json.load(open(os.path.join(A, 'manifest.json')))
res = collections.defaultdict(lambda: [0, 0, 0])  # word -> [n, okA, okB]
for j in J:
    try: HA = json.load(open(f'{A}/hyp-{j}.json')); HB = json.load(open(f'{B}/hyp-{j}.json'))
    except FileNotFoundError: continue
    for v in HA:
        if v not in HB: continue
        for c in HA[v]:
            for i, s in enumerate(M['sentences']):
                r = normalise(s); oa = align(r, normalise(HA[v][c][i])); ob = align(r, normalise(HB[v][c][i]))
                for k, w in enumerate(r):
                    key = w if w in FW else '(other)'
                    res[key][0] += 1; res[key][1] += oa[k]; res[key][2] += ob[k]
tot = [0, 0, 0]
for w, (n, a, b) in sorted(res.items(), key=lambda x: -x[1][0]):
    print(f'{w:8s} n={n:4d} wrong A {n-a:4d}  B {n-b:4d}  ({(n-b)-(n-a):+d})')
