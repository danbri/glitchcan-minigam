# Our words and sounds against misaki (American and British, with the part of speech in this sentence), CMUdict and the aligned readers.
#   python compare.py <misaki folder> <cmudict of CMU> <texts.json> <ours.json> <out.json> [said.json]
# Out: a list of all words that are not equal to a reference: {i, n, ours, sounds, us, gb, cmu, said, tag}.
import sys, json, re, difflib
mis, cmufile, ftexts, fours, fout = sys.argv[1:6]
said = json.load(open(sys.argv[6])) if len(sys.argv) > 6 else {}
sys.path.insert(0, mis)
from misaki import en
US, GB = en.G2P(trf=False, british=False), en.G2P(trf=False, british=True)
for g in (US, GB): g.fallback = lambda t: ('?', 1)  # not in the lists
IPA = [('ˈɛɹ', 'EH1 R'), ('ʤ', 'JH'), ('ʧ', 'CH'), ('ɜː', 'ER'), ('ɜɹ', 'ER'), ('əɹ', 'ER'), ('ɑː', 'AA'), ('ɔː', 'AO'), ('iː', 'IY'), ('uː', 'UW'), ('ɪə', 'IY R'), ('ʊə', 'UH R'), ('ɛː', 'EH R'), ('eə', 'EH R')]
ONE = dict(x.split('=') for x in 'A=EY I=AY O=OW Q=OW W=AW Y=OY b=B d=D f=F h=HH j=Y k=K l=L m=M n=N p=P s=S t=T v=V w=W z=Z i=IY u=UW æ=AE ð=DH ŋ=NG ɑ=AA ɒ=AA ɔ=AO ə=AH ɐ=AH ɛ=EH ɜ=ER ɡ=G ɪ=IH ɹ=R ɾ=T ʃ=SH ʊ=UH ʌ=AH ʒ=ZH θ=TH a=AE ᵊ=AH ᵻ=IH ɫ=L e=EH o=OW x=K'.split())
VOWELS = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split())
def arpa(ipa):
    out, stress = [], '0'
    i = 0
    while i < len(ipa or ''):
        c = ipa[i]
        if c == 'ˈ': stress = '1'; i += 1; continue
        if c == 'ˌ': stress = '2'; i += 1; continue
        for k, v in IPA:
            if ipa.startswith(k, i) and not k.startswith('ˈ'): ph = v.split(); i += len(k); break
        else: ph = [ONE[c]] if c in ONE else []; i += 1
        for p in ph:
            if p in VOWELS: out.append(p + stress); stress = '0'
            else: out.append(p)
    return out
def plain(ph):  # takes away what is only an accent
    out = []
    for j, p in enumerate(ph):
        v, s = (p[:-1], p[-1]) if p[-1].isdigit() else (p, '')
        nxt = re.sub(r'\d', '', ph[j + 1]) if j + 1 < len(ph) else ''
        last = re.sub(r'\d', '', ph[j - 1]) if j else ''
        if v in ('AA', 'AO'): v = 'A'
        if s and s in '02' and v in ('AH', 'IH', 'UH', 'EH', 'IY') or s == '0' and v in ('AE', 'OW', 'AA', 'AO', 'UW', 'EY') and nxt and last and nxt != 'R': v = '@'
        if v == 'ER': out += ['@' if s in '02' else '3', 'R']; continue
        if v == 'AH' and nxt == 'R': v = '3'
        if v == 'AE' and nxt == 'R': v = 'EH'
        if v == 'IY' and nxt == 'R': v = 'IH'
        if v in ('UH', 'UW') and nxt == 'R': v = 'A'
        if v == 'Y' and (nxt == 'UW' or nxt == 'UH') and last in 'T D N S Z L TH'.split(): continue
        if v == 'HH' and nxt == 'W': continue
        if v == 'DX': v = 'T'
        out.append(v)
    o = ' '.join(out)
    for a, b in ((r'\bR R\b', 'R'), (r'\bL L\b', 'L'), (r'NG K(?= TH)', 'NG'), (r'(AY|AW|OY|3|@|A|IH|EH) @ R', r'\1 R'), (r'(?<=[A-Z]) @ R(?= [A-Z@3])', ' R'),
                 (r'UW(?= (@|L|IH|EY|EH|W))', '@ W'), (r'@ W W', '@ W'), (r'SH Y', 'SH'), (r'IY @ L', 'IY L'), (r'N M(?= @ N T)', 'M'), (r'@ @', '@'), (r'(T|D|Z|S|B) @ (N|L|M)\b', r'\1 \2'), (r'UW', 'UW'), (r'IY(?= @)', '@'), (r'Y @', '@'), (r'N CH', 'N SH'), (r'NG(?= [KG])', 'N'), (r'(?<=@) W (?=@)', ''), (r'@ @', '@'), (r'Z (?=Y|M|D)', 'S ')):
        o = re.sub(a, b, o)
    return o
def main(ph):  # the syllables with the main stress; None: one syllable, or no stress
    v = [p[-1] for p in ph if p[-1].isdigit()]
    return {i for i, x in enumerate(v) if x == '1'} if len(v) > 1 and '1' in v else None
def same(a, b, british=False):
    x, y = plain(a), plain(b)
    if british: x, y = re.sub(r' R(?= |$)(?! [@A-Z3])', '', x), re.sub(r' R(?= |$)(?! [@A-Z3])', '', y)
    if x != y and 'T' in b: # the quick t of Americans can be a T or a D
        if x.replace('D', 'T') != y.replace('D', 'T'): return False
    elif x != y: return False
    m, n = main(a), main(b)
    return m is None or n is None or bool(m & n) or bool(re.search(r'T IY\d N( TH)?$', ' '.join(b)))
cmu = {}
for l in open(cmufile, encoding='latin1'):
    if l.startswith(';;;') or not l.strip(): continue
    w, *p = l.split('#')[0].split()
    cmu.setdefault(re.sub(r'\(\d\)$', '', w.lower()), []).append(p)
NAMES = 'we he she it they'
def key(s): return re.sub(r"[^a-z']", '', s.lower())
texts, ours = json.load(open(ftexts)), json.load(open(fours))
rows, total, equal = [], 0, 0
for i, (t, phrases) in enumerate(zip(texts, ours)):
    A = [(w, p.split(), f) for ph in phrases for w, p, f in ph['words']]
    total += len(A)
    U = [x for x in US(t)[1] if x.phonemes is None or re.search(r'\w', x.text) or re.search(r'[a-zA-Zɑ-ʒ]', x.phonemes or '')]
    G = [x for x in GB(t)[1] if x.phonemes is None or re.search(r'\w', x.text) or re.search(r'[a-zA-Zɑ-ʒ]', x.phonemes or '')]
    a, u, g = [key(w) for w, *_ in A], [key(x.text) for x in U], [key(x.text) for x in G]
    R = said.get(str(i))  # [[word, [sounds]] ...] of the reader
    r = [key(w) for w, _ in R] if R else []
    gmap, rmap = {}, {}
    for m in difflib.SequenceMatcher(None, a, g, False).get_opcodes():
        if m[0] == 'equal': gmap.update(zip(range(m[1], m[2]), range(m[3], m[4])))
    for m in difflib.SequenceMatcher(None, a, r, False).get_opcodes():
        if m[0] == 'equal': rmap.update(zip(range(m[1], m[2]), range(m[3], m[4])))
    for op, a0, a1, u0, u1 in difflib.SequenceMatcher(None, a, u, False).get_opcodes():
        pairs = [((k, k + 1), (u0 + k - a0, u0 + k - a0 + 1)) for k in range(a0, a1)] if op == 'equal' else [((a0, a1), (u0, u1))]
        for (p, q), (x, y) in pairs:
            mine = [s for w in A[p:q] for s in w[1]]
            ref = [s for w in U[x:y] for s in arpa(w.phonemes)]
            known = all(w.phonemes and '?' not in w.phonemes for w in U[x:y])
            one = q - p == 1
            brit = arpa(G[gmap[p]].phonemes) if one and p in gmap and '?' not in (G[gmap[p]].phonemes or '?') else []
            real = R[rmap[p]][1] if one and p in rmap else None
            if one and A[p][2]: equal += 1; continue  # a small word: other records measured these
            fine = known and ref and same(mine, ref) or brit and same(mine, brit, True)
            # a word with two meanings is right only if it is equal for THIS place
            two = one and isinstance(US.lexicon.golds.get(a[p]), dict)
            if fine and not (two and real and not same(mine, real)): equal += q - p; continue
            # many words in one: numbers and letters, only the sounds count
            if not one and known and plain(mine) == plain(ref): equal += q - p; continue
            forms = cmu.get(a[p], []) if one else []
            if not two and any(same(mine, f) for f in forms) and known and main(ref) == main(mine): equal += 1; continue
            rows.append(dict(i=i, n=q - p, ours=' '.join(w for w, *_ in A[p:q]), text=' '.join(w.text for w in U[x:y]), sounds=' '.join(mine), us=' '.join(ref) if known else '', gb=' '.join(brit), cmu=[' '.join(f) for f in forms], said=' '.join(real) if real else '', tag=' '.join(w.tag for w in U[x:y]), fine=bool(fine)))
json.dump(dict(total=total, equal=equal, rows=rows), open(fout, 'w'), ensure_ascii=False)
print('words', total, 'equal', equal, 'rows', len(rows), 'kinds', len({(r['ours'].lower(), r['sounds']) for r in rows}))
