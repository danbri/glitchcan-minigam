"""Clips without names for a blind test: python3 clips.py <folder of learned/say.mjs> <texts.json> <out folder>   -> <text>-<woman|man>-<A|B|C>.mp3, 48 kHz, 128 kbit/s, -23 LUFS; <out folder>/../check/clips-key.json says which letter is which form (open it after the test)."""
import json, os, subprocess, sys, zlib; import numpy as np
S, texts, out = sys.argv[1:]; T = json.load(open(texts)); os.makedirs(out, exist_ok=True); K = {}
def q(f, a, *more): return subprocess.run(['ffmpeg', '-hide_banner', '-nostdin', '-y', '-i', f, '-af', a, *(more or ('-f', 'null', '-'))], capture_output=True, text=True, check=True).stderr
level = lambda f: float(q(f, 'ebur128').split('Integrated loudness:')[1].split('I:')[1].split('LUFS')[0])
for i in T:
    for w in ('woman', 'man'):
        o = np.random.default_rng(zlib.crc32(f'blind {i} {w}'.encode())).permutation(['now', 'physics', 'learned'])
        for a, form in zip('ABC', o):
            f, g = f'{S}/{w}-{form}/{i}.wav', f'{out}/{i}-{w}-{a}.mp3'; q(f, f'volume={-23 - level(f)}dB', '-ar', '48000', '-b:a', '128k', '-map_metadata', '-1', g); K[f'{i}-{w}-{a}'] = str(form); m = float(q(g, 'volumedetect').split('max_volume:')[1].split('dB')[0]); print(f'{i}-{w}-{a}', 'loudness %.1f LUFS, largest sample %.1f dB' % (level(g), m), 'TOO LARGE' if m >= 0 else '', flush=True)
json.dump(K, open(out + '/../check/clips-key.json', 'w'), indent=1)
