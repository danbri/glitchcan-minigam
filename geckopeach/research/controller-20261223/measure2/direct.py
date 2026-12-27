#!/usr/bin/env python3
"""Direct measures of the sound: no model of "natural", only things that a dalek-like fault must change. README.md in this folder says what each one means.
  python3 direct.py <folder of wav> ... [--texts texts.json]        prints the measures of each folder (mean of the set +- SE over the sentences)
Functions: clip(x, fs, text) -> raw values of one sentence;  folder(d, texts) -> {id: raw} (kept in <d>/direct.json);  measure([raw, ...]) -> {name: value};  mse() -> with SE (bootstrap)."""
import os; os.environ.setdefault('OMP_NUM_THREADS', '1'); os.environ.setdefault('OPENBLAS_NUM_THREADS', '1'); os.environ.setdefault('NUMBA_NUM_THREADS', '1')
import sys, json, glob, re, zlib, numpy as np, soundfile as sf, parselmouth
from scipy.signal import resample_poly, butter, sosfiltfilt
from numba import njit
H = os.path.dirname(os.path.abspath(__file__)); FS = 16000; UP = 8; NP = 256; VERSION = 4
BANDS = [(70, 700), (700, 2500), (2500, 7000)]; LP = butter(3, [70, 1500], 'bandpass', fs=FS, output='sos'); HP = butter(3, 50, 'highpass', fs=FS, output='sos')
VOW = 'AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()
def f0(x):
    """Praat autocorrelation, 5 ms, two passes: the range of the second one comes from the quartiles of the first (a man and a woman get the same treatment)"""
    s = parselmouth.Sound(x, FS); g = lambda lo, hi: s.to_pitch_ac(time_step=.005, pitch_floor=lo, pitch_ceiling=hi); p = g(60, 500); v = p.selected_array['frequency']; v = v[v > 0]
    if len(v) < 5: return np.zeros(0), np.zeros(0)
    a, b = np.percentile(v, [25, 75]); p = g(max(50, .7 * a), min(600, 1.6 * b)); return p.xs(), p.selected_array['frequency']
def melody(f, R):
    """1 pitch: semitones, median of 5 frames, voiced runs of 40 ms or more; for `spread` a run whose middle is 7 semitones or more from the sentence is left out (creak, octave errors)"""
    S = []; D = []
    for a, b in R:
        s = 12 * np.log2(f[a:b]); s = np.array([np.median(s[max(0, i - 2):i + 3]) for i in range(len(s))]); S.append(s)
        if len(s) > 10: D.append((s[10:] - s[:-10]) / .05)
    m = np.median(np.concatenate(S)); K = [s for s in S if abs(np.median(s) - m) < 7] or S; D = np.abs(np.concatenate(D)) if D else np.zeros(1); return dict(f0=float(np.median(f[f > 0])), spread=float(np.subtract(*np.percentile(np.concatenate(K), [90, 10])) / 2.563), slope=float(np.mean(np.minimum(D, 60))))
def runs(t, f, m=.04):
    v = np.r_[0, f > 0, 0]; d = np.diff(v); return [(a, b) for a, b in zip(np.where(d == 1)[0], np.where(d == -1)[0]) if (b - a) * .005 >= m]
@njit(cache=True)
def step(y, c, T, sg):
    """the next closure-like instant: the lag of the best correlation of one period of signal round c with the signal one period later (sg 1) or before (-1)"""
    w = int(T * .5); lo, hi = int(T * .85), int(T * 1.15) + 1; best = -2.; bl = 0; C = np.zeros(hi - lo + 1); a = c - w
    if a - (hi if sg < 0 else 0) < 0 or c + w + (hi if sg > 0 else 0) >= len(y): return -1., 0.
    e = 0.
    for i in range(2 * w): e += y[a + i] ** 2
    for l in range(lo, hi + 1):
        s = 0.; q = 0.; o = a + sg * l
        for i in range(2 * w): s += y[a + i] * y[o + i]; q += y[o + i] ** 2
        C[l - lo] = s / np.sqrt(e * q + 1e-12)
        if C[l - lo] > best: best = C[l - lo]; bl = l
    j = bl - lo
    if 0 < j < len(C) - 1: return bl + .5 * (C[j - 1] - C[j + 1]) / (C[j - 1] - 2 * C[j] + C[j + 1]), best
    return float(bl), best
def marks(x, t, f):
    """one instant for each voice period, a list for each voiced run (s); neighbours have the best correlation, so a moved pulse does not count as noise"""
    y = resample_poly(sosfiltfilt(LP, x), 4, 1); fs = 4 * FS; o = []
    for a, b in runs(t, f):
        T = lambda c: fs / np.interp(c / fs, t[a:b], f[a:b]); i0, i1 = int(t[a] * fs), int(t[b - 1] * fs); m = (i0 + i1) // 2; w = int(T(m) / 2); m = max(0, m - w) + int(np.argmax(np.abs(y[max(0, m - w):m + w]))); r = [float(m)]
        for sg in (1, -1):
            c = float(m)
            while True:
                l, q = step(y, int(round(c)), T(c), sg)
                if l < 0 or q < .5: break
                c = c + sg * l
                if not i0 - w <= c <= i1 + w: break
                r.append(c)
        r = np.sort(np.array(r)) / fs
        if len(r) >= 7: o.append(r)
    return o
_A = {}
def align(x, text):
    """[[phone, t0, t1], ...] by PocketSphinx (US English, one model for all voices)"""
    from pocketsphinx import Decoder, get_model_path
    if 'd' not in _A:
        _A['lex'] = {}
        for l in open(H + '/../../../data/cmudict.txt'): w, _, p = l.strip().partition(' '); _A['lex'].setdefault(w.split('(')[0].lower(), re.sub(r'\d', '', p).strip())
        _A['known'] = {l.split()[0] for l in open(get_model_path('en-us/cmudict-en-us.dict'))}
    d = Decoder(samprate=16000, lm=None, logfn='/dev/null', beam=1e-80, wbeam=1e-60, pbeam=1e-80); W = re.findall(r"[a-z']+", text.lower().replace('’', "'").replace('-', ' ')); W = [w.strip("'") if w not in _A['known'] else w for w in W]
    for w in set(W):
        if w not in _A['known']:
            q = _A['lex'].get(w) or (w.endswith("'s") and w[:-2] in _A['lex'] and _A['lex'][w[:-2]] + ' Z')
            if not q: return None
            d.add_word(w, q, True)
    b = (np.clip(x / np.abs(x).max() * .7, -1, 1) * 32767).astype('<i2').tobytes()
    try:
        d.set_align_text(' '.join(W)); d.start_utt(); d.process_raw(b, full_utt=True); d.end_utt()
        if d.hyp() is None: return None
        d.set_alignment(); d.start_utt(); d.process_raw(b, full_utt=True); d.end_utt(); return [[p.name, p.start * .01, (p.start + p.duration) * .01] for w in d.get_alignment() for p in w]
    except RuntimeError: return None
db = lambda v: 10 * np.log10(np.maximum(v, 1e-14))
def prep(x, fs):
    if x.ndim > 1: x = x.mean(1)
    if fs != FS: g = np.gcd(int(fs), FS); x = resample_poly(x, FS // g, fs // g)
    x = sosfiltfilt(HP, x); return x / (np.sqrt(np.mean(x[np.abs(x) > .05 * np.abs(x).max()] ** 2)) + 1e-9) * .05
def clip(x, fs, text=None):
    x = prep(x, fs); t, f = f0(x); R = runs(t, f); o = dict(f0=None, spread=None, slope=None, reg=None, val=None, jit=None, mod=None, nmod=0, nper=0, ph=None)
    if not R: return o   # no voice found (for example a full ring modulator)
    o.update(melody(f, R))
    # 2 regular and irregular part, noise between the harmonics: every period stretched to NP samples
    M = marks(x, t, f); X = resample_poly(x, UP, 1); A = np.arange(len(X)); top = np.percentile(db(np.convolve(x ** 2, np.ones(400) / 400, 'same')[::80]), 95); irr = []; val = []; J = []
    for r in M:
        T = np.diff(r); P = np.array([np.interp(np.linspace(r[k], r[k + 1], NP + 1)[:-1] * FS * UP, A, X) for k in range(len(T))]); e = db((P ** 2).mean(1)); ok = (e > top - 20) & (T > 0); lt = np.log(T); F = np.fft.rfft(P, axis=1) / NP
        for k in range(2, len(T) - 2):
            j = slice(k - 2, k + 3)
            if not ok[j].all(): continue
            J.append(abs(lt[k] - lt[j].mean()))
            if np.abs(np.diff(lt[j])).max() > .06: continue
            fr = np.arange(NP // 2 + 1) / T[k]; Z = F[j]; lo = (fr > 70) & (fr < 1500); m = Z.mean(0); g = (np.conj(m[lo]) * Z[:, lo]).sum(1).real / (np.abs(m[lo]) ** 2).sum(); Z = Z / np.clip(g, .5, 2)[:, None]
            m = np.array([1, 4, 6, 4, 1]) / 16 @ Z; q = np.array([1, -4, 6, -4, 1]) @ Z / np.sqrt(70); irr.append([c for lo, hi in BANDS for s in [(fr >= lo) & (fr < hi)] for c in (db((np.abs(m[s]) ** 2).mean()), db((np.abs(q[s]) ** 2).mean()))])
        w = np.hanning(8 * NP + 1)[:-1]
        for k in range(0, len(T) - 7, 2):
            if not ok[k:k + 8].all() or np.abs(np.diff(lt[k:k + 8])).max() > .06: continue
            G = np.abs(np.fft.rfft(P[k:k + 8].reshape(-1) * w)) ** 2; h = np.arange(1, NP // 2 - 1); fr = h / T[k:k + 8].mean(); pk = G[8 * h]; va = G[8 * h + 4]; val.append([db(pk[s].mean()) - db(va[s].mean()) for lo, hi in BANDS for s in [(fr >= lo) & (fr < hi)]])
    I = np.array(irr) if irr else np.zeros((0, 6)); o.update(reg=(I[:, ::2] - I[:, 1::2]).mean(0).tolist() if len(I) else None, val=np.mean(val, 0).tolist() if val else None, jit=100 * float(np.median(J)) if J else None, nper=len(I))
    # 3 slow modulation: power over exactly one local period (removes the pitch itself), log, spectrum of 200 ms windows inside voiced runs
    C = np.r_[0, np.cumsum(X ** 2)]; Q = []; n = 200; w = np.hanning(n + 2)[1:-1]; fm = np.fft.rfftfreq(400, .001); k0 = (fm >= 12.5) & (fm <= 80)
    for r in M:
        ts = np.arange(r[0] + .006, r[-1] - .006, .001)
        if len(ts) < n: continue
        T = np.interp(ts, (r[1:] + r[:-1]) / 2, np.diff(r)); a, b = ((ts + s * T / 2) * FS * UP for s in (-1, 1)); a = np.clip(a, 0, len(X)); b = np.clip(b, 0, len(X)); L = db((np.interp(b, np.arange(len(C)), C) - np.interp(a, np.arange(len(C)), C)) / (b - a + 1e-9))
        for k in range(0, len(ts) - n + 1, 50):
            l = L[k:k + n]
            if l.mean() < top - 20: continue
            z = np.arange(n) - (n - 1) / 2; l = l - np.polyval(np.polyfit(z, l, 2), z); s = np.abs(np.fft.rfft(l * w, 400)) ** 2 * 2 / (w ** 2).sum() / 1000; s = s / np.maximum(np.sinc(fm * T[k:k + n].mean()), .35) ** 2; Q.append(s[k0])
    o.update(mod=np.mean(Q, 0).tolist() if Q else None, nmod=len(Q))
    # 4 phones
    o['ph'] = None
    if text:
        A = align(np.pad(x, (1600, 1600)), text)
        if A:
            cs = np.r_[0, np.cumsum(x ** 2)]; q = []
            for p, a, b in A:
                if p == 'SIL' or p.startswith('+'): continue
                a, b = a - .1, b - .1; i, j = (int(np.clip((a + (b - a) * u) * FS, 0, len(x))) for u in (.25, .75)); q.append([p, round(a, 3), round(b, 3), float(db((cs[j] - cs[i]) / max(1, j - i))) if p in VOW and j > i else None])
            o['ph'] = q
    return o
FM = np.fft.rfftfreq(400, .001); FM = FM[(FM >= 12.5) & (FM <= 80)]
def means(S):
    """mean ln length and mean level of each phone kind, over speakers (each first freed from his own mean): saved in limits.json"""
    L, E = {}, {}
    for R in S:
        d = [np.log(max(b - a, .01)) for r in R if r['ph'] for p, a, b, _ in r['ph']]; m = np.mean(d)
        for r in R:
            v = [e for *_, e in r['ph'] or [] if e is not None]; me = np.mean(v) if v else 0
            for p, a, b, e in r['ph'] or []: L.setdefault(p, []).append(np.log(max(b - a, .01)) - m); E.setdefault(p, []).append(e - me) if e is not None else 0
    return dict(len={p: round(float(np.mean(v)), 4) for p, v in L.items()}, lev={p: round(float(np.mean(v)), 3) for p, v in E.items()})
_P = {}
def phone_means():
    if not _P: _P.update(json.load(open(H + '/limits.json'))['phones'])
    return _P
NAMES = ['spread', 'slope', 'reg1', 'reg2', 'reg3', 'jitter', 'am', 'line', 'len', 'level']
def measure(R, pm=None):
    """the measures of a set of sentences (list of clip()). A measure that fewer than 60 % of the sentences give is nan (the gate then says FAIL: a person always gives it)"""
    pm = pm or phone_means(); has = lambda k: [r for r in R if r.get(k) is not None]; ok = lambda q: len(q) >= .6 * len(R); mean = lambda k: np.mean([r[k] for r in has(k)], 0) if ok(has(k)) else np.nan
    o = dict(spread=np.median([r['spread'] for r in has('spread')]) if ok(has('spread')) else np.nan, slope=mean('slope'), jitter=mean('jit')); v = mean('reg'); o.update({f'reg{i + 1}': v[i] if np.ndim(v) else np.nan for i in range(3)}); q = has('mod'); o['am'] = o['line'] = np.nan
    if ok(q):
        w = np.array([r['nmod'] for r in q]); m = np.array([r['mod'] for r in q]); s = np.average(m, 0, weights=w); o['am'] = np.sqrt(s[FM >= 15].sum() * (FM[1] - FM[0])); l = np.average(np.log(m), 0, weights=w); z = np.log(FM); best = 0   # line: the largest peak over a smooth curve through the rest
        for i in np.where((FM >= 20) & (FM <= 72.5))[0]: far = np.abs(FM - FM[i]) > 12; best = max(best, 10 / np.log(10) * (l[i] - np.polyval(np.polyfit(z[far], l[far], 2), z[i])))
        o['line'] = best
    q = [r['ph'] for r in R if r['ph']]; d = [np.array([np.log(max(b - a, .01)) - pm['len'].get(p, 0) for p, a, b, _ in h[:-1]]) for h in q]; o['len'] = float(np.concatenate([v - np.mean(np.concatenate(d)) for v in d]).std()) if d and ok(q) else np.nan
    d = [np.array([e - pm['lev'].get(p, 0) for p, a, b, e in h if e is not None]) for h in q]; d = [v - v.mean() for v in d if len(v) > 2]; o['level'] = float(np.sqrt(sum((v ** 2).sum() for v in d) / sum(len(v) - 1 for v in d))) if d and ok(q) else np.nan
    return {k: float(o[k]) for k in NAMES}
def pitch(R): v = [r['f0'] for r in R if r['f0']]; return float(np.median(v)) if v else np.nan
def mse(R, pm=None):
    """{name: (value, SE)}, SE by bootstrap over the sentences (200 draws, fixed seed)"""
    v = measure(R, pm); n = len(R); g = np.random.default_rng(0); J = np.array([list(measure([R[i] for i in g.integers(n, size=n)], pm).values()) for _ in range(200)]) if n > 2 else np.full((2, len(NAMES)), np.nan); return {k: (v[k], float(np.nanstd(q)) if np.isfinite(q).any() else np.nan) for k, q in zip(NAMES, J.T)}
TXT = {}
def text_of(i, texts):
    if not TXT: TXT.update(json.load(open(H + '/arctic-texts.json')))
    q = (texts or {}).get(i); q = (q.get('say') or q['text']) if isinstance(q, dict) else q; return q or TXT.get(i.split('-')[-1])
def folder(d, texts=None, ids=None):
    c = d.rstrip('/') + '/direct.json'; J = json.load(open(c)) if os.path.exists(c) else {}; o = {}; n = 0
    for p in sorted(glob.glob(d + '/*.wav')):
        i = os.path.basename(p)[:-4]
        if ids and i not in ids: continue
        t = text_of(i, texts); h = zlib.crc32(open(p, 'rb').read() + repr((t, VERSION)).encode())
        if i not in J or J[i]['crc'] != h: J[i] = dict(crc=h, v=clip(*sf.read(p), t)); n += 1
        o[i] = J[i]['v']
    if n: json.dump(J, open(c, 'w'))
    return o
if __name__ == '__main__':
    a = sys.argv[1:]; tx = json.load(open(a.pop(a.index('--texts') + 1))) if '--texts' in a else None; a = [q for q in a if q != '--texts']; print('%-22s' % '' + ' '.join('%11s' % k for k in NAMES))
    for d in a: v = mse(list(folder(d, tx).values())); print('%-22s' % d[-22:] + ' '.join('%6.2f(%.2f)' % v[k] for k in NAMES), flush=True)
