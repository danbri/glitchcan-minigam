"""Level of each kind of sound in high bands against the mean power of all vowels (0.05 to 11 kHz), and against the same sound of the teacher in the same text. Middle values, dB.
  python3 levels.py <out.json> <folder of the teacher (heart.py)> <folders of our forms (say.mjs) ...>
bands: 1-3, 3-5.5, 5.5-7.5, 7.5-9.5, 9.5-11, 12-24 kHz; loud: 0.6 to 11 kHz with the K filter (ITU-R BS.1770); peak: loudest 10 ms at 5 to 11 kHz against the loudest vowel of the text ('_': 30 ms or more without a sound, its middle)"""
import difflib, glob, json, os, sys, numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt, lfilter
V = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()); KINDS = 'S Z SH ZH CH JH F V TH DH T T+ T- K P D G B HH V: M N L R W Y _'.split(); FS = 48000
B = dict(b1=(1000, 3000), b3=(3000, 5500), b5=(5500, 7500), b7=(7500, 9500), b9=(9500, 11000), top=(12000, 23000)); BP = {k: butter(6, b, 'bp', fs=FS, output='sos') for k, b in B.items()}; WIDE = butter(4, (50, 11000), 'bp', fs=FS, output='sos'); MID = butter(4, (600, 11000), 'bp', fs=FS, output='sos'); SIB = butter(4, (5000, 11000), 'bp', fs=FS, output='sos')
K1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585]; K2 = [1, -2, 1], [1, -1.99004745483398, .99007225036621]
NAMES = [*B, 'loud', 'peak']
def text(f, late):
    x, fs = sf.read(f); assert fs == FS; P = json.load(open(f[:-3] + 'json')); y = {k: sosfiltfilt(s, x) ** 2 for k, s in BP.items()}; w = sosfiltfilt(WIDE, x) ** 2; y['loud'] = lfilter(*K2, lfilter(*K1, sosfiltfilt(MID, x))) ** 2; ten = lambda z: np.convolve(z, np.ones(480) / 480, 'same'); pk = ten(sosfiltfilt(SIB, x) ** 2); vw = ten(w); j = lambda a, b: slice(max(0, int((a + late) * FS)), int((b + late) * FS)); vow = [j(q['t0'], q['t1']) for q in P if q['p'] in V]; ref = np.concatenate([w[s] for s in vow]); lref = np.concatenate([y['loud'][s] for s in vow]); loudest = max(vw[s].max() for s in vow); O = []
    G = [dict(p='_', t0=a['t1'] + .008, t1=b['t0'] - .008) for a, b in zip(P, P[1:]) if b['t0'] - a['t1'] > .03]
    for n, q in enumerate(P + G):
        s = j(q['t0'], q['t1'] + (.01 if q['p'] in 'PTKBDG' else 0)); nx = P[n + 1]['p'] if n + 1 < len(P) and P[n + 1]['t0'] - q['t1'] < .03 else '_'
        if w[s].size > 240: O.append((q['p'], nx in V or nx in ('L', 'R', 'W', 'Y'), [y[k][s].mean() for k in B] + [y['loud'][s].mean(), pk[s].max() / loudest]))
    return O, ref, lref
def voice(d, late):
    A = {}; r, l = [], []
    for f in sorted(glob.glob(d + '/*.wav')): O, a, b = text(f, late); A[os.path.basename(f)[:-4]] = O; r.append(a); l.append(b)
    r, l = 10 * np.log10(np.concatenate(r).mean()), 10 * np.log10(np.concatenate(l).mean()); off = np.array([r] * len(B) + [l, 0])
    return {i: [(p, on, 10 * np.log10(np.array(v) + 1e-13) - off) for p, on, v in O] for i, O in A.items()}
def kinds(p, on): return ['V:'] if p in V else [p, 'T+' if on else 'T-'] if p == 'T' else [p]
def table(A):
    G = {}
    for O in A.values():
        for p, on, v in O: [G.setdefault(k, []).append(v) for k in kinds(p, on)]
    return {k: dict(n=len(v), **{n: round(float(z), 1) for n, z in zip(NAMES, np.median(np.array(v), 0))}) for k, v in G.items() if k in KINDS}
def paired(a, h):
    G = {}
    for i in a:
        if i not in h: continue
        m = difflib.SequenceMatcher(None, [q[0] for q in h[i]], [q[0] for q in a[i]], autojunk=False).get_matching_blocks()
        for b in m:
            for z in range(b.size): p, on, v = a[i][b.b + z]; [G.setdefault(k, []).append(v - h[i][b.a + z][2]) for k in kinds(p, on)]
    return {k: dict(n=len(v), **{n: round(float(z), 1) for n, z in zip(NAMES, np.median(np.array(v), 0))}) for k, v in G.items() if k in KINDS}
def show(t): [print('  %-3s %4d ' % (k, t[k]['n']) + ' '.join('%6.1f' % t[k][n] for n in NAMES)) for k in KINDS if k in t]
if __name__ == '__main__':
    out, h, *D = sys.argv[1:]; H = voice(h, 0.); J = {'teacher': table(H)}; print('teacher', h); print('           ' + ' '.join('%6s' % n for n in NAMES)); show(J['teacher'])
    for d in D: A = voice(d, .011); n = d.rstrip('/').split('/')[-1]; J[n] = dict(own=table(A), less=paired(A, H)); print(n, 'less the teacher'); show(J[n]['less'])
    json.dump(J, open(out, 'w'))
