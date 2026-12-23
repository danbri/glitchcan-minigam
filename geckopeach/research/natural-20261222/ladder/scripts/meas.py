"""Measures of one signal. Same code for recordings, hybrids and the engine. Used by table.py.
All frames 5 ms, 16 kHz. Vowel and consonant frames from the phone times; voiced = Praat pitch. Definitions: LABELS."""
import numpy as np, parselmouth
from parselmouth.praat import call
from scipy.signal import butter, sosfiltfilt, hilbert, lfilter
from scipy.fft import dct
from cross import FS, HOP, NF, env, pitch, level
VOW = set('AA AE AH AX AO AW AY EH ER EY IH IY OW OY UH UW'.split()); NAS = {'M', 'N', 'NG'}; LIQ = {'L', 'R', 'W', 'Y'}
VF, UF = {'V', 'DH', 'Z', 'ZH'}, {'F', 'TH', 'S', 'SH'}; STP = {'P', 'T', 'K', 'B', 'D', 'G'}
SOS = {b: butter(4, b, 'band', fs=FS, output='sos') for b in ((80, 1000), (1000, 3000), (3000, 7000), (2000, 4000))}
def mel(): 
    f = np.linspace(0, FS / 2, NF // 2 + 1); m = lambda x: 2595 * np.log10(1 + x / 700); e = np.linspace(m(60), m(7600), 42); M = m(f)
    B = np.maximum(0, np.minimum((M - e[:-2, None]) / (e[1:-1, None] - e[:-2, None]), (e[2:, None] - M) / (e[2:, None] - e[1:-1, None]))); return B / B.sum(1, keepdims=True)
MB = mel()
db = lambda x: 10 * np.log10(np.maximum(x, 1e-20))

def measure(x, phones):
    """dict name -> (sum-like value for this sentence). NaN when there is nothing to measure."""
    x = x / np.sqrt(np.mean(x ** 2)); f0 = pitch(x); n = len(f0); t = np.arange(n) * .005; o = {}
    E = env(x, f0); cls = np.full(n, 'sil', dtype=object); pid = np.full(n, -1); mid = np.zeros(n, bool); rel = np.zeros(n)
    for k, p in enumerate(phones):
        s = (t >= p['t0']) & (t < p['t1']); c = 'v' if p['p'] in VOW else 'n' if p['p'] in NAS else 'l' if p['p'] in LIQ else 'z' if p['p'] in VF else 's' if p['p'] in UF else 'h' if p['p'] == 'HH' else 'a' if p['p'] in ('CH', 'JH') else 'p'
        cls[s] = c; pid[s] = k; mid |= (t >= p['t0'] + .02) & (t < p['t1'] - .02); rel[s] = (t[s] - p['t0']) / max(1e-3, p['t1'] - p['t0'])
    V = f0 > 0; son = V & np.isin(cls, ['v', 'n', 'l']); vw = V & (cls == 'v'); ph = [np.flatnonzero((pid == k) & V) for k in range(len(phones))]
    # --- source regularity
    snd = parselmouth.Sound(x * .05, FS); pp = call(snd, 'To PointProcess (periodic, cc)', 60, 300)
    o['jitter'] = 100 * call(pp, 'Get jitter (local)', 0, 0, .0001, .02, 1.3); o['shimmer'] = 100 * call([snd, pp], 'Get shimmer (local)', 0, 0, .0001, .02, 1.3, 1.6)
    pc = call(snd, 'To PowerCepstrogram', 60, .005, 5000, 50); o['cpps'] = call(pc, 'Get CPPS', False, .01, .001, 60, 300, .05, 'Parabolic', .001, 0, 'Straight', 'Robust')
    fr = np.flatnonzero(son)[::2]; bands = {b: sosfiltfilt(s, x) for b, s in SOS.items()}; R = {b: [] for b in SOS}
    for k in fr:
        T = FS / f0[k]; L = int(round(T)); c = k * HOP - L
        if c < 0 or c + 2.2 * L + 2 > len(x): continue
        for b in ((80, 1000), (1000, 3000), (3000, 7000)):
            y = bands[b]; a = y[c:c + L]; best = -1
            for q in range(int(T * .95), int(T * 1.05) + 2):
                d = y[c + q:c + q + L]; r = np.dot(a, d) / np.sqrt(np.dot(a, a) * np.dot(d, d) + 1e-20)
                best = max(best, r)
            R[b].append(best)
    for b, nm in (((80, 1000), 'per_lo'), ((1000, 3000), 'per_mid'), ((3000, 7000), 'per_hi')): o[nm] = np.mean(R[b]) if R[b] else np.nan
    # --- pulse shape on the LPC residual, and the noise that follows the pulse
    res = np.zeros(len(x)); w = np.hanning(400); pe = np.append(x[0], x[1:] - .97 * x[:-1])
    from scipy.linalg import solve_toeplitz
    for c in range(0, len(x) - 400, 80):
        s = pe[c:c + 400] * w; r = np.correlate(s, s, 'full')[399:399 + 21]
        if r[0] < 1e-9: continue
        a = np.append(1, -solve_toeplitz(r[:20] * np.append(1 + 1e-6, np.ones(19)), r[1:21])); res[c + 160:c + 240] = lfilter(a, 1, pe[max(0, c + 100):c + 240])[-80:]
    he = {b: np.abs(hilbert(bands[b])) for b in ((2000, 4000), (3000, 7000))}
    pts = np.array([call(pp, 'Get time from index', k + 1) for k in range(int(call(pp, 'Get number of points')))]) * FS
    conc, rip, dep, coh = [], [], [], []
    for a, b in zip(pts, pts[1:]):
        T = b - a; k = int(round(a / HOP))
        if not 50 < T < 270 or k >= n or not vw[k] or a - T < 0 or b + 2 * T > len(x): continue
        a0 = int(a - T / 2); s = res[a0:a0 + int(T)]; g = a0 + int(np.argmax(np.abs(s))); s = res[max(0, g - int(.25 * T)):g + int(.75 * T)] ** 2; z = min(g, int(.25 * T))
        if len(s) < .9 * T: continue
        W = int(.00075 * FS); tot = s.sum() + 1e-12; pk = s[max(0, z - W):z + W + 1].sum(); conc.append(pk / tot)
        rip.append(db(s[z + int(.12 * T):z + int(.45 * T)].mean() / (s[max(0, z - W):z + W + 1].mean() + 1e-12)))
        e = np.convolve(he[(2000, 4000)] ** 2, np.ones(12) / 12, 'same')[g - int(.1 * T):g + int(.9 * T)]; dep.append(db(e.max() / (e.min() + 1e-12)))
        y = bands[(3000, 7000)]; L = int(T); A = y[g - int(.25 * T):g - int(.25 * T) + L]; best, bd = -2, None
        for q in range(int(T * .95), int(T * 1.05) + 2):
            d = y[g - int(.25 * T) + q:g - int(.25 * T) + q + L]
            if len(d) < L: break
            r = np.dot(A, d) / np.sqrt(np.dot(A, A) * np.dot(d, d) + 1e-20)
            if r > best: best, bd = r, d
        if bd is not None:
            u = (A - bd) ** 2; coh.append(np.sum(u * np.exp(-2j * np.pi * np.arange(L) / L)) / (u.sum() + 1e-12))
    m = lambda v: float(np.mean(v)) if len(v) else np.nan
    o['pulse_conc'] = m(conc); o['ripple'] = m(rip); o['depth24'] = m(dep); o['noise_coh'] = float(2 * np.abs(np.mean(coh))) if coh else np.nan
    # --- tilt
    f = np.linspace(0, FS / 2, NF // 2 + 1); q = (f >= 150) & (f <= 5000); lf = np.log2(f[q]); W = 1 / f[q]; W /= W.sum(); lm = np.sum(W * lf); tl = (E[:, q] * W) @ (lf - lm) / np.sum(W * (lf - lm) ** 2)
    lv = level(E); vk = [k for k in range(len(phones)) if phones[k]['p'] in VOW and len(ph[k]) >= 6]
    o['tilt'] = m(tl[vw]); o['tilt_in'] = m([tl[ph[k]].std() for k in vk]); mt, ml = np.array([tl[ph[k]].mean() for k in vk]), np.array([lv[ph[k]].mean() for k in vk]); o['tilt_between'] = mt.std() if len(vk) > 3 else np.nan
    o['hi48'] = m(db((10 ** (E[vw][:, (f > 4000) & (f < 7500)] / 10)).mean(1)) - lv[vw])
    # --- envelope: global variance and modulation spectrum of mel-cepstra; floor 45 dB under the vowels
    MM = db((10 ** (E / 10)) @ MB.T); fl = np.median(MM[vw].max(1)) - 45; C = dct(np.maximum(MM, fl), norm='ortho', axis=1)[:, :25]
    i0, i1 = int(phones[0]['t0'] / .005), min(n, int(phones[-1]['t1'] / .005)); C = C[i0:i1]
    o['gv_lo'] = db(C[:, 1:7].var(0).mean()); o['gv_hi'] = db(C[:, 7:25].var(0).mean())
    vv = vw[i0:i1]; o['gv_vow_lo'] = db(C[vv, 1:7].var(0).mean()); o['gv_vow_hi'] = db(C[vv, 7:25].var(0).mean())
    D = C[:, 1:13] - C[:, 1:13].mean(0); P = (np.abs(np.fft.rfft(D * np.hanning(len(D))[:, None], 1024, axis=0)) ** 2).sum(1) / len(D); fm = np.fft.rfftfreq(1024, .005)
    for a, b in ((2, 6), (6, 12), (12, 25), (25, 50)): o[f'mod_{a}_{b}'] = db(P[(fm >= a) & (fm < b)].sum())
    dc = np.abs(np.diff(C[:, 1:13], axis=0, prepend=C[:1, 1:13])).mean(1); mm = mid[i0:i1]; o['step_mid'] = m(dc[vv & mm]); o['step_edge'] = m(dc[~mm]); o['step_ratio'] = o['step_edge'] / o['step_mid'] if o['step_mid'] else np.nan
    # --- formants
    fo = snd.to_formant_burg(.005, 5, 5000, .025, 50); k3 = [ph[k][len(ph[k]) // 3:max(1 + len(ph[k]) // 3, 2 * len(ph[k]) // 3)] for k in vk]
    for j in (1, 2, 3): o[f'B{j}'] = float(np.nanmedian([fo.get_bandwidth_at_time(j, t[a]) for g in k3 for a in g])) if k3 else np.nan
    o['F1move'] = m([np.nanstd([np.log(fo.get_value_at_time(1, t[a])) for a in ph[k]]) * 100 for k in vk]); o['F2move'] = m([np.nanstd([np.log(fo.get_value_at_time(2, t[a])) for a in ph[k]]) * 100 for k in vk])
    # --- pitch
    st = np.where(V, 12 * np.log2(np.maximum(f0, 1) / 100), np.nan); mic, vel = [], []; j = 0
    while j < n:
        k = j
        while k < n and V[k]: k += 1
        if k - j >= 24:
            s = st[j:k]; sm = np.convolve(np.pad(s, 10, 'edge'), np.ones(21) / 21, 'valid'); mic += list((s - sm)[4:-4] * 100); vel += list(np.abs(s[10:] - s[:-10]) / .05)
        j = max(k, j + 1)
    o['f0_micro'] = float(np.std(mic)) if mic else np.nan; o['f0_speed'] = m(vel); o['f0_sd'] = float(np.nanstd(st)); u = st[i0:i1]; L = (i1 - i0) // 3; o['f0_fall'] = float(np.nanmedian(u[:L]) - np.nanmedian(u[-L:])) if np.isfinite(u[:L]).any() and np.isfinite(u[-L:]).any() else np.nan
    # --- loudness
    o['lev_sd_vow'] = ml.std() if len(vk) > 3 else np.nan; o['lev_in'] = m([lv[ph[k]].std() for k in vk]); vm = np.median(ml) if len(ml) else np.nan; d = len(ml) // 3; o['lev_fall'] = ml[:d].mean() - ml[-d:].mean() if d else np.nan
    a = np.maximum(lv[i0:i1], vm - 45); a = a - a.mean(); P = np.abs(np.fft.rfft(a * np.hanning(len(a)), 1024)) ** 2 / len(a)
    for l, h in ((2, 8), (8, 20)): o[f'levmod_{l}_{h}'] = db(P[(fm >= l) & (fm < h)].sum())
    lin = 10 ** (lv / 10)
    for nm, c in (('nas', NAS), ('liq', LIQ), ('ufric', UF), ('vfric', VF)):
        v = [db(lin[pid == k].mean()) - vm for k in range(len(phones)) if phones[k]['p'] in c and (pid == k).any()]; o['L_' + nm] = m(v)
    v = [np.min(lv[pid == k]) - vm for k in range(len(phones)) if phones[k]['p'] in STP and (pid == k).any()]; o['L_closure'] = m(np.maximum(v, -45))
    # --- rhythm
    du = np.array([p['t1'] - p['t0'] for p in phones]); iv = np.array([p['p'] in VOW for p in phones]); dv = du[iv]
    o['phones_s'] = len(du) / du.sum(); o['vow_cv'] = dv.std() / dv.mean(); o['npvi'] = 100 * m(2 * np.abs(np.diff(dv)) / (dv[1:] + dv[:-1])); o['pctV'] = 100 * dv.sum() / du.sum()
    sv, uv = [p['t1'] - p['t0'] for p in phones if p['p'] in VOW and p.get('s') and p['s'] > 0], [p['t1'] - p['t0'] for p in phones if p['p'] in VOW and not p.get('s')]; o['stress_ratio'] = m(sv) / m(uv) if sv and uv else np.nan
    return {k: float(v) for k, v in o.items()}
