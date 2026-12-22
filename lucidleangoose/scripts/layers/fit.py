"""Second step: the smooth field that brings muscle and bone inside the fat. python3 scripts/layers/fit.py <work dir>, after build.py."""
import sys, pickle; from pathlib import Path
sys.dont_write_bytecode = True; sys.path.insert(0, str(Path(__file__).parent))
from atlas import *
work = Path(sys.argv[1]); globals().update(pickle.load(open(work/'a.pkl', 'rb'))); flipz = np.array([1, 1, -1.])
h = .004; lo = np.array([-.20, -.03, -.34]); n = np.ceil((np.array([.24, 1.80, .34])-lo)/h).astype(int)+1
sd = lambda p, t, close=0: signed(solid(p, t, lo, h, n), h, close)
skinD = sd(P, T); chestD = sd(inner, T); thick = fat(inner)
near = cKDTree(inner)
def sample(g, p, o=1): return map_coordinates(g, ((p-lo)/h).T, order=o, mode='nearest')
def grad(g, p, e=.004): return np.stack([sample(g, p+np.eye(3)[k]*e)-sample(g, p-np.eye(3)[k]*e) for k in range(3)], 1)/(2*e)
base = gaussian_filter(np.maximum(chestD, skinD), 1.0)
def depth(p, l):
    """> 0: too near the skin (m)."""
    f = np.zeros(len(p))
    for k, name in enumerate(('leg', 'trunk', 'arm')):
        m = l == k
        if m.any(): t, ids = trees[name]; dist, i = t.query(p[m], k=6); w = 1/(dist+.004); f[m] = (thick[ids[i]]*w).sum(1)/w.sum(1)
    return sample(base, p)+f
F = Field(lo, lo+n*h, .012); live = lambda p: smooth(.80, .86, p[:, 1])*0+1.0
def both(x): return [x['p']]+([x['p']*flipz] if '@' in x['name'] else [])
for x in LIST: x['q'] = x['p'].copy()
hand = lambda p: 1-smooth(.835, .87, p[:, 1])*1.0  # hands and head keep the landmark fit
arms = W[:, [1, 2, 3, 4, 5, 6]].sum(1); hands = W[:, 3]+W[:, 6]; trees = {'leg': np.flatnonzero(arms < .02), 'trunk': np.flatnonzero(arms < .98), 'arm': np.flatnonzero((W[:, 7:13].sum(1) < .02) & (hands < 2))}; trees = {k: (cKDTree(inner[i]), i) for k, i in trees.items()}
LIMB = np.concatenate([np.full(len(x['p']), {'leg': 0, 'trunk': 1, 'arm': 2}[parts.limb(x['name'])]) for x in LIST])
def fixed(p, l): return np.where(l == 2, 1-smooth(.80, .88, p[:, 1]), smooth(1.47, 1.53, p[:, 1]))  # hands and head keep the fit by landmarks
def inward(p):
    """Direction to the skin. Mostly across the body: between the legs and under the arms the skin faces down, and there a full push would stretch bones and muscles upwards."""
    G = grad(base, p); G /= np.maximum(.3, np.linalg.norm(G, axis=1, keepdims=True)); G[:, 1] *= .15+.85*(1-smooth(.06, .16, p[:, 1])); return G
STIFF = ('femur', 'tibia', 'fibula', 'humerus', 'ulna', 'radius', 'scapula', 'clavicle', 'patella', 'vertebra', 'axis', 'atlas', 'talus', 'calcaneus')
def rigid(p, q):
    a, b = p.mean(0), q.mean(0); u, _, v = np.linalg.svd((p-a).T@(q-b)); d = np.diag([1, 1, np.sign(np.linalg.det(v.T@u.T))]); return (p-a)@(v.T@d@u.T).T+b
def stiffen():
    """Bones do not bend: each long bone moves as one body. The pelvis moves as one body, without a turn to the side."""
    for x in LIST:
        n_ = x['name']
        if x['kind'] == 0 and any(w in n_.split() for w in STIFF) and 'disk' not in n_: x['q'] = rigid(x['p'], x['q'])
    g = [x for x in LIST if x['name'] in ('@ hip bone', 'sacrum')]; m = np.concatenate([x['q']-x['p'] for x in g]).mean(0)*[1, 1, 0]
    for x in g: x['q'] = x['p']+m
def envelope():
    g = np.zeros(n, bool)
    for x in LIST:
        for k, p in enumerate([x['q']]+([x['q']*flipz] if '@' in x['name'] else [])):
            i = np.rint((p-lo)/h).astype(int); ok = ((i >= 0) & (i < n)).all(1); g[tuple(i[ok].T)] = 1
            tri = p[x['tri']]; c = tri.mean(1); i = np.rint((c-lo)/h).astype(int); ok = ((i >= 0) & (i < n)).all(1); g[tuple(i[ok].T)] = 1
    return signed(g, h, 3)
for step, (sigma, rounds) in enumerate(((.06, 3), (.035, 3), (.022, 4), (.014, 4), (.009, 8), (.006, 6))):
    env = envelope()
    for r in range(rounds):
        pts = np.concatenate([x['q'] for x in LIST]); s_ = sample(env, pts); o = (s_ > -.006); p = pts[o]; l = LIMB[o]; dep = depth(p, l); G = inward(p)
        pull = (1, 1, .7, .5, 0, 0)[step]; w = np.where(dep > 0, 3.0, max(pull, .15))*(1-fixed(p, l)*.98); move = np.where(dep > 0, dep, dep*pull).clip(-.03, .03)*(1-fixed(p, l)); D = -G*move[:, None]; deep = pts[s_ < -.022]; every = np.r_[p, deep]; D = np.r_[D, 0*deep]; w = np.r_[w, np.full(len(deep), .5)]  # deep points (the spine, the shafts) hold still
        u = F.splat(np.r_[every, every*flipz], np.r_[D, D*flipz], np.r_[w, w], sigma)
        for x in LIST: x['q'] = x['q']+.8*F.at(x['q'], u)
        print(step, r, 'near the skin: outside %.1f %%, worst %.1f mm, mean gap %.1f mm' % (lambda e: (100*(e > .001).mean(), 1000*e.max(), 1000*e.mean()))(dep[fixed(p, l) < .1]))
    stiffen()
# Last: each point of muscle and tendon by itself, so that at least 35 % of the fat stays over it. Bones move only with the smooth field.
for x in LIST:
    if x['kind'] in (1, 2):
        for k in range(8):
            p = x['q']; l = np.full(len(p), {'leg': 0, 'trunk': 1, 'arm': 2}[parts.limb(x['name'])]); s0 = sample(base, p); dep = s0+.35*(depth(p, l)-s0); m = (dep > 0)*(1-fixed(p, l)); x['q'] = p-inward(p)*(dep*m)[:, None]
for kind, name in ((0, 'bone'), (1, 'tendon'), (2, 'muscle')):
    K = np.concatenate([np.full(len(x['q']), x['kind']) for x in LIST]) == kind; p = np.concatenate([x['q'] for x in LIST])[K]; ok = fixed(p, LIMB[K]) < .1; s_ = sample(skinD, p[ok]); print(name, 'points outside the skin %.2f %%, worst %.1f mm' % (100*(s_ > 0).mean(), 1000*max(0, s_.max())))
pickle.dump(dict(LIST=[dict(x, p=x['q']) for x in LIST], P=P, T=T, Q=Q, W=W, inner=inner, H=H, rest=rest, thick=thick), open(work/'b.pkl', 'wb'))
