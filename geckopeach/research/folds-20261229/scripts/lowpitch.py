"""Has the real man a weak first harmonic at a low pitch, as man 3 has at the values of the page?   python3 lowpitch.py <root of the renders from text> <out.json>
H1-H2 of the inverse-filtered pulse (QCP) against the pitch of the period: 200 recordings of bdl, man 3 from text."""
from measure import *
root, out = sys.argv[1:]; D = data(); ids = list(D)[::6][:100]; EDGE = [60, 80, 90, 100, 110, 120, 135, 160, 220]; O = {}
def add(name, items):
    R = []
    for x, g, P, L in items:
        r = one(x, g, P, L); [R.append((1 / v['T'], v['f'][1], v['f'][0])) for v in r.values()]
    R = np.array(R); j = np.digitize(R[:, 0], EDGE); O[name] = [[int(np.sum(j == i)), *np.percentile(R[j == i][:, 1], (25, 50, 75)).round(1).tolist(), round(float(np.median(R[j == i][:, 2])), 3)] if np.sum(j == i) > 25 else None for i in range(1, len(EDGE))]
    print(name, 'pitch 5 50 95 %%: %s; H1-H2 quartiles and NAQ' % np.percentile(R[:, 0], (5, 50, 95)).round(0)); [print('   %d-%d Hz' % (EDGE[i], EDGE[i + 1]), v) for i, v in enumerate(O[name]) if v]
add('recordings', ((sosfiltfilt(HP, D[i]['x'].astype(float)), D[i]['gci'], good(D[i]), 0) for i in ids))
for a in sys.argv[3:] or ['tx/today', 'px/1.0', 'px/1.2', 'tx/N', 'tx/NCB']:
    def it():
        for p in [v for v in sorted(glob.glob(f'{root}/{a}/*.json')) if v.split('/')[-1][0] in 'tkf' and 'words' not in v]:
            q = json.load(open(p)); g = np.array(q['gci']); yield wav(p[:-4] + 'wav'), g, good(dict(gci=g, vo=(np.array(q['logA']) > -4).astype(float), al=[[p, [a, b]] for p, a, b in q['phones']])), LAG
    add(a, it())
json.dump(O, open(out, 'w'), indent=1)
