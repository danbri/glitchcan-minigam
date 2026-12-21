"""Build the fresh held-out sets (2026-12-21). Record: docs/geckopeach-freshset-20261221.md.
  python3 -I make-sets.py <repo> <harvard.parquet> <arctic-bdl.parquet> <outdir>
harvard.parquet: the 720 IEEE 1969 Harvard sentences in list order, Hugging Face dataset
  nineninesix/harvard-sentences-tts-benchmark, data/train-00000-of-00001.parquet (its lists 4 and 7-20 match
  research/largeset-20261216/sentences.json word for word; checked).
arctic-bdl.parquet: MikhailT/cmu-arctic data/bdl-*.parquet (columns file, text; 1131 prompts).
A sentence is 'used' when its text (lower case, letters only) occurs in any text file (or .json.gz/.txt.gz) under
geckopeach/ and docs/ of the repo, or under the extra dirs in USED_DIRS (the session scratchpad, less its fresh/ dir that holds these downloads and chimera/, a clone of another project whose TSP list holds all 720 Harvard sentences: earlier ARCTIC
reference sets live there and are not committed). Harvard: lists 21-35 (150), none used. ARCTIC: 100 unused prompts of
6-16 words with no digits, drawn with numpy default_rng(21) from the unused ones, in file order."""
import sys, os, gzip, json, re
import numpy as np
import pyarrow.parquet as pq
repo, hp, ap, out = sys.argv[1:5]
USED_DIRS = [os.path.join(repo, 'geckopeach'), os.path.join(repo, 'docs')] + [d for d in os.environ.get('USED_DIRS', '').split(':') if d]
norm = lambda s: re.sub(r'[^a-z]+', ' ', s.lower()).strip()
chunks = []
for root in USED_DIRS:
    for dp, dn, fn in os.walk(root):
        if 'node_modules' in dp or '/vendor' in dp or 'freshset-20261221' in dp or '/scratchpad/fresh' in dp or '/scratchpad/chimera' in dp: continue
        for f in fn:
            p = os.path.join(dp, f)
            try:
                if os.path.getsize(p) > 30e6: continue
                if f.endswith('.json.gz') or f.endswith('.txt.gz'): b = gzip.open(p).read()
                elif f.split('.')[-1] in ('json', 'py', 'mjs', 'js', 'md', 'txt', 'csv', 'tsv', 'sh', 'jsonl', 'html'): b = open(p, 'rb').read()
                else: continue
                chunks.append(norm(b.decode('utf8', 'ignore')))
            except Exception: pass
C = ' | '.join(chunks)
print('corpus chars', len(C), file=sys.stderr)
H = [r['text'] for r in pq.read_table(hp).to_pylist()]
assert len(H) == 720
fresh = []
for i in range(200, 350):
    t = H[i]
    assert norm(t) not in C, ('used', t)
    fresh.append({'list': i // 10 + 1, 'n': i % 10 + 1, 'text': t})
assert len({norm(s['text']) for s in fresh}) == 150
json.dump(fresh, open(os.path.join(out, 'sentences.json'), 'w'), indent=1)
A = pq.read_table(ap, columns=['file', 'text']).to_pylist()
ok = [r for r in A if 6 <= len(r['text'].split()) <= 16 and not re.search(r'\d', r['text'])]
unused = [r for r in ok if norm(r['text']) not in C]
print('arctic', len(A), 'eligible', len(ok), 'unused', len(unused), file=sys.stderr)
pick = sorted(np.random.default_rng(21).choice(len(unused), 100, replace=False))
arc = [{'id': unused[k]['file'].replace('bdl-', '').replace('.wav', ''), 'text': unused[k]['text']} for k in pick]
json.dump(arc, open(os.path.join(out, 'arctic.json'), 'w'), indent=1)
json.dump({'harvard_lists': [21, 35], 'arctic_used_or_ineligible': len(A) - len(unused)}, sys.stdout); print()
