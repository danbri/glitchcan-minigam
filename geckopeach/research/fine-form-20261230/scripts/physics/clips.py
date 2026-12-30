"""Clips of forms for people: python3 clips.py <folder of say.mjs> <texts.json> <out folder> <label>=<form> ...   -> <out>/<text>-<label>.mp3, 48 kHz, 128 kbit/s, -23 LUFS, no other change. Prints the largest sample after the change of the level."""
import json, os, subprocess, sys
S, T, out, *N = sys.argv[1:]; os.makedirs(out, exist_ok=True); q = lambda f, g, *o: subprocess.run(['ffmpeg', '-y', '-hide_banner', '-i', f, '-af', g, *(o or ('-f', 'null', '-'))], capture_output=True, text=True).stderr; top = {}
for a in N:
    n, form = a.split('=', 1)
    for i in json.load(open(T)):
        f = f'{S}/{form}/{i}.wav'; e = q(f, 'ebur128').split('Integrated loudness:')[1]; g = f"volume={-23 - float(e.split('I:')[1].split('LUFS')[0])}dB"; m = float(q(f, g + ',volumedetect').split('max_volume:')[1].split('dB')[0]); top[n] = max(top.get(n, -99), m); q(f, g, '-ar', '48000', '-b:a', '128k', '-map_metadata', '-1', f'{out}/{i}-{n}.mp3')
print(len(os.listdir(out)), 'files; largest sample, dB:', top)
