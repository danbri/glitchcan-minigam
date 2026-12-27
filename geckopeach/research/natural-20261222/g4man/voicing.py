"""(../r3net/voicing.py with the corrected pulse times, data-rel2.pkl) Voiced frames (vowels, L R W Y, nasals): harmonics and the noise between them, ours against the recording at the same instants.  python3 voicing.py <folder> ...
Each period is stretched to 128 samples (instants of data-r.pkl); 5 neighbours: the mean period = the regular part, the rest = noise and change. dB, mean +- SE over the sentences."""
import sys, os, glob, pickle, numpy as np, soundfile as sf
from scipy.signal import resample_poly
D = pickle.load(open('/home/user/wt-diff-dl/signal/data-rel2.pkl', 'rb')); VO = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW L R W Y M N NG'.split()); B = [(70, 180), (180, 350), (350, 700), (700, 1500), (1500, 2500), (2500, 4000), (4000, 7000)]
def an(x, d):
    g, v = d['gci'], d['vo']; T0 = np.array([a[1][0] for a in d['al']]); P = [a[0] for a in d['al']]; X = resample_poly(x, 4, 1); o = []
    for k in range(2, len(g) - 4):
        if v[k - 2:k + 4].min() <= 0 or P[max(0, np.searchsorted(T0, g[k], side='right') - 1)] not in VO: continue
        if np.abs(np.diff(np.log(np.diff(g[k - 2:k + 4])))).max() > .06 or g[k + 3] * 64000 + 2 > len(X): o.append(None); continue
        f = [np.interp(np.linspace(g[j], g[j + 1], 129)[:-1] * 64000, np.arange(len(X)), X) for j in range(k - 2, k + 3)]; F = np.fft.rfft(np.array(f), axis=1) / 128; f0 = 1 / (g[k + 1] - g[k]); w = np.array([1, 4, 6, 4, 1]) / 16; m = (w[:, None] * F).sum(0); R = np.array([1, -4, 6, -4, 1]) @ F / np.sqrt(70); fr = np.arange(65) * f0; q = []
        for lo, hi in B: s = (fr >= lo) & (fr < hi); s = s if s.any() else np.arange(65) == max(1, round(np.sqrt(lo * hi) / f0)); q += [10 * np.log10((np.abs(m[s]) ** 2).mean() + 1e-13), 10 * np.log10((np.abs(R[s]) ** 2).mean() + 1e-13)]
        o.append(q + [20 * np.log10(np.abs(m[1]) / np.abs(m[2]) + 1e-9)])
    return o
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)) + '/../pros']; from jitter import refine; LAG = float(os.environ.get('LAG', .0032)); REF = os.environ.get('REF', '1') == '1'  # the filters of the page are 3 ms late
nm = ['%d-%d' % b for b in B]
if sys.argv[1] == '--text':  # sounds of join/say.mjs: no pair, only regular / irregular against the recordings of V
    J = __import__('json'); print('%-20s' % 'regular / irregular', ' '.join('%10s' % q for q in nm)); z = []; V = [os.path.basename(f)[:-4] for f in sorted(glob.glob(sys.argv[2] + '/*.wav'))]; r = lambda a: (lambda a: (a[:, :14:2] - a[:, 1:14:2]).mean(0))(np.array([u for u in a if u])); q = lambda t, v: print('%-20s' % t, ' '.join('%+5.1f(%.1f)' % q for q in zip(v.mean(0), v.std(0, ddof=1) / len(v) ** .5)), flush=True); q('recording', np.array([r(an(D[i]['x'].astype(float), D[i])) for i in V if i in D]))
    for p in sys.argv[2:]:
        I = J.load(open(p + '/info.json')); o = []
        for i in V: y, fs = sf.read(f'{p}/{i}.wav'); y = resample_poly(y, 16000, fs); g = np.array(I[i]['gci']) + LAG; g = g[(g > .001) & (g < len(y) / 16000 - .03)]; g = refine(y, g, np.ones(len(g))) if REF else g; o.append(r(an(y, dict(gci=g, vo=np.ones(len(g)), al=[[a[0], [a[1]]] for a in I[i]['phones']]))))
        q(p.split('/')[-1], np.array(o))
    sys.exit()
for p in sys.argv[1:]:
    E, A, Z = [], [], []
    for f in sorted(glob.glob(p + '/*.wav')):
        i = os.path.basename(f)[:-4]; d = D[i]; y, _ = sf.read(f); x = d['x'].astype(float); n = min(len(x), len(y)); a, b = an(y[:n], d), an(x[:n], d); q = [(u, v) for u, v in zip(a, b) if u and v]; a, b = (np.array(z) for z in zip(*q)); a[:, :14] -= np.median(a[:, 4:8:2] - b[:, 4:8:2]); e = a - b; E.append(e.mean(0)); A.append(np.abs(e - e.mean(0)).mean(0)); Z.append(np.r_[(b[:, :14:2] - b[:, 1:14:2]).mean(0), (a[:, :14:2] - a[:, 1:14:2]).mean(0)])
    E, A, Z = map(np.array, (E, A, Z)); se = lambda v: v.std(0, ddof=1) / len(v) ** .5; f = lambda v: ' '.join('%+5.1f(%.1f)' % q for q in zip(v.mean(0), se(v))); print(p.split('/')[-1], 'n', len(E), '\n%-34s' % 'Hz', ' '.join('%10s' % q for q in nm)); print('%-34s' % 'regular part, ours - rec', f(E[:, :14:2])); print('%-34s' % '  its error without the mean', f(A[:, :14:2])); print('%-34s' % 'irregular part, ours - rec', f(E[:, 1:14:2])); print('%-34s' % 'regular / irregular, recording', f(Z[:, :7])); print('%-34s' % 'regular / irregular, ours', f(Z[:, 7:])); print('H1 - H2, ours - rec: %+.1f +- %.1f dB' % (E[:, 14].mean(), se(E[:, 14:])[0]), flush=True)
