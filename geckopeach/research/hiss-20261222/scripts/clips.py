"""python3 clips.py <repo before> <repo after> <out dir> <voices,>: before/after clips (MP3, 64 kbit/s, mono) of six sentences with /s/, /sh/ and /ch/.
Each pair has ONE gain for both clips (the page's gain 1.2, less if a peak would pass 0.99), so the vowels keep their real relation. No limiter."""
import json, os, subprocess, sys, tempfile
import numpy as np, soundfile as sf
T = ["She chose the cheap ship to Chelsea.", "Such a short speech should reach the station.", "The shy child washed six dishes in the kitchen.",
     "He watched the last fish splash near the beach.", "Charles sells fresh cheese at the church shop.", "Each session starts with a sharp question."]
b, a, out, voices = sys.argv[1:5]; H = os.path.dirname(os.path.abspath(__file__)); os.makedirs(out, exist_ok=True)
for v in voices.split(','):
    with tempfile.TemporaryDirectory() as t:
        json.dump([{'id': str(i + 1), 'text': x} for i, x in enumerate(T)], open(t + '/i.json', 'w'))
        for n, r in (('before', b), ('after', a)): subprocess.run(['node', H + '/render.mjs', r, v, t + '/i.json', f'{t}/{n}', '--raw'], check=True, stdout=subprocess.DEVNULL)
        raw = {n: {r['id']: r['peak'] for r in json.load(open(f'{t}/{n}/raw.json'))} for n in ('before', 'after')}
        for i in range(1, len(T) + 1):
            i = str(i); g = min(1.2, .99 / max(raw['before'][i], raw['after'][i]))
            for n in ('before', 'after'):
                x, sr = sf.read(f'{t}/{n}/{i}.wav'); x = x * g * raw[n][i] / np.abs(x).max(); sf.write(t + '/x.wav', x, sr)
                subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', t + '/x.wav', '-b:a', '64k', f'{out}/{v}-{i}-{n}.mp3'], check=True)
        print(v, 'raw peaks', raw)
