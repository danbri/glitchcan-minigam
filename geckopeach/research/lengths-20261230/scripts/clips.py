"""Eight short texts and two paragraphs by each form: quiet ends cut, -23 LUFS, mp3, 48 kHz, 128 kbit/s.
  python3 clips.py <forms.json> <folder with new-voice-away.*, -readers.*, -lengths.*> <work folder> <out folder> <form> ...   -> <out>/<text>-<form>.mp3, <out>/loudness.json [LUFS, peak dBFS, gain dB]"""
import json, os, subprocess, sys, numpy as np, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../identity-20261229/scripts'); import importlib.util; q = importlib.util.spec_from_file_location('old', H + '/../../identity-20261229/scripts/clips.py'); old = importlib.util.module_from_spec(q); q.loader.exec_module(old); T, lufs = dict(old.T), old.lufs
T['p2'] = 'The shop on the corner opens at seven. I went there early to buy some bread, but the lights were off and nobody answered. An old man with a dog told me that the baker is on holiday until Thursday. So we had toast from yesterday, and it was fine.'
if __name__ == '__main__':
    forms, data, w, out, *N = sys.argv[1:]; os.makedirs(w, exist_ok=True); os.makedirs(out, exist_ok=True); json.dump(T, open(w + '/texts.json', 'w')); L = json.load(open(out + '/loudness.json')) if os.path.exists(out + '/loudness.json') else {}
    q = [subprocess.Popen(['nice', 'node', H + '/say.mjs', forms, data, w + '/texts.json', w + '/wav', z, *N]) for z in ('0/2', '1/2')]; assert not any(p.wait() for p in q)
    aim = {} # two forms of one person (name-now, name-lengths) get the same loudness: the lower one that the peaks permit
    for again in (False, True):
      for n in N:
        for i in T:
            y, fs = sf.read(f'{w}/wav/{n}/{i}.wav'); assert np.isfinite(y).all() and fs == 48000; e = np.sqrt(np.convolve(y ** 2, np.ones(480) / 480, 'same')); on = np.flatnonzero(e > e.max() * .01); a, b = max(0, on[0] - 2400), min(len(y), on[-1] + 2400); y = y[a:b]; r = np.linspace(0, 1, 480); y[:480] *= r; y[-480:] *= r[::-1]; y = np.r_[np.zeros(7200), y, np.zeros(7200)]
            p = f'{w}/tmp-{os.getpid()}.wav'; sf.write(p, y, fs, subtype='FLOAT'); l, k = lufs(p); c = i, n.split('-')[0]
            if not again: aim[c] = min(aim.get(c, -23), l - 1 - k); os.remove(p); continue
            g = aim[c] - l; sf.write(p, y * 10 ** (g / 20), fs, subtype='FLOAT'); o = f'{out}/{i}-{n}.mp3'
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', p, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '128k', '-map_metadata', '-1', '-id3v2_version', '0', o], check=True); L[os.path.basename(o)] = [round(v, 2) for v in lufs(o)] + [round(g, 1)]; os.remove(p)
    json.dump({k: L[k] for k in sorted(L)}, open(out + '/loudness.json', 'w'), indent=0); V = np.array(list(L.values())); print(len(V), 'clips, LUFS', V[:, 0].min(), 'to', V[:, 0].max(), 'peak', V[:, 1].max())
