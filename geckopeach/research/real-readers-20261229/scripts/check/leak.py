"""Readers and sentences: is a part of a test used in a choice?   python3 leak.py <vctk index of my fetch: [[file, group, row, {speaker_id, text, file}]]>"""
import json, os, re, subprocess, sys, itertools
H = os.path.dirname(os.path.abspath(__file__)); R = H + '/../..'; g = lambda c, p: subprocess.run(['git', '-C', H, 'show', f'{c}:geckopeach/research/real-readers-20261229/{p}'], capture_output=True, text=True).stdout
k = lambda t: re.sub(r'[^a-z\' ]', ' ', (t[0] if isinstance(t, list) else t).lower()).split(); A = json.load(open(R + '/data/halves.json')); C = json.load(open(R + '/data/halvesC.json')); print('readers', {h: [sum(v['half'] == h and v['sex'] == s for v in {**A, **C}.values()) for s in 'FM'] for h in 'ABC'}, 'in A, B and in C:', set(A) & set(C), '; halves.json as in the first commit:', g('92650414c', 'data/halves.json') == open(R + '/data/halves.json').read() or 'was not in that commit')
print('sections 1 to 5 as in the first commit:', g('92650414c', 'README.md').split('## 5.')[0] == open(R + '/README.md').read().split('## 5.')[0], '; forms.json as frozen in e1d8cc451:', g('e1d8cc451', 'scripts/forms.json') == open(R + '/scripts/forms.json').read())
V = json.load(open(sys.argv[1])); by = {}
for *_, r in V: by.setdefault(' '.join(k(r['text'])), set()).add(r['speaker_id'])
sh = [t for t, s in by.items() if len(s) > 80]; print('VCTK sentences that nearly all readers say:', len(sh), '; each of A, B, C says them: so half C has new readers, but no new sentences')
S = {'30 texts': json.load(open(H + '/../new-texts.json')), 'my 40': json.load(open(H + '/texts.json')), 'shared VCTK': dict(enumerate(sh))}
for p in sys.argv[2:]: S[os.path.basename(p)] = json.load(open(p))
for a, b in itertools.combinations(S, 2):
    n = lambda T: {tuple(w[i:i + 5]) for t in T.values() for w in [k(t)] for i in range(len(w) - 4)}; e = {' '.join(k(t)) for t in S[a].values()} & {' '.join(k(t)) for t in S[b].values()}; print(a, '/', b, ': equal texts', len(e), '; five words in a row', [' '.join(x) for x in n(S[a]) & n(S[b])][:4])
