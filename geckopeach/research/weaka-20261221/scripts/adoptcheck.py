# adoptcheck.py <repo> <out dir> <voice>:<judged run dir>:<idx,...> ...: render the listed fresh-set sentences with
# default knobs (the adopted voices.js), 16 kHz FLAC (prosody2 tof.py), and compare the samples with the judged run's
# clips. Prints SAME/DIFF per clip. Copy of research/dh2-20261221/scripts. Copy of research/avoiced-20261221/scripts. Record: docs/geckopeach-weaka-20261221.md.
import sys, os, json, subprocess
import numpy as np, soundfile as sf
R, out = sys.argv[1], sys.argv[2]; specs = [a.split(':') for a in sys.argv[3:]]
S = [s['text'] if isinstance(s, dict) else s for s in json.load(open(os.path.join(R, 'geckopeach/research', os.environ.get('SETF', 'freshset-20261221/sentences.json'))))]
os.makedirs(out, exist_ok=True)
items = [{'text': S[int(i)], 'voice': v, 'out': os.path.join(out, f'{v}-{int(i):02d}.wav')} for v, d, ix in specs for i in ix.split(',')]
p = subprocess.run(['node', os.path.join(R, 'geckopeach/tools/render-batch.mjs')], input=json.dumps({'knobs': {}, 'items': items}) + '\n', text=True, capture_output=True)
json.dump({'sentences': S, 'voices': sorted({v for v, _, _ in specs})}, open(os.path.join(out, 'manifest.json'), 'w'))
subprocess.run(['python3', '-I', os.path.join(R, 'geckopeach/research/prosody2-20261216/scripts/tof.py'), out], capture_output=True)
for v, d, ix in specs:
    for i in ix.split(','):
        a = sf.read(os.path.join(out, f'{v}-{int(i):02d}.flac'))[0]; b = sf.read(os.path.join(d, f'{v}-{int(i):02d}.flac'))[0]
        print(v, i, 'SAME' if a.shape == b.shape and np.array_equal(a, b) else 'DIFF', os.path.basename(d))
