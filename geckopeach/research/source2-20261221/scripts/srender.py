# Render the 50 screen sentences (harness TRAIN + HELDOUT + HELDOUT2) or the 150 large-set sentences
# (research/largeset-20261216/sentences.json) with a knobs JSON, as 16 kHz FLAC <voice>-<ii>.flac + manifest.json
# (compatible with research/prosody2-20261216/scripts/judge2.py and mos2.py).
#   REPO=<checkout> python3 -I srender.py <outdir> <knobs.json|{}> voice[,voice] [50|150]
# Knob names as tools/knobs.mjs. Record: docs/geckopeach-source2-20261221.md.
import sys, os, json, subprocess, glob
R = os.environ.get('REPO', os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../..')))
out, kf, voices = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
n = sys.argv[4] if len(sys.argv) > 4 else '50'
if n == '150':
    S = json.load(open(os.path.join(R, 'geckopeach/research/largeset-20261216/sentences.json')))
    S = [s['text'] if isinstance(s, dict) else s for s in S]
else:
    sys.path.insert(0, os.path.join(R, 'geckopeach'))
    from harness.sentences import TRAIN, HELDOUT, HELDOUT2
    S = TRAIN + HELDOUT + HELDOUT2
if os.environ.get('NS'): S = S[:int(os.environ['NS'])]
os.makedirs(out, exist_ok=True)
kn = json.load(open(kf)) if os.path.exists(kf) else json.loads(kf)
items = [{'text': s, 'voice': v, 'out': os.path.join(out, f'{v}-{i:02d}.wav')} for v in voices for i, s in enumerate(S)]
W = int(os.environ.get('WORKERS', '2'))
procs = []
for w in range(W):
    p = subprocess.Popen(['nice', '-n', '10', 'node', os.path.join(R, 'geckopeach/tools/render-batch.mjs')], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
    p.stdin.write(json.dumps({'knobs': kn, 'items': items[w::W]}) + '\n'); p.stdin.close(); procs.append(p)
for p in procs:
    r = p.stdout.read(); p.wait()
    if '"ok":false' in r: print(r); sys.exit(1)
json.dump({'sentences': S, 'voices': voices, 'knobs': kn}, open(os.path.join(out, 'manifest.json'), 'w'))
subprocess.run(['python3', '-I', os.path.join(R, 'geckopeach/research/prosody2-20261216/scripts/tof.py'), out], check=True)
