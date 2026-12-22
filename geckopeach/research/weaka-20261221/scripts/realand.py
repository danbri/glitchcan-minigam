"""Judge the CMU ARCTIC recordings (bdl, slt) of the aa sentences with "and a" (Parakeet-TDT, Moonshine base; clean and
tel): do the judges hear real "and a" as "and the"? A ceiling for the engine's count.
  python3 -I realand.py <repo> <ref dir bdl> <ref dir slt> <out.json>    Record: docs/geckopeach-weaka-20261221.md."""
import sys, os, json, re, soundfile as sf
from scipy.signal import resample_poly
repo, rb, rs, outf = sys.argv[1:5]
sys.path.insert(0, os.path.join(repo, 'geckopeach')); from harness import judges, augment
out = {}
for jn in ('parakeet-tdt', 'moonshine-base'):
    j = judges.get(jn, threads=2)
    for d in (rb, rs):
        for r in json.load(open(os.path.join(d, 'ref.json'))):
            if not re.search(r'\band a\b', r['text'].lower()): continue
            x, fs = sf.read(os.path.join(d, r['wav']), dtype='float32')
            for c in ('clean', 'tel'):
                out.setdefault(r['id'], {'text': r['text']})[f'{jn}-{c}'] = j.transcribe(augment.apply(c, x, rng=0))
json.dump(out, open(outf, 'w'), indent=1)
n = sum(1 for r in out.values() for k, h in r.items() if k != 'text'); m = sum(1 for r in out.values() for k, h in r.items() if k != 'text' and not re.search(r'\band a\b', h.lower()))
print(f'"and a" missed in {m} of {n} judgements of real speech')
