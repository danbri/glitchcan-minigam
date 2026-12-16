# render150.py VARREPO OUT VOICE : the 150 large-set Harvard sentences (research/largeset-20261216/sentences.json) at 48 kHz
# through tools/render-batch.mjs (4 workers), then 16 kHz FLAC <voice>-<i>.flac and manifest.json (as render16.sh)
import sys, json, os, subprocess, soundfile as sf
repo, out, voice = sys.argv[1:4]
sys.path.insert(0, os.path.join(repo, 'geckopeach'))
from harness.render import load16k
S = [s['text'] for s in json.load(open('/home/user/glitchcan-minigam/.claude/worktrees/agent-a09a964ca3cc99ca3/geckopeach/research/largeset-20261216/sentences.json'))]
os.makedirs(out, exist_ok=True)
items = [{'text': s, 'voice': voice, 'out': os.path.join(out, f'{voice}-{i:02d}.wav')} for i, s in enumerate(S)]
ps = []
for w in range(4):
    p = subprocess.Popen(['nice', '-n', '10', 'node', os.path.join(repo, 'geckopeach/tools/render-batch.mjs')], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
    p.stdin.write(json.dumps({'knobs': {}, 'items': items[w::4]}) + '\n'); p.stdin.close(); ps.append(p)
for p in ps: p.stdout.read(); p.wait()
for it in items:
    sf.write(it['out'][:-4] + '.flac', load16k(it['out']), 16000, subtype='PCM_16'); os.remove(it['out'])
json.dump({'sentences': S, 'voices': [voice]}, open(os.path.join(out, 'manifest.json'), 'w'))
