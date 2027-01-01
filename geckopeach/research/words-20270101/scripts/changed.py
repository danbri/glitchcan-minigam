# Lists each word that the old and the new front end say with different sounds.   python changed.py <texts.json> <old.json> <new.json> [lines]
import json, sys, collections, difflib
T, O, N = [json.load(open(f)) for f in sys.argv[1:4]]; top = int(sys.argv[4]) if len(sys.argv) > 4 else 400
D = collections.Counter(); ex = {}; words = sent = 0
for t, o, n in zip(T, O, N):
    a = [(w, p) for x in o for w, p, _ in x['words']] ; b = [(w, p) for x in n for w, p, _ in x['words']]; words += len(a); ch = 0
    for op, i, j, k, l in difflib.SequenceMatcher(None, a, b, False).get_opcodes():
        if op == 'equal': continue
        ch = 1
        pairs = [(a[i + q:i + q + 1], b[k + q:k + q + 1]) for q in range(j - i)] if j - i == l - k else [(a[i:j], b[k:l])]
        for x, y in pairs:
            f = lambda z: (' '.join(w for w, _ in z), ' | '.join(p.replace(' ', '.') for _, p in z))
            key = (f(x)[0].lower() + (' => ' + f(y)[0] if f(x)[0] != f(y)[0] else ''), f(x)[1], f(y)[1]); D[key] += 1; ex.setdefault(key, []).append(t)
    sent += ch
print(len(T), 'sentences,', words, 'words;', sent, 'sentences changed,', sum(D.values()), 'places,', len(D), 'kinds')
for (w, a, b), c in D.most_common(top):
    e = ex[w, a, b][0]; i = max(0, e.lower().find(w.split(' =>')[0].split(' ')[0]) - 30); print(c, w, a, '->', b, '[' + e[i:i + 75].replace('\n', ' ') + ']')
json.dump([[*k, c, ex[k][:5]] for k, c in D.most_common()], open(sys.argv[3].replace('.json', '-changed.json'), 'w'))
