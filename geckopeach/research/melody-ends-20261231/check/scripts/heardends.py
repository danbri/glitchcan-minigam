"""Ends from the sound (test C): recordings of the new readers and our voices saying the same statements, one measure (sound.py).   python3 heardends.py <table> <folder of readers.py> <json of sound.py> <texts F> <texts M>"""
import glob, json, pickle, sys, numpy as np; from tables import Table
T = Table(sys.argv[1]); V = {q['id']: q['tail'] for f in glob.glob(sys.argv[2] + '/p*.pkl') for q in pickle.load(open(f, 'rb'))}; O = json.load(open(sys.argv[3])); f = lambda v: '%.0f (%.1f)' % (100 * np.mean(v), 100 * np.std(v) / max(1, len(v)) ** .5)
for file, who, g in zip(sys.argv[4:6], ('woman', 'man'), 'FM'):
    R = []; n = 0
    for i in json.load(open(file)):
        q = T.S[int(i)]; r = V.get(q['id']); a, b = O[who + 'ask2'].get(i), O[who + 'ends'].get(i); n += 1
        if r and a and b: R.append((r, np.mean(a, 0), np.mean(b, 0), [len(q['of'])] * 3))
    R = np.array(R, float); print(f'\n{who}: {len(R)} of {n} statements measured in all three. readers | today | new')
    for l in (1, 1.5, 2, 2.5, 3, 4): u = R[:, :3, 0] >= l; d = u[:, 2].astype(float) - u[:, 0]; print(f'  up by {l} or more:', ' | '.join(f(u[:, c]) for c in range(3)), f'| new less readers {100 * d.mean():+.0f} ({100 * d.std() / len(d) ** .5:.1f})')
    for lo, hi in ((2, 8), (9, 15), (16, 99)): k = (R[:, 3, 0] >= lo) & (R[:, 3, 0] <= hi); print(f'  {lo} to {hi} syllables ({k.sum()}), up by 2:', ' | '.join(f(R[k, c, 0] >= 2) for c in range(3)))
    print('  end over the middle of the statement:', ' | '.join(f(R[:, c, 1] > 0) for c in range(3)), '; end less the middle, 10, 50, 90 %:', ' | '.join(str(np.percentile(R[:, c, 1], [10, 50, 90]).round(1)) for c in range(3))); print('  up by 4 and over the middle (like a question):', ' | '.join(f((R[:, c, 0] >= 4) & (R[:, c, 1] > 0)) for c in range(3))); print('  movement of the last 0.4 s, 10, 50, 90 %:', ' | '.join(str(np.percentile(R[:, c, 2], [10, 50, 90]).round(1)) for c in range(3)))
