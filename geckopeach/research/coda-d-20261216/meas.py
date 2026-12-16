# Coda /d/ after a nasal and /b/ onsets, measured the same way on CMU ARCTIC (cref.py dirs) and engine renders
# (arc.sh dirs, planner phone times). Record: docs/geckopeach-coda-d-20261216.md.
#   python3 -I meas.py nd <dir>...    # /b d g/ after a nasal: closure level re the nasal (0.06-2 kHz), low/high ratio, release
#   python3 -I meas.py bon <dir>...   # word-initial /b/: release, burst re vowel, rise time of 0.3-3 kHz to the vowel level
import sys, os, json
import numpy as np
from scipy.signal import butter, sosfilt
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../tools'))
import obstruents as O  # noqa: E402
FS = 16000
VOW = O.VOWELS
ROUND = {'UW', 'UH', 'OW', 'AO', 'OY'}
LOW = butter(4, [60, 2000], 'bandpass', fs=FS, output='sos')
LOW4 = butter(4, [60, 400], 'bandpass', fs=FS, output='sos')
MID = butter(4, [400, 2000], 'bandpass', fs=FS, output='sos')
HP = butter(4, 1000, 'highpass', fs=FS, output='sos')
SON = butter(4, [300, 3000], 'bandpass', fs=FS, output='sos')


def pw(y, a, b):
    s = y[max(0, int(a * FS)):int(b * FS)]
    return float(np.mean(s ** 2)) + 1e-14 if len(s) else 1e-14


def db(x):
    return 10 * np.log10(x)


def env(y, a, b, w=0.002):
    t = np.arange(max(0, a), b, 0.001)
    n = int(w * FS)
    return t, np.array([db(np.mean(y[int(u * FS):int(u * FS) + n] ** 2) + 1e-14) for u in t])


def release(xh, a, b):
    t, e = env(xh, a - 0.01, b)
    if len(e) < 12:
        return None, 0
    r = e[10:] - e[:-10]
    k = int(np.argmax(r))
    return float(t[k + 10]), float(r[k])


def nd(d):
    rows = []
    for r in json.load(open(os.path.join(d, 'ref.json'))):
        ph = r['phones']
        x = O.load(os.path.join(d, r['wav']))
        lo, l4, mi, xh = sosfilt(LOW, x), sosfilt(LOW4, x), sosfilt(MID, x), sosfilt(HP, x)
        for i, p in enumerate(ph):
            if p['p'] not in ('B', 'D', 'G') or i == 0:
                continue
            q = ph[i - 1]
            ctx = 'nas' if q['p'] in ('N', 'M', 'NG') else 'vow' if q['p'] in VOW else None
            if ctx is None or q['t1'] - q['t0'] < 0.03 or p['t1'] - p['t0'] < 0.03:
                continue
            fin = i + 1 >= len(ph) or ph[i + 1].get('word') != p.get('word')
            qd, sd = q['t1'] - q['t0'], p['t1'] - p['t0']
            qa, qb = q['t0'] + 0.2 * qd, q['t1'] - 0.2 * qd
            sa, sb = p['t0'] + 0.25 * sd, p['t1'] - 0.25 * sd
            cl = db(pw(lo, sa, sb)) - db(pw(lo, qa, qb))
            c4 = db(pw(l4, sa, sb)) - db(pw(l4, qa, qb))
            cm = db(pw(mi, sa, sb)) - db(pw(mi, qa, qb))
            rt, rise = release(xh, p['t0'] + 0.3 * sd, p['t1'] + 0.04)
            rows.append({'stop': p['p'], 'ctx': ctx, 'final': fin, 'word': p.get('word'), 'dur': sd, 'cl': cl, 'c4': c4, 'cm': cm, 'rise': rise})
    return rows


def bon(d):
    rows = []
    for r in json.load(open(os.path.join(d, 'ref.json'))):
        ph = r['phones']
        x = O.load(os.path.join(d, r['wav']))
        xh, so = sosfilt(HP, x), sosfilt(SON, x)
        for i, p in enumerate(ph):
            if p['p'] != 'B' or i + 1 >= len(ph):
                continue
            if i > 0 and ph[i - 1].get('word') == p.get('word'):
                continue  # word-initial only
            n = ph[i + 1]
            v = next((ph[j] for j in range(i + 1, min(i + 3, len(ph))) if ph[j]['p'] in VOW), None)
            if v is None:
                continue
            g = 'R' if n['p'] == 'R' else 'L' if n['p'] == 'L' else 'round' if n['p'] in ROUND else 'vowel' if n['p'] in VOW else None
            if g is None:
                continue
            sd = p['t1'] - p['t0']
            rt, rise = release(xh, p['t0'] + 0.3 * sd, p['t1'] + 0.03)
            if rt is None:
                continue
            vd = v['t1'] - v['t0']
            vl = db(pw(so, v['t0'] + 0.3 * vd, v['t1'] - 0.3 * vd))
            t, e = env(so, rt, v['t1'], 0.005)
            e = e - vl
            def first(th):
                k = np.nonzero(e >= th)[0]
                return float(t[k[0]] - rt) * 1000 if len(k) else np.nan
            b0 = db(pw(x, rt, rt + 0.01)) - db(pw(x, v['t0'] + 0.3 * vd, v['t1'] - 0.3 * vd))
            # level of 0.3-3 kHz at release + 5, 10, 20 ms re the vowel
            lv = [float(e[min(len(e) - 1, k)]) for k in (5, 10, 20)]
            rows.append({'g': g, 'word': p.get('word'), 'rise': rise, 'burst': b0, 't12': first(-12), 't6': first(-6), 't3': first(-3), 'l5': lv[0], 'l10': lv[1], 'l20': lv[2]})
    return rows


def med(a):
    a = [v for v in a if v is not None and not np.isnan(v)]
    return f'{np.median(a):6.1f}' if a else '   nan'


if __name__ == '__main__':
    cmd, dirs = sys.argv[1], sys.argv[2:]
    if cmd == 'nd':
        print('stop ctx final | dir | n | closure re prev 0.06-2k | 0.06-0.4k | 0.4-2k | rise(1-8k) | rel%')
        for d in dirs:
            R = nd(d)
            for st in ('B', 'D', 'G'):
                for ctx in ('nas', 'vow'):
                    for fin in (True, False):
                        s = [r for r in R if r['stop'] == st and r['ctx'] == ctx and r['final'] == fin]
                        if len(s) < 3:
                            continue
                        print(f"{st} {ctx} {'fin' if fin else 'mid'} | {os.path.basename(d):10s} | {len(s):3d} | {med([r['cl'] for r in s])} | {med([r['c4'] for r in s])} | {med([r['cm'] for r in s])} | {med([r['rise'] for r in s])} | {100*np.mean([r['rise']>=10 for r in s]):4.0f}")
    if cmd == 'bon':
        print('next | dir | n | rise(1-8k) | burst re V | ms to -12/-6/-3 dB of V (0.3-3k) | level at +5/+10/+20 ms')
        for d in dirs:
            R = bon(d)
            for g in ('R', 'L', 'round', 'vowel'):
                s = [r for r in R if r['g'] == g]
                if len(s) < 2:
                    continue
                print(f"{g:5s} | {os.path.basename(d):10s} | {len(s):3d} | {med([r['rise'] for r in s])} | {med([r['burst'] for r in s])} | {med([r['t12'] for r in s])} {med([r['t6'] for r in s])} {med([r['t3'] for r in s])} | {med([r['l5'] for r in s])} {med([r['l10'] for r in s])} {med([r['l20'] for r in s])}")
