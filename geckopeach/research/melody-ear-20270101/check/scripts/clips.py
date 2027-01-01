"""python3 clips.py <page folder>: silence at the start and the end, level, highest sample, bands, quick parts, by form"""
import json, sys, re, subprocess, numpy as np, io, soundfile as sf
d = sys.argv[1]; J = json.load(open(d + '/key.json')); A = {}
for q in J['questions']:
    for a in 'ABC':
        f = f"{d}/clips/q{q['question']}-{a.lower()}.mp3"; x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-'], capture_output=True).stdout, np.float32).astype(float); fs = 48000
        e = np.sqrt(np.convolve(x ** 2, np.ones(480) / 480, 'same')); v = np.flatnonzero(e > e.max() * 10 ** (-40 / 20)); w = e[:len(e) // 480 * 480:480]; db = 20 * np.log10(w + 1e-9)
        lufs = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', subprocess.run(['ffmpeg', '-hide_banner', '-i', f, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr)[-1])
        P = np.abs(np.fft.rfft(x * 1.)) ** 2; h = np.fft.rfftfreq(len(x), 1 / fs); b = [10 * np.log10(P[(h >= u) & (h < w_)].sum()) for u, w_ in ((60, 300), (300, 1000), (1000, 2500), (2500, 5000), (5000, 9000), (9000, 15000))]; rel = np.array(b) - 10 * np.log10(P.sum())
        # clicks: fast rise over 4 kHz against both sides
        y = np.diff(x, 2); z = 10 * np.log10((y[:len(y) // 48 * 48].reshape(-1, 48) ** 2).mean(1) + 1e-12); k = np.arange(10, len(z) - 10); side = np.max([z[k + s] for s in (-8, -6, -4, -3, 3, 4, 6, 8)], 0); c = k[(z[k] - side > 12) & (z[k] > z.max() - 35)]
        g = np.flatnonzero(db[v[0] // 480:v[-1] // 480] < db.max() - 40); A[q['question'], q[a]] = (v[0] / fs, (len(x) - v[-1]) / fs, lufs, np.abs(x).max(), len(c), 10 * len(g), *rel); print(q['question'], a, q[a], 'starts %.3f s, rest %.3f s, %.1f LUFS, top %.2f, clicks %d %s, quiet inside %d ms |' % (*A[q['question'], q[a]][:5], np.round(c / 1000, 2).tolist(), 10 * len(g)), rel.round(1), 'floor at start %.0f dB' % (20 * np.log10(np.sqrt(np.mean(x[2000:6500] ** 2)) + 1e-9)))
for k in 'MR': D = np.array([np.array(A[n, k]) - A[n, 'T'] for n in range(1, 7)]); print(k, 'less T: mean', D.mean(0).round(3), 'SD', D.std(0).round(3))
