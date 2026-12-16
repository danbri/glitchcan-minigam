# Word errors to phone errors: per judge, word alignment, then each error region aligned phone by phone
# (CMUdict; engine letter-to-sound for unknown words, lts.mjs) with feature-weighted costs. Counts by class,
# syllable position, stress, word position, confusion type; 'both' = the ref phone is wrong for both judges.
#   python3 -I geckopeach/tools/errors/classes.py <repo> <dir> [clean,tel] [man,woman]  (writes <dir>/errors.json)
# Method and results: docs/geckopeach-errors-20261215.md, the geckopeach skill "Error classes".
import sys, os, json, subprocess, collections
repo, d = sys.argv[1], sys.argv[2]
conds = (sys.argv[3] if len(sys.argv) > 3 else 'clean,tel').split(',')
sys.path.insert(0, os.path.join(repo, 'geckopeach'))
from harness.text import normalise

LEX = {}
# An exact entry wins over one whose apostrophe was dropped ("u's" Y UW1 Z came before "us" AH1 S and was taken).
for line in open(os.path.join(repo, 'geckopeach/data/cmudict.txt')):
    p = line.split()
    if p and '(' not in p[0] and "'" not in p[0]:
        LEX.setdefault(p[0], p[1:])
for line in open(os.path.join(repo, 'geckopeach/data/cmudict.txt')):
    p = line.split()
    if p and '(' not in p[0] and "'" in p[0]:
        LEX.setdefault(p[0].replace("'", ''), p[1:])

M = json.load(open(os.path.join(d, 'manifest.json')))
S = M['sentences']
voices = (sys.argv[4].split(',') if len(sys.argv) > 4 else M['voices'])
JUDGES = ['whisper-small', 'parakeet-tdt']
H = {j: json.load(open(os.path.join(d, f'hyp-{j}.json'))) for j in JUDGES}

words = set()
for s in S: words.update(normalise(s))
for j in JUDGES:
    for v in voices:
        for c in conds:
            for h in H[j][v][c]: words.update(normalise(h))
oov = sorted(w for w in words if w not in LEX)
if oov:
    out = subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lts.mjs'), repo],
                         input='\n'.join(oov), capture_output=True, text=True).stdout
    for w, p in json.loads(out).items(): LEX[w] = p.split()

# features
CONS = {  # place, manner, voiced
 'P': ('lab', 'stop', 0), 'B': ('lab', 'stop', 1), 'T': ('alv', 'stop', 0), 'D': ('alv', 'stop', 1),
 'K': ('vel', 'stop', 0), 'G': ('vel', 'stop', 1), 'F': ('lab', 'fric', 0), 'V': ('lab', 'fric', 1),
 'TH': ('den', 'fric', 0), 'DH': ('den', 'fric', 1), 'S': ('alv', 'fric', 0), 'Z': ('alv', 'fric', 1),
 'SH': ('pal', 'fric', 0), 'ZH': ('pal', 'fric', 1), 'HH': ('glo', 'fric', 0), 'CH': ('pal', 'affr', 0),
 'JH': ('pal', 'affr', 1), 'M': ('lab', 'nasal', 1), 'N': ('alv', 'nasal', 1), 'NG': ('vel', 'nasal', 1),
 'L': ('alv', 'liquid', 1), 'R': ('pal', 'liquid', 1), 'W': ('lab', 'glide', 1), 'Y': ('pal', 'glide', 1)}
ONSETS2 = {('P','L'),('P','R'),('B','L'),('B','R'),('T','R'),('D','R'),('K','L'),('K','R'),('G','L'),('G','R'),
           ('F','L'),('F','R'),('TH','R'),('S','P'),('S','T'),('S','K'),('S','M'),('S','N'),('S','L'),('S','W'),
           ('SH','R'),('K','W'),('T','W'),('D','W'),('Y','UW'),('P','Y'),('K','Y'),('F','Y'),('M','Y'),('B','Y'),('HH','Y')}

def base(p): return p.rstrip('012')
def isv(p): return p[-1].isdigit()

def annotate(ph):
    """per phone: (phone, kind) kind = onset/coda/nucleus, stress of its syllable; word-initial/final flags"""
    vi = [i for i, p in enumerate(ph) if isv(p)]
    pos, syl = [None]*len(ph), [None]*len(ph)
    for k, i in enumerate(vi):
        pos[i] = 'nucleus'; syl[i] = k
    if not vi:
        return [(p, 'onset', '0') for p in ph]
    for i in range(vi[0]): pos[i] = 'onset'; syl[i] = 0
    for i in range(vi[-1]+1, len(ph)): pos[i] = 'coda'; syl[i] = len(vi)-1
    for k in range(len(vi)-1):
        a, b = vi[k], vi[k+1]
        cl = list(range(a+1, b))
        n_on = 0
        if cl:
            n_on = 1
            if len(cl) >= 2 and (base(ph[cl[-2]]), base(ph[cl[-1]])) in ONSETS2: n_on = 2
        for t, i in enumerate(cl):
            if t >= len(cl) - n_on: pos[i] = 'onset'; syl[i] = k+1
            else: pos[i] = 'coda'; syl[i] = k
    out = []
    for i, p in enumerate(ph):
        st = ph[vi[syl[i]]][-1]
        out.append((p, pos[i], st))
    return out

def subcost(a, b):
    a, b = base(a), base(b)
    if a == b: return 0
    if a in CONS and b in CONS:
        return 0.3 * sum(x != y for x, y in zip(CONS[a], CONS[b])) + 0.1
    if a not in CONS and b not in CONS: return 0.4
    return 1.2

def align(r, h, sub, ind=1.0):
    n, m = len(r), len(h)
    D = [[0.0]*(m+1) for _ in range(n+1)]
    for i in range(1, n+1): D[i][0] = i*ind
    for j in range(1, m+1): D[0][j] = j*ind
    for i in range(1, n+1):
        for j in range(1, m+1):
            D[i][j] = min(D[i-1][j]+ind, D[i][j-1]+ind, D[i-1][j-1]+sub(r[i-1], h[j-1]))
    ops, i, j = [], n, m
    while i or j:
        if i and j and abs(D[i][j] - (D[i-1][j-1]+sub(r[i-1], h[j-1]))) < 1e-9:
            ops.append(('m' if sub(r[i-1], h[j-1]) == 0 else 's', i-1, j-1)); i -= 1; j -= 1
        elif i and abs(D[i][j] - (D[i-1][j]+ind)) < 1e-9:
            ops.append(('d', i-1, None)); i -= 1
        else:
            ops.append(('i', None, j-1)); j -= 1
    return ops[::-1]

def wsub(a, b): return 0 if a == b else 1

def ctype(a, b):
    a, b = base(a), base(b)
    if a in CONS and b in CONS:
        diff = [n for n, x, y in zip(('place', 'manner', 'voicing'), CONS[a], CONS[b]) if x != y]
        return '+'.join(diff)
    if a not in CONS and b not in CONS: return 'vowel'
    return 'C<->V'

def phone_errors(ref, hyp):
    """ref, hyp normalised word lists -> dict key (wi, pi) -> (label, info) for every ref phone; plus insert count"""
    R = {}
    ops = align(ref, hyp, wsub)
    # group regions
    regions, cur = [], None
    for op in ops:
        if op[0] == 'm':
            if cur: regions.append(cur); cur = None
            R.update({(op[1], k): ('ok', None) for k in range(len(LEX[ref[op[1]]]))})
        else:
            cur = cur or ([], [])
            if op[1] is not None: cur[0].append(op[1])
            if op[2] is not None: cur[1].append(op[2])
    if cur: regions.append(cur)
    ins = 0; wtypes = collections.Counter()
    for rw, hw in regions:
        rp = [(wi, k, p) for wi in rw for k, p in enumerate(LEX[ref[wi]])]
        hp = [p for wj in hw for p in LEX[hyp[wj]]]
        if not rw: wtypes['word insertion'] += len(hw)
        elif not hw: wtypes['word deletion'] += len(rw)
        else: wtypes['word substitution'] += max(len(rw), len(hw))
        for op, i, j in align([x[2] for x in rp], hp, subcost, 0.7):
            if op == 'i': ins += 1; continue
            wi, k, p = rp[i]
            if op == 'm': R[(wi, k)] = ('ok-in-err', None)
            elif op == 'd': R[(wi, k)] = ('del', None)
            else: R[(wi, k)] = ('sub', (hp[j], ctype(p, hp[j])))
    return R, ins, wtypes

FUNC = set('a an the of to in on at and is was for as by with from it its his her their him them us we he she i you be are were that this when there both'.split())

def pclass(p):
    b = base(p)
    if b in CONS: return CONS[b][1]
    return 'vowel-' + ('stressed' if p[-1] in '12' else 'unstressed')

rows = []   # one row per ref phone per voice/cond: info and per-judge result
wcount = {j: collections.Counter() for j in JUDGES}
for v in voices:
    for c in conds:
        for si, s in enumerate(S):
            ref = normalise(s)
            res = {}
            for j in JUDGES:
                hyp = normalise(H[j][v][c][si])
                res[j], ins, wt = phone_errors(ref, hyp)
                wcount[j].update(wt); wcount[j]['phone insertions'] += ins
                wcount[j]['ref words'] += len(ref)
            for wi, w in enumerate(ref):
                ann = annotate(LEX[w])
                for k, (p, pos, st) in enumerate(ann):
                    wpos = ('word-initial' if k == 0 else 'word-final' if k == len(ann)-1 else 'word-medial')
                    rows.append(dict(v=v, c=c, s=si, w=w, wi=wi, k=k, p=base(p), cls=pclass(p), pos=pos,
                                     stress='stressed' if st in '12' else 'unstressed', wpos=wpos,
                                     func=w in FUNC, **{j: res[j][(wi, k)] for j in JUDGES}))
json.dump(rows, open(os.path.join(d, 'errors.json'), 'w'))

def err(r, j): return r[j][0] in ('del', 'sub')
def both(r): return all(err(r, j) for j in JUDGES)

def table(key, title, filt=lambda r: True):
    N = collections.Counter(); E = {j: collections.Counter() for j in JUDGES}; B = collections.Counter()
    for r in rows:
        if not filt(r): continue
        k = key(r); N[k] += 1
        for j in JUDGES: E[j][k] += err(r, j)
        B[k] += both(r)
    print(f'\n{title}\n| class | phones | whisper err | parakeet err | both | both % of class |')
    print('|---|---|---|---|---|---|')
    for k in sorted(N, key=lambda k: -B[k]):
        print(f'| {k} | {N[k]} | {E["whisper-small"][k]} | {E["parakeet-tdt"][k]} | {B[k]} | {100*B[k]/N[k]:.1f} |')

print('voices', voices, 'conds', conds)
for j in JUDGES: print(j, dict(wcount[j]))
table(lambda r: r['cls'], 'By phone class')
cons = lambda r: not r['cls'].startswith('vowel')
table(lambda r: r['cls'] + ' ' + r['pos'], 'Consonants by class and syllable position', cons)
table(lambda r: r['pos'] + ' ' + r['stress'], 'Consonants by position and stress', cons)
table(lambda r: r['cls'] + ' ' + r['wpos'], 'By class and word position', cons)
table(lambda r: ('function' if r['func'] else 'content'), 'By word type')
table(lambda r: r['p'], 'By phone')
table(lambda r: r['v'] + ' ' + r['c'], 'By voice and condition')

# confusion types among both-judge errors
T = collections.Counter(); TC = collections.Counter()
for r in rows:
    if not both(r): continue
    a, b = r['whisper-small'], r['parakeet-tdt']
    if a[0] == 'del' and b[0] == 'del': t = 'deletion'
    elif a[0] == 'sub' and b[0] == 'sub': t = a[1][1] if a[1][1] == b[1][1] else 'sub (types differ)'
    else: t = 'del/sub mixed'
    T[t] += 1; TC[(r['cls'], t)] += 1
print('\nConfusion type (both judges)\n| type | n |\n|---|---|')
for k, n in T.most_common(): print(f'| {k} | {n} |')
print('\nClass x type (both, top 25)\n| class | type | n |\n|---|---|---|')
for (c, t), n in TC.most_common(25): print(f'| {c} | {t} | {n} |')
# top substitution pairs (both, same target)
P = collections.Counter()
for r in rows:
    if both(r) and r['whisper-small'][0] == 'sub' and r['parakeet-tdt'][0] == 'sub':
        P[(r['p'], base(r['whisper-small'][1][0]))] += 1
print('\nTop substitutions (both)\n| ref | heard (whisper) | n |\n|---|---|---|')
for (a, b), n in P.most_common(20): print(f'| {a} | {b} | {n} |')
