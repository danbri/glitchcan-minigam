"""One judge over folders of clips (render.mjs).  python3 judge.py <judge|utmos22> <out.jsonl> <dir> ... [--loud] [--n k]
Clean and telephone (harness/augment.py, noise seed fixed). Default: the judge's own peak normalisation, as in all earlier tests. --loud: every clip gets
the same RMS in its VOWELS (0.05), so a loud /s/ does not change the level of the words; for information only. Resumable; JT threads (2)."""
import json, os, sys, time
import numpy as np, soundfile as sf
GP = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')); sys.path.insert(0, os.path.dirname(GP)); sys.path.insert(0, GP)
from harness import augment, judges, mos  # noqa: E402
a = sys.argv[1:]; loud = '--loud' in a; n = int(a[a.index('--n') + 1]) if '--n' in a else None
if n: del a[a.index('--n'):a.index('--n') + 2]
a = [x for x in a if x != '--loud']; name, out, dirs = a[0], a[1], a[2:]
have = set()
if os.path.exists(out):
    for l in open(out): r = json.loads(l); have.add((r['d'], r['i'], r['j'], r['l']))
N = int(os.environ.get('JT', 2)); M = None; log = open(out, 'a'); t0 = time.time(); k = 0; PAD = np.zeros(4000, np.float32); seen = {}
R = {d: (json.load(open(d + '/ref.json'))[:n], {r['id']: r for r in json.load(open(d + '/raw.json'))}) for d in dirs}
for q in range(max(len(r[0]) for r in R.values())):
    for d in dirs:
        ref, raw = R[d]
        if q >= len(ref): continue
        r = ref[q]; D = os.path.basename(d)
        if (D, r['id'], name, int(loud)) in have: continue
        b = open(d + '/' + r['wav'], 'rb').read()  # a clip that is byte-identical to one of another folder is judged once
        if b in seen.get(r['id'], {}): log.write(json.dumps({'d': D, 'i': r['id'], 'j': name, 'l': int(loud), 'v': seen[r['id']][b]}) + '\n'); log.flush(); continue
        if M is None: M = mos.get(name, threads=N) if name == 'utmos22' else judges.get(name, threads=N)
        x = sf.read(d + '/' + r['wav'], dtype='float32')[0]; g = 0.05 / (raw[r['id']]['vrms'] * 0.7 / raw[r['id']]['peak'])
        if name == 'utmos22': v = round(float(M.model.scores((x * g).astype(np.float32))['utmos22'] if loud else M.score(x)), 4)
        else:
            v = []
            for c in ('clean', 'tel'):
                y = augment.apply(c, x, rng=0)
                v.append(' '.join(M._decode(np.concatenate([PAD, (y * g).astype(np.float32), PAD])).split()) if loud else M.transcribe(y))
        seen.setdefault(r['id'], {})[b] = v; log.write(json.dumps({'d': D, 'i': r['id'], 'j': name, 'l': int(loud), 'v': v}) + '\n'); log.flush(); k += 1
        if k % 100 == 0: print(name, k, round((time.time() - t0) / k, 2), 's per clip', flush=True)
print('DONE', name, k, round(time.time() - t0))
