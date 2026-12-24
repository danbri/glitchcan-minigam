"""Clips for the page: silence at both ends, one loudness for all, mono MP3 128 kbit/s, names by chance.  python3 finish.py <work folder of render.sh>
Loudness: ITU-R BS.1770 (ffmpeg ebur128), one common value for all clips, the highest that leaves 1.5 dB under full scale (true peak) in each clip. No limiter, no other change of the sound.
Writes ../clips/*.mp3, pairs.json (the key) and clips.json (levels measured in the MP3 files). Names already in pairs.json are used again."""
import json, os, re, secrets, subprocess, sys
import numpy as np, soundfile as sf
os.chdir(os.path.dirname(os.path.abspath(__file__))); W = sys.argv[1]; T = json.load(open('texts.json')); os.makedirs('../clips', exist_ok=True)
Q = dict(a=('Q1', 'live2', 'u0'), b=('Q2', 'u0', 'z07'), c=('Q3', 'live3', 'new3')); SAME = dict(s1='u0', s2='new3')
def level(f):
    e = subprocess.run(['ffmpeg', '-nostats', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary:')[1]
    return float(re.search(r'I:\s+(-?[\d.]+) LUFS', e)[1]), float(re.search(r'Peak:\s+(-?[\d.]+) dBFS', e)[1])
clips = [(i, v) for i in T for v in ([SAME[i]] if i in SAME else Q[i[0]][1:])]; wav = {}; os.makedirs(W + '/fin', exist_ok=True)
for i, v in clips:
    x, sr = sf.read(f'{W}/wav/{v}/{i}.wav'); assert sr == 48000 and x.ndim == 1
    p = json.load(open(f'{W}/wav/{v}/info.json'))[i]['phones']; end = int((p[-1][2] + .10) * sr); y = np.r_[np.zeros(int(.25 * sr)), x[:end], np.zeros(max(0, end - len(x)) + int(.2 * sr))]  # speech starts at 0.30 s, 0.30 s after the last sound
    n = int(.03 * sr); b = int(.25 * sr); y[b:b + n] *= np.linspace(0, 1, n); e = b + min(end, len(x)); y[e - n:e] *= np.linspace(1, 0, n); wav[i, v] = y; sf.write(f'{W}/fin/{i}-{v}.wav', y, sr, 'FLOAT')
L = {c: level(f'{W}/fin/{c[0]}-{c[1]}.wav') for c in clips}; goal = min(-16., *(l - 1.5 - p for l, p in L.values())); print('common loudness %.2f LUFS' % goal)
old = {(p['id'], v): p[k] for p in json.load(open('pairs.json')) for k, v in (('a', p['A']), ('b', p['B']))} if os.path.exists('pairs.json') else {}; name, out = {}, {}
for c in clips:
    name[c] = n = old.get(c) or ''.join(secrets.choice('bcdfghjkmnpqrstvwxz') for _ in range(6)) + '.mp3'; g = 10 ** ((goal - L[c][0]) / 20)
    sf.write(f'{W}/fin/g.wav', wav[c] * g, 48000, 'FLOAT'); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{W}/fin/g.wav', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '128k', '-map_metadata', '-1', '-id3v2_version', '0', '-fflags', '+bitexact', '-flags:a', '+bitexact', f'../clips/{n}'], check=True)
    l, p = level(f'../clips/{n}'); out[n] = dict(text=c[0], voice=c[1], gainDb=round(goal - L[c][0], 2), lufs=l, truePeakDb=p, seconds=round(len(wav[c]) / 48000, 2), bytes=os.path.getsize(f'../clips/{n}'))
json.dump([dict(id=i, q='same' if i in SAME else Q[i[0]][0], text=T[i], A=SAME.get(i) or Q[i[0]][1], B=SAME.get(i) or Q[i[0]][2], a=name[i, SAME.get(i) or Q[i[0]][1]], b=name[i, SAME.get(i) or Q[i[0]][2]]) for i in T], open('pairs.json', 'w'), indent=1)
json.dump(out, open('clips.json', 'w'), indent=1)
for n, o in out.items(): print(n, *o.values())
