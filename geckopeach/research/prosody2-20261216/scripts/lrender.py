# Render the 150 large-set Harvard sentences (research/largeset-20261216/sentences.json) for some voices with knobs, as
# 16 kHz FLAC <voice>-<iii>.flac (judge2.py-compatible manifest; i printed with 2 digits min).
#   python3 lrender.py <outdir> <knobs.json> voice[,voice]
import sys, os, json, subprocess
R = os.environ.get('REPO', '/home/user/glitchcan-minigam/.claude/worktrees/agent-ae42fdd1517310682')
out, kf, voices = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
S = json.load(open(os.path.join(R, 'geckopeach/research/largeset-20261216/sentences.json')))
S = [s['text'] if isinstance(s, dict) else s for s in S]
os.makedirs(out, exist_ok=True)
kn = json.load(open(kf))
items = [{'text': s, 'voice': v, 'out': os.path.join(out, f'{v}-{i:02d}.wav')} for v in voices for i, s in enumerate(S)]
procs = []
for w in range(4):
    p = subprocess.Popen(['nice', '-n', '10', 'node', os.path.join(R, 'geckopeach/tools/render-batch.mjs')], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
    p.stdin.write(json.dumps({'knobs': kn, 'items': items[w::4]}) + '\n'); p.stdin.close(); procs.append(p)
for p in procs: p.stdout.read(); p.wait()
json.dump({'sentences': S, 'voices': voices}, open(os.path.join(out, 'manifest.json'), 'w'))
subprocess.run(['python3', '-I', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tof.py'), out])
