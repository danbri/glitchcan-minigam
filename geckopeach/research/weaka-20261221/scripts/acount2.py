"""avoiced copy of research/dh2-20261221/scripts/acount.py, with classes by the previous word's LAST PHONE (CMUdict,
data/cmudict.txt, first pronunciation; a word not in it falls back to the spelling rule of acount.py): DN = /d n/,
NAS = /m ng/, LIQ = /l r/, VFR = /v dh z zh/, VST = /b g jh/, VOW = a vowel, VL = voiceless; 'all' and 'VC' (= NAS + LIQ
+ VFR + VST, the voiced consonants other than /d n/, the target of this record). --by-word lists the misses per previous
word. Also what the judges heard in its place. Word alignment: the ops() of awcount.py (copied).
  REPO=<repo> python3 -I acount.py <run dir> [...] [--voices man,woman] [--judges ...] [--word a]
Copy of research/dh2-20261221/scripts. Copy of research/avoiced-20261221/scripts. Record: docs/geckopeach-weaka-20261221.md.
"""
import sys, os, json, collections, argparse
R = os.environ.get('REPO', os.getcwd()); sys.path.insert(0, os.path.join(R, 'geckopeach'))
from harness.text import normalise
ap = argparse.ArgumentParser(); ap.add_argument('dirs', nargs='+'); ap.add_argument('--voices', default='man,woman')
ap.add_argument('--judges', default='whisper-small,parakeet-tdt,moonshine-base,hubert-large'); ap.add_argument('--word', default='a'); ap.add_argument('--by-word', action='store_true')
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

LEX = {}
for line in open(os.path.join(R, 'geckopeach/data/cmudict.txt'), encoding='latin-1'):
    p = line.split()
    if len(p) > 1 and p[0].lower() not in LEX: LEX[p[0].lower()] = p[1:]
G = {'D': 'DN', 'N': 'DN', 'M': 'NAS', 'NG': 'NAS', 'L': 'LIQ', 'R': 'LIQ', 'V': 'VFR', 'DH': 'VFR', 'Z': 'VFR', 'ZH': 'VFR',
     'B': 'VST', 'G': 'VST', 'JH': 'VST'}
def cls(w):
    p = LEX.get(w)
    if not p:
        if w.endswith(('d', 'n', 'de', 'ne')): return 'DN'
        return 'VL' if w[-1] in 'ptkfsxhc' else 'VC?'
    q = p[-1].rstrip('012')
    if p[-1][-1] in '012': return 'VOW'
    return G.get(q, 'VL')
VCS = ('NAS', 'LIQ', 'VFR', 'VST', 'VC?')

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
                        if q in VCS: tot['VC'] += 1
                        tot['w:' + r[k-1]] += 1
                        if st[k] != 'ok':
                            miss[q] += 1; miss['all'] += 1; miss['w:' + r[k-1]] += 1
                            if q in VCS: miss['VC'] += 1; heard[sub[k] or '-'] += 1
        print(f"{os.path.basename(d.rstrip('/'))} {v}: medial '{a.word}' missed {miss['all']}/{tot['all']}; "
              + ', '.join(f"{q} {miss[q]}/{tot[q]}" for q in ('DN', 'VC', 'NAS', 'LIQ', 'VFR', 'VST', 'VC?', 'VOW', 'VL') if tot[q]) + '; VC heard as ' + ' '.join(f'{k}:{n}' for k, n in heard.most_common(6)))
        if a.by_word: print('   ', ' '.join(f"{k[2:]}({cls(k[2:])}) {miss[k]}/{tot[k]}" for k in sorted(tot, key=lambda k: -tot[k]) if k.startswith('w:')))
