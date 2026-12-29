"""Our voices against the middle and the range of the readers.
  python3 compare.py <folder of measure.py readers> <halves.json> <F or M> <A or B or AB> <name>=<our file> ... [out=<json>] [show=loud,3,8]
For each reader the middle value of a sound (3 examples or more); then the middle, 10 % and 90 % over the readers. Our voice: only the texts of these readers, each text as often as it was read.
Prints for each sound our middle less the middle reader (* = a fault: outside the range and 3 dB or more), and the list of faults, largest first: dB outside the range x part of the time x how well it is heard."""
import json, sys, numpy as np
from measure import EDGE, THIRD
SHOW = 'V: L R W Y M N NG V DH Z ZH JH B D+ D- G S SH CH F TH T+ T- K+ K- P+ P- HH'.split(); N = [f'{a/1000:g}' for a in EDGE[:-1]] + ['loud']
SHARE = {'V:': .38, 'L': .04, 'R': .04, 'W': .02, 'Y': .01, 'M': .03, 'N': .06, 'NG': .015, 'V': .02, 'DH': .02, 'Z': .035, 'S': .06, 'SH': .012, 'CH': .01, 'JH': .008, 'ZH': .002, 'F': .02, 'TH': .008, 'HH': .015}
def table(J, texts=None, count=3):
    G = {}
    for k, i, v, l in J['sounds']:
        if texts is None: G.setdefault(k, []).append(v + [l])
        elif i in texts: G.setdefault(k, []).extend([v + [l]] * 1)
    return {k: np.array(v) for k, v in G.items() if len(v) >= count}
def goal(d, halves, sex, half):
    R = {s: json.load(open(f'{d}/{s}.json')) for s, h in json.load(open(halves)).items() if h['sex'] == sex and h['half'] in half}; T = {s: table(r) for s, r in R.items()}; G = {}
    for k in SHOW:
        m = np.array([np.median(t[k], 0) for t in T.values() if k in t])
        if len(m) >= 4: G[k] = dict(middle=np.median(m, 0), low=np.quantile(m, .1, 0), high=np.quantile(m, .9, 0), n=len(m), top=float(np.quantile(np.concatenate([t[k][:, -1] for t in T.values() if k in t]), .95)))
    L = np.array([r['long'] for r in R.values()]); G['long'] = dict(middle=np.median(L, 0), low=np.quantile(L, .1, 0), high=np.quantile(L, .9, 0), n=len(L)); return G, {i for r in R.values() for i in r['texts']}, R
slope = lambda long: float(np.polyfit(np.log2(THIRD[7:20]), np.asarray(long)[7:20], 1)[0])
def faults(t, G):
    from sounds import db; f = np.sqrt(np.array(EDGE[:-1]) * np.array(EDGE[1:])); A = 20 * np.log10(12194 ** 2 * f ** 4 / ((f ** 2 + 20.6 ** 2) * np.sqrt((f ** 2 + 107.7 ** 2) * (f ** 2 + 737.9 ** 2)) * (f ** 2 + 12194 ** 2))) + 2; O = []
    for k, g in G.items():
        if k == 'long' or k not in t: continue
        m = np.median(t[k], 0); d = m - g['middle']; out = np.where(d > 0, m - g['high'], g['low'] - m)
        for j in range(len(m)):
            if out[j] > 0 and abs(d[j]) >= 3:
                hear = np.clip((max(m[j], g['middle'][j]) + (A[j] if j < 14 else 0) + 65) / 40, 0, 1); O.append((round(float(out[j] * SHARE.get(k, .012) * hear * 100), 1), k, N[j], round(float(d[j]), 1), round(float(out[j]), 1)))
    return sorted(O, reverse=True)
if __name__ == '__main__':
    d, h, sex, half, *more = sys.argv[1:]; o = dict(a.split('=') for a in more); out = o.pop('out', None); G, texts, R = goal(d, h, sex, half); J = {}
    print(f'{len(R)} readers, half {half}, {sex}; middle of the readers [10 %, 90 %]\n      n' + ''.join('%14s' % n for n in N))
    for k in SHOW:
        if k in G: g = G[k]; print('%-3s %3d ' % (k, g['n']) + ''.join('%14s' % ('%.0f [%.0f %.0f]' % (a, b, c)) for a, b, c in zip(g['middle'], g['low'], g['high'])))
    for name, f in o.items():
        q = json.load(open(f)); t = table(q, texts if any(i in texts for _, i, *_ in q['sounds']) else None); F = faults(t, G); bad = {(a[1], a[2]) for a in F}; J[name] = dict(faults=F, sounds={})
        print(f'\n{name}: ours less the middle reader\n      n' + ''.join('%7s' % n for n in N) + '   95 % loud')
        for k in SHOW:
            if k in G and k in t: e = np.median(t[k], 0) - G[k]['middle']; top = np.quantile(t[k][:, -1], .95) - G[k]['top']; print('%-3s %3d ' % (k, len(t[k])) + ''.join('%7s' % ('%.0f%s' % (v, '*' if (k, n) in bad else '')) for v, n in zip(e, N)) + '%8.1f' % top); J[name]['sounds'][k] = dict(n=len(t[k]), diff=e.round(1).tolist(), top=round(float(top), 1))
        l = np.array(q['long']); e = l - G['long']['middle']; w = (l > G['long']['high'] + 1e-9) | (l < G['long']['low'] - 1e-9); J[name]['long'] = dict(diff=e.round(1).tolist(), outside=w.tolist(), slope=round(slope(l), 2), size=round(float(np.abs(e[:-1]).mean()), 2))
        print('long  ' + ' '.join('%g:%.0f%s' % (a, b, '*' if c else '') for a, b, c in zip(THIRD, e, w)), '| mean size %.1f' % np.abs(e[:-1]).mean(), '| slope %.2f, readers %.2f [%.2f %.2f]' % (slope(l), np.median([slope(r['long']) for r in R.values()]), *np.quantile([slope(r['long']) for r in R.values()], [.1, .9])))
        print('faults: %d, 3 kHz and more: %d; largest: ' % (len(F), sum(a[2] != 'loud' and float(a[2]) >= 3 for a in F)) + ', '.join('%s %s %+.0f (%.0f out) %.1f' % (a[1], a[2], a[3], a[4], a[0]) for a in F[:14]))
    if out: json.dump(dict(goal={k: {a: (np.round(b, 1).tolist() if a != 'n' else b) for a, b in g.items()} for k, g in G.items()}, ours=J), open(out, 'w'))
