"""Each consonant of our forms less the same one of af_heart in the same place of the same text, dB. All sounds count, not only the middle value: a click or a pop is one sound.
  python3 single.py <out.json> <folder of af_heart> <folders of our forms ...>
mean: loudness (K filter, to 12 kHz) against the vowels of the text. peak: loudest 2 ms over 200 Hz. low: loudest 5 ms under 200 Hz at a release. closure: the quietest 15 ms of the first two thirds of P T K. A '-' after the letter: no vowel, L, R, W, Y after it."""
import difflib, glob, json, os, sys, numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt, resample_poly, lfilter
FS = 24000; V = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()); ON = V | set('LRWY'); STOP = set('PTKBDG')
def kw(x, fs=FS):
    f0, G, Q = 1681.974450955533, 3.999843853973347, .7071752369554196; K = np.tan(np.pi * f0 / fs); Vh = 10 ** (G / 20); Vb = Vh ** .4996667741545416; a0 = 1 + K / Q + K * K
    x = lfilter(np.array([Vh + Vb * K / Q + K * K, 2 * (K * K - Vh), Vh - Vb * K / Q + K * K]) / a0, [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0], x); f0, Q = 38.13547087602444, .5003270373238773; K = np.tan(np.pi * f0 / fs); a0 = 1 + K / Q + K * K
    return lfilter([1, -2, 1], [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0], x)
dB = lambda v: 10 * np.log10(v + 1e-12); run = lambda y, s: np.convolve(y ** 2, np.ones(int(s * FS)) / int(s * FS), 'same')
def text(f, late):
    x, fs = sf.read(f); x = resample_poly(x, FS, fs) if fs != FS else x; P = json.load(open(f[:-3] + 'json')); k = kw(x); hi = run(sosfiltfilt(butter(4, 200, 'hp', fs=FS, output='sos'), x), .002); lo = run(sosfiltfilt(butter(4, 200, 'lp', fs=FS, output='sos'), x), .005); e = run(k, .005); c = lambda y, a, b: y[max(0, int((a + late) * FS)):max(int((a + late) * FS) + 48, int((b + late) * FS))]
    r = np.concatenate([c(k, q['t0'], q['t1']) ** 2 for q in P if q['p'] in V]).mean(); O = []
    for i, q in enumerate(P):
        a, b = q['t0'], q['t1']; n = P[i + 1] if i + 1 < len(P) and P[i + 1]['t0'] - b < .03 else None; s = q['p'] in STOP; free = s and not (n and n['p'] in ON)
        O.append((q['p'], free, dB(np.mean(c(k, a, b + .01 * s) ** 2) / r), dB(c(hi, a, b + .01).max() / r), dB(c(lo, a + .4 * (b - a), b + .01).max() / r) if s else 0, dB(np.convolve(c(e, a, a + .67 * (b - a)), np.ones(360) / 360, 'valid').min() / r) if q['p'] in 'PTK' and b - a > .05 else np.nan))
    return O
def main():
    out, H, *N = sys.argv[1:]; J = {}; h = {os.path.basename(f): text(f, 0.) for f in sorted(glob.glob(H + '/*.wav'))}
    for d in N:
        G = {}; n = d.rstrip('/').split('/')[-1]; W = []
        for f in sorted(glob.glob(d + '/*.wav')):
            i = os.path.basename(f)
            if i not in h: continue
            u, v = text(f, .011), h[i]
            for m in difflib.SequenceMatcher(None, [q[0] for q in v], [q[0] for q in u], autojunk=False).get_matching_blocks():
                for z in range(m.size):
                    p, q = u[m.b + z], v[m.a + z]
                    if p[0] in V: continue
                    D = np.array(p[2:]) - np.array(q[2:]); G.setdefault(p[0], []).append(D); p[1] and G.setdefault(p[0] + '-', []).append(D); W.append((round(float(D[1]), 1), i[:-4], p[0] + ('-' if p[1] else ''), round(float(p[3]), 1)))
        J[n] = {k: dict(n=len(v), mean=round(float(np.mean(np.array(v)[:, 0])), 1), se=round(float(np.std(np.array(v)[:, 0]) / len(v) ** .5), 1), middle=round(float(np.median(np.array(v)[:, 0])), 1), peak=[round(float(z), 1) for z in np.percentile(np.array(v)[:, 1], (50, 95))], low=[round(float(z), 1) for z in np.percentile(np.array(v)[:, 2], (50, 95))], closure=round(float(np.nanmedian(np.array(v)[:, 3])), 1) if k[0] in 'PTK' and k[:2] != 'TH' else None) for k, v in G.items()}; J[n]['loudest'] = sorted(W, reverse=True)[:12]
    json.dump(J, open(out, 'w'), indent=0); N = list(J)
    for k in 'P P- T T- K K- B B- D D- G G- S Z SH ZH CH JH F TH V DH HH M N NG L R W Y'.split():
        if k in J[N[0]]: print('%-3s n %3d' % (k, J[N[0]][k]['n']), ' | '.join('%s %5.1f+-%.1f peak %5.1f %5.1f low %5.1f %5.1f cl %s' % (n[:6], *(J[n][k][z] for z in ('mean', 'se')), *J[n][k]['peak'], *J[n][k]['low'], J[n][k]['closure']) for n in N if k in J[n]))
    for n in N: print(n, 'loudest against hers (peak dB, text, sound, against the vowels):', J[n]['loudest'])
if __name__ == '__main__': main()
