"""python3 clips.py <repo before> <repo after> <voice> <out.mp3> <out.txt>: one MP3 with three sentences, each before and then after, for a listener.
The vowels of all six parts have the same RMS level, and one gain is used so that the loudest peak is 0.97 (no limiter). 0.7 s of silence between parts, 1.2 s between pairs."""
import json, os, subprocess, sys, tempfile
import numpy as np, soundfile as sf
T = ["Try the apple tree.", "He walked through the trees.", "I tried to look through it."]
b, a, v, mp3, txt = sys.argv[1:6]; H = os.path.dirname(os.path.abspath(__file__)); P = []
with tempfile.TemporaryDirectory() as t:
    json.dump([{'id': str(i), 'text': x} for i, x in enumerate(T)], open(t + '/i.json', 'w'))
    for n, r in (('before', b), ('after', a)): subprocess.run(['node', H + '/../../hiss-20261222/scripts/render.mjs', r, v, t + '/i.json', f'{t}/{n}', '--raw'], check=True, stdout=subprocess.DEVNULL)
    raw = {n: {r['id']: r for r in json.load(open(f'{t}/{n}/raw.json'))} for n in ('before', 'after')}
    for i in range(len(T)):
        for n in ('before', 'after'):
            x, sr = sf.read(f'{t}/{n}/{i}.wav'); q = raw[n][str(i)]; x = x / np.abs(x).max() * q['peak'] / q['vrms']; P.append((i, n, x)) # vowel RMS = 1
    g = .97 / max(np.abs(x).max() for *_, x in P); o = []; L = [f'Voice: {v}. Vowels of all parts at the same level. Start time, version, text.']; k = 0
    for i, n, x in P:
        L.append(f'{k / sr:6.2f} s  {n:6s}  {T[i]}'); s = np.zeros(int(sr * (.7 if n == 'before' else 1.2))); o += [x * g, s]; k += len(x) + len(s)
        print(L[-1], ' peak/vowel RMS, dB', round(20 * np.log10(np.abs(x).max()), 1))
    sf.write(t + '/x.wav', np.concatenate(o), sr); subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', t + '/x.wav', '-b:a', '96k', mp3], check=True)
open(txt, 'w').write('\n'.join(L) + f'\n{k / sr:6.2f} s  end\n')
