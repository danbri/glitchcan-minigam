"""Own measure of single sounds, from one spectrum each 2 ms (window 10 ms), not from band filters. Against the same sound of the teacher in the same text.
  python3 sounds.py <out.json> <folder of the teacher> <folders of our forms ...>
levels: mean power of a sound at 3-7, 7.5-9.5, 9.5-11, 12-20 kHz, and with the K curve 0.6-11 kHz, against the vowels of all texts; middle value, and the 95 % value of (ours less teacher)
start, end: ms from the half (in dB, between least and most) of the low part (3-7 kHz) to that of the high part (7.5-11 kHz)
swell: correlation of the two parts inside S SH Z over 60 ms, without the slow line; peak: highest 200 Hz of a long S or Z at 4-11 kHz over the mean of 1.5 kHz round it, dB; hole: least 500 Hz at 6.5-9 kHz against the line between 5.5-6.5 and 9-10 kHz
sharp: loudest 10 ms of S Z at 5-11 kHz against the loudest vowel of the text"""
import difflib, glob, json, os, sys, numpy as np, soundfile as sf
V = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()); OPEN = V | set('L R W Y'.split()); FS = 48000; N = 480; HOP = 96; F = np.fft.rfftfreq(N, 1 / FS)
s2 = 1j * F; w1 = 1681.97; K = 10 ** (4 / 10 * 1 / (1 + (1500 / np.maximum(F, 1)) ** 4)) # high shelf of the K curve, +4 dB over 1.5 kHz
B = dict(low=(F >= 3000) & (F < 7000), b7=(F >= 7500) & (F < 9500), b9=(F >= 9500) & (F < 11000), top=(F >= 12000) & (F < 20000)); HI = (F >= 7500) & (F < 11000); W = (F >= 50) & (F < 11000); L = (F >= 600) & (F < 11000); SIB = (F >= 5000) & (F < 11000)
db = lambda v: 10 * np.log10(v + 1e-14)
def spec(x):
    x = np.r_[np.zeros(N // 2), x, np.zeros(N)]; n = (len(x) - N) // HOP; w = np.hanning(N + 1)[:-1]; i = np.arange(n)[:, None] * HOP + np.arange(N); return np.abs(np.fft.rfft(x[i] * w, axis=1)) ** 2 / (w ** 2).sum() / N * 2
def load(d, late):
    O = {}
    for f in sorted(glob.glob(d + '/*.wav')):
        if f.endswith('-pitch.wav'): continue
        x, fs = sf.read(f); assert fs == FS; P = json.load(open(f[:-3] + 'json')); S = spec(x); O[os.path.basename(f)[:-4]] = dict(x=x, S=S, P=[dict(q, t0=q['t0'] + late, t1=q['t1'] + late) for q in P])
    ref = np.concatenate([o['S'][int(q['t0'] * 500):int(q['t1'] * 500)] for o in O.values() for q in o['P'] if q['p'] in V]).mean(0); r = db(ref[W].sum()); rk = db((ref * K)[L].sum())
    for o in O.values(): o['r'], o['rk'] = r, rk; o['loudest'] = max(db(o['S'][int(q['t0'] * 500):int(q['t1'] * 500), :][:, W].sum(1)).max() for q in o['P'] if q['p'] in V)
    return O
def half(e, up):
    e = np.convolve(np.r_[[e[0]] * 2, e, [e[-1]] * 2], np.ones(5) / 5, 'valid'); m = int(np.argmax(e)); a = e[:m + 1] if up else e[m:][::-1]; h = (a.min() + a.max()) / 2; i = np.flatnonzero(a < h)
    if not len(i) or i[-1] + 1 >= len(a) or a.max() - a.min() < 8: return np.nan
    i = i[-1]; t = i + (h - a[i]) / (a[i + 1] - a[i]); return t if up else len(e) - 1 - t
def sound(o, n):
    P = o['P']; q = P[n]; a, b = int(q['t0'] * 500), int(q['t1'] * 500) + (5 if q['p'] in 'PTKBDG' else 0); s = o['S'][a:b]
    if len(s) < 3: return None
    m = s.mean(0); r = dict(low=db(m[B['low']].sum()) - o['r'], b7=db(m[B['b7']].sum()) - o['r'], b9=db(m[B['b9']].sum()) - o['r'], top=db(m[B['top']].sum()) - o['r'], loud=db((m * K)[L].sum()) - o['rk'])
    A, E = max(0, a - 20), min(len(o['S']), b + 20); z = o['S'][A:E]; lo, hi = db(z[:, B['low']].sum(1)), db(z[:, HI].sum(1))
    if q['p'] in ('S', 'Z', 'SH', 'ZH', 'CH', 'JH', 'F', 'TH', 'T', 'K'):
        r['start'] = 2 * (half(hi, True) - half(lo, True)); r['end'] = 2 * (half(hi, False) - half(lo, False))
    if q['p'] in ('S', 'Z', 'SH') and b - a >= 30:
        c = slice(8, len(s) - 8); t = np.arange(len(s))[c]; u = [v - np.polyval(np.polyfit(t, v, 2), t) for v in (db(s[c][:, B['low']].sum(1)), db(s[c][:, HI].sum(1)))]; r['swell'] = float(np.corrcoef(*u)[0, 1])
    if q['p'] in ('S', 'Z'):
        r['sharp'] = db(np.convolve(s[:, SIB].sum(1), np.ones(5) / 5, 'valid').max()) - o['loudest'] if len(s) > 5 else np.nan
        if b - a >= 36:
            x = o['x'][int((q['t0'] + .01) * FS):int((q['t1'] - .01) * FS)]; k = len(x) // 1200; p = np.mean([np.abs(np.fft.rfft(x[i * 1200:][:2400] * np.hanning(2400))) ** 2 for i in range(max(1, k - 1))], 0); h = np.arange(4000, 11000, 200); g = db(np.array([p[int(v / 20):int(v / 20) + 10].mean() for v in np.arange(3000, 12000, 200)]))
            r['peak'] = float(max(g[i] - np.r_[g[i - 4:i - 1], g[i + 2:i + 5]].mean() for i in range(5, 40))); f = lambda u, v: db(p[int(u / 20):int(v / 20)].mean()); l0, l1 = f(5500, 6500), f(9000, 10000); r['hole'] = float(min(f(u, u + 500) - (l0 + (l1 - l0) * (u + 250 - 6000) / 3500) for u in range(6500, 9000, 500))); r['middle'] = float((p * np.arange(len(p)))[50:550].sum() / p[50:550].sum() * 20)
    return r
def table(O):
    T = {}
    for i, o in O.items():
        for n in range(len(o['P'])): T[i, n] = sound(o, n)
    return T
def kinds(P, n):
    p = P[n]['p']; nx = P[n + 1]['p'] if n + 1 < len(P) and P[n + 1]['t0'] - P[n]['t1'] < .03 else '_'
    return ['V:'] if p in V else [p] + ([p + ('+' if nx in OPEN else '-')] if p in 'PTKBDG' else [])
SHOW = 'S Z SH ZH CH JH F V TH DH T T+ T- K+ K- P+ P- D+ D- B G HH V: L R M N W Y'.split()
if __name__ == '__main__':
    out, teach, *D = sys.argv[1:]; h = load(teach, 0.); ht = table(h); J = {}
    col = 'low b7 b9 top loud start end swell peak hole middle sharp'.split()
    G = {}
    for i, o in h.items():
        for n in range(len(o['P'])):
            for k in kinds(o['P'], n): ht[i, n] and G.setdefault(k, []).append(ht[i, n])
    med = lambda L, c: round(float(np.nanmedian(v)), 2) if len(v := [r[c] for r in L if c in r and np.isfinite(r[c])]) > 2 else None
    J['teacher'] = {k: dict(n=len(G[k]), **{c: med(G[k], c) for c in col}) for k in SHOW if k in G}
    f = lambda v: '%7s' % ('' if v is None else v if isinstance(v, str) else '%.1f' % v if abs(v) < 1000 else '%.0f' % v)
    print('teacher own values\n      n' + ''.join(map(f, col))); [print('%-3s %4d' % (k, r['n']) + ''.join(f(r[c]) for c in col)) for k, r in J['teacher'].items()]
    for d in D:
        a = load(d, .011); at = table(a); G = {}; own = {}
        for i in a:
            for b in difflib.SequenceMatcher(None, [q['p'] for q in h[i]['P']], [q['p'] for q in a[i]['P']], autojunk=False).get_matching_blocks():
                for z in range(b.size):
                    x, y = at[i, b.b + z], ht[i, b.a + z]
                    if x and y:
                        for k in kinds(a[i]['P'], b.b + z): G.setdefault(k, []).append({c: x[c] - y[c] for c in x if c in y} | dict(where=(i, b.b + z))); own.setdefault(k, []).append(x)
        n = d.rstrip('/').split('/')[-1]; q95 = lambda L, c: round(float(np.quantile([r[c] for r in L], .95)), 1); J[n] = {k: dict(n=len(G[k]), **{c: med(G[k], c) for c in col}, **{c + '95': q95(G[k], c) for c in ('b7', 'b9', 'loud')}, own={c: med(own[k], c) for c in col}, start90=(lambda v: round(float(np.nanquantile(np.abs(v), .9)), 1) if len(v) > 4 else None)([r.get('start', np.nan) for r in own[k] if np.isfinite(r.get('start', np.nan))]), end90=(lambda v: round(float(np.nanquantile(np.abs(v), .9)), 1) if len(v) > 4 else None)([r.get('end', np.nan) for r in own[k] if np.isfinite(r.get('end', np.nan))]), worst=sorted([(round(r['loud'], 1), *r['where']) for r in G[k]])[-2:]) for k in SHOW if k in G}
        print('\n%s less the teacher; 95 %% of b7 b9 loud; own start end, 90 %% of their size; own swell peak hole sharp\n      n' % n + ''.join(map(f, col[:5] + ['b7_95', 'b9_95', 'ld_95', 'start', 'end', 'st90', 'end90', 'swell', 'peak', 'hole', 'middle', 'sharp'])))
        for k, r in J[n].items(): o = r['own']; print('%-3s %4d' % (k, r['n']) + ''.join(map(f, [r[c] for c in col[:5]] + [r['b795'], r['b995'], r['loud95'], o['start'], o['end'], r['start90'], r['end90'], o['swell'], o['peak'], o['hole'], o['middle'], r['sharp']])), r['worst'][-1] if k not in ('V:',) else '')
    json.dump(J, open(out, 'w'))
