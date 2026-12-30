"""Numbers of the source (../README.md, section 6), from the sound alone.
  python3 real.py measure <out.pkl> <name>=<folder or pattern> ...     adds {name: {id: arrays with one row for each pulse}}
  python3 real.py test <folder of person sounds>                       made sounds with known changes: does each number come back?
One pulse: loud (dB under the loud voice, 95 % of the sentence), hz, since (s after the start of the voice after a pause), left (s to the end before a pause), period (change against the smooth line, %), strength (dB against the mean of the neighbours), form [3] (dB, bands 0-1, 1-2, 2-4 kHz against the strength), noise [6] (dB, noise over pulses, bands BEAT), next (is the next row the next pulse?)"""
import glob, os, pickle, sys, warnings; warnings.filterwarnings('ignore'); H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, H + '/../../natural-20261222/plansound', H + '/../../natural-20261222/diff/scripts']
import numpy as np, soundfile as sf, parselmouth, source as S, lack as L, epochs as E; from scipy.signal import resample_poly
def pulses(x, sgn=None):
    p = parselmouth.Sound(x, 16000).to_pitch_ac(.01, 60., 15, False, .03, .45, .02, .35, .14, 450.); f0 = p.selected_array['frequency']; med = np.median(f0[f0 > 0]); p = parselmouth.Sound(x, 16000).to_pitch_ac(.01, max(50., med * .5), 15, False, .03, .45, .02, .35, .14, min(500., med * 2)); n = int(len(x) / 160); j = np.round((np.arange(n) * .01 - p.xs()[0]) / .01).astype(int); f = p.selected_array['frequency']; f = np.where((j >= 0) & (j < len(f)), f[np.clip(j, 0, len(f) - 1)], 0.); E.yin = lambda _: f; g, v, _, s = E.epochs(x / np.abs(x).max() * .5, sgn); return g, v > 0, s
def rows(x, p):
    A = np.abs(p['R'] * p['H']) ** 2; lv = 10 * np.log10(A.sum(1) / p['power'] + 1e-14); s = S.strength(p); T = p['T']; e = np.convolve(x ** 2, np.ones(480) / 480, 'same')[::160]; pause = e < np.percentile(e, 95) * 10 ** -3.2; t = np.arange(len(e)) * .01; run = np.zeros(len(e), int)
    for i in range(1, len(e)): run[i] = run[i - 1] + 1 if pause[i] else 0
    ends = [i for i in range(1, len(e)) if not pause[i] and run[i - 1] >= 12] or []; quiet = np.zeros(len(e), bool)
    for i in np.flatnonzero(run >= 12): quiet[i - run[i] + 1:i + 1] = True
    z = t[quiet]; ago = np.array([a - (z[z < a].max() if (z < a).any() else 0) for a in p['at']]); left = np.array([(z[z > a].min() if (z > a).any() else t[-1]) - a for a in p['at']])
    d = np.diff(p['at']); l = np.diff(p['line']); ok = np.diff(p['run']) == 0; per = np.r_[np.where(ok, 100 * (d - l) / l, np.nan), np.nan]; nx = np.r_[ok, False]
    C = np.abs(p['C'] @ p['B']) / s[:, None]; reg = np.abs((p['C'] @ p['B']) * p['P'] * p['H']) ** 2; no = np.abs(p['N'] * p['H']) ** 2; b = lambda q, lo, hi: q[:, (S.HZ >= lo) & (S.HZ < hi)].sum(1) + 1e-14; w = np.abs(p['P'] * p['H']) ** 2; mean = p['own'] @ np.log(s)
    form = np.stack([10 * np.log10(b(C ** 2 * w, *q) / b(w, *q)) for q in ((80, 1000), (1000, 2000), (2000, 4000))], 1); noise = np.stack([10 * np.log10((p['own'] @ b(no, *q)) / (p['own'] @ b(reg, *q))) for q in S.BEAT], 1)
    return dict(loud=lv - np.percentile(lv, 95), hz=1 / T, since=ago, left=left, period=per, strength=8.686 * (np.log(s) - mean), form=form, noise=noise, next=nx, beat=np.array(S.beat(p, len(x)), dtype=object))
def one(x, sgn=None): x = S.sosfiltfilt(L.lp, x); g, v, s = pulses(x, sgn); p = S.cut(x, g, v); return (rows(x, p) if len(p['k']) > 20 else None), s
def load(f): x, fs = sf.read(f); x = x.mean(1) if x.ndim > 1 else x; x = resample_poly(x, 16000, fs) if fs != 16000 else x; return x / np.sqrt((x ** 2).mean()) * .05
mad = lambda q: 1.4826 * np.nanmedian(np.abs(q - np.nanmedian(q))) if np.isfinite(q).sum() > 10 else np.nan
def table(L_, lo=-6, hi=99):
    """numbers of one reader from the rows of all sentences, pulses between lo and hi dB"""
    c = lambda k: np.concatenate([r[k] for r in L_]); l = c('loud'); m = (l >= lo) & (l < hi); o = dict(n=int(m.sum()), period=mad(c('period')[m]), strength=mad(c('strength')[m])); f, n = c('form')[m], c('noise')[m]; o |= {f'form{k}': mad(f[:, k]) for k in range(3)} | {f'noise{k}': float(np.median(n[:, k])) if len(n) > 10 else np.nan for k in range(6)}; return o
if __name__ == '__main__':
    if sys.argv[1] == 'measure':
        out = sys.argv[2]; O = pickle.load(open(out, 'rb')) if os.path.exists(out) else {}
        for a in sys.argv[3:]:
            n, q = a.split('=', 1); o = O.setdefault(n, {}); F = [f for f in sorted(glob.glob(q + '/*.flac') if os.path.isdir(q) else glob.glob(q)) if os.path.basename(f)[:-5] not in o]; X = {f: load(f) for f in F}
            if not F: continue
            by = {}; [by.setdefault(os.path.basename(f).split('_')[0] if 'readers' in f else n, []).append(f) for f in F] # one polarity for one microphone
            for who, G in by.items():
                sg = np.sign(sum(one(X[f])[1] for f in G[:5]) + .1)
                for f in G:
                    try: r = one(X[f], sg)[0]
                    except Exception as z: r = None; print(f, str(z)[:80])
                    if r: o[os.path.basename(f)[:-5]] = r
            pickle.dump(O, open(out + '.t', 'wb')); os.replace(out + '.t', out); t = table(list(o.values())); print('%-18s %3d ' % (n, len(o)) + ' '.join('%s %.2f' % (k, v) for k, v in t.items()), flush=True)
    else:
        import make as M
        rng = np.random.default_rng(0); print('put in: period %, strength dB, form dB (each band), noise over pulses dB, peak of the noise over its lowest part in the period -> what comes back')
        for who in ('man', 'woman'):
            A = M.data(who, 'choice')[:8]; V = np.load(f'{sys.argv[2]}/{who}-voice.npz')
            for per, stre, form, dB, how in ((0, 0, 0, None, None), (.5, .5, .5, None, None), (1, 1, 1, None, None), (2, 2, 2, None, None), (0, 0, 0, -20, None), (0, 0, 0, -10, None), (0, 0, 0, -10, 'beat'), (1, 1, 1, -10, 'beat'), (1, 1, 1, -20, 'beat')):
                R = []
                for i, x, g, v, ss, _ in A:
                    x = S.sosfiltfilt(L.lp, x); p = S.cut(x, g, v); m = len(p['k']); T = np.diff(p['line'], append=p['line'][-1] + p['T'][-1]); late = np.zeros(m); z = 0
                    for k in range(m): z = .9 * z + rng.standard_normal() * per / 100 * T[k]; late[k] = z
                    want = 100 * np.diff(late) / T[:-1]; want = want[np.diff(p['run']) == 0]; C = 10 ** ((stre * rng.standard_normal((m, 1)) + form * rng.standard_normal((m, len(p['B'])))) / 20); P = np.repeat(np.abs(V['form'])[None], m, 0) * np.exp(1j * np.angle(V['form'])); C2 = C.astype(complex)
                    if dB is None: N = 0 * p['N']
                    else:
                        reg = np.abs(P * p['H']) ** 2; q = {**p, 'N': np.ones_like(p['N'])}; N = S.made(q, len(x), V['beat'] if how else None, rng); nn = np.abs(N * p['H']) ** 2; bb = np.stack([(S.HZ >= a) & (S.HZ < b) for a, b in S.BEAT]) * 1.; N = N * np.sqrt(((p['own'] @ (reg @ bb.T)) / (p['own'] @ (nn @ bb.T) + 1e-20)) @ bb * 10 ** (dB / 10))
                    y = S.sound(x, p, P=P, C=C2, N=N, at=p['line'] + late, hold=False); y = y * p['w0'] + 1e-5 * rng.standard_normal(len(y)); r, _ = one(y, 1); R.append((r, mad(want)))
                t = table([r for r, _ in R if r], -12); b = [np.array([r['beat'][0] for r, _ in R if r]).sum(0), np.array([r['beat'][1] for r, _ in R if r]).sum(0)]; m = (b[0] / b[1]).astype(float); m = m / m.mean(1, keepdims=True); print(who, (round(float(np.mean([w for _, w in R])), 2), stre, form, dB, how), '->', ' '.join('%s %.2f' % (k, v) for k, v in t.items()), 'beat', np.round(10 * np.log10(np.percentile(m, 95, 1) / np.percentile(m, 5, 1)), 1), flush=True)
            print(who, 'beat put in', np.round(10 * np.log10(np.percentile(V['beat'], 95, 1) / np.percentile(V['beat'], 5, 1)), 1))
