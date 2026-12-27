"""Where one part of the body lies in another: python3 scripts/sdf-body/touch.py <head.json> <rest.json> <pose.json> ...
Parts: trunk, legs, arms. Each pair shares a root at rest (hip, shoulder); 'more' is what a pose adds, so that is skin in skin. Thigh against calf and upper arm against forearm are one outline each: the bend puts a contact plane between them, so there the lost volume counts.
Contact surface of two parts: where both are equally deep (a - b = 0). A point of the skin of a that lies in b goes along the slope of a - b to that surface."""
import copy, json, sys, numpy as np
from look import Body
PARTS = {'trunk': 'trunk', 'right leg': ('leg', 0), 'left leg': ('leg', 1), 'right arm': ('arm', 0), 'left arm': ('arm', 1)}
def only(D, keep):
    """The distance functions of some parts alone, without the head."""
    d = copy.deepcopy(D); away = [[9e3] * 3, [9.1e3] * 3]
    for l in d['limbs']: l['box'] = [q if (l['n'], k) in keep else away for k, q in enumerate(l['box'])]
    if 'trunk' not in keep: d['box'] = away
    return Body(d, None, 0, 0)
def contact(a, b, p, rounds=8, h=1.):
    """The points p, moved to the contact surface of the parts a and b, where they lie in both of them."""
    p = np.array(p, float); f = lambda q: a(q)[0] - b(q)[0]; m = (a(p)[0] < .5) & (b(p)[0] < 0)
    for _ in range(rounds):
        q = p[m]; v = f(q); g = np.stack([f(q + e) - f(q - e) for e in np.eye(3) * h], 1) / (2 * h); p[m] = q - g * np.clip(v / np.maximum((g * g).sum(1), .2), -12, 12)[:, None]
    return p, m
def measure(D, head, step=6.):
    B = Body(D, head, 0, 0); lo, hi = np.minimum(B.lo, -200), np.maximum(B.hi, 200); g = np.stack(np.meshgrid(*[np.arange(a, b, step) for a, b in zip(lo, hi)], indexing='ij'), -1).reshape(-1, 3); l = step ** 3 / 1e6
    f = {k: only(D, [v])(g)[0] for k, v in PARTS.items()}; k = list(f); out = {'whole body': (B(g)[0] < 0).sum() * l, **{n: (v < 0).sum() * l for n, v in f.items()}}
    for i, a in enumerate(k):
        for b in k[i + 1:]: out[a + ' in ' + b] = ((f[a] < 0) & (f[b] < 0)).sum() * l
    return out
if __name__ == '__main__':
    R, *L = [measure(json.load(open(f)), sys.argv[1]) for f in sys.argv[2:]]; print('%-24s %8s' % ('litres', 'rest'), *['%18s' % f.split('/')[-1][:-5] for f in sys.argv[3:]])
    for n, v in R.items():
        if v > .01 or any(l[n] > .01 for l in L): print('%-24s %8.2f' % (n, v), *['%8.2f (%+5.2f)  ' % (l[n], l[n] - v) for l in L])
