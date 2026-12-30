"""Longest and shortest sounds: sounds over the 99.9 % value or under the 0.1 % value of the readers, for 1,000 sounds, vowels and consonants apart.
  python3 extremes.py <readers .pkl> <ours .pkl with heard times, or a folder of plans name/id.json> <names>"""
import glob, json, os, pickle, sys, numpy as np
V = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()); R = pickle.load(open(sys.argv[1], 'rb'))
def of(r): p = [a[0] if isinstance(a, list) else a for q in r['phrases'] for w in q['words'] for a in w['phones']]; return np.array([v in V for v in p]), r['b'][:, 1] - r['b'][:, 0]
a, d = map(np.concatenate, zip(*map(of, R))); lim = {k: np.quantile(d[a == k], [.001, .999]) for k in (True, False)}; print('readers', len(d), 'sounds; ms: vowels', (1e3 * lim[True]).round(), 'consonants', (1e3 * lim[False]).round())
for n in sys.argv[3:]:
    if os.path.isdir(sys.argv[2]): q = [x for f in glob.glob(f'{sys.argv[2]}/{n}/*.json') for x in json.load(open(f))]; a = np.array([x['p'] in V for x in q]); d = np.array([x['t1'] - x['t0'] for x in q])
    else: a, d = map(np.concatenate, zip(*[of(r) for r in pickle.load(open(sys.argv[2], 'rb')) if r['reader'] == n]))
    lo = np.where(a, lim[True][0], lim[False][0]); hi = np.where(a, lim[True][1], lim[False][1]); print(f'{n:18s} {len(d)} sounds: too short {1e3 * (d < lo - 1e-6).mean():.1f}, too long {1e3 * (d > hi + 1e-6).mean():.1f} of 1,000; shortest {1e3 * d.min():.0f} ms, longest {1e3 * d.max():.0f} ms; under 25 ms {1e3 * (d < .025).mean():.0f}, vowels under 30 ms {1e3 * (d[a] < .03).mean():.0f} of 1,000')
