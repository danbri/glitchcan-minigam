"""How different are two phones of one kind? The man on V against voices on the same 20 texts.  python3 spread.py <folder of say.mjs with info.json, or of recorded times> ...
For each phone: mean of 24 log-mel bands over its middle (as zdata.py). The mean of the phone kind and of the sentence are removed; what is left: SD in dB (vowels and other voiced sounds / sounds without voice), by three parts of the spectrum.
move: change of the 24 bands in 20 ms inside vowels (dB). shim: change of the level (70 to 1000 Hz) from one 10 ms frame to the next minus a straight line over 5 frames, in vowels (dB)."""
import sys, os, json, pickle, glob, numpy as np, soundfile as sf
from scipy.signal import resample_poly
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../ctrl'); from cdata import V as VOW
D = pickle.load(open('/home/user/wt-diff-dl/signal/data-rel2.pkl', 'rb')); VO = set(VOW) | set('L R W Y M N NG'.split())
F = np.fft.rfftfreq(512, 1 / 16000); mel = lambda f: 2595 * np.log10(1 + f / 700); c = np.linspace(mel(100), mel(7600), 26); m = mel(F); B = np.maximum(0, np.minimum((m[:, None] - c[:-2]) / (c[1:-1] - c[:-2]), (c[2:] - m[:, None]) / (c[2:] - c[1:-1])))
def spec(x): n = len(x) // 80; p = np.pad(x, (200, 400)); w = np.hanning(400); s = 10 * np.log10(np.abs(np.fft.rfft(p[np.arange(n)[:, None] * 80 + np.arange(400)] * w, 512)) ** 2 @ B + 1e-9); return np.maximum(s, s.max() - 62)
def phones(x, al):
    S = spec(x); o = []; mv = []
    for p, a, b in al:
        if p == '_': continue
        u = (np.arange(len(S)) * .005 - a) / max(b - a, .02); w = np.interp(u, [0, .2, .8, 1], [0, 1, 1, 0]) * (u > 0) * (u < 1)
        if w.sum() < .5: w = np.exp(-.5 * ((u - .5) / .3) ** 2)
        o.append((p, w @ S / w.sum())); k = np.flatnonzero((u > 0) & (u < 1))
        if p in VOW and len(k) > 6: mv.append(np.abs(S[k[4:]] - S[k[:-4]]).mean())
    return o, np.mean(mv)
def load(p): x, fs = sf.read(p); return resample_poly(x, 16000, fs) if fs != 16000 else x
def table(R):
    """R: {id: ([(phone, bands)], movement)} -> SD (voiced, other) x (low, middle, high), movement and SE, all by sentence"""
    M = {}
    for o, _ in R.values():
        s = np.mean([v for _, v in o], 0)
        for p, v in o: M.setdefault(p, []).append(v - s)
    k = {p: len(v) for p, v in M.items()}; M = {p: np.mean(v, 0) for p, v in M.items()}; E = {True: [], False: []}
    for o, _ in R.values():
        s = np.mean([v for _, v in o], 0)
        for p, v in o:
            if k[p] > 4: E[p in VO].append((v - s - M[p]) * (k[p] / (k[p] - 1)) ** .5)
    q = [np.sqrt((np.array(E[t]) ** 2).mean(0)) for t in (True, False)]; g = [q[t][a:b].mean() for t in (0, 1) for a, b in ((0, 8), (8, 16), (16, 24))]; mv = np.array([v[1] for v in R.values()]); return g + [mv.mean(), mv.std(ddof=1) / len(mv) ** .5]
if __name__ == '__main__':
    ids = sorted(os.path.basename(f)[:-4] for f in glob.glob(sys.argv[1] + '/*.wav')); full = lambda i: i if i in D else 'bdl-' + i; ids = sorted({full(i) for i in ids} & set(D)); path = lambda d, i: next(p for p in (f'{d}/{i}.wav', f'{d}/{i[4:]}.wav') if os.path.exists(p)); al = lambda i: [[a[0], a[1][0], b] for a, b in zip(D[i]['al'], [a[1][0] for a in D[i]['al'][1:]] + [D[i]['dur']])]
    print('%-22s' % 'SD between phones, dB', 'voiced: 0.1-1.2 kHz, -3.4, -7.6 | no voice: the same | movement in vowels'); show = lambda n, r: print('%-22s' % n, ' '.join('%5.2f' % v for v in r[:3]), '|', ' '.join('%5.2f' % v for v in r[3:6]), '| %.2f +- %.2f' % (r[6], r[7]), flush=True)
    show('the man (V)', table({i: phones(D[i]['x'].astype(float), al(i)) for i in ids}))
    for d in sys.argv[1:]: J = json.load(open(d + '/info.json')) if os.path.exists(d + '/info.json') else None; show('/'.join(d.rstrip('/').split('/')[-2:]), table({i: phones(load(path(d, i)), (J.get(i) or J[i[4:]])['phones'] if J else al(i)) for i in ids}))
