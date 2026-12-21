"""Before/after clip pairs (64 kb/s MP3) of large-set sentences: master defaults against a knob file.
  python3 -I clips.py <repo> <knobs.json> <outdir> <voices> <sentence ids>     e.g. ... man,woman 15,41,128
Before renders are byte-identical to the judged master renders (default knobs); after = the knob file.
For a voice whose plan already holds the knob (after adoption), use a checkout before the adoption for 'before'."""
import sys, os, json, subprocess, tempfile
R, kf, out, voices, ids = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4].split(','), [int(x) for x in sys.argv[5].split(',')]
S = [s['text'] if isinstance(s, dict) else s for s in json.load(open(os.path.join(R, 'geckopeach/research/largeset-20261216/sentences.json')))]
os.makedirs(out, exist_ok=True); tmp = tempfile.mkdtemp()
for tag, kn in (('before', {}), ('after', json.load(open(kf)))):
    items = [{'text': S[i], 'voice': v, 'out': f'{tmp}/{v}-{i:03d}-{tag}.wav'} for v in voices for i in ids]
    subprocess.run(['nice', '-n', '10', 'node', os.path.join(R, 'geckopeach/tools/render-batch.mjs')], input=json.dumps({'knobs': kn, 'items': items}) + '\n', text=True, capture_output=True, check=True)
    for it in items:
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', it['out'], '-ac', '1', '-b:a', '64k', os.path.join(out, os.path.basename(it['out'])[:-4] + '.mp3')], check=True)
print('\n'.join(f'{i}: {S[i]}' for i in ids))
