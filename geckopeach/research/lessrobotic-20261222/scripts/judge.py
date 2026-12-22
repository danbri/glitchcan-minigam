"""One judge over render folders, clean sound, peak-normalised by the judge.  python3 judge.py <judge|utmos22> <out.jsonl> <dir> ...   One thread, one model."""
import json, os, sys
import numpy as np, soundfile as sf
GP = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')); sys.path.insert(0, os.path.dirname(GP)); sys.path.insert(0, GP)
from harness import judges, mos  # noqa: E402
name, out, dirs = sys.argv[1], sys.argv[2], sys.argv[3:]
M = mos.get(name, threads=1) if name == 'utmos22' else judges.get(name, threads=1)
with open(out, 'a') as f:
    for d in dirs:
        for r in json.load(open(d + '/items.json')):
            x, fs = sf.read(f"{d}/{r['id']}.wav", dtype='float32'); assert fs == 16000
            v = round(float(M.score(x)), 4) if name == 'utmos22' else M.transcribe(x)
            f.write(json.dumps({'d': os.path.basename(d), 'i': r['id'], 'j': name, 'v': v}) + '\n'); f.flush()
print('DONE', name)
