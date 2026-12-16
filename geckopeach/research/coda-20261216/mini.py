# Probe a few Harvard sentences under several knob variants in one judge-ready directory.
#   python3 mini.py <repo> <outdir> <variants.json> [idx,idx,...] [voices]
# variants.json: {"name": {knobs}, ...}; writes <outdir>/<name>_<voice>-NN.wav and a manifest whose "voices" are
# name_voice, so tools/errors/judge.py and cmp4-like tables work on it unchanged.
import sys, os, json, subprocess
repo, out, vf = sys.argv[1:4]
idx = [int(i) for i in (sys.argv[4] if len(sys.argv) > 4 else '1,2,7,45').split(',')]
voices = (sys.argv[5] if len(sys.argv) > 5 else 'man,woman').split(',')
sys.path.insert(0, os.path.join(repo, 'geckopeach'))
from harness.sentences import TRAIN, HELDOUT, HELDOUT2
S = TRAIN + HELDOUT + HELDOUT2
V = json.load(open(vf))
os.makedirs(out, exist_ok=True)
names = []
procs = []
for n, kn in V.items():
    for v in voices:
        names.append(f'{n}_{v}')
        items = [{'text': S[i], 'voice': v, 'out': os.path.join(out, f'{n}_{v}-{k:02d}.wav')} for k, i in enumerate(idx)]
        p = subprocess.Popen(['nice', '-n', '10', 'node', os.path.join(repo, 'geckopeach/tools/render-batch.mjs')], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
        p.stdin.write(json.dumps({'knobs': kn, 'items': items}) + '\n'); p.stdin.close(); procs.append(p)
        if len(procs) >= 3:
            procs[0].stdout.read(); procs[0].wait(); procs.pop(0)
for p in procs: p.stdout.read(); p.wait()
json.dump({'sentences': [S[i] for i in idx], 'voices': names, 'idx': idx}, open(os.path.join(out, 'manifest.json'), 'w'))
print(len(names), 'variants x', len(idx))
