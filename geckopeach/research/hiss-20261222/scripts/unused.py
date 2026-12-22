"""CMU ARCTIC prompts that occur in no file of the repository (fits, screens, tests) and in none of the scratch sets of running work.
  python3 -I unused.py <arctic.parquet> <repo> <out.json> [more dirs to search ...]     sentences.json: a fixed random draw of the unused ones"""
import gzip, json, os, re, sys
import numpy as np, pyarrow.parquet as pq
norm = lambda s: re.sub(r'[^a-z]+', ' ', s.lower()).strip()
T = [(r['file'][:-4].split('-')[-1], r['text']) for r in pq.read_table(sys.argv[1], columns=['file', 'text']).to_pylist()]
text, ids = [], set()
def take(s): ids.update(re.findall(r'(?:[a-z]{3}|arctic)[-_]([ab]\d{4})\b', s)); ids.update(re.findall(r'"([ab]\d{4})"', s)); text.append(norm(s))
for root in [sys.argv[2] + '/geckopeach', sys.argv[2] + '/docs'] + sys.argv[4:]:
    for dp, dn, fn in os.walk(root):
        dn[:] = [d for d in dn if d not in ('node_modules', '.git')]
        for f in fn:
            p = os.path.join(dp, f)
            if f.endswith(('.json', '.jsonl', '.txt', '.md', '.py', '.mjs', '.csv', '.js', '.html', '.tsv')) and os.path.getsize(p) < 6e7 and f != 'cmudict.txt': take(open(p, errors='ignore').read())
            elif f.endswith('.gz') and os.path.getsize(p) < 3e7:
                try: take(gzip.open(p, 'rt', errors='ignore').read())
                except OSError: pass
A = ' | '.join(text); seen = set(); used, free = [], []
for i, t in T:
    n = norm(t)
    if n in seen: continue
    seen.add(n); (used if n in A or i in ids else free).append((i, t))
print(len(T), 'prompts', len(used), 'used', len(free), 'unused')
json.dump({'used': [i for i, _ in used], 'unused': [i for i, _ in free]}, open(sys.argv[3], 'w')); json.dump([{'id': i, 'text': t} for i, t in free], open(sys.argv[3].replace('.json', '-texts.json'), 'w'))
D = [(i, t) for i, t in free if 5 <= len(t.split()) <= 14]; k = np.random.default_rng(20261222).permutation(len(D))[:150]
json.dump([{'id': D[j][0], 'text': D[j][1]} for j in sorted(k)], open(sys.argv[3].replace('used', 'sentences'), 'w'), indent=0); print(len(D), 'candidates of 5 to 14 words, 150 drawn')
