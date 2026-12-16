# Word-final stops (/p t k b d g/ at the end of a word): release level, burst spectrum, release-noise duration,
# closure, voicing, unreleased share, measured the same way on recordings (tools/ceiling-ref.py dirs, PocketSphinx
# times) and renders (tools/obstruents.mjs dirs, planner times).
#   python3 -I coda.py measure <dir> [<dir>...]      # -> <dir>/coda.json
#   python3 -I coda.py compare <dir> [<dir>...]      # medians per stop x context (next = pause, vowel, consonant)
#   python3 -I coda.py words <dir> word[,word]       # per-token rows for some words
# Per token: the reference is the PRECEDING vowel (middle 60%). Release = the largest rise of the 1-8 kHz level
# (2 ms frames, rise over the preceding 10 ms) in [segment start + 30% .. segment end + 60 ms] (+150 ms before a
# pause); released if that rise is 10 dB or more. Burst = 10 ms after the release: level re vowel, bands re the
# vowel's same bands. Noise = time after the release until the 1-8 kHz level is 15 dB under its post-release
# maximum (capped by the next vowel's voicing). Energy = 1-8 kHz energy release..+noise, dB re 10 ms of the vowel's.
# Method and numbers: docs/geckopeach-errors-20261215.md, "Word-final stops".
import sys, os, json, collections
import numpy as np
from scipy.signal import butter, sosfilt
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../tools'))
import obstruents as O  # noqa: E402

FS = 16000
STOPS = ['P', 'T', 'K', 'B', 'D', 'G']
VOW = O.VOWELS
BANDS = [(60, 1000), (1000, 2000), (2000, 4000), (4000, 7800)]
HP = butter(4, 1000, 'highpass', fs=FS, output='sos')
BP = [butter(4, [a, b], 'bandpass', fs=FS, output='sos') for a, b in BANDS]


def env(y, a, b, w=0.002):
    t = np.arange(max(0, a), b, 0.001)
    n = int(w * FS)
    return t, np.array([10 * np.log10(np.mean(y[int(u * FS):int(u * FS) + n] ** 2) + 1e-14) for u in t])


def pw(y, a, b):
    s = y[max(0, int(a * FS)):int(b * FS)]
    return float(np.mean(s ** 2)) + 1e-14 if len(s) else 1e-14


def measure(d):
    out = []
    for r in json.load(open(os.path.join(d, 'ref.json'))):
        ph = r['phones']
        x = O.load(os.path.join(d, r['wav']))
        xh = sosfilt(HP, x)
        xb = [sosfilt(s, x) for s in BP]
        for i, p in enumerate(ph):
            if p['p'] not in STOPS:
                continue
            nxt = ph[i + 1] if i + 1 < len(ph) else None
            if nxt is not None and nxt.get('word') == p.get('word'):
                continue  # not word-final
            v = next((ph[j] for j in (i - 1, i - 2, i - 3) if j >= 0 and ph[j]['p'] in VOW and ph[j].get('word') == p.get('word')), None)
            if v is None:
                continue
            gap = (nxt['t0'] - p['t1']) if nxt else 1.0
            ctx = 'pause' if nxt is None or gap >= 0.05 else 'V' if nxt['p'] in VOW else 'C'
            vd = v['t1'] - v['t0']
            a0, a1 = v['t0'] + 0.2 * vd, v['t1'] - 0.2 * vd
            vdb = 10 * np.log10(pw(x, a0, a1))
            vh = pw(xh, a0, a1)
            vbands = [pw(y, a0, a1) for y in xb]
            dur = p['t1'] - p['t0']
            lim = (p['t1'] + 0.15) if ctx == 'pause' else p['t1'] + 0.06
            if nxt is not None:
                lim = min(lim, nxt['t1'] if ctx != 'pause' else nxt['t0'] + 0.02)
            t, e = env(xh, p['t0'] + 0.3 * dur - 0.01, lim)
            if len(e) < 12:
                continue
            rise = np.array([e[q] - e[q - 10:q].min() for q in range(10, len(e))])
            q = int(np.argmax(rise))
            rel, rr = float(t[10 + q]), float(rise[q])
            released = rr >= 10 and 10 * np.log10(pw(x, rel, rel + 0.01)) > vdb - 50
            row = dict(id=r['id'], word=p.get('word'), p=p['p'], ctx=ctx, nxt=nxt['p'] if nxt else None, dur=dur * 1000,
                       rise=rr, released=bool(released))
            # closure: from the preceding vowel's end to the release (or the segment end)
            c1 = rel if released else p['t1']
            row['clos'] = (c1 - v['t1']) * 1000 if v is ph[i - 1] else (c1 - p['t0']) * 1000
            _, ec = O.env_1ms(x, p['t0'], max(p['t0'] + 0.005, c1))
            row['silent'] = float(np.sum(ec < vdb - 25))
            if released:
                row['blev'] = float(10 * np.log10(pw(x, rel, rel + 0.01)) - vdb)
                row['bands'] = [float(10 * np.log10(pw(y, rel, rel + 0.01) / vb)) for y, vb in zip(xb, vbands)]
                f, P = O.spec(x, rel, rel + 0.01)
                fe = O.features(f, P, 1)
                row['cog'] = fe['cog']
                # release noise: 1-8 kHz, 5 ms frames, until 15 dB under its maximum after the release
                stop_t = (nxt['t0'] + 0.3 * (nxt['t1'] - nxt['t0'])) if (nxt is not None and ctx == 'V') else rel + 0.2
                tn, en = env(xh, rel, max(rel + 0.006, stop_t), 0.005)
                mx = en[:15].max()
                k = next((j for j in range(len(en)) if j > 2 and en[j] < mx - 15), len(en))
                row['noise'] = float(tn[min(k, len(tn) - 1)] - rel) * 1000
                row['energy'] = float(10 * np.log10(pw(xh, rel, rel + row['noise'] / 1000 + 1e-3) * (row['noise'] / 1000 + 1e-3) / (vh * 0.01)))
                # level of the release noise 20-40 ms after the release (aspiration), re vowel 1-8 kHz
                row['asp'] = float(10 * np.log10(pw(xh, rel + 0.02, rel + 0.04) / vh))
            out.append(row)
    json.dump(out, open(os.path.join(d, 'coda.json'), 'w'))
    print(len(out), 'tokens', d)


KEYS = ['dur', 'clos', 'silent', 'rel%', 'rise', 'blev', 'b0', 'b1', 'b2', 'b4', 'cog', 'noise', 'energy', 'asp']


def stats(T):
    s = {'n': len(T), 'rel%': 100 * np.mean([t['released'] for t in T])}
    for k in KEYS:
        if k in ('rel%',):
            continue
        if k in ('b0', 'b1', 'b2', 'b4'):
            j = ['b0', 'b1', 'b2', 'b4'].index(k)
            v = [t['bands'][j] for t in T if 'bands' in t]
        else:
            v = [t[k] for t in T if k in t and t[k] == t[k]]
        s[k] = float(np.median(v)) if v else float('nan')
    return s


def compare(dirs):
    R = [json.load(open(os.path.join(d, 'coda.json'))) for d in dirs]
    print('stop ctx   dir            ' + ''.join(f'{k:>7}' for k in ['n'] + KEYS))
    print('  (b0 b1 b2 b4: burst band 0-1, 1-2, 2-4, 4-8 kHz re the same band of the vowel; blev, energy re vowel)')
    allrows = {}
    for p in STOPS:
        for ctx in ['pause', 'V', 'C', 'all']:
            for d, T0 in zip(dirs, R):
                T = [t for t in T0 if t['p'] == p and (ctx == 'all' or t['ctx'] == ctx)]
                if len(T) < 3:
                    continue
                s = stats(T)
                allrows[f'{p}|{ctx}|{os.path.basename(d.rstrip("/"))}'] = s
                print(f'{p}    {ctx:5}  {os.path.basename(d.rstrip("/"))[:13]:13}' + ''.join(f'{s[k]:7.0f}' if k in ('n', 'dur', 'clos', 'silent', 'cog', 'rel%', 'noise') else f'{s[k]:7.1f}' for k in ['n'] + KEYS))
        print()
    if os.environ.get('JSON'):
        json.dump(allrows, open(os.environ['JSON'], 'w'), indent=0)


def words(d, ws):
    ws = set(w.lower() for w in ws.split(','))
    for t in json.load(open(os.path.join(d, 'coda.json'))):
        if (t['word'] or '').lower().strip('.,') in ws:
            print(t['id'], t['word'], t['p'], t['ctx'], t['nxt'], ' '.join(f'{k}={t[k]:.1f}' for k in ['dur', 'clos', 'silent', 'rise', 'blev', 'noise', 'energy', 'asp'] if k in t),
                  'bands', [round(b, 1) for b in t.get('bands', [])])


if __name__ == '__main__':
    m, a = sys.argv[1], sys.argv[2:]
    if m == 'measure':
        [measure(d) for d in a]
    elif m == 'words':
        words(a[0], a[1])
    else:
        compare(a)
