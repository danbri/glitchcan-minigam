"""Choose the sentences of this work from LibriTTS (test.clean: test; dev.clean: choice, new) and the reference readers.   python3 texts.py <index json of LibriTTS> <words.txt> <out folder>
texts.json {test|choice|new: {id: text}}, readers.json {file: [[row group, row, reader, id, kind]]}; kind: ref (reference), same (a reader says a sentence of ours)."""
import json, re, sys, collections, numpy as np
L, words, out = json.load(open(sys.argv[1])), {w.split(' ')[0].lower() for w in open(sys.argv[2])}, sys.argv[3]; rng = np.random.default_rng(7); seen = set()
W = lambda t: re.findall(r"[a-z']+", t.lower())
def ok(t): w = W(t); return 7 <= len(w) <= 17 and t[-1] in '.?!' and not re.search(r'[.?!;:"()\d\-–—]', t[:-1]) and t[0].isupper() and all(x in words for x in w) and sum(x[0].isupper() for x in t.split()[1:]) <= 1 and not any(tuple(w[k:k + 5]) in seen for k in range(len(w) - 4))
by = collections.defaultdict(list); T, same = {}, []
for f, g, r, d in L: by[('test' if '/test.clean/' in f else 'dev', d['speaker_id'])].append((f, g, r, d['id'], d['text_normalized']))
def take(part, n, most, name):
    c = collections.Counter(); T[name] = {}; S = sorted(k for k in by if k[0] == part)
    for turn in range(most):
        for k in [S[i] for i in rng.permutation(len(S))]:
            v = [q for q in by[k] if ok(q[4])]
            if v and len(T[name]) < n: q = v[rng.integers(len(v))]; T[name][q[3]] = q[4]; w = W(q[4]); seen.update(tuple(w[a:a + 5]) for a in range(len(w) - 4)); same.append((*q[:3], k[1], q[3], 'same ' + name))
take('test', 48, 3, 'test'); take('dev', 24, 1, 'choice'); take('dev', 24, 2, 'new'); mine = {q[4] for q in same}; R = collections.defaultdict(list)
for q in same: R[q[0]].append(q[1:])
G = collections.defaultdict(list) # a reference sentence from few row groups: 6 for each reader, 3 to 12 s of text
for k, v in by.items():
    v = [q for q in v if 8 <= len(W(q[4])) <= 40 and q[3] not in mine]; g = collections.Counter(q[:2] for q in v); v.sort(key=lambda q: (-g[q[:2]], q[3])); v = v[:40]
    for i in rng.permutation(len(v))[:6]: q = v[i]; R[q[0]].append((*q[1:3], k[1], q[3], 'ref'))
json.dump(T, open(out + '/texts.json', 'w'), indent=0); json.dump(R, open(out + '/readers.json', 'w')); print({k: len(v) for k, v in T.items()}, 'readers', len(by), 'reference', sum(q[-1] == 'ref' for v in R.values() for q in v), 'row groups', len({(f, q[0]) for f, v in R.items() for q in v}), 'of', len({(q[0], q[1]) for q in L})); [print(i, t) for i, t in T['test'].items()]
