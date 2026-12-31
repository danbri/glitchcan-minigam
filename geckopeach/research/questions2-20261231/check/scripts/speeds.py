"""H: short questions at other speeds and pitches.   python3 speeds.py <texts.json> <folder> ..."""
import json, sys, numpy as np, soundfile as sf; from ours import loud; from sound import ends
T = json.load(open(sys.argv[1])); f = lambda d, p, i: (lambda x, fs: (loud(x, fs), *(ends(x, fs, p[0] == 'w') or (np.nan, np.nan))))(*sf.read(f'{d}/{p}/3/{i}.wav'))
for d in sys.argv[2:]:
    for a, b in (('womanask2', 'womanask'), ('manask2', 'manask')):
        I = [i for i in T if i[0] != 's']; N, L = [np.array([f(d, p, i) for i in I]) for p in (a, b)]; g = N[:, 0] - L[:, 0]; print(d, a, 'new less live, dB', dict(zip([T[i] for i in I], g.round(1))), '| go up, new live', sum(N[:, 1] >= 2), sum(L[:, 1] >= 2), 'of', len(I), '| end new less live %.1f' % np.nanmean(N[:, 2] - L[:, 2]), '| peak %.2f' % max(abs(sf.read(f'{d}/{a}/3/{i}.wav')[0]).max() for i in T))
