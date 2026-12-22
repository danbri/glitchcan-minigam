"""Before/after clips: the first six sentences of the confirm set, seed 7, MP3. Not selected.  python3 clips.py <voice> ...
before = G (the voice with its repair), after = the new setting; old = the voice of 2026-12-21. Out: ../clips/"""
import json, os, subprocess, sys
import common as c
O = os.path.join(c.D, 'clips'); os.makedirs(O, exist_ok=True); R = c.lossrun.Runner('crest', 'man')
for v in sys.argv[1:]:
    R = c.lossrun.Runner('crest', v); ST = json.load(open(os.path.join(c.D, 'confirm-%s.json' % v)))
    for i, t in enumerate(c.SETS['confirm'][:6]):
        for lab, n in (('old', 'base'), ('before', 'G'), ('after', 'new')):
            R.ask(cmd='render', knobs=ST[n], text=t, seed=7, out=R.tmp); f = '%s/%s-%d-%s.mp3' % (O, v, i + 1, lab)
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', '48000', '-ac', '1', '-i', R.tmp, '-b:a', '64k', f], check=True); print(f)
