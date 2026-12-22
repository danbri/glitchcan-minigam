"""Choose the ARCTIC prompts of part "targets":  python3 -I pick.py <repo> <dir with bdl|rms|aew|jmk.parquet> <out.json> [n]
Eligible: 6 to 14 words, no digit, each word in our lexicon, all four men read it, and the text IS already in a committed text file of geckopeach/ or docs/ (so no unused
test sentence is lost). n of them at random (default_rng(2212)), in file order. Also writes WAV + items.json for each man to <dir>/../<man>/ ."""
import gzip, io, json, os, re, sys
import numpy as np, pyarrow.parquet as pq, soundfile as sf
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../../men-20261222/scripts')
import prep
repo, dl, out = sys.argv[1:4]; n = int(sys.argv[4]) if len(sys.argv) > 4 else 300
norm = lambda s: re.sub(r'[^a-z]+', ' ', s.lower()).strip()
C = []
for r in ('geckopeach', 'docs'):
    for dp, dn, fn in os.walk(os.path.join(repo, r)):
        if 'round2-20261222' in dp: continue
        for f in fn:
            p = os.path.join(dp, f)
            if f.endswith('.gz'): b = gzip.open(p).read()
            elif f.split('.')[-1] in 'json py mjs js md txt csv tsv sh jsonl html'.split(): b = open(p, 'rb').read()
            else: continue
            C.append(norm(b.decode('utf8', 'ignore')))
C = ' | '.join(C)
men = ('bdl', 'rms', 'aew', 'jmk'); key = lambda r: r['file'].split('-')[-1][:-4]
T = {m: {key(r): r['text'] for r in pq.read_table(f'{dl}/{m}.parquet', columns=['file', 'text']).to_pylist()} for m in men}
ids = [i for i in T['bdl'] if all(norm(T[m].get(i, '')) == norm(T['bdl'][i]) for m in men)]
ok = [i for i in ids if 6 <= len(T['bdl'][i].split()) <= 14 and not re.search(r'\d', T['bdl'][i])]
used = [i for i in ok if norm(T['bdl'][i]) in C]
el = [i for i, p in zip(used, prep.phones([T['bdl'][i] for i in used], out + '.tmp')) if prep.usable(p)]; os.remove(out + '.tmp')
print(len(ids), 'read by all', len(ok), 'length ok', len(used), 'already used', len(el), 'in the lexicon')
k = [el[i] for i in sorted(np.random.default_rng(2212).choice(len(el), min(n, len(el)), replace=False))]
json.dump([{'id': i, 'text': T['bdl'][i]} for i in k], open(out, 'w'), indent=0)
for m in men:
    d = f'{dl}/../{m}'; os.makedirs(d, exist_ok=True); S = set(k)
    for r in pq.read_table(f'{dl}/{m}.parquet').to_pylist():
        if key(r) in S: x, fs = sf.read(io.BytesIO(r['audio']['bytes']), dtype='float64'); prep.write(d, key(r), x, fs)
    json.dump([{'id': i, 'text': T['bdl'][i]} for i in k], open(d + '/items.json', 'w'))
