"""The four pairs of clips: loudness (BS.1770 with gates), length, start, names inside the file, and which clip has the room, found from the sound only.   python3 clips.py <pairs folder> <key.json>"""
import json, os, subprocess, sys, numpy as np; from scipy.signal import sosfilt
K = np.array([[1.53512485958697, -2.69169618940638, 1.19839281085285, 1, -1.69065929318241, .73248077421585], [1, -2, 1, 1, -1.99004745483398, .99007225036621]]); d, key = sys.argv[1:]; J = json.load(open(key))
def lufs(ch):
    p = sum(sosfilt(K, c) ** 2 for c in ch); n = 19200; c = np.r_[0, np.cumsum(p)]; b = np.array([(c[i + n] - c[i]) / n for i in range(0, len(p) - n, 4800)]); L = -.691 + 10 * np.log10(b + 1e-20); r = -.691 + 10 * np.log10(b[L > -70].mean()) - 10; return -.691 + 10 * np.log10(b[L > max(r, -70)].mean())
for k in J:
    R = {}
    for s in 'ab':
        f = f'{d}/{k}-{s}.mp3'; y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ar', '48000', '-ac', '2', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).T.astype(float); tags = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_format', '-of', 'json', f], capture_output=True).stdout)['format'].get('tags', {})
        R[s] = dict(l=lufs(y), n=y.shape[1] / 48000, side=10 * np.log10(((y[0] - y[1]) ** 2).sum() / (y[0] ** 2).sum() + 1e-20), top=abs(y).max(), tags=tags, size=os.path.getsize(f))
    room = max('ab', key=lambda s: R[s]['side']); print(k, 'loudness a - b %+.3f' % (R['a']['l'] - R['b']['l']), 'length %.2f %.2f' % (R['a']['n'], R['b']['n']), 'highest %.2f %.2f' % (R['a']['top'], R['b']['top']), 'room by the sound', room, 'key', J[k]['room'], 'OK' if room == J[k]['room'] else 'WRONG', R['a']['tags'], R['b']['tags'], R['a']['size'], R['b']['size'])
