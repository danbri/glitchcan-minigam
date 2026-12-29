"""The nine listening texts by each form of forms.json, folds `breath`: quiet ends cut, -23 LUFS, mp3 96 kbit/s, 48 kHz; the method of ../../identity-20261229/scripts/clips.py.
  python3 clips.py <folder of make.py> <work folder> <out folder> [forms ...]   (other forms: FORMS=<forms.json>)   -> <out>/<text>-<form>.mp3 and <out>/loudness.json"""
import json, os, subprocess, sys, numpy as np, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../identity-20261229/scripts'); from clips import T, lufs
if __name__ == '__main__':
    data, w, out = sys.argv[1:4]; FORMS = os.environ.get('FORMS', H + '/forms.json'); N = sys.argv[4:] or list(json.load(open(FORMS))); os.makedirs(w, exist_ok=True); os.makedirs(out, exist_ok=True); json.dump(T, open(w + '/texts.json', 'w')); L = json.load(open(out + '/loudness.json')) if os.path.exists(out + '/loudness.json') else {}
    q = [subprocess.Popen(['nice', 'node', H + '/say.mjs', FORMS, data, w + '/texts.json', w + '/wav', 'breath', n]) for n in N]; assert not any(p.wait() for p in q)
    for n in N:
        for i in T:
            y, fs = sf.read(f'{w}/wav/{n}/{i}.wav'); assert np.isfinite(y).all(); e = np.sqrt(np.convolve(y ** 2, np.ones(480) / 480, 'same')); on = np.flatnonzero(e > e.max() * .01); a, b = max(0, on[0] - 2400), min(len(y), on[-1] + 2400); y = y[a:b]; r = np.linspace(0, 1, 480); y[:480] *= r; y[-480:] *= r[::-1]; y = np.r_[np.zeros(7200), y, np.zeros(7200)]
            p = f'{w}/tmp-{os.getpid()}.wav'; sf.write(p, y, fs, subtype='FLOAT'); l, k = lufs(p); g = min(-23 - l, -1 - k); sf.write(p, y * 10 ** (g / 20), fs, subtype='FLOAT'); o = f'{out}/{i}-{n}.mp3'
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', p, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '96k', '-map_metadata', '-1', '-id3v2_version', '0', o], check=True); L[os.path.basename(o)] = [round(v, 2) for v in lufs(o)] + [round(g, 1)]; os.remove(p)
    json.dump(L, open(out + '/loudness.json', 'w'), indent=0); V = np.array(list(L.values())); print('LUFS', V[:, 0].min(), 'to', V[:, 0].max(), 'peak', V[:, 1].max()); [print(n, 'gain', np.mean([v[2] for k, v in L.items() if f'-{n}.' in k]).round(2)) for n in N]
