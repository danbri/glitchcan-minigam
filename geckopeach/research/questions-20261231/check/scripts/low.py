"""F and G: how low the last strong syllable is, and how soft.   python3 low.py <folder> <ours.json> <readers.json> ..."""
import json, sys, glob, numpy as np, soundfile as sf
d = sys.argv[1]; O = json.load(open(sys.argv[2])); A = [v for f in sys.argv[3:] for v in json.load(open(f)).values() if v['kind'] == 'plain' and v['up'] >= 2]; P = lambda v, q=(1, 5, 25, 50, 75, 95, 99): np.round(np.percentile(v, q), 1)
print('low place under the middle of the sentence (end - up): 1, 5, 25, 50, 75, 95, 99 %'); print('  readers that go up', len(A), P([v['end'] - v['up'] for v in A])); print('  end of those', P([v['end'] for v in A]))
N = ['womandrift', 'womanask', 'mancalm', 'manask']; lo = np.percentile([v['end'] - v['up'] for v in A], [1, 5])
for p in N: I = [i for i in O[p] if i[0] in 'pnkdvor' and O[p][i]['last'] == '?']; v = np.array([O[p][i]['end'] - O[p][i]['up'] for i in I]); print(' ', p, len(v), P(v), 'under the lowest 1 % and 5 % of readers:', (v < lo[0]).sum(), (v < lo[1]).sum(), [i for i, x in zip(I, v) if x < lo[1]])
db = lambda x: 10 * np.log10(np.mean(x ** 2) + 1e-12); J = {p: json.load(open(f'{d}/{p}.json')) for p in N}
for p in N: y = {i: min(v for s in q['sentences'] for _, v in s['points']) for i, q in J[p].items()}; k = sorted(y, key=y.get)[:3]; print(p, 'lowest point, semitones and Hz at 100 Hz = 0:', [(i, y[i], round(100 * 2 ** (y[i] / 12)) if y[i] < 40 else round(y[i])) for i in k])
for a, b in ((N[0], N[1]), (N[2], N[3])):
    R = {}
    for i, q in J[a].items():
        if J[b][i]['hash'] == q['hash']: continue
        w = []
        for p in (a, b):
            x, fs = sf.read(f'{d}/{p}/3/{i}.wav'); s = J[p][i]['sentences'][-1]; T = s['points']; t0 = T[max(0, len(T) - 12)][0] - .05; to = s['to']; w.append((db(x[int(max(0, t0) * fs):int(to * fs)]), db(x)))
        R[i] = (w[1][0] - w[0][0], w[1][1] - w[0][1])
    v = np.array([*R.values()]); print(b, 'less', a, 'dB: last three syllables', P(v[:, 0], (0, 5, 50, 95, 100)), 'whole', P(v[:, 1], (0, 5, 50, 95, 100)), '3 dB or more softer at the end:', {i: np.round(x, 1).tolist() for i, x in R.items() if x[0] < -3})
