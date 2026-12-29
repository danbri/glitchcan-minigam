"""The nine listening texts by each person, with the folds `breath` and `soft`: quiet ends cut, -23 LUFS, mp3 96 kbit/s, 48 kHz.
  python3 clips.py <work folder> <out folder> [persons ...]   -> <out>/<text>-<person>-<folds>.mp3 and <out>/loudness.json"""
import json, os, re, subprocess, sys, numpy as np, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); T = json.load(open(H + '/../../text-20261229/scripts/listen.json')); T = {i: T[i] for i in 'k1 k2 k3 k4 k5 k6 t1 t6 p1'.split()}
def lufs(p): e = subprocess.run(['ffmpeg', '-nostats', '-i', p, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary:')[1]; return float(re.search(r'I:\s+(-?[\d.]+) LUFS', e)[1]), float(re.search(r'Peak:\s+(-?[\d.]+) dBFS', e)[1])
if __name__ == '__main__':
    w, out = sys.argv[1:3]; N = sys.argv[3:] or ['present', 'lower', 'higher', 'woman']; os.makedirs(w, exist_ok=True); os.makedirs(out, exist_ok=True); json.dump(T, open(w + '/texts.json', 'w')); json.dump({n: n for n in N}, open(w + '/persons.json', 'w')); L = {}
    q = [subprocess.Popen(['nice', 'node', H + '/say.mjs', w + '/persons.json', w + '/texts.json', w + '/' + f, f]) for f in ('breath', 'soft')]; assert not any(p.wait() for p in q)
    for f in ('breath', 'soft'):
        for n in N:
            for i in T:
                y, fs = sf.read(f'{w}/{f}/{n}/{i}.wav'); assert np.isfinite(y).all(); e = np.sqrt(np.convolve(y ** 2, np.ones(480) / 480, 'same')); on = np.flatnonzero(e > e.max() * .01); a, b = max(0, on[0] - 2400), min(len(y), on[-1] + 2400); y = y[a:b]; r = np.linspace(0, 1, 480); y[:480] *= r; y[-480:] *= r[::-1]; y = np.r_[np.zeros(7200), y, np.zeros(7200)]
                p = f'{w}/tmp-{os.getpid()}.wav'; sf.write(p, y, fs, subtype='FLOAT'); l, k = lufs(p); g = min(-23 - l, -1 - k); sf.write(p, y * 10 ** (g / 20), fs, subtype='FLOAT'); o = f'{out}/{i}-{n}-{f}.mp3'
                subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', p, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '96k', '-map_metadata', '-1', '-id3v2_version', '0', o], check=True); L[os.path.basename(o)] = [round(v, 2) for v in lufs(o)] + [round(g, 1)]
    json.dump(L, open(out + '/loudness.json', 'w'), indent=0); V = np.array(list(L.values())); print('LUFS', V[:, 0].min(), 'to', V[:, 0].max(), 'peak', V[:, 1].max()); [print(n, 'gain', np.mean([v[2] for k, v in L.items() if f'-{n}-' in k]).round(2)) for n in N]
