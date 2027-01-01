# Letters and sounds of CMUdict (and the gold list of misaki), each letter with its 0 to 3 sounds: the learning data of lts-fit.py.
#   python3 -I lts-align.py <cmudict.dict> <us_gold.json> <out.pkl>
import sys, re, json, math, pickle, collections
cmu, gold, out = sys.argv[1:]
words = {}
for l in open(cmu, encoding='latin1'):
    w, *p = l.split('#')[0].split()
    if re.fullmatch(r"[a-z]{2,}", w) and w not in words: words[w] = p  # the first form only
n = len(words)
ONE = dict(x.split('=') for x in 'A=EY I=AY O=OW W=AW Y=OY b=B d=D f=F h=HH j=Y k=K l=L m=M n=N p=P s=S t=T v=V w=W z=Z i=IY u=UW æ=AE ð=DH ŋ=NG ɑ=AA ɔ=AO ə=AH ɐ=AH ɛ=EH ɡ=G ɪ=IH ɹ=R ɾ=T ʃ=SH ʊ=UH ʌ=AH ʒ=ZH θ=TH ᵊ=AH ᵻ=IH ʤ=JH ʧ=CH T=T'.split())
V = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split())
for w, s in json.load(open(gold)).items():
    if isinstance(s, dict): s = s.get('DEFAULT')
    w0 = w; w = w.lower()
    if not s or not re.fullmatch(r'[a-z]{3,}', w) or w in words or w0.isupper() or w0[1:] != w0[1:].lower(): continue
    p, st, i, ok = [], '0', 0, True
    while i < len(s):
        c = s[i]
        if c in 'ˈˌ': st = '1' if c == 'ˈ' else '2'; i += 1; continue
        if s[i:i + 2] in ('ɜɹ', 'əɹ'): p.append('ER' + st); st = '0'; i += 2; continue
        if c not in ONE: ok = False; break
        x = ONE[c]; p.append(x + st if x in V else x)
        if x in V: st = '0'
        i += 1
    if ok and sum(x.endswith('1') for x in p) == 1: words[w] = p
print(n, 'CMUdict +', len(words) - n, 'misaki')
pairs = [(w, p) for w, p in words.items() if len(p) <= 2 * len(w) and sum(x.endswith('1') for x in p) >= 1]
strip = lambda c: tuple(re.sub(r'\d', '', x) for x in c)
P = {}
def align(w, p, prob):
    N, M = len(w), len(p); q = strip(p)
    best = [[(-1e9, 0)] * (M + 1) for _ in range(N + 1)]; best[0][0] = (0, 0)
    for i in range(N):
        for j in range(M + 1):
            b = best[i][j][0]
            if b < -1e8: continue
            for k in range(0, min(3, M - j) + 1):
                s = b + prob(w[i], q[j:j + k])
                if s > best[i + 1][j + k][0]: best[i + 1][j + k] = (s, k)
    if best[N][M][0] < -1e8: return None
    o, j = [], M
    for i in range(N, 0, -1): k = best[i][j][1]; o.append(tuple(p[j - k:j])); j -= k
    return o[::-1]
VOW = set('aeiouy')
def first(c, q):
    if len(q) == 0: return -2
    if len(q) > 1: return -4 * len(q)
    v = q[0] in V
    return 0 if v == (c in VOW) else -3 if c in 'wrhlmn' else -5
prob = first
for it in range(5):
    C = collections.Counter(); T = collections.Counter()
    for w, p in pairs[:: 1 if it > 2 else 4]:
        a = align(w, p, prob)
        if a:
            for c, q in zip(w, a): C[c, strip(q)] += 1; T[c] += 1
    prob = lambda c, q, C=C, T=T: math.log((C[c, q] + .01) / (T[c] + 1)) - .5 * max(0, len(q) - 1)
res = [(w, a) for w, p in pairs if (a := align(w, p, prob))]
cl = collections.Counter(q for _, a in res for q in a)
keep = {q for q, n in cl.items() if n >= 40}
res = [(w, a) for w, a in res if all(q in keep for q in a)]
pickle.dump((res, sorted(keep, key=lambda q: -cl[q])), open(out, 'wb'))
print(len(res), 'words', len(keep), 'answers'); print(res[5000], res[40000], res[-3000])
