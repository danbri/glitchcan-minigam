"""Kokoro, bdl, rms and man 3 on the same 50 texts (part A3 of README.md).   python3 differ.py <l50.json> [voices ...] (measures these voices); then without voices: the table.   WORK: k50 (Kokoro + al-kokoro.json), m50 (man 3 + info.json)
All sounds at 16 kHz, low-pass 7.3 kHz. direct.py of measure2 gives pitch, noise and period measures (one aligner for all); the times of our phones come from: HMM of the speaker (bdl, rms), truth.py (Kokoro), the engine (man 3).
"large" by the rule of A3. SE: over the sentences."""
import os; os.environ.setdefault('OMP_NUM_THREADS', '1')
import json, sys, numpy as np, soundfile as sf, parselmouth
from scipy.signal import resample_poly, firwin, fftconvolve
from swap import VOW, levels, kinds, rel
H = os.path.dirname(os.path.abspath(__file__)); W = '/home/user/wt-diff-dl/kokoro/'; sys.path.insert(0, H + '/../../controller-20261223/measure2'); import direct as D
S = '/home/user/wt-diff-dl/r3spk/'; L = json.load(open(sys.argv[1])); T = json.load(open(H + '/texts50.json')); I = list(T); LP = firwin(301, 7300, fs=16000); FS = 16000
P = {i: phr for i, phr in __import__('kok').phrases(T).items()}
def load(f): x, fs = sf.read(f); x = resample_poly(x, *{24000: (2, 3), 48000: (1, 3), 16000: (1, 1)}[fs]); return fftconvolve(x, LP, 'same')
def rec(s):
    A = json.load(open(S + s + '/al.json')); o = {}
    for i in I: q = {z[2]: z[1] for z in A[f'{s}-{i}'] if z[2] >= 0}; o[i] = np.array([[q[k][0], q[k][3]] for k in range(len(L[i]['p']))])
    return {i: f'{S}{s}/wav/{s}-{i}.wav' for i in I}, o
al = json.load(open(W + 'k50/al-kokoro.json')); inf = json.load(open(W + 'm50/info.json'))
V = dict(Kokoro=({i: W + f'k50/{i}.wav' for i in I}, {i: np.array(al[i]) for i in I}), bdl=rec('bdl'), rms=rec('rms'), man3=({i: W + f'm50/{i}.wav' for i in I}, {i: np.array([p[1:] for p in inf[i]['phones']]) for i in I}))
BANDS = [(100, 400), (400, 1000), (1000, 2000), (2000, 3000), (3000, 4500), (4500, 7200)]
st = lambda f: 12 * np.log2(f)
def one(x, t, l, i):
    p, w = l['p'], np.array(l['w']); n = w[-1] + 1; o = {}; d = np.diff(t)[:, 0]; ws = [w_ for a in P[i] for w_ in a['words']]; ph = [q for a in ws for q in a['phones']]; v = np.array([q in VOW for q in p]); gap = np.array([max(0, t[k + 1, 0] - t[k, 1]) for k in range(len(p) - 1)] + [0]); pa = gap >= .05
    talk = t[-1, 1] - t[0, 0] - gap[pa].sum(); o['speed: vowels in a second of speech'] = v.sum() / talk; o['pause: number in a sentence'] = pa.sum(); o['pause: share of the time, %'] = 100 * gap[pa].sum() / (t[-1, 1] - t[0, 0])
    z = np.log(d.clip(.015)); vi = np.where(v)[0]; last = vi[-1]; stress = np.array([(q[1] or 0) == 1 and not ws[w[k]]['func'] for k, q in enumerate(ph)]); weak = np.array([v[k] and (q[1] or 0) == 0 for k, q in enumerate(ph)]); inner = vi[vi < last - 0]
    a = [k for k in inner if stress[k] and not pa[k:k + 3].any()]; b = [k for k in inner if weak[k]]
    if a and b: o['length: stressed over weak vowel, ratio'] = np.exp(np.mean(z[a]) - np.mean(z[b]))
    o['length: last vowel over the others, ratio'] = np.exp(z[last] - np.mean(z[inner]))
    # pitch
    s = parselmouth.Sound(x, FS).to_pitch_ac(time_step=.005, pitch_floor=55, pitch_ceiling=300); tt, f = s.xs(), s.selected_array['frequency']; m = np.median(f[f > 0]); f = np.where((f > .55 * m) & (f < 1.9 * m), f, 0)
    def pv(k): q = f[(tt >= t[k, 0]) & (tt <= t[k, 1])]; q = q[q > 0]; return st(np.median(q)) if len(q) > 2 else np.nan
    F = np.array([pv(k) if v[k] else np.nan for k in range(len(p))]); E = levels(x, FS, p, t[:, 0], t[:, 1]); o['_E'] = E
    q = [k for k in vi if np.isfinite(F[k])]; mid = np.nanmedian(F)
    top = max(q, key=lambda k: F[k]); o['main word: its pitch over the middle, semitones'] = F[top] - mid; o['main word: the second highest is lower by, semitones'] = F[top] - max([F[k] for k in q if w[k] != w[top]] or [np.nan]); o['main word: is a content word, %'] = 100. * (not ws[w[top]]['func']); o['main word: place in the sentence, 0 to 1'] = (t[top, 0] - t[0, 0]) / (t[-1, 1] - t[0, 0])
    fin = f[(tt > t[last, 0]) & (tt < t[-1, 1]) & (f > 0)]
    if len(fin) > 3 and T[i][-1] == '.': o['end: pitch of the last 50 ms under the middle, semitones'] = np.median(st(fin[-10:])) - mid
    o['end: level of the last vowel, dB'] = np.nan; o['_last'] = last
    a = [k for k in q if stress[k]]; b = [k for k in q if weak[k]]
    if a and b: o['pitch: stressed over weak vowels, semitones'] = np.mean(F[a]) - np.mean(F[b])
    # spectrum of vowels, noise-like sounds, formants
    X = np.pad(x, 256); fr = np.fft.rfftfreq(512, 1 / FS); hop = 80; w0 = np.hanning(512); n_ = len(x) // hop; Sg = np.abs(np.fft.rfft(np.stack([X[j * hop:j * hop + 512] for j in range(n_)]) * w0)) ** 2; tf = np.arange(n_) * hop / FS; who = np.full(n_, -1)
    for k in range(len(p)): who[(tf >= t[k, 0]) & (tf < t[k, 1])] = k
    vv = np.isin(who, vi); fv = np.isin(who, [k for k in range(len(p)) if p[k] in ('S', 'SH', 'CH', 'Z', 'JH', 'F', 'TH')]); o['_sv'] = Sg[vv].mean(0); o['_sf'] = Sg[fv].mean(0) if fv.any() else None; dbv = lambda q: 10 * np.log10(q + 1e-12)
    if fv.any(): o['consonants: S SH CH Z F TH under the vowels, dB'] = dbv(Sg[fv].sum(1).mean()) - dbv(Sg[vv].sum(1).mean())
    fm = parselmouth.Sound(x, FS).to_formant_burg(time_step=.005, max_number_of_formants=5, maximum_formant=5000, window_length=.025); tm = fm.xs(); G = np.array([[fm.get_value_at_time(c, z_) for z_ in tm] for c in (1, 2)]); son = [k for k in range(len(p)) if v[k] or p[k] in ('L', 'R', 'W', 'Y')]; sp = {0: [], 1: []}; near = []
    for k in son:
        j = np.where((tm >= t[k, 0]) & (tm <= t[k, 1]))[0]
        if len(j) < 7: continue
        for c in (0, 1):
            g = np.log(G[c, j]); g = np.array([np.nanmedian(g[max(0, z_ - 2):z_ + 3]) for z_ in range(len(g))]); sp[c] += list(np.abs(g[4:] - g[:-4]) / .02)
    for c in (0, 1): u = np.array(sp[c]); u = u[np.isfinite(u)]; o[f'formant {c + 1}: movement, median, % in 10 ms'] = np.median(u); o[f'formant {c + 1}: quick movements (90 %), % in 10 ms'] = np.percentile(u, 90)
    # how sharp are the sounds: rise of the level in 10 ms at stop releases
    e = dbv(np.convolve(x ** 2, np.ones(64) / 64, 'same')[::16]); r = [np.max(e[a_ + 5:b_] - e[a_:b_ - 5]) for k in range(len(p)) if p[k] in ('P', 'T', 'K', 'B', 'D', 'G') for a_, b_ in [(int(t[k, 0] * 1000), min(len(e), int(t[k, 1] * 1000) + 15))] if b_ - a_ > 12]; o['stops: rise at the release in 5 ms, dB'] = np.mean(r) if r else np.nan
    o['_s'] = z; return o
if __name__ == '__main__':
    import pickle; Q = {}; PK = lambda n: W + f'd50/{n}.pkl'
    for n, (F, t) in V.items():
        if n not in sys.argv[2:]: Q[n] = pickle.load(open(PK(n), 'rb')) if len(sys.argv) < 3 else 0; continue
        d = W + f'd50/{n}'; os.makedirs(d, exist_ok=True); R = {}
        for i in I:
            x = load(F[i]); x = x / np.sqrt(np.mean(x ** 2)) * .05; sf.write(f'{d}/{i}.wav', x, FS, 'FLOAT') if not os.path.exists(f'{d}/{i}.wav') else 0; R[i] = one(x, t[i], L[i], i)
        kd = kinds([R[i]['_E'] for i in I], [L[i]['p'] for i in I]); dz = {}
        for i in I:
            r = rel(R[i]['_E'], L[i]['p'], kd); R[i]['level: spread between vowels, dB'] = np.nanstd(r, ddof=1); R[i]['end: level of the last vowel, dB'] = r[R[i]['_last']]
            for p_, z_ in zip(L[i]['p'], R[i]['_s'] - R[i]['_s'].mean()): dz.setdefault(p_, []).append(z_)
        dz = {k: np.mean(v) for k, v in dz.items()}
        for i in I: R[i]['length: spread of one kind of phone, ln'] = np.std(R[i]['_s'] - [dz[p_] for p_ in L[i]['p']], ddof=1)
        sv = np.mean([R[i]['_sv'] / R[i]['_sv'].sum() for i in I], 0); fr = np.fft.rfftfreq(512, 1 / FS); al_ = {f'spectrum of the vowels {lo}-{hi} Hz, dB': 10 * np.log10(sv[(fr >= lo) & (fr < hi)].mean() / sv[(fr >= 100) & (fr < 7200)].mean()) for lo, hi in BANDS}
        o = {}
        for k in sorted({k for i in I for k in R[i]}):
            if k[0] == '_': continue
            z = np.array([R[i].get(k, np.nan) for i in I], float); z = z[np.isfinite(z)]; o[k] = (float(z.mean()), float(z.std(ddof=1) / len(z) ** .5))
        for k in ('length: spread of one kind of phone, ln', 'level: spread between vowels, dB'): z = np.array([R[i][k] for i in I]); o[k] = (float(z.mean()), float(z.std(ddof=1) / len(z) ** .5))
        o.update({k: (float(v), float('nan')) for k, v in al_.items()}); q = D.folder(d, T); m = D.mse(list(q.values())); nm = dict(spread='pitch: spread, semitones', slope='pitch: speed, semitones in a second', reg1='voice: regular over irregular 70-700 Hz, dB', reg2='voice: regular over irregular 700-2500 Hz, dB', reg3='voice: regular over irregular 2500-7000 Hz, dB', jitter='voice: change from period to period, %', am='voice: slow level changes 15-80 Hz, dB'); o.update({nm[k]: m[k] for k in nm}); o['pitch: middle, Hz'] = (D.pitch(list(q.values())), float('nan')); Q[n] = o; pickle.dump(o, open(PK(n), 'wb')); print(n, 'ready', flush=True)
    if len(sys.argv) > 2: sys.exit()
    N = list(Q); out = []
    for k in sorted(Q['Kokoro']):
        v = {n: Q[n][k][0] for n in N}; lo, hi = sorted((v['bdl'], v['rms'])); g = hi - lo; kb = v['Kokoro'] < lo - g or v['Kokoro'] > hi + g; l3, h3 = min(v['Kokoro'], lo), max(v['Kokoro'], hi); mb = v['man3'] < l3 - g or v['man3'] > h3 + g; se = max(np.nan_to_num(Q[n][k][1]) for n in N); far = lambda n, a, b: max(a - v[n], v[n] - b) > 3 * se
        out.append((k, v, {n: Q[n][k][1] for n in N}, bool(kb and far('Kokoro', lo, hi)), bool(mb and far('man3', l3, h3))))
    json.dump(out, open(H + '/differ.json', 'w'), indent=0); print('| | ' + ' | '.join(N) + ' | large |\n|---|' + '---|' * 5)
    for k, v, s, a, b in out: print(f'| {k} | ' + ' | '.join('%.2f' % v[n] + ('' if not np.isfinite(s[n]) else ' (%.2f)' % s[n]) for n in N) + ' | ' + ', '.join(['Kokoro'] * a + ['man 3'] * b) + ' |')
