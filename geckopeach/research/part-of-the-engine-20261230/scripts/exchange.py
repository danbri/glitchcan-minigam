"""Exchange of whole parts between the teacher's sound and ours, equal times. Method and groups: ../groups.md, sections 3 to 5.
  S = Sentence(d, teacher, phones, late = (delay, sign), sounds of ours by noise)   d: the sentence of in.json (inputs.py + stops.py);  S.mix(base, other, mask);  S.masks();  S.moved(mask, rng);  S.dose(k, how);  S.end(x) -> prepared for the judges"""
import json, os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../../natural-20261222/ear/scripts']
import numpy as np, soundfile as sf; from scipy.signal import fftconvolve, firwin, resample_poly; from scipy.ndimage import median_filter; from norm import BAND, LEVEL, FLOOR, active, pink
FS = 16000; FADE = np.hanning(130)[1:-1]; FADE /= FADE.sum(); LOW = [firwin(801, f, fs=FS) for f in (1000, 3500)]
VOW = set('AA AE AH AO AW AY EH EY IH IY OW OY UH UW'.split()); NAS = set('M N NG'.split()); LIQ = set('L R W Y ER'.split()); VHI = set('V Z DH ZH'.split()); HIS = set('S SH F TH HH'.split()); STO = set('P T K B D G CH JH'.split())
GROUPS = 'strong weak nasal lrwy vhiss hiss closure release edge change loud soft'.split(); band = lambda x: fftconvolve(x, BAND, 'same')
def ours(f, late, n, sign): x, fs = sf.read(f); assert fs == 48000; x = sign * band(resample_poly(x, 1, 3)); return np.pad(x[late:], (0, n))[:n]
def delay(sounds, teachers):
    """how late our sounds come (samples) and with which sign, the same for all sentences of a voice: the highest mean likeness of the waves"""
    C = []
    for f, t in zip(sounds, teachers): x = band(resample_poly(sf.read(f)[0], 1, 3)); t = band(np.asarray(t, float)); n = min(len(x), len(t)); C.append([(x[k:n] * t[:n - k]).sum() / np.sqrt((x ** 2).sum() * (t ** 2).sum()) for k in range(40, 140)])
    C = np.array(C); m = C.mean(0); k = int(np.argmax(np.abs(m))); s = 1 if m[k] > 0 else -1; print('delay %d samples, sign %+d, likeness %.2f, best with the other sign %.2f; best delay of each sentence %d to %d' % (40 + k, s, abs(m[k]), (-s * m).max(), *np.percentile(40 + (s * C).argmax(1), [5, 95])), flush=True); return 40 + k, s
class Sentence:
    def __init__(s, d, teacher, phones, late, seeds):
        s.d = d; t = band(teacher.astype(np.float64)); n = len(t); a, r = active(t); i = np.flatnonzero(a); s.a, s.b = max(0, i[0] * 160 - 800), min(n, (i[-1] + 1) * 160 + 1600); s.T = t / r; s.O = {}
        for k, f in seeds.items(): x = ours(f, *late[:1], n, late[1]); s.O[k] = x / active(x)[1]
        s.n = n; s.P = phones; s.g = np.asarray(d['gci']); s.v = np.asarray(d['vo']) > 0
        m = np.arange(n // 16) / 1000; z = lambda: np.zeros(len(m), bool); s.speech = (m >= phones[0]['t0']) & (m <= phones[-1]['t1']); vo = z()
        for q, w, on, on1 in zip(s.g[:-1], s.g[1:], s.v[:-1], s.v[1:]):
            if on and on1 and w - q < .025: vo[(m >= q) & (m <= w)] = True
        s.voiced = vo & s.speech; s.M = {g: z() for g in GROUPS}; s.lost = 0
        for p in phones:
            q, t0, t1 = p['p'], p['t0'], p['t1']; on = (m >= t0) & (m < t1)
            if q in STO:
                o = [w['open'] for w in d['stops'] if t0 - .02 <= w['open'] <= t1 + .03]; s.lost += not o
                if o: e = max(t1, o[0] + .025); s.M['closure'] |= (m >= t0) & (m < o[0]); s.M[{'CH': 'hiss', 'JH': 'vhiss'}.get(q, 'release')] |= (m >= o[0]) & (m < e)
                else: s.M['closure'] |= on
            else: s.M['strong' if q in VOW and p['strong'] else 'weak' if q in VOW else 'nasal' if q in NAS else 'lrwy' if q in LIQ else 'vhiss' if q in VHI else 'hiss'] |= on
            for b in (t0, t1): s.M['change'] |= (m >= b - .025) & (m < b + .025)
        for a_, b_ in s.parts(s.voiced): s.M['edge'][a_:min(a_ + 60, b_)] = True; s.M['edge'][max(a_, b_ - 60):b_] = True
        for g in GROUPS: s.M[g] &= s.speech
        e = np.convolve(s.T ** 2, np.hanning(642)[1:-1] / 320, 'same')[8::16][:len(m)]; e = median_filter(10 * np.log10(e + 1e-9), 31); c = np.median(e[s.voiced]); s.M['loud'] = s.voiced & (median_filter((e > c).astype(np.uint8), 41) > 0); s.M['soft'] = s.voiced & ~s.M['loud']
    @staticmethod
    def parts(m): e = np.flatnonzero(np.diff(np.r_[0, m.astype(int), 0])); return list(zip(e[::2], e[1::2]))
    def moved(s, m, rng):
        """the same mask, moved round inside the sentence"""
        i = np.flatnonzero(s.speech); o = np.zeros_like(m); o[i] = np.roll(m[i], int(len(i) * rng.uniform(.1, .9))); return o
    def gain(s, x, y, m):
        """mask of 1 ms -> gain for each sample; each cut goes to the place within 10 ms where x and y differ least"""
        c = np.convolve((x - y) ** 2, FADE, 'same'); w = np.zeros(s.n)
        def snap(k): a, b = max(0, k - 160), min(s.n, k + 161); q = c[a:b] + 1e-3 * (np.abs(np.arange(a, b) - k) / 160); return a + int(np.argmin(q))
        last = -1
        for a, b in s.parts(m):
            p, q = snap(a * 16), snap(b * 16)
            if q - p < 160: p, q = a * 16, b * 16
            w[max(p, last):q] = 1; last = q
        return np.convolve(w, FADE, 'same')
    def mix(s, base, other, m): w = s.gain(base, other, m); return base * (1 - w) + other * w, float(w.sum() / FS)
    def bands(s, base, other):
        w = np.convolve(np.repeat(s.voiced, 16).astype(float), FADE, 'same'); w = np.pad(w, (0, s.n))[:s.n]; D = (other - base); lo = [fftconvolve(D, f, 'same') for f in LOW]; return {'low': base + w * lo[0], 'mid': base + w * (lo[1] - lo[0]), 'high': base + w * (D - lo[1])}, float(w.sum() / FS)
    def dose(s, x, y, k):
        """x goes the part k of the way to y: size in dB and phase, shortest way, for each frequency in frames of two periods"""
        g = np.r_[-.01, s.g[s.g > 0], s.g[-1] + .008 * np.arange(1, 400)]; g = np.round(g[g < s.n / FS + .02] * FS).astype(int); pad = 800; X, Y = np.pad(x, pad), np.pad(y, pad); o = np.zeros(len(X)); u = np.zeros(len(X)); g = g + pad
        for a, c, b in zip(g[:-2], g[1:-1], g[2:]):
            if b - a < 8 or b >= len(X): continue
            i = np.arange(a, b); w = np.where(i < c, .5 - .5 * np.cos(np.pi * (i - a) / max(c - a, 1)), .5 + .5 * np.cos(np.pi * (i - c) / max(b - c, 1))); h = np.sqrt(w); A, B = np.fft.rfft(X[a:b] * h), np.fft.rfft(Y[a:b] * h); f = 1e-4 * np.sqrt(b - a); Z = (np.abs(A) + f) ** (1 - k) * (np.abs(B) + f) ** k * np.exp(1j * (np.angle(A) + k * np.angle(B * np.conj(A)))); o[a:b] += np.fft.irfft(Z, b - a) * h; u[a:b] += w
        return np.where(u > .01, o / np.maximum(u, .01), X)[pad:-pad]
    def end(s, x):
        r = active(x)[1]; y = x[s.a:s.b] * LEVEL / r; w = np.ones(len(y)); q = np.linspace(0, 1, 160); w[:160] = q; w[-160:] = q[::-1]; return np.clip(y * w + pink(len(y), 2) * LEVEL * FLOOR, -.99, .99).astype(np.float32)
def everything(d, teacher, folder, i, late, seeds=(1, 2, 3, 4)):
    ph = json.load(open(f'{folder}/{i}.json'))['phones']; return Sentence(d, teacher, ph, late, {k: f'{folder}/{k}/{i}.wav' for k in seeds})
def conditions(S, k, k2, rng, near=False):
    """name -> (sound, seconds exchanged) for the noise k; k2: the other noise of control 2"""
    T, O, O2 = S.T, S.O[k], S.O[k2]; C = {'T': (T, 0), 'O': (O, 0)}
    for g in GROUPS:
        m, q = S.M[g], S.moved(S.M[g], rng); C |= {f'A-{g}': S.mix(O, T, m), f'B-{g}': S.mix(T, O, m), f'A~{g}': S.mix(O, T, q), f'B~{g}': S.mix(T, O, q)}
    for n, (x, y) in dict(A=(O, T), B=(T, O)).items(): z, t = S.bands(x, y); C |= {f'{n}-{b}': (v, t) for b, v in z.items()}
    C |= {'c2-change': S.mix(O, O2, S.M['change']), 'c2-strong': S.mix(O, O2, S.M['strong']), 'c1-late': S.mix(T, np.roll(T, 4), S.M['change'])}
    for q in (.25, .5, .75, .9): C[f'dose{q}'] = (S.dose(O, T, q), 0)
    for q in (.5, .75, .9): C[f'plain{q}'] = (O * (1 - q) + T * q, 0)
    C |= {'c4-dose': (S.dose(O, O2, .5), 0), 'c4-plain': ((O + O2) / 2, 0)}; return C
if __name__ == '__main__':
    import pickle; W = sys.argv[1]
    for w, v in (('man', 'am_michael'), ('woman', 'af_heart')):
        J, R = json.load(open(f'{W}/in-{w}/in.json')), pickle.load(open(f'{W}/say/{v}.pkl', 'rb')); late = delay([f'{W}/s-{w}/1/{i}.wav' for i in J], [R[i]['x'] for i in J]); sh = []; lost = 0
        for i in J:
            if not os.path.exists(f'{W}/s-{w}/1/{i}.wav'): continue
            S = everything(J[i], R[i]['x'], f'{W}/s-{w}', i, late, (1,)); sh.append([S.M[g].sum() for g in GROUPS] + [S.voiced.sum(), S.speech.sum()]); lost += S.lost
            if i == 'g01': O, T = S.O[1], S.T; print('control 1, equal:', np.abs(S.mix(T, T, S.M['change'])[0] - T).max(), 'dose 0 and 1:', np.abs(S.dose(O, T, 0) - O).max().round(6), np.abs(S.dose(O, T, 1) - T).max().round(6), [round(float(np.sqrt(((S.dose(O, T, k) - T) ** 2).mean() / (T ** 2).mean())), 3) for k in (0, .25, .5, .75, .9, 1)])
        sh = np.array(sh).sum(0) / 1000; print('stops without an opening', lost, {g: f'{v:.1f} s {100 * v / sh[-1]:.0f} %' for g, v in zip(GROUPS + ['voiced', 'speech'], sh)})
