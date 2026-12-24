"""Is it our way to make the level, or is it the judge?   python3 gain.py <scratch>    -> tr/t3: the voice without effort times the TRUE level curve as a plain gain; tr/r0: the recordings; tr/r1: the recordings with that part of their level taken away (gain of the opposite sign)"""
import sys, json, os, numpy as np, soundfile as sf
S = sys.argv[1].rstrip('/'); J = json.load(open(S + '/t1.json')); info = json.load(open(S + '/tr/t0/info.json')); os.makedirs(S + '/tr/t3', exist_ok=True); os.makedirs(S + '/tr/r0', exist_ok=True); os.makedirs(S + '/tr/r1', exist_ok=True)
def curve(l, n, o, sg): t = np.arange(n) / 16000 - o; g = np.interp(t, l['t'], np.array(l['v']) * 6.3); w = np.hanning(162); w /= w.sum(); return 10 ** (sg * np.convolve(np.pad(g, 81, 'edge'), w, 'same')[81:-81] / 20)
for i, q in J.items():
    l = q['one']['level']; o = info[i]['phones'][0][1] - q['one']['phones'][0]['t0']; x, fs = sf.read(f'{S}/tr/t0/{i}.wav'); assert fs == 16000; y = x * curve(l, len(x), o, 1); sf.write(f'{S}/tr/t3/{i}.wav', y / max(1, np.abs(y).max() / .98), fs)
    x, fs = sf.read(f'/home/user/wt-diff-dl/r3spk/bdl/wav/{i}.wav'); sf.write(f'{S}/tr/r0/{i}.wav', x, fs); y = x * curve(l, len(x), 0, -1); sf.write(f'{S}/tr/r1/{i}.wav', y / max(1, np.abs(y).max() / .98), fs)
