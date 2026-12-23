"""Words wrong of folders of <id>.wav with two judges of two families (Whisper small.en, Parakeet-TDT 0.6b).
  python3 words.py <texts.json {id: text or {text, say}}> <folder> [...]     writes <folder>/words2.json (--again: count the kept transcripts again); prints each folder and its paired difference to the first one
Digits of a judge are read in each usual way ("7:45", "1984", "0172"), the best reading counts. Words with the same pronunciation in CMUdict (or one of its variants) are equal. The same rules for all voices."""
import itertools, json, os, re, sys
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../../..')
from geckopeach.harness import judges
LEX = {}
for l in open(H + '/../../../data/cmudict.txt'):
    w, _, p = l.strip().partition(' '); LEX.setdefault(w.split('(')[0].replace("'", ''), set()).add(re.sub(r'\d', '', p))
ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(); TENS = 'x x twenty thirty forty fifty sixty seventy eighty ninety'.split()
def num(n):
    if n < 20: return [ONES[n]]
    if n < 100: return [TENS[n // 10]] + ([ONES[n % 10]] if n % 10 else [])
    if n < 1000: return [ONES[n // 100], 'hundred'] + (num(n % 100) if n % 100 else [])
    if n < 10 ** 6: return num(n // 1000) + ['thousand'] + (num(n % 1000) if n % 1000 else [])
    return [ONES[int(c)] for c in str(n)]
OR = dict(one='first', two='second', three='third', five='fifth', eight='eighth', nine='ninth', twelve='twelfth')
def ordi(n): w = num(n); l = w[-1]; return w[:-1] + [OR.get(l) or (l[:-1] + 'ieth' if l.endswith('y') else l + 'th')]
def ways(t):
    """all readings of a token with digits"""
    m = re.fullmatch(r'(\d+)(st|nd|rd|th)', t)
    if m: return [ordi(int(m[1]))]
    d = re.sub(r'\D', '', t); o = [num(int(d)), [ONES[int(c)] for c in d], ordi(int(d)) if int(d) < 100 else num(int(d))]
    if '0' in d: o.append(['oh' if c == '0' else ONES[int(c)] for c in d])
    if len(d) in (3, 4):
        a, b = int(d[:-2]), int(d[-2:]); o.append(num(a) + (num(b) if b > 9 else ['oh'] + num(b) if b else ['hundred'])); o.append(num(a) + (num(b) if b else ["oclock"])); o.append(num(a))if b == 0 else None
    return o
AB = dict(mr='mister', mrs='missus', dr='doctor', ok='okay', st='saint', ms='miz')
def tokens(s):
    s = s.lower().replace('’', "'").replace("'", ''); s = re.sub(r'(\d),(\d{3})', r'\1\2', s); s = re.sub(r'[$£](\d+(?:\.\d+)?)', r' \1 dollars ', s); s = s.replace('%', ' percent '); s = re.sub(r'(\d):(\d\d)', r'\1\2', s); s = re.sub(r'[^a-z0-9 ]+', ' ', s); return [AB.get(w, w) for w in s.split()]
def readings(s, cap=600):
    q = [ways(w) if w[0].isdigit() else [[w]] for w in tokens(s)]; o = []
    for c in itertools.islice(itertools.product(*q), cap):
        w = [x for y in c for x in y]; o.append([x for i, x in enumerate(w) if not (x == 'and' and i and w[i - 1] in ('hundred', 'thousand'))])
    return o
same = lambda a, b: a == b or bool(LEX.get(a, set()) & LEX.get(b, set()))
def edits(r, h):
    d = np.arange(len(h) + 1)
    for i, a in enumerate(r, 1):
        p, d[0] = d[0], i
        for j, b in enumerate(h, 1): p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (not same(a, b)))
    return int(d[-1])
def score(ref, hyp):
    R = readings(ref)[0]; H_ = readings(hyp); e = min(edits(R, h) for h in H_)
    # one word written as two ("rose bush"), or two as one
    return (0 if any(''.join(R) == ''.join(h) for h in H_) else e), len(R)
def load(p):
    x, fs = sf.read(p); return resample_poly(x, 1, fs // 16000).astype(np.float32) if fs != 16000 else x.astype(np.float32)
def main():
    T = {k: (v if isinstance(v, str) else v.get('say', v['text'])) for k, v in json.load(open(sys.argv[1])).items()}; F = [d for d in sys.argv[2:] if d != '--again']; again = '--again' in sys.argv; J = {n: again or judges.get(n, threads=1) for n in ('whisper-small.en', 'parakeet-tdt')}; base = None
    for d in F:
        o = json.load(open(d + '/words2.json'))['text'] if again else {n: {i: j.transcribe(load(f'{d}/{i}.wav')) for i in T} for n, j in J.items()}; S = {n: {i: score(T[i], h[i]) for i in T} for n, h in o.items()}; json.dump(dict(text=o, wrong={n: {i: s[0] for i, s in v.items()} for n, v in S.items()}, words={i: s[1] for i, s in S['parakeet-tdt'].items()}), open(d + '/words2.json', 'w'), indent=0)
        N = sum(s[1] for s in S['parakeet-tdt'].values()); e = np.array([[S[n][i][0] for n in S] for i in T], float); r = e.mean(1) / (N / len(T)) * 100; base = r if base is None else base; D = r - base
        print(f'{"/".join(d.split("/")[-2:]):24s} wrong of {N}: ' + ', '.join(f'{n} {int(v)} ({100 * v / N:.1f} %)' for n, v in zip(S, e.sum(0))) + f'; mean {r.mean():.1f} %, minus the first {D.mean():+.1f} +- {D.std(ddof=1) / len(D) ** .5:.1f}', flush=True)
        for i in T:
            b = [(n, o[n][i]) for n in S if S[n][i][0]]
            if b: print('     ', i, '|', T[i], *[f'\n          {n}: {S[n][i][0]} {h}' for n, h in b])
if __name__ == '__main__': main()
