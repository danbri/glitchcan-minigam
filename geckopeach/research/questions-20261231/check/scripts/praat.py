"""Our sounds with the author's own measure (../../scripts/sound.py, Praat), for the same texts.   python3 praat.py <folder of say.mjs> <ours.json of measure.py> <readers .json of recordings.py>"""
import glob, json, os, sys, numpy as np, soundfile as sf; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../scripts'); from sound import ends
d = sys.argv[1]; O = json.load(open(sys.argv[2])); R = {}; N = ['womandrift', 'womanask', 'mancalm', 'manask']
for p in N:
    J = json.load(open(f'{d}/{p}.json'))
    for i, q in J.items():
        for k, s in enumerate(q['sentences']):
            L = []
            for f in glob.glob(f'{d}/{p}/*/{i}.wav'): x, fs = sf.read(f); L.append(ends(x[int(max(0, s['at'] - .02) * fs):int((s['to'] + .1) * fs)], fs, p[0] == 'w'))
            L = [l for l in L if l]; R.setdefault(i if len(q['sentences']) == 1 else f'{i}.{k + 1}', {})[p] = np.mean(L, 0) if L else (np.nan, np.nan)
for i, v in R.items(): print(f'{i:6s}', ' | '.join(f'{v[p][0]:5.1f} {v[p][1]:5.1f} (points {O[p].get(i, {}).get("pup", 0):4.1f} {O[p].get(i, {}).get("pend", 0):5.1f})' for p in N), O[N[0]].get(i, {}).get('last'))
A = [v for v in json.load(open(sys.argv[3])).values() if v[2] == 'plain']; r = np.array([v[0] for v in A]); print('readers', len(r), 'up', np.mean(r >= 2).round(2), 'end of those that go up', np.round(np.percentile([v[1] for v in A if v[0] >= 2], [25, 50, 75]), 1))
for ks in ('pn', 'k', 'o', 'v', 'd', 'r', 'g', 'c', 'w'):
    for p in N:
        u = np.array([v[p] for i, v in R.items() if i[0] in ks and '.' not in i])
        if len(u): b = u[:, 0] >= 2; print(ks, f'{p:11s} up {b.sum()} of {len(b)}', np.round(np.nanpercentile(u[:, 0], [25, 50, 75]), 1), 'SD %.1f' % np.nanstd(u[:, 0]), 'end of those that go up', np.round(np.percentile(u[b, 1], [25, 50, 75]), 1) if b.any() else '-', '| not up, end under 0:', int(((u[:, 0] < 2) & (u[:, 1] < 0)).sum()))
