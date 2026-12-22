"""Choose the ARCTIC prompts of the replacement test 2: python3 -I pick.py <repo> <old-engine-copy> <bdl.parquet> <out.json> [n]
Eligible: 6 to 14 words, no digits, every word in our lexicon, the same phones from the present and the 2026-12-20 front end,
and the text in no committed text file of geckopeach/ and docs/ (so no search, fit or adoption set of the engine has it).
Then n of them at random (default_rng(222)), in file order."""
import sys, os, gzip, json, re, subprocess
import numpy as np, pyarrow.parquet as pq
repo, old, ap, out = sys.argv[1:5]; n = int(sys.argv[5]) if len(sys.argv) > 5 else 96
norm = lambda s: re.sub(r'[^a-z]+', ' ', s.lower()).strip()
C = []
for r in ('geckopeach', 'docs'):
    for dp, dn, fn in os.walk(os.path.join(repo, r)):
        if 'swap2-20261222' in dp: continue
        for f in fn:
            p = os.path.join(dp, f)
            if f.endswith('.gz'): b = gzip.open(p).read()
            elif f.split('.')[-1] in 'json py mjs js md txt csv tsv sh jsonl html'.split(): b = open(p, 'rb').read()
            else: continue
            C.append(norm(b.decode('utf8', 'ignore')))
C = ' | '.join(C)
A = [(r['file'].split('-')[-1][:-4], r['text']) for r in pq.read_table(ap, columns=['file', 'text']).to_pylist()]
ok = [a for a in A if 6 <= len(a[1].split()) <= 14 and not re.search(r'\d', a[1])]
un = [a for a in ok if norm(a[1]) not in C]
tf = out + '.tmp'; json.dump([t for _, t in un], open(tf, 'w'))
P = [json.loads(subprocess.run(['node', os.path.join(x, 'geckopeach/tools/ceiling.mjs'), 'phones', tf], capture_output=True, text=True, check=True).stdout) for x in (repo, old)]
os.remove(tf)
ph = lambda s: [(w['text'], w['phones']) for p in s for w in p['words']]
el = [a for a, x, y in zip(un, *P) if ph(x) == ph(y) and all(w['source'] == 'lexicon' for p in x for w in p['words'])]
print(len(A), 'prompts', len(ok), 'length ok', len(un), 'unused', len(el), 'eligible')
k = sorted(np.random.default_rng(222).choice(len(el), n, replace=False))
json.dump([{'id': el[i][0], 'text': el[i][1]} for i in k], open(out, 'w'), indent=0)
