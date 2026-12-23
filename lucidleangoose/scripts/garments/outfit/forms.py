"""Distance to the body in a pose, on a grid, for the cloth: grids(way.json) -> origin, step, trunk with legs, arms (mm). A coarse grid first, then the fine one only near the surface."""
import sys, os, json, copy, numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../sdf-body'))
from look import Body
from scipy.ndimage import zoom, map_coordinates
STEP, FAR = 5., 4   # mm; the coarse grid has steps FAR times as large
def only(D, limbs, trunk=True):
    d = copy.deepcopy(D)
    for l in d['limbs']:
        if l['n'] not in limbs: l['box'] = [[[9e3]*3, [9.1e3]*3]]*2
    if not trunk: d['box'] = [[9e3]*3, [9.1e3]*3]
    return Body(d, None, wear=0)
def onto(f, lo, n):
    """Values of f on a grid of n points from lo. Far from the surface: the coarse values."""
    m = (np.array(n) - 1)//FAR + 2; g = [lo[k] + np.arange(m[k])*STEP*FAR for k in range(3)]; P = np.stack(np.meshgrid(*g, indexing='ij'), -1); c = np.clip(f(P.reshape(-1, 3))[0].reshape(m), -120, 120)
    near = np.abs(c) < 2.2*STEP*FAR; from scipy.ndimage import maximum_filter; near = maximum_filter(near, 2, origin=-1)
    I = np.stack(np.meshgrid(*[np.arange(k) for k in n], indexing='ij'), -1).reshape(-1, 3); out = map_coordinates(c, (I/FAR).T, order=1).astype(np.float32); s = near[tuple((I//FAR).T)]
    out[s] = np.clip(f(lo + I[s]*STEP)[0], -120, 120); return out.reshape(n)
def grids(D, lo=None, hi=None):
    M = [np.array(l['box']) for l in D['limbs']] + [np.array(D['box'])[None]]; b = np.concatenate([m.reshape(-1, 3) for m in M]); lo = np.floor((b.min(0) - 60)/20)*20 if lo is None else np.array(lo, float); hi = b.max(0) + 60 if hi is None else np.array(hi, float)
    n = tuple((np.ceil((hi - lo)/STEP).astype(int) + 1)); return lo, STEP, onto(only(D, ['leg', 'foot']), lo, n), onto(only(D, ['arm'], False), lo, n)
if __name__ == '__main__':
    import time
    D = json.load(open(sys.argv[1])); D = D.get('shapes', D); t = time.time(); lo, h, a, b = grids(D); print(lo, a.shape, '%.1f s' % (time.time() - t)); 
    F = only(D, ['leg', 'foot', 'arm']); p = np.random.default_rng(1).uniform([-150, 100, -300], [150, 1500, 300], (20000, 3)); q = ((p - lo)/h).T; v = np.minimum(map_coordinates(a, q, order=1), map_coordinates(b, q, order=1)); w = F(p)[0]; s = np.abs(w) < 20; print('near the surface: most', np.abs(v - w)[s].max(), 'mean', np.abs(v - w)[s].mean(), D['box'], [l['n'] for l in D['limbs']])
