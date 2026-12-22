# Second part of build.py: the smooth field that brings muscle and bone inside the fat. Uses LIST, P, T, W, inner, rest from the first part.
h = .004; lo = np.array([-.20, -.03, -.34]); n = np.ceil((np.array([.24, 1.80, .34])-lo)/h).astype(int)+1
sd = lambda p, t, close=0: signed(solid(p, t, lo, h, n), h, close)
skinD = sd(P, T); chestD = sd(inner, T); thick = fat(inner)
near = cKDTree(inner)
def sample(g, p, o=1): return map_coordinates(g, ((p-lo)/h).T, order=o, mode='nearest')
def grad(g, p, e=.004): return np.stack([sample(g, p+np.eye(3)[k]*e)-sample(g, p-np.eye(3)[k]*e) for k in range(3)], 1)/(2*e)
base = gaussian_filter(np.maximum(chestD, skinD), 1.0)
def depth(p):
    """> 0: too near the skin (m)."""
    dist, i = near.query(p, k=6); w = 1/(dist+.004); f = (thick[i]*w).sum(1)/w.sum(1); return sample(base, p)+f
F = Field(lo, lo+n*h, .012); live = lambda p: smooth(.80, .86, p[:, 1])*0+1.0
def both(x): return [x['p']]+([x['p']*flipz] if '@' in x['name'] else [])
for x in LIST: x['q'] = x['p'].copy()
hand = lambda p: 1-smooth(.835, .87, p[:, 1])*1.0  # hands and head keep the landmark fit
def fixed(p): return np.maximum((1-smooth(.80, .88, p[:, 1]))*(np.abs(p[:, 2]) > .165)*(p[:, 1] > .5), smooth(1.47, 1.53, p[:, 1]))
def envelope():
    g = np.zeros(n, bool)
    for x in LIST:
        for k, p in enumerate([x['q']]+([x['q']*flipz] if '@' in x['name'] else [])):
            i = np.rint((p-lo)/h).astype(int); ok = ((i >= 0) & (i < n)).all(1); g[tuple(i[ok].T)] = 1
            tri = p[x['tri']]; c = tri.mean(1); i = np.rint((c-lo)/h).astype(int); ok = ((i >= 0) & (i < n)).all(1); g[tuple(i[ok].T)] = 1
    return signed(g, h, 3)
for step, (sigma, rounds) in enumerate(((.06, 4), (.035, 4), (.022, 5), (.014, 5))):
    env = envelope()
    for r in range(rounds):
        pts = np.concatenate([x['q'] for x in LIST]); s_ = sample(env, pts); o = (s_ > -.006); p = pts[o]; dep = depth(p); G = grad(base, p); G /= np.maximum(.3, np.linalg.norm(G, axis=1, keepdims=True))
        w = np.where(dep > 0, 3.0, 1.0)*(1-fixed(p)*.98); move = np.clip(dep, -.03, .03)*(1-fixed(p)); D = -G*move[:, None]; u = F.splat(np.r_[p, p*flipz], np.r_[D, D*flipz], np.r_[w, w], sigma)
        for x in LIST: x['q'] = x['q']+.7*F.at(x['q'], u)
        print(step, r, 'near the skin: outside %.1f %%, worst %.1f mm, mean gap %.1f mm' % (100*(dep > .001).mean(), 1000*dep.max(), 1000*dep.mean()))
pickle.dump(dict(LIST=[dict(x, p=x['q']) for x in LIST], P=P, T=T, Q=Q, W=W, inner=inner, H=Hs, rest=rest, thick=thick, info=info), open(work/'b.pkl', 'wb'))
