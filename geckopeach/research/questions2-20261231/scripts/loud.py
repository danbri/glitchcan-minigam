"""How loud are short questions of readers against their other sentences?   python3 loud.py <file of collect.py> ...
dB: the mean power of the frames within 25 dB of the loudest one (60 to 4000 Hz); less the middle of all sentences of 4 words or more of the same reader."""
import pickle, re, sys, numpy as np; from kinds import kind
R = {}
for f in sys.argv[1:]:
    for r in pickle.load(open(f, 'rb')):
        w = r['text'].split(); w = [v for v in w if re.search(r'[A-Za-z]', v)]
        if len(w) != len(r['words']): continue
        a = 0
        for i, v in enumerate(w):
            if v.rstrip('"\')')[-1] in '.?!;:' or i == len(w) - 1:
                t0, t1 = r['words'][a][0], r['words'][i][1]; d = r['db'][max(0, int((t0 - r['t0']) / .01)):int((t1 - r['t0']) / .01) + 1].astype(float); u = w[a:i + 1]; a = i + 1
                if len(d) < 8: continue
                on = d[d > d.max() - 25]; e = [re.sub(r"[^,.?!;:]", '', x)[-1:] for x in u]; b = [re.sub(r"[^A-Za-z']", '', x) for x in u]; R.setdefault(r['reader'], []).append((kind(b, e) if e[-1] == '?' else ('.' if e[-1] == '.' else '!'), len(u), 10 * np.log10(np.mean(10 ** (on / 10))), d.max(), ' '.join(u)))
B = {}
for s, L in R.items():
    m = [np.median([v[c] for v in L if v[1] >= 4]) for c in (2, 3)]
    if sum(v[1] >= 4 for v in L) < 10: continue
    for k, n, a, p, t in L: g = '1 word' if n == 1 else '2 words' if n == 2 else '3 words' if n == 3 else '4 or more'; B.setdefault((g, {'.': 'statement', '!': 'with ! or ;'}.get(k, 'question word' if k == 'wh' else 'question')), []).append((a - m[0], p - m[1], t))
for k, v in sorted(B.items()): a = np.array([x[:2] for x in v]); print(f'{k[0]:10s}{k[1]:14s}{len(v):5d} mean power, 10, 25, 50, 75, 90 %:', np.round(np.percentile(a[:, 0], [10, 25, 50, 75, 90]), 1), '| loudest frame:', np.round(np.percentile(a[:, 1], [10, 50, 90]), 1))
print([x[2] for k, v in B.items() if k[0] in ('1 word', '2 words') and k[1] == 'question' for x in v][:60])
