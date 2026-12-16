# Stop releases /p t k b d g/ by context, the same code on CMU ARCTIC (cref.py dirs) and engine renders (arc.sh dirs,
# planner phone times). Record: docs/geckopeach-release-20261216.md; lesson: the geckopeach skill, "Stop releases".
#   python3 -I rel.py table <dir>...          # median per stop x context: rise, burst level and bands re the vowel, decay, VOT, opening time
#   python3 -I rel.py json <dir> <out.json>   # all tokens
# Contexts: ini = word-initial before a vowel (not after a nasal or /s/); sC = after /s/; CR = before /r l w/;
# med = word-medial before a vowel; nas = after a nasal; cod = word-final, next word starts with a consonant;
# end = before a pause (phrase end or last phone).
# Measures (16 kHz; filters causal so a burst is not spread back into the closure):
#   rise  - largest 10 ms rise of the 1-8 kHz level (dB) in the second half of the closure .. +40 ms (the release)
#   blev  - level 0-8 kHz in the 10 ms after the release, re the middle of the next (else previous) vowel (dB)
#   b1, b2, b4 - burst band level (1-2, 2-4, 4-8 kHz) re the SAME band in the vowel (dB): the vowel colours both
#   dec   - ms from the release until the 1-8 kHz level is 10 dB under its peak in the first 15 ms (burst length)
#   vot   - ms from the release to voicing (3 voiced 2.5-ms frames) before a sonorant
#   t6    - ms from the release until 0.3-3 kHz is within 6 dB of the next vowel (opening speed), before a vowel / r l w
import sys, os, json
import numpy as np
from scipy.signal import butter, sosfilt
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../tools'))
import obstruents as O  # noqa: E402
FS = 16000
STOPS = ('P', 'T', 'K', 'B', 'D', 'G')
VOW = O.VOWELS
NAS = {'M', 'N', 'NG'}
LIQ = {'R', 'L', 'W'}
HP = butter(4, 1000, 'highpass', fs=FS, output='sos')
SON = butter(4, [300, 3000], 'bandpass', fs=FS, output='sos')
BANDS = {'b1': butter(4, [1000, 2000], 'bandpass', fs=FS, output='sos'),
         'b2': butter(4, [2000, 4000], 'bandpass', fs=FS, output='sos'),
         'b4': butter(4, [4000, 7800], 'bandpass', fs=FS, output='sos')}


def pw(y, a, b):
    s = y[max(0, int(a * FS)):int(b * FS)]
    return float(np.mean(s ** 2)) + 1e-14 if len(s) else 1e-14


def db(v):
    return 10 * np.log10(v)


def env(y, a, b, w=0.002):
    t = np.arange(max(0, a), b, 0.001)
    n = int(w * FS)
    return t, np.array([db(np.mean(y[int(u * FS):int(u * FS) + n] ** 2) + 1e-14) for u in t])


def context(ph, i):
    p = ph[i]
    prev = ph[i - 1] if i > 0 else None
    nxt = ph[i + 1] if i + 1 < len(ph) else None
    wi = prev is None or prev.get('word') != p.get('word')
    wf = nxt is None or nxt.get('word') != p.get('word')
    pause = nxt is None or (nxt['t0'] - p['t1'] > 0.08)
    if prev is not None and prev['p'] in NAS and prev.get('word') == p.get('word') or (prev is not None and prev['p'] in NAS and p['p'] in 'BDG'):
        return 'nas'
    if prev is not None and prev['p'] == 'S' and prev.get('word') == p.get('word'):
        return 'sC'
    if nxt is not None and nxt['p'] in LIQ and nxt.get('word') == p.get('word'):
        return 'CR'
    if nxt is not None and nxt['p'] in VOW and nxt.get('word') == p.get('word'):
        return 'ini' if wi else 'med'
    if wf:
        return 'end' if pause else 'cod'
    return None


def measure(d):
    rows = []
    for r in json.load(open(os.path.join(d, 'ref.json'))):
        ph = r['phones']
        x = O.load(os.path.join(d, r['wav']))
        xh, so = sosfilt(HP, x), sosfilt(SON, x)
        bands = {k: sosfilt(s, x) for k, s in BANDS.items()}
        for i, p in enumerate(ph):
            if p['p'] not in STOPS:
                continue
            ctx = context(ph, i)
            if ctx is None:
                continue
            v = O.neighbour_vowel(ph, i)
            if v is None:
                continue
            nv = next((ph[j] for j in range(i + 1, min(i + 3, len(ph))) if ph[j]['p'] in VOW), None)
            vd = v['t1'] - v['t0']
            va, vb = v['t0'] + 0.3 * vd, v['t1'] - 0.3 * vd
            sd = p['t1'] - p['t0']
            t, e = env(xh, p['t0'] + 0.3 * sd - 0.01, p['t1'] + 0.04)
            if len(e) < 12:
                continue
            rr = e[10:] - e[:-10]
            k = int(np.argmax(rr))
            rel, rise = float(t[k + 10]), float(rr[k])
            row = {'p': p['p'], 'ctx': ctx, 'word': p.get('word'), 'id': r['id'], 't': rel, 'rise': rise, 'released': rise >= 10}
            if rise >= 10:
                row['blev'] = db(pw(x, rel, rel + 0.01)) - db(pw(x, va, vb))
                for bk, y in bands.items():
                    row[bk] = db(pw(y, rel, rel + 0.01)) - db(pw(y, va, vb))
                t2, e2 = env(xh, rel - 0.002, rel + 0.06, 0.003)
                pk = int(np.argmax(e2[:17]))
                below = np.nonzero(e2[pk:] < e2[pk] - 10)[0]
                row['dec'] = float(t2[pk + below[0]] - rel) * 1000 if len(below) else 60.0
                nxt = ph[i + 1] if i + 1 < len(ph) else None
                if nxt is not None and nxt['p'] in O.SONOR and nxt['t0'] - p['t1'] < 0.05:
                    vdb = db(pw(x, va, vb))
                    vf = O.voiced_frames(x, rel, rel + 0.15, vdb)
                    for j in range(len(vf) - 2):
                        if vf[j][1] and vf[j + 1][1] and vf[j + 2][1]:
                            row['vot'] = (vf[j][0] + 0.01 - rel) * 1000
                            break
                if nv is not None and ctx in ('ini', 'med', 'CR', 'sC', 'nas') and nv['t0'] - p['t1'] < 0.12:
                    nd_ = nv['t1'] - nv['t0']
                    vl = db(pw(so, nv['t0'] + 0.3 * nd_, nv['t1'] - 0.3 * nd_))
                    t3, e3 = env(so, rel, nv['t1'], 0.005)
                    kk = np.nonzero(e3 - vl >= -6)[0]
                    row['t6'] = float(t3[kk[0]] - rel) * 1000 if len(kk) else float('nan')
            rows.append(row)
    return rows


KEYS = ['rise', 'blev', 'b1', 'b2', 'b4', 'dec', 'vot', 't6']


def med(a):
    a = [v for v in a if v is not None and v == v]
    return float(np.median(a)) if a else float('nan')


def cached(d):
    c = os.path.join(d, 'relmeas.json')
    if os.path.exists(c) and os.path.getmtime(c) > os.path.getmtime(os.path.join(d, 'ref.json')):
        return json.load(open(c))
    R = measure(d)
    json.dump(R, open(c, 'w'))
    return R


if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'json':
        json.dump(measure(sys.argv[2]), open(sys.argv[3], 'w'))
    if cmd == 'env':
        # median 1-8 kHz level (dB re the vowel's 1-8 kHz level, 3 ms windows) from -6 to +40 ms around the release
        st, ctx, dirs = sys.argv[2], sys.argv[3], sys.argv[4:]
        T = np.arange(-0.006, 0.0405, 0.003)
        print(f'{st} {ctx} ms: ' + ' '.join(f'{1000 * u:5.0f}' for u in T))
        for d in dirs:
            R = [r for r in cached(d) if r['p'] == st and r['ctx'] == ctx and r['released']]
            refs = {r['id']: r for r in json.load(open(os.path.join(d, 'ref.json')))}
            E = []
            for r in R:
                ref = refs[r['id']]
                x = O.load(os.path.join(d, ref['wav']))
                xh = sosfilt(HP, x)
                ph = ref['phones']
                i = next(k for k, p in enumerate(ph) if p['p'] == st and p['t0'] - 0.001 <= r['t'] <= p['t1'] + 0.041)
                v = O.neighbour_vowel(ph, i)
                vd = v['t1'] - v['t0']
                vl = db(pw(xh, v['t0'] + 0.3 * vd, v['t1'] - 0.3 * vd))
                E.append([db(pw(xh, r['t'] + u, r['t'] + u + 0.003)) - vl for u in T])
            print(f'{os.path.basename(d.rstrip("/"))[:12]:12s} n={len(E):3d} ' + ' '.join(f'{v:5.0f}' for v in np.median(E, axis=0)))
    if cmd == 'table':
        dirs = sys.argv[2:]
        R = {d: cached(d) for d in dirs}
        print('stop ctx | dir          |   n  rel% |' + ''.join(f'{k:>6}' for k in KEYS))
        for st in STOPS:
            for ctx in ('ini', 'med', 'sC', 'CR', 'nas', 'cod', 'end'):
                for d in dirs:
                    s = [r for r in R[d] if r['p'] == st and r['ctx'] == ctx]
                    if len(s) < 3:
                        continue
                    rl = [r for r in s if r['released']]
                    cells = ''.join(f'{med([r.get(k) for r in (s if k == "rise" else rl)]):6.1f}' for k in KEYS)
                    print(f'{st} {ctx:3s}  | {os.path.basename(d.rstrip("/"))[:12]:12s} | {len(s):3d} {100 * len(rl) / len(s):5.0f} |' + cells)
            print()
