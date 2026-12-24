"""How the shirt follows the drape when an arm goes up: python3 armpit.py <work folder>, after weights.py. At angles that no shape was made from, and at those of the row, for the shirt within NEAR mm of the armholes: mean and greatest distance to the drape itself;
and in every pose, also in the picking poses of pick-ways.mjs, what looks like a tear: edges over LONG times their length in the pattern, and triangles over three times their area. Fails when a pose up to LIMIT degrees has a tear."""
import sys, os, glob, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import drape, weights as w
W = drape.W = w.W = sys.argv[1]; NEAR, LONG, LIMIT = 135., 1.8, 150
S, G = drape.make('shirt'); n = S['n']; T = S['T']; rest = np.load(W + '/shirt-rest.npy'); Z = np.load(W + '/shirt-weights.npz'); far = w.parts(S, rest)[3]
near = far < NEAR; e = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0); e = e[(e[:, 0] != e[:, 1]) & near[e].all(1)]; t = T[near[T].all(1)]; long = lambda p: np.linalg.norm(p[e[:, 0]] - p[e[:, 1]], axis=1); area = lambda p: np.linalg.norm(np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]), axis=1); flat = {}
for i, q in zip(T, S['flat']):
    for a, b in ((0, 1), (1, 2), (2, 0)): flat[tuple(sorted((i[a], i[b])))] = np.linalg.norm(q[a] - q[b])
l0 = np.maximum([flat[tuple(i)] for i in e], 3.); q = S['flat'][near[T].all(1)]; a0 = np.maximum(np.abs(np.linalg.det(np.stack([q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]], 1))), 9.)
bones = lambda name, i: np.array(json.load(open('%s/way-%s-%s.json' % (W, name, i)))['M']).reshape(-1, 3, 4)
place = lambda M: w.posed(M, Z['b'], Z['w'], w.raised(rest, Z['lift'], M) + Z['room'], Z['shape'], Z['kin'], rest)
def told(p): r = long(p)/l0; return '%5.2f %5d %5d' % (r.max(), (r > LONG).sum(), (area(p)/a0 > 3).sum()), int((r > LONG).sum())
def height(M): d = -(M[1][:, :3].T @ M[2][:, :3])[:, 1]; return np.degrees(np.arccos(np.clip(-d[1], -1, 1))), np.degrees(np.arctan2(d[2], d[0]))
if __name__ == '__main__':
    print('points near the armholes', near.sum(), '| longest edge / its length in the pattern, edges over %.1f, triangles over 3 times the area; in brackets the drape' % LONG); worst = 0; mean = {0: [], 1: []}
    for name in ('arms90@3', 'arms90@7', 'arms90@10', 'arms90@12', 'arms90@14', 'arms160@2', 'arms160@4', 'arms160@6', 'arms160@8', 'arms160@10', 'arms160@11', 'sides90@5', 'sides90@10', 'sides90@14'):
        word, i = name.split('@'); y = np.load('%s/shirt-%s-steps.npy' % (W, word))[int(i)]; M = bones(word, i); p = place(M); d = np.linalg.norm(p - y, axis=1)[near]; h = height(M); own = name in w.ROW or name == 'sides90@14'; a, bad = told(p); print('%-11s %3.0f deg %s  mean %5.1f  95 %% %5.1f  most %5.1f mm | %s (%s)' % (word[:5], h[0], 'row    ' if own else 'between', d.mean(), np.percentile(d, 95), d.max(), a, told(y)[0]))
        if word[0] == 'a' and h[0] <= LIMIT + 5: mean[own].append((d.mean(), d.max())); worst += bad
    for k, q in ((1, 'at the row'), (0, 'between')): print('forward to %d degrees, %s: mean %.1f, greatest %.1f mm' % (LIMIT, q, np.mean([m for m, _ in mean[k]]), max(m for _, m in mean[k])))
    for f in sorted(glob.glob(W + '/way-pick*-0.json')): name = os.path.basename(f)[4:-7]; M = bones(name, 0); a, bad = told(place(M)); worst += bad; print('%-11s %3.0f deg, direction %3.0f | %s' % (name, *height(M), a))
    sys.exit(int(worst > 0))
