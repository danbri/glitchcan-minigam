# Render the 50 Harvard sentences (harness/sentences.py) at 48 kHz through tools/render-batch.mjs, 4 workers.
#   python3 geckopeach/tools/errors/render.py <repo> <outdir> [knobs.json]     (VOICES=man,woman default)
# Method: the geckopeach skill, "Error classes".
import sys, json, os, subprocess
repo, out = sys.argv[1], sys.argv[2]
knobs = json.load(open(sys.argv[3])) if len(sys.argv) > 3 else {}
voices = os.environ.get('VOICES', 'man,woman').split(',')
sys.path.insert(0, os.path.join(repo, 'geckopeach'))
from harness.sentences import TRAIN, HELDOUT, HELDOUT2
S = TRAIN + HELDOUT + HELDOUT2
os.makedirs(out, exist_ok=True)
items = [{'text': s, 'voice': v, 'out': os.path.join(out, f'{v}-{i:02d}.wav')} for v in voices for i, s in enumerate(S)]
# split into 4 workers
procs = []
for w in range(4):
    p = subprocess.Popen(['nice', '-n', '10', 'node', os.path.join(repo, 'geckopeach/tools/render-batch.mjs')],
                         stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
    p.stdin.write(json.dumps({'knobs': knobs, 'items': items[w::4]}) + '\n'); p.stdin.close()
    procs.append(p)
for p in procs:
    print(p.stdout.read().strip()); p.wait()
json.dump({'sentences': S, 'voices': voices}, open(os.path.join(out, 'manifest.json'), 'w'))
