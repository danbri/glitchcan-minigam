"""Other measures of the folders of apply.py.   python3 measure.py <way|clicks|words> <root of make.mjs> <kind> <texts.json> <out.json> <teacher folder> <name>=<folder> ...
way: error of the size (dB) and phase (0 equal, 1 chance) of the harmonics against the teacher in frames of two periods (as fit.py), mean of the noises. clicks: jumps of 12 dB in 1 ms over 4 kHz that the teacher does not have within 12 ms, for each second.
words: wrong words of Whisper small.en, clear and in noise with the spectrum of speech at 0 dB and -5 dB (or SNR=5,0) (the first noise of the sounds, two noises), after ear/scripts/norm.py."""
import json, os, re, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, H + '/../../natural-20261222/ear/scripts']
import numpy as np, soundfile as sf; from scipy.signal import firwin, fftconvolve
what, root, kind, texts, out, teacher, *names = sys.argv[1:]; SNR = [float(v) for v in os.environ.get('SNR', '0,-5').split(',')]; J = json.load(open(out)) if os.path.exists(out) else {}; TX = json.load(open(texts)); read = lambda d, s, i: sf.read(f'{d}/{s}/{i}.wav')[0]
def two(x, g, half=288, n=160, NB=70):
    T = np.diff(g); k = np.arange(1, len(g) - 1); tau = np.arange(-n, n) / n; p = g[k][:, None] + np.where(tau < 0, T[k - 1][:, None], T[k][:, None]) * tau; s = np.interp(p.ravel(), np.arange(len(x)), x).reshape(p.shape) * (.5 + .5 * np.cos(np.pi * tau)); return np.fft.rfft(np.roll(s, -n, 1), axis=1)[:, 2:2 * NB + 1:2] / n, .5 * (T[k - 1] + T[k])
def way(x, t, g, v):
    X, T = two(x, g); Y, _ = two(t, g); f = np.arange(1, X.shape[1] + 1) / T[:, None] * 16000; w = v[1:-1, None] * (f < 7000) / (700 + f); a = np.abs(Y); fl = .0056 * a.max(1, keepdims=True) + 1e-6; l = lambda Z: 10 * np.log10(np.abs(Z) ** 2 + fl ** 2); d = l(X) - l(Y); w2 = w * a ** 2 / (a ** 2 + (3 * fl) ** 2); c = (X * np.conj(Y)).real / (np.abs(X) * a + 1e-12); return (np.abs(d) * w).sum() / w.sum(), ((1 - c) * w2).sum() / w2.sum()
HI = firwin(201, 4000, pass_zero=False, fs=16000)
def jumps(x): y = fftconvolve(x, HI, 'same'); e = 10 * np.log10((y[:len(y) // 16 * 16].reshape(-1, 16) ** 2).mean(1) + 1e-9); top = 10 * np.log10((x ** 2).mean() + 1e-12); k = np.arange(12, len(e) - 12); side = np.max([e[k + s] for s in (-10, -8, -6, -4, 4, 6, 8, 10)], 0); return k[(e[k] - side > 12) & (e[k] > top - 30)]
if what in ('way', 'clicks'):
    for a in names:
        n, d = a.split('=', 1); S = sorted(os.listdir(d)); o = J.setdefault(n, {})
        for i in sorted(x[:-4] for x in os.listdir(f'{d}/{S[0]}')):
            t = read(teacher, sorted(os.listdir(teacher))[0], i); X = [read(d, s, i) for s in S]
            if what == 'way': g, v = np.load(f'{root}/teacher/{i}.vo.npy'); q = (g > .02) & (g * 16000 < len(t) - 400); o.setdefault(i, {})['way'] = np.mean([way(x, t, g[q].astype(float) * 16000, v[q] > 0) for x in X], 0).round(4).tolist()
            else: jt = jumps(t); o.setdefault(i, {})['clicks'] = round(float(np.mean([sum(not len(jt) or np.abs(jt - k).min() > 12 for k in jumps(x)) for x in X]) / (len(t) / 16000)), 4)
        k = what; print(n, k, np.mean([v[k] for v in o.values()], 0).round(3)); json.dump(J, open(out, 'w'))
else:
    from faster_whisper import WhisperModel; from norm import norm; m = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=int(os.environ.get('NT', 2))); clean = lambda s: re.sub(r"[^a-z0-9' ]", ' ', s.lower().replace('-', ' ')).replace("'", '').split()
    def wrong(a, b):
        d = np.arange(len(b) + 1)
        for i, x in enumerate(a, 1):
            e = [i]
            for j, y in enumerate(b, 1): e.append(min(d[j] + 1, e[-1] + 1, d[j - 1] + (x != y)))
            d = e
        return int(d[-1])
    def speechnoise(n, seed): r = np.random.default_rng(seed); X = np.fft.rfft(r.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / 16000); X *= (f > 70) * (f < 7200) / np.sqrt(1 + (f / 500) ** 2.4); y = np.fft.irfft(X, n); return y / y.std()
    hear = lambda x: ' '.join(s.text for s in m.transcribe(x.astype(np.float32), beam_size=5, temperature=0., condition_on_previous_text=False)[0])
    for a in names:
        n, d = a.split('=', 1); s = sorted(os.listdir(d))[0]; o = J.setdefault(n, {})
        for i in sorted(x[:-4] for x in os.listdir(f'{d}/{s}')):
            x = norm(read(d, s, i), 16000, 1).astype(float); t = TX[i]; r = 10 ** (-26 / 20); o.setdefault(i, {})['words'] = [len(clean(t)), wrong(clean(t), clean(hear(x))), *[sum(wrong(clean(t), clean(hear(.5 * (x + r * 10 ** (-q / 20) * speechnoise(len(x), 100 * z + 7))))) for z in (1, 2)) for q in SNR]]
        w = np.array([v['words'] for v in o.values()]).sum(0); print(n, 'words', w[0], 'wrong: clear %d, noise %g dB %d of %d, noise %g dB %d' % (w[1], SNR[0], w[2], 2 * w[0], SNR[1], w[3]), flush=True); json.dump(J, open(out, 'w'))
