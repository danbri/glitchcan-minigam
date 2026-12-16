# /w/ and /l/ before a vowel: level, band levels and F1-F3 from the glide middle into the vowel middle.
#   python3 -I wl.py measure <dir> [<dir>...]     # <dir>/ann.json (vowel-render.mjs) -> <dir>/wl.json
#   python3 -I wl.py compare <dir> [<dir>...]     # medians per phone x context, tokens common to all dirs
# Time axis: u = 0 at the glide middle, u = 1 at the middle of the next vowel (11 points), so alignment
# conventions (PocketSphinx on recordings, planner times on renders) cancel. Levels in dB re the vowel middle
# (middle 40% of the vowel). Extra per token: the glide-middle to vowel-middle time, the time of the steepest
# level rise (ms re the glide end) and its slope (dB per 10 ms), the F2 50% point (u at which F2 is half way from
# the glide-middle value to the vowel value). Method: docs/geckopeach-errors-20261215.md, "/w/ against /l/".
import json, sys, os, collections
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt
FS = 16000
VOW = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW AX'.split())
FRONT = set('IY IH EY EH AE AY'.split())
BANDS = [(60, 1000), (1000, 3000), (3000, 7000)]
U = np.linspace(0, 1, 11)


def load(p):
    x, fs = sf.read(p)
    if x.ndim > 1: x = x.mean(1)
    if fs != FS:
        from math import gcd
        g = gcd(int(fs), FS); x = resample_poly(x, FS // g, int(fs) // g)
    return x


def env(x, lo, hi, hop=0.005, win=0.02):
    sos = butter(4, [lo, min(hi, FS / 2 - 100)], 'bandpass', fs=FS, output='sos')
    y = sosfilt(sos, x) ** 2
    n, h = int(win * FS), int(hop * FS)
    c = np.convolve(y, np.hanning(n) / np.hanning(n).sum(), 'same')
    return 10 * np.log10(c[::h] + 1e-12), hop


def measure(d):
    import parselmouth
    out = []
    fmax = float(os.environ.get('FMAX', 5000))
    for r in json.load(open(os.path.join(d, 'ann.json'))):
        ph = r['phones']
        idx = [i for i, p in enumerate(ph) if p['p'] in ('W', 'L') and i + 1 < len(ph) and ph[i + 1]['p'] in VOW]
        if not idx: continue
        x = load(os.path.join(d, r['wav']))
        snd = parselmouth.Sound(x, FS)
        fm = snd.to_formant_burg(0.005, 5, fmax, 0.025, 50)
        full, hop = env(x, 60, 7000)
        bands = [env(x, a, b)[0] for a, b in BANDS]
        for i in idx:
            g, v = ph[i], ph[i + 1]
            tg, tv = (g['t0'] + g['t1']) / 2, v['t0'] + 0.5 * (v['t1'] - v['t0'])
            if tv - tg < 0.03: continue
            ts = tg + U * (tv - tg)
            vm0, vm1 = v['t0'] + 0.3 * (v['t1'] - v['t0']), v['t0'] + 0.7 * (v['t1'] - v['t0'])
            sl = slice(int(vm0 / hop), max(int(vm0 / hop) + 1, int(vm1 / hop)))
            ref = np.median(full[sl])
            fi = lambda e, t: float(np.interp(t / hop, np.arange(len(e)), e))
            lev = [fi(full, t) - ref for t in ts]
            bl = [[fi(e, t) - np.median(e[sl]) for t in ts] for e in bands]
            F = np.array([[fm.get_value_at_time(j, t) for j in (1, 2, 3)] for t in ts], float)
            # steepest rise of the full-band level between the glide middle and the vowel middle
            k0, k1 = int(tg / hop), int(tv / hop)
            seg = full[k0:k1 + 1]
            if len(seg) > 3:
                dl = seg[2:] - seg[:-2]  # dB per 10 ms
                k = int(np.argmax(dl)); rise_t = (k0 + k + 1) * hop - g['t1']; rise = float(dl[k])
            else: rise_t, rise = np.nan, np.nan
            f2 = F[:, 1]
            f2h = np.nan
            if np.all(np.isfinite(f2[[0, -1]])):
                half = (f2[0] + f2[-1]) / 2; s = np.sign(f2[-1] - f2[0])
                for j in range(1, len(U)):
                    if np.isfinite(f2[j]) and s * (f2[j] - half) >= 0: f2h = float(U[j]); break
            prev = ph[i - 1]['p'] if i > 0 else None
            out.append({'id': r['id'], 'p': g['p'], 'next': v['p'], 'prev': prev, 'stress': v.get('stress'), 'word': g.get('word'),
                        'span': round(tv - tg, 4), 'dur': round(g['t1'] - g['t0'], 4), 'lev': np.round(lev, 2).tolist(),
                        'bands': np.round(bl, 2).tolist(), 'F': np.round(np.nan_to_num(F, nan=0), 0).tolist(),
                        'rise_t': round(rise_t * 1000, 1), 'rise': round(rise, 2), 'f2half': f2h})
    json.dump(out, open(os.path.join(d, 'wl.json'), 'w'))
    print(len(out), 'tokens', d)


def keyed(d):
    c = collections.Counter(); out = {}
    for r in json.load(open(os.path.join(d, 'wl.json'))):
        k = (r['id'], r['p'], c[(r['id'], r['p'])]); c[(r['id'], r['p'])] += 1; out[k] = r
    return out


def ctx(r):
    pos = 'V_V' if r['prev'] in VOW else 'C_V' if r['prev'] else '#_V'
    if os.environ.get('BY') == 'vowel': return pos + (' front' if r['next'] in FRONT else ' back')
    return pos


def compare(dirs):
    K = [keyed(d) for d in dirs]
    common = set(K[0]).intersection(*[set(k) for k in K[1:]])
    pts = [0, 2, 4, 6, 8, 10]
    for ph in ('W', 'L'):
        groups = collections.defaultdict(list)
        for k in common:
            if k[1] == ph: groups[ctx(K[0][k])].append(k)
        for g, ks in sorted(groups.items()):
            if len(ks) < 5: continue
            print(f'{ph} {g}  n={len(ks)}   (u = 0 glide middle .. 1 vowel middle; columns u = ' + ' '.join(f'{U[p]:.1f}' for p in pts) + ')')
            for d, Kd in zip(dirs, K):
                rs = [Kd[k] for k in ks]
                lev = np.median([r['lev'] for r in rs], 0)
                B = np.median([r['bands'] for r in rs], 0)
                F = np.array([r['F'] for r in rs], float); F[F == 0] = np.nan; F = np.nanmedian(F, 0)
                nm = os.path.basename(d.rstrip('/'))[:10]
                print(f'  {nm:10s} span {np.median([r["span"] for r in rs])*1000:4.0f} ms  glide {np.median([r["dur"] for r in rs])*1000:3.0f} ms  '
                      f'rise {np.nanmedian([r["rise"] for r in rs]):4.1f} dB/10ms at {np.nanmedian([r["rise_t"] for r in rs]):+4.0f} ms  '
                      f'F2 half at u={np.nanmedian([r["f2half"] for r in rs]):.2f}')
                print(f'  {"":10s} lev  ' + ' '.join(f'{lev[p]:6.1f}' for p in pts))
                for bi, (a, b) in enumerate(BANDS):
                    print(f'  {"":10s} {a/1000:.0f}-{b/1000:.0f}k ' + ' '.join(f'{B[bi][p]:6.1f}' for p in pts))
                for j in range(3):
                    print(f'  {"":10s} F{j+1}   ' + ' '.join(f'{F[p][j]:6.0f}' for p in pts))
            print()


if __name__ == '__main__':
    mode, args = sys.argv[1], sys.argv[2:]
    if mode == 'measure': [measure(d) for d in args]
    else: compare(args)
