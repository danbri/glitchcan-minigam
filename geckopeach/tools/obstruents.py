"""Fricatives, stop bursts and aspiration, measured per phone class, the same way on recordings and on renders.
  python3 -I geckopeach/tools/obstruents.py measure <dir> [<out.json>]     # <dir>/ref.json + WAVs (any rate)
  python3 -I geckopeach/tools/obstruents.py compare <real.json> <engine.json> [<engine2.json>]
  python3 -I geckopeach/tools/obstruents.py onset <dir> [<dir2> ...]      # single words: the onset after silence
onset: <dir>/ref.json lists {wav, phones:[{p}]} (tools/obstruents.mjs words:...); only the first phone is used, and
times come from the signal, the same way for renders, eSpeak NG and recordings: voicing onset = first of 3 voiced
frames; vowel = voicing onset + 30 to 110 ms; stops: release = the first large 1 ms rise in the 200 ms before the
voicing onset, burst = release to +15 ms, aspiration = release + 15 ms to the voicing onset; fricatives and /h/:
noise start = the first 1 ms frame 30 dB over the floor before the voicing onset, measured over its middle 60%.
Tokens whose floor is less than 35 dB under the vowel are left out (noisy recordings, e.g. Speech Commands).
<dir>: made by tools/ceiling-ref.py (recordings, PocketSphinx phone times) or tools/obstruents.mjs (renders, the
planner's segment times). Everything is resampled to 16 kHz first, so both sides have the same 0-8 kHz band.
Per token: level re the neighbouring vowel (the next vowel, else the previous; its middle 60%), spectral centre of
gravity (0.5-8 kHz, power), spectral peak (1-7.8 kHz, 300 Hz smoothing), slope (dB/kHz, regression 1-7.8 kHz),
band levels, duration; on renders at 32 kHz or more also the share above 12 kHz and in 2-10 kHz (hi12, b2_10,
dB re the 0-fs/2 power; the recordings are 16 kHz). Fricatives and /h/: middle 60% of the segment; /ch jh/: the loudest
30 ms of the segment. Stops: release = the first 1 ms energy rise
(over the minimum of the 15 ms before) of at least 10 dB and 60% of the largest, between 25% of the stop segment
and 50 ms into the next segment; burst = release
to release + min(30 ms, VOT) (at least 10 ms); voicing onset = first of 3 periodic 20 ms frames (autocorrelation of
the 1 kHz low-passed signal > 0.6 at 2.5-16 ms lags, and 10% of the power below 400 Hz) after the release; VOT = onset - release (median over word-initial stops before a vowel); aspiration = release
+ 10 ms to the onset when the VOT is over 25 ms. Median spectra per class (250 Hz bins, dB re the vowel power) go to the
JSON for the source fit. Method and numbers: the geckopeach skill, "Obstruents by measurement".
"""
import json, os, sys
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt

FS = 16000
VOWELS = {'AA', 'AE', 'AH', 'AO', 'AW', 'AY', 'EH', 'ER', 'EY', 'IH', 'IY', 'OW', 'OY', 'UH', 'UW', 'AX'}
FRIC = {'S': 's', 'Z': 'z', 'SH': 'sh', 'ZH': 'sh', 'F': 'f', 'V': 'v', 'TH': 'th', 'DH': 'dh', 'HH': 'h'}
AFFR = {'CH': 'ch', 'JH': 'jh'}  # measured over the loudest 30 ms of the segment (the closure has no fixed share)
STOPS = {'P', 'T', 'K', 'B', 'D', 'G'}
SONOR = VOWELS | {'L', 'R', 'W', 'Y', 'M', 'N', 'NG'}
BINS = np.arange(0, 8000, 250)
LP = butter(4, 1000, fs=FS, output='sos')


NATIVE = {}


def hi_share(x0, fs0, a, b):
    """Full-band shares at the file's own rate: power above 12 kHz and in 2-10 kHz (dB re all), None at 16 kHz."""
    if fs0 < 32000:
        return {}
    s = x0[int(a * fs0):int(b * fs0)]
    if len(s) < 64:
        return {}
    P = np.abs(np.fft.rfft(s * np.hanning(len(s)))) ** 2
    f = np.fft.rfftfreq(len(s), 1 / fs0)
    tot = P.sum() + 1e-30
    return {'hi12': float(10 * np.log10(P[f >= 12000].sum() / tot + 1e-12)),
            'b2_10': float(10 * np.log10(P[(f >= 2000) & (f < 10000)].sum() / tot + 1e-12))}


def load(path):
    x, fs = sf.read(path, dtype='float64')
    if x.ndim > 1:
        x = x.mean(1)
    NATIVE['x'], NATIVE['fs'] = x, fs
    if fs != FS:
        from math import gcd
        g = gcd(fs, FS)
        x = resample_poly(x, FS // g, fs // g)
    return x


def power(x, a, b):
    s = x[max(0, int(a * FS)):int(b * FS)]
    return float(np.mean(s ** 2)) + 1e-14 if len(s) else 1e-14


def spec(x, a, b):
    """Power spectrum (per Hz bin of a 512 FFT) of x[a:b] s, Hann frames of 16 ms, 50% overlap."""
    s = x[max(0, int(a * FS)):int(b * FS)]
    n = 256
    if len(s) < n:
        s = np.pad(s, (0, n - len(s)))
    w = np.hanning(n)
    fr = [s[i:i + n] * w for i in range(0, len(s) - n + 1, n // 2)]
    P = np.mean([np.abs(np.fft.rfft(f, 512)) ** 2 for f in fr], axis=0)
    return np.fft.rfftfreq(512, 1 / FS), P


def features(f, P, ref_power):
    """COG, peak, slope and band levels of a power spectrum; level re ref_power (dB)."""
    m = (f >= 500)
    cog = float(np.sum(f[m] * P[m]) / np.sum(P[m]))
    db = 10 * np.log10(P + 1e-20)
    k = max(1, int(300 / (f[1] - f[0])))
    sm = np.convolve(db, np.ones(k) / k, mode='same')
    r = (f >= 1000) & (f <= 7800)
    peak = float(f[r][np.argmax(sm[r])])
    slope = float(np.polyfit(f[r] / 1000, db[r], 1)[0])
    tot = np.sum(P)
    band = lambda lo, hi: float(10 * np.log10(np.sum(P[(f >= lo) & (f < hi)]) / tot + 1e-20))
    return {'cog': cog, 'peak': peak, 'slope': slope, 'b01': band(0, 1000), 'b12': band(1000, 2000), 'b24': band(2000, 4000), 'b48': band(4000, 8000)}


def binned(f, P, scale):
    """Power in 250 Hz bins, relative to the vowel (per-token, linear)."""
    return [float(np.mean(P[(f >= lo) & (f < lo + 250)]) / scale) for lo in BINS]


LOW = butter(4, 400, fs=FS, output='sos')


def voiced_frames(x, t_from, t_to, vowel_db):
    # Causal filters: a zero-phase filter spread a release burst backwards into the silent closure.
    y = sosfilt(LP, x)
    yl = sosfilt(LOW, x)
    out = []
    n = int(0.02 * FS)
    for t in np.arange(t_from, t_to, 0.0025):
        a = int(t * FS)
        s = y[a:a + n]
        if len(s) < n:
            out.append((t, False)); continue
        s = s - s.mean()
        e = np.sum(s * s)
        if e < 1e-12 or 10 * np.log10(np.mean(x[a:a + n] ** 2) + 1e-14) < vowel_db - 25:
            out.append((t, False)); continue
        # Voicing has power below 400 Hz (H1, F1 of the voice bar); aspiration and bursts have little.
        if np.sum(yl[a:a + n] ** 2) < 0.1 * np.sum(x[a:a + n] ** 2):
            out.append((t, False)); continue
        best = 0
        for lag in range(int(0.0025 * FS), int(0.016 * FS)):
            c = np.sum(s[:n - lag] * s[lag:]) / np.sqrt(np.sum(s[:n - lag] ** 2) * np.sum(s[lag:] ** 2) + 1e-20)
            best = max(best, c)
        out.append((t, best > 0.6))
    return out


def env_1ms(x, a, b):
    t = np.arange(a, b, 0.001)
    w = int(0.002 * FS)
    return t, np.array([10 * np.log10(np.mean(x[int(u * FS):int(u * FS) + w] ** 2) + 1e-14) for u in t])


def neighbour_vowel(ph, i):
    for j in (i + 1, i - 1, i + 2, i - 2):
        if 0 <= j < len(ph) and ph[j]['p'] in VOWELS:
            return ph[j]
    return None


def measure(d):
    refs = json.load(open(os.path.join(d, 'ref.json')))
    toks = []
    measure.vowel_durs = [q['t1'] - q['t0'] for r in refs for q in r['phones'] if q['p'] in VOWELS]
    for r in refs:
        x = load(os.path.join(d, r['wav']))
        ph = r['phones']
        for i, p in enumerate(ph):
            v = neighbour_vowel(ph, i)
            if v is None:
                continue
            vd = v['t1'] - v['t0']
            vp = power(x, v['t0'] + 0.2 * vd, v['t1'] - 0.2 * vd)
            vdb = 10 * np.log10(vp)
            dur = p['t1'] - p['t0']
            if p['p'] in FRIC or p['p'] in AFFR:
                a, b = p['t0'] + 0.2 * dur, p['t1'] - 0.2 * dur
                if b - a < 0.02:
                    c = (a + b) / 2; a, b = c - 0.01, c + 0.01
                if p['p'] in AFFR:
                    a = max(np.arange(p['t0'], max(p['t0'] + 0.001, p['t1'] - 0.03), 0.005), key=lambda u: power(x, u, u + 0.03)); b = a + 0.03
                f, P = spec(x, a, b)
                t = {'cls': FRIC.get(p['p']) or AFFR[p['p']], 'p': p['p'], 'id': r['id'], 't0': p['t0'], 'dur': dur,
                     'level': float(10 * np.log10(power(x, a, b)) - vdb), **features(f, P, vp)}
                t['bins'] = binned(f, P, vp)
                t.update(hi_share(NATIVE['x'], NATIVE['fs'], a, b))
                toks.append(t)
            elif p['p'] in STOPS:
                nxt = ph[i + 1] if i + 1 < len(ph) else None
                a = p['t0'] + 0.25 * dur
                b = p['t1'] + 0.05
                tt, e = env_1ms(x, a - 0.015, b)
                k0 = 15
                rise = np.array([e[k] - e[max(0, k - 15):k].min() for k in range(k0, len(e))])
                if not len(rise):
                    continue
                # The first large rise: the release; the voicing onset after aspiration is a later, smaller rise.
                k = int(np.argmax(rise >= max(10, 0.6 * rise.max())))
                rel = float(tt[k0 + k])
                closure_db = float(e[max(0, k0 + k - 15):k0 + k].min()) - vdb
                onset_word = i == 0 or ph[i - 1].get('word') != p.get('word')
                t = {'cls': p['p'].lower(), 'p': p['p'], 'id': r['id'], 't0': p['t0'], 'dur': dur, 'rel': rel,
                     'rise': float(rise[k]), 'closure': closure_db, 'pre': (nxt['p'] if nxt else None), 'initial': onset_word}
                onset = None
                if nxt and nxt['p'] in SONOR:
                    vf = voiced_frames(x, rel, rel + 0.15, vdb)
                    for j in range(len(vf) - 2):
                        if vf[j][1] and vf[j + 1][1] and vf[j + 2][1]:
                            onset = vf[j][0] + 0.01; break  # frame centre
                if onset is not None:
                    t['vot'] = onset - rel
                bw = min(0.03, max(0.01, (onset - rel) if onset is not None else 0.03))
                f, P = spec(x, rel, rel + bw)
                t['burst'] = {'level': float(10 * np.log10(power(x, rel, rel + bw)) - vdb), **features(f, P, vp)}
                t['bins'] = binned(f, P, vp)
                if onset is not None and onset - rel > 0.025:
                    f, P = spec(x, rel + 0.01, onset)
                    t['asp'] = {'level': float(10 * np.log10(power(x, rel + 0.01, onset)) - vdb), **features(f, P, vp)}
                    t['asp_bins'] = binned(f, P, vp)
                toks.append(t)
    return toks


def onset(d):
    refs = json.load(open(os.path.join(d, 'ref.json')))
    rows = []
    for r in refs:
        x = load(os.path.join(d, r['wav']))
        p0 = r['phones'][0]['p']
        tt, e = env_1ms(x, 0, len(x) / FS - 0.003)
        top = float(np.max(e))
        vf = voiced_frames(x, 0, len(x) / FS - 0.03, top)
        tv = None
        for j in range(len(vf) - 2):
            if vf[j][1] and vf[j + 1][1] and vf[j + 2][1]:
                tv = vf[j][0] + 0.01; break
        if tv is None:
            continue
        vp = power(x, tv + 0.03, tv + 0.11)
        vdb = 10 * np.log10(vp)
        row = {'id': r['id'], 'p': p0, 'tv': tv}
        floor = float(np.percentile(e[tt < max(0.02, tv - 0.25)], 20)) if np.any(tt < tv - 0.25) else float(np.min(e[tt < tv]))
        row['floor'] = floor - vdb
        if p0 in STOPS:
            a = max(0.016, tv - 0.2)
            m = (tt >= a) & (tt < tv + 0.005)
            idx = np.where(m)[0]
            rise = np.array([e[k] - e[k - 15:k].min() for k in idx])
            if not len(rise):
                continue
            k = idx[int(np.argmax(rise >= max(10, 0.6 * rise.max())))]
            rel = float(tt[k])
            row['vot'] = tv - rel
            f, P = spec(x, rel, rel + 0.015)
            row['burst'] = {'level': float(10 * np.log10(power(x, rel, rel + 0.015)) - vdb), **features(f, P, vp)}
            row['bins'] = binned(f, P, vp)
            if tv - rel > 0.03:
                f, P = spec(x, rel + 0.015, tv)
                row['asp'] = {'level': float(10 * np.log10(power(x, rel + 0.015, tv)) - vdb), **features(f, P, vp)}
        elif p0 in FRIC:
            m = (tt < tv) & (e > floor + 30) & (tt > tv - 0.4)
            if not m.any():
                continue
            t0 = float(tt[np.where(m)[0][0]])
            dur = tv - t0
            a, b = t0 + 0.2 * dur, tv - 0.2 * dur
            if b - a < 0.02:
                c = (a + b) / 2; a, b = c - 0.01, c + 0.01
            f, P = spec(x, a, b)
            row['dur'] = dur
            row['fric'] = {'level': float(10 * np.log10(power(x, a, b)) - vdb), **features(f, P, vp)}
            row['bins'] = binned(f, P, vp)
        rows.append(row)
    return rows


def onset_table(dirs):
    print('per first phone, medians: n | stops: burst level dB re vowel, burst cog/peak kHz, b01/b12/b24/b48 dB re burst, '
          'aspiration level, VOT ms | fricatives: level, cog/peak kHz, bands, duration ms')
    for d in dirs:
        rows = onset(d)
        json.dump(rows, open(os.path.join(d, 'onset.json'), 'w'))
        # Recordings with a noise floor less than 35 dB under the vowel: the noise sets the weak levels.
        rows = [r for r in rows if r['floor'] < -35]
        for p in sorted({r['p'] for r in rows}):
            R = [r for r in rows if r['p'] == p]
            med = lambda f: float(np.nanmedian([f(r) for r in R]))
            if p in STOPS:
                B = [r for r in R if 'burst' in r]
                A = [r['asp']['level'] for r in R if 'asp' in r]
                mb = lambda k: float(np.median([r['burst'][k] for r in B]))
                print(f"{d[-24:]:>24} {p:3} n={len(R):2} burst {mb('level'):6.1f} cog {mb('cog') / 1000:4.2f} pk {mb('peak') / 1000:4.2f} "
                      f"b01 {mb('b01'):5.1f} b12 {mb('b12'):5.1f} b24 {mb('b24'):5.1f} b48 {mb('b48'):5.1f} "
                      f"asp {np.median(A) if A else float('nan'):6.1f} vot {med(lambda r: r['vot']) * 1000:4.0f}")
            elif p in FRIC:
                F = [r for r in R if 'fric' in r]
                if not F:
                    continue
                mf = lambda k: float(np.median([r['fric'][k] for r in F]))
                print(f"{d[-24:]:>24} {p:3} n={len(F):2} level {mf('level'):6.1f} cog {mf('cog') / 1000:4.2f} pk {mf('peak') / 1000:4.2f} "
                      f"b01 {mf('b01'):5.1f} b12 {mf('b12'):5.1f} b24 {mf('b24'):5.1f} b48 {mf('b48'):5.1f} dur {np.median([r['dur'] for r in F]) * 1000:4.0f}")


KEYS = ['level', 'cog', 'peak', 'slope', 'b24', 'b48', 'dur']


def summarise(toks, vowel_durs=()):
    out = {'vowel': {'dur': float(np.median(vowel_durs)) if vowel_durs else None}}
    classes = sorted({t['cls'] for t in toks})
    for c in classes:
        T = [t for t in toks if t['cls'] == c]
        s = {'n': len(T)}
        if c in FRIC.values() or c in AFFR.values():
            for k in KEYS:
                s[k] = float(np.nanmedian([t[k] for t in T]))
            if 'hi12' in T[0]:
                s['hi12'] = float(np.median([t['hi12'] for t in T]))
                s['b2_10'] = float(np.median([t['b2_10'] for t in T]))
            s['spec'] = list(np.median(10 * np.log10(np.array([t['bins'] for t in T]) + 1e-20), axis=0))
        else:
            s['dur'] = float(np.nanmedian([t['dur'] for t in T]))
            s['closure'] = float(np.nanmedian([t['closure'] for t in T]))
            for k in ['level', 'cog', 'peak', 'slope', 'b24', 'b48']:
                s['burst_' + k] = float(np.nanmedian([t['burst'][k] for t in T]))
            s['spec'] = list(np.median(10 * np.log10(np.array([t['bins'] for t in T]) + 1e-20), axis=0))
            V = [t['vot'] for t in T if 'vot' in t and t['pre'] in VOWELS and t['initial']]
            if V:
                s['vot'] = float(np.nanmedian(V)); s['n_vot'] = len(V)
            A = [t for t in T if 'asp' in t]
            if A:
                s['n_asp'] = len(A)
                for k in ['level', 'cog', 'b48']:
                    s['asp_' + k] = float(np.nanmedian([t['asp'][k] for t in A]))
                s['asp_spec'] = list(np.median(10 * np.log10(np.array([t['asp_bins'] for t in A]) + 1e-20), axis=0))
        out[c] = s
    return out


def fmt(v, k):
    if v is None:
        return '   -  '
    if k in ('cog', 'peak', 'burst_cog', 'burst_peak', 'asp_cog'):
        return f'{v / 1000:6.2f}'
    if k in ('dur', 'vot'):
        return f'{v * 1000:6.0f}'
    return f'{v:6.1f}'


def compare(files):
    S = [json.load(open(f))['summary'] for f in files]
    fk = ['n', 'level', 'cog', 'peak', 'slope', 'b48', 'dur', 'hi12', 'b2_10']
    sk = ['n', 'burst_level', 'burst_cog', 'burst_b48', 'closure', 'vot', 'asp_level', 'asp_cog', 'dur']
    print('cog/peak kHz, level/bands dB re vowel, slope dB/kHz, dur/vot ms; columns: ' + ' | '.join(os.path.basename(f) for f in files))
    print('vowel median dur ms: ' + '/'.join(f"{s['vowel']['dur'] * 1000:.0f}" for s in S))
    for c in ['s', 'z', 'sh', 'ch', 'jh', 'f', 'v', 'th', 'dh', 'h', 'p', 't', 'k', 'b', 'd', 'g']:
        keys = fk if c in FRIC.values() or c in AFFR.values() else sk
        if c not in S[0]:
            continue
        print(f'{c:3}', end='')
        for k in keys:
            vals = [s.get(c, {}).get(k) for s in S]
            print(f' {k}:' + '/'.join(fmt(v, k).strip() for v in vals), end='')
        print()


if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'measure':
        d = sys.argv[2]
        toks = measure(d)
        res = {'dir': d, 'summary': summarise(toks, measure.vowel_durs), 'tokens': toks}
        out = sys.argv[3] if len(sys.argv) > 3 else os.path.join(d, 'obstruents.json')
        json.dump(res, open(out, 'w'))
        compare([out])
    elif cmd == 'compare':
        compare(sys.argv[2:])
    elif cmd == 'onset':
        onset_table(sys.argv[2:])
