# /l r/ word errors: share of reference words that contain /l/ or /r/ (CMUdict, first entry) that a judge misses
# (substituted or deleted in a word-level Levenshtein alignment), against the other words, per judge and condition.
#   python3 -I lrwords.py <repo> <dir> [<dir2> ...]  [VOICES=man] [JUDGES=whisper-small,parakeet-tdt,...]
# Prints one row per dir: /l r/ miss %, other miss %, and counts; plus per judge x condition. --json writes <dir>/lrwords.json.
import sys, os, json
repo = sys.argv[1]
dirs = [a for a in sys.argv[2:] if not a.startswith('--')]
sys.path.insert(0, os.path.join(repo, 'geckopeach'))
from harness.text import normalise
LEX = {}
for line in open(os.path.join(repo, 'geckopeach/data/cmudict.txt')):
    p = line.split()
    if p and '(' not in p[0]: LEX.setdefault(p[0].replace("'", ''), [x.rstrip('012') for x in p[1:]])
def haslr(w):
    ph = LEX.get(w)
    if ph is None: return 'l' in w or 'r' in w
    return any(x in ('L', 'R', 'ER') for x in ph)
def miss(ref, hyp):
    n, m = len(ref), len(hyp)
    D = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(n + 1): D[i][0] = i
    for j in range(m + 1): D[0][j] = j
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            D[i][j] = min(D[i-1][j] + 1, D[i][j-1] + 1, D[i-1][j-1] + (ref[i-1] != hyp[j-1]))
    bad = [False] * n; i, j = n, m
    while i > 0:
        if j > 0 and D[i][j] == D[i-1][j-1] + (ref[i-1] != hyp[j-1]):
            bad[i-1] = ref[i-1] != hyp[j-1]; i -= 1; j -= 1
        elif D[i][j] == D[i-1][j] + 1: bad[i-1] = True; i -= 1
        else: j -= 1
    return bad
voices = os.environ.get('VOICES', 'man').split(',')
JUD = os.environ.get('JUDGES', 'whisper-small,parakeet-tdt,moonshine-base,hubert-large').split(',')
for d in dirs:
    S = json.load(open(os.path.join(d, 'manifest.json')))['sentences']
    tot = {'lr': [0, 0], 'other': [0, 0]}; cells = {}
    for jn in JUD:
        p = os.path.join(d, f'hyp-{jn}.json')
        if not os.path.exists(p): continue
        H = json.load(open(p))
        for v in voices:
            for c, hs in H[v].items():
                k = f'{jn}/{c}'; cells.setdefault(k, {'lr': [0, 0], 'other': [0, 0]})
                for s, h in zip(S, hs):
                    r = normalise(s); b = miss(r, normalise(h))
                    for w, x in zip(r, b):
                        g = 'lr' if haslr(w) else 'other'
                        for t in (tot, cells[k]): t[g][0] += x; t[g][1] += 1
    pc = lambda t: 100 * t[0] / max(1, t[1])
    print(f"{os.path.basename(d.rstrip('/'))}: /l r/ words missed {pc(tot['lr']):.1f}% ({tot['lr'][0]}/{tot['lr'][1]}), other {pc(tot['other']):.1f}% ({tot['other'][0]}/{tot['other'][1]})")
    print('   ' + '  '.join(f"{k} {pc(v['lr']):.1f}/{pc(v['other']):.1f}" for k, v in cells.items()))
    if '--json' in sys.argv: json.dump({'total': tot, 'cells': cells}, open(os.path.join(d, 'lrwords.json'), 'w'))
