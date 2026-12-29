"""How much does each pulse differ from the one before, and how does the pulse follow pitch and loudness? Recordings of bdl (8 sentences), man 3 and the fitted engine at the same times, man 3 trained on GitHub, man 3 from text.
  python3 measure.py <out.json> [name=folder of dump.mjs in W[:lag samples]] ...      default: man3rec fit newrec; `rec` always; `text` = from text (ids of texts)"""
import sys, glob
from src import *
LAG = 94  # samples at 16 kHz from the pulse of the engine to its sound (equaliser 5.33 ms + tube), measured by correlation
BA = [(70, 350), (350, 1000), (1000, 2500), (2500, 4500), (4500, 7500)]
SOS = [butter(3, b, 'band', fs=FS, output='sos') for b in BA]
def feats(q):
    """one period of the derivative of the flow, closure at 35 % of the array: NAQ, H1-H2 dB, tilt (harmonics 1-4 against 9-20) dB, place of the largest negative peak"""
    n = len(q); fl = np.cumsum(q - q.mean()) / n; ee = -q.min(); naq = (fl.max() - fl.min()) / ee; H = np.abs(np.fft.rfft(q)) ** 2 + 1e-12; return naq, 10 * np.log10(H[1] / H[2]), 10 * np.log10(H[1:5].sum() / H[9:21].sum())
def one(x, g, P, lag, u=None):
    """per period k of P: features, and differences to the period before"""
    g = g + lag / FS; u = qcp(x, g[g > .001]) if u is None else u; B = [sosfiltfilt(s, x) for s in SOS]; rows = {}; sh = .35
    for k, p, j, a, b in P:
        if k + 1 >= len(g) or g[k + 1] * FS + 40 > len(x): continue
        T = g[k + 1] - g[k]; s = g[k] - sh * T; y = period(u, s, s + T); r = dict(k=k, p=p, T=T, y=y, lev=10 * np.log10(np.mean(period(x, s, s + T) ** 2) + 1e-12), f=feats(y), b=[period(z, s, s + T) for z in B]); rows[k] = r
    return rows
def shape(a, b):
    """how much of b is not a with another size, dB (0 = nothing in common)"""
    r = np.dot(a, b) / np.sqrt(np.dot(a, a) * np.dot(b, b) + 1e-20); return 10 * np.log10(max(1 - max(r, 0) ** 2, 1e-6))
def table(R):
    """R: list of (rows, d) -> numbers"""
    o = {}; add = lambda k, v: o.setdefault(k, []).append(v); al = []
    for rows in R:
        ks = sorted(rows); runs = []; [runs[-1].append(k) if runs and k == runs[-1][-1] + 1 else runs.append([k]) for k in ks]
        lm = np.median([rows[k]['lev'] for k in ks]); fm = np.median([1 / rows[k]['T'] for k in ks])
        for run in runs:
            for n, k in enumerate(run):
                r = rows[k]; al.append([r['lev'] - lm, 12 * np.log2(1 / r['T'] / fm), *r['f'], r['p'] in VOWEL, n, len(run) - 1 - n])
                if n == 0: continue
                q = rows[k - 1]; w = 'start' if n < 4 else 'end' if len(run) - 1 - n < 4 else 'middle'
                add('dT_' + w, 100 * abs(np.log(r['T'] / q['T']))); add('dL_' + w, abs(r['lev'] - q['lev'])); add('shape_' + w, shape(q['y'], r['y'])); add('dH_' + w, abs(r['f'][1] - q['f'][1])); add('dNAQ_' + w, 100 * abs(np.log(r['f'][0] / q['f'][0])))
                if w == 'middle':
                    for i, (lo, hi) in enumerate(BA): add(f'shape sound {lo}-{hi}', shape(q['b'][i], r['b'][i]))
                    # wander: second difference takes smooth glides away
                    if n >= 2: z = rows[k - 2]; add('ddL_middle', abs(r['lev'] - 2 * q['lev'] + z['lev']) / 6 ** .5); add('ddT_middle', 100 * abs(np.log(r['T'] * z['T'] / q['T'] ** 2)) / 6 ** .5)
    t = {k: round(float(np.median(v)), 3) for k, v in sorted(o.items())}; t['pairs'] = {w: len(o.get('dT_' + w, [])) for w in ('start', 'middle', 'end')}
    A = np.array([a for a in al if a[5]], float); s = {}
    for n, c in (('NAQ', 2), ('H1-H2', 3), ('tilt', 4)):
        v = np.log(A[:, c]) * 100 if n == 'NAQ' else A[:, c]; X = np.c_[np.ones(len(A)), A[:, 0] / 10, A[:, 1] / 10]; be, *_ = np.linalg.lstsq(X, v, rcond=None); s[n] = dict(median=round(float(np.median(A[:, c])), 3), SD=round(float(v.std()), 2), per_10_dB=round(float(be[1]), 2), per_10_semitones=round(float(be[2]), 2), explained=round(float(1 - (v - X @ be).var() / v.var()), 2),
              start=round(float(np.median(v[A[:, 6] < 4]) - np.median(v[(A[:, 6] >= 4) & (A[:, 7] >= 4)])), 2) if (A[:, 6] < 4).any() else None, end=round(float(np.median(v[A[:, 7] < 4]) - np.median(v[(A[:, 6] >= 4) & (A[:, 7] >= 4)])), 2) if (A[:, 7] < 4).any() else None)
    t['vowels'] = s; t['SD level vowels'] = round(float(A[:, 0].std()), 2); return t
def cells(x, g, P, lag):
    """energy of the regular and irregular part in 5 bands and 10 parts of the period, for each period (method: weighted differences of five neighbours)"""
    g = g + lag / FS; ok = {k for k, *_ in P}; o = []
    for k in ok:
        if not all(j in ok for j in range(k - 2, k + 3)) or k + 3 >= len(g): continue
        T = np.diff(g[k - 2:k + 4]); 
        if np.abs(np.diff(np.log(T))).max() > .06: continue
        e = np.zeros((2, 5, 10))
        for b, s in enumerate(SOS):
            Y = np.stack([period(cells.B[b], g[k + j] - .0 * T[j + 2], g[k + j + 1], 120) for j in range(-2, 3)]); reg = np.array([1, 4, 6, 4, 1]) @ Y / 16; irr = np.array([1, -4, 6, -4, 1]) @ Y / 70 ** .5; e[0, b] = (reg ** 2).reshape(10, 12).mean(1); e[1, b] = (irr ** 2).reshape(10, 12).mean(1)
        o.append(e)
    return np.array(o)
def celltab(C):
    """dB, each band relative to the regular energy of the band 350-1000 Hz over the whole period; mean over the periods after each was set to the same size"""
    C = np.concatenate(C); C = C / C[:, 0, 1].mean(1)[:, None, None, None]; m = 10 * np.log10(np.median(C, 0) + 1e-9); return np.round(m, 1)
if __name__ == '__main__':
    out, *names = sys.argv[1:]; names = names or ['man3rec', 'fit', 'newrec']; D = data(); O = {}
    for nm in ['rec'] + names:
        nm, _, lag = nm.partition(':'); lag = float(lag) if lag else LAG; R, C = [], []
        for i in IDS:
            d = D[i]; P = good(d); x = sosfiltfilt(HP, d['x'].astype(float)) if nm == 'rec' else wav(f'{W}{nm}/{i}.wav'); g = d['gci'].copy()
            if nm != 'rec': q = json.load(open(f'{W}{nm}/{i}.json')); g2 = np.array(q['gci']); g[len(g) - len(g2):] = g2
            L = 0 if nm == 'rec' else lag
            # the closure of the recording is a little before the marked instant: put the mean largest negative peak of the pulse at 0 for each sound
            r = one(x, g, P, L); m = np.mean([v['y'] / np.linalg.norm(v['y']) for v in r.values()], 0); T = np.median([v['T'] for v in r.values()]); L += (np.argmin(m) / 128 - .35) * T * FS; r = one(x, g, P, L); R.append(r); cells.B = [sosfiltfilt(s, x) for s in SOS]; c = cells(x, g, P, L); C.append(c) if len(c) else None
        O[nm] = table(R); O[nm]['cells regular dB'], O[nm]['cells irregular dB'] = celltab(C).tolist(); pickle.dump(R, open(f'{W}rows-{nm.replace("/", "_")}.pkl', 'wb'))
    json.dump(O, open(out, 'w'), indent=1)
    K = [k for k in O['rec'] if not isinstance(O['rec'][k], dict) and not k.startswith('cells')]; print('%-26s' % '' + ''.join('%10s' % n[:9] for n in O))
    for k in K: print('%-26s' % k + ''.join('%10.2f' % O[n].get(k, np.nan) for n in O))
    for n in O: print(n, O[n]['pairs'], json.dumps(O[n]['vowels']))
    for w in ('cells regular dB', 'cells irregular dB'):
        for b, (lo, hi) in enumerate(BA):
            print(w, lo, hi); [print('   %-9s' % n[:9], ' '.join('%6.1f' % v for v in O[n][w][b])) for n in O]
