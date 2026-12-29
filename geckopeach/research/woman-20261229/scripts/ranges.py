"""Pitch ranges of am_michael and af_heart, from the labels of the rhythm training (branch ml/geckospeach-labels).
  python3 ranges.py <folder with michael-*.xz and heart-*.xz> <ci/rhythm folder with pack.py> <out.json> [files of each, 6]
middle: median, semitones over 100 Hz. inside: spread (sd) round the median of each sentence. all: spread of all together. low, high: 1st and 99th percentile. Each value of pitch under 0.55 of the median of its sentence is left out, as in the training."""
import glob, json, sys, numpy as np
sys.path.insert(0, sys.argv[2]); import pack
O = {}
for who in ('michael', 'heart'):
    S = []
    for f in sorted(glob.glob(f'{sys.argv[1]}/{who}-*.xz'))[:int(sys.argv[4]) if len(sys.argv) > 4 else 6]:
        for _, _, d, f0, _ in pack.load(f)[1]:
            v = f0[f0 > 40]
            if len(v) > 20: v = v[v > .55 * np.median(v)]; S.append(12 * np.log2(v / 100))
    a = np.concatenate(S); m = np.array([np.median(s) for s in S]); w = np.concatenate([s - np.median(s) for s in S]); q = np.percentile(a, [1, 5, 95, 99])
    O[who] = dict(texts=len(S), middle=round(float(np.median(a)), 2), hz=round(float(100 * 2 ** (np.median(a) / 12)), 1), all=round(float(a.std()), 2), inside=round(float(w.std()), 2), between=round(float(m.std()), 2), p1_5_95_99=[round(float(x), 2) for x in q]); print(who, O[who])
json.dump(O, open(sys.argv[3], 'w'), indent=1)
