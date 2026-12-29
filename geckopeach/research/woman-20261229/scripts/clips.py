"""The nine listening texts by each form of the woman (forms.json), folds `breath`: quiet ends cut, -23 LUFS, mp3 96 kbit/s, 48 kHz; the method of ../../identity-20261229/scripts/clips.py.
  python3 clips.py <work folder> <out folder> [forms ...]   -> <out>/<text>-<form>.mp3 and <out>/loudness.json"""
import json, os, subprocess, sys, numpy as np, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); I = H + '/../../identity-20261229/scripts'; sys.path.insert(0, I); from clips import T, lufs
if __name__ == '__main__':
    w, out = sys.argv[1:3]; F = json.load(open(H + '/forms.json')); N = sys.argv[3:] or list(F); os.makedirs(w, exist_ok=True); os.makedirs(out, exist_ok=True); json.dump(T, open(w + '/texts.json', 'w')); json.dump({n: F[n] for n in N}, open(w + '/persons.json', 'w')); L = json.load(open(out + '/loudness.json')) if os.path.exists(out + '/loudness.json') else {}
    subprocess.run(['nice', 'node', I + '/say.mjs', w + '/persons.json', w + '/texts.json', w + '/wav', 'breath'], check=True)
    for n in N:
        for i in T:
            y, fs = sf.read(f'{w}/wav/{n}/{i}.wav'); assert np.isfinite(y).all(); e = np.sqrt(np.convolve(y ** 2, np.ones(480) / 480, 'same')); on = np.flatnonzero(e > e.max() * .01); a, b = max(0, on[0] - 2400), min(len(y), on[-1] + 2400); y = y[a:b]; r = np.linspace(0, 1, 480); y[:480] *= r; y[-480:] *= r[::-1]; y = np.r_[np.zeros(7200), y, np.zeros(7200)]
            p = f'{w}/tmp.wav'; sf.write(p, y, fs, subtype='FLOAT'); l, k = lufs(p); g = min(-23 - l, -1 - k); sf.write(p, y * 10 ** (g / 20), fs, subtype='FLOAT'); o = f'{out}/{i}-{n}.mp3'
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', p, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '96k', '-map_metadata', '-1', '-id3v2_version', '0', o], check=True); L[os.path.basename(o)] = [round(v, 2) for v in lufs(o)] + [round(g, 1)]
    os.remove(w + '/tmp.wav'); json.dump(L, open(out + '/loudness.json', 'w'), indent=0); V = np.array(list(L.values())); print('LUFS', V[:, 0].min(), 'to', V[:, 0].max(), 'peak', V[:, 1].max()); [print(n, 'gain', np.mean([v[2] for k, v in L.items() if f'-{n}.' in k]).round(2)) for n in N]
