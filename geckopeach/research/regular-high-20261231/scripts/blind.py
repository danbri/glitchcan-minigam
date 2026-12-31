"""Six pairs of clips for a blind comparison: three of the man, three of the woman; the texts and the sides by chance (a fixed seed), not by choice.   python3 blind.py <folder of say.mjs> <texts.json> <out folder>      Needs ffmpeg. pairs.json: what to ask; key.json: which clip is new. Give key.json to nobody who listens."""
import json, os, random, subprocess, sys
s, T, out = sys.argv[1], json.load(open(sys.argv[2])), sys.argv[3]; os.makedirs(out, exist_ok=True); g = random.Random(20261231); ids = g.sample(sorted(T), 6); key = {}; pairs = []
for k, i in enumerate(ids):
    new, old = (('calm', 'both') if k % 2 == 0 else ('drift', 'wclear')); side = g.random() < .5; a, b = (new, old) if side else (old, new); key[f'pair-{k + 1}'] = dict(new='a' if side else 'b', a=a, b=b)
    for c, n in (('a', a), ('b', b)): subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{s}/{n}48/13/{i}.wav', '-ac', '1', '-b:a', '160k', '-map_metadata', '-1', '-bitexact', f'{out}/pair-{k + 1}-{c}.mp3'], check=True)
    pairs.append(dict(pair=k + 1, voice='man' if k % 2 == 0 else 'woman', text=T[i], question='Which one sounds more like a person: a, b, or no difference?'))
json.dump(pairs, open(out + '/pairs.json', 'w'), indent=1); json.dump(key, open(out + '/key.json', 'w'), indent=1)
