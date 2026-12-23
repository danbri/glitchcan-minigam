"""Flat ankle boots with an elastic side, from the foot of the body: python3 boots.py <work folder>. Upper: the foot with a firm round toe, plus the leather. Sole 12 mm at the ball, 24 mm at the heel; the heel ends with a step.
In the solver the foot stands on the floor, so the sole lies in the place of the lower part of the foot, which the boot hides. Writes boot.npz: P places (mm, right boot), T, N, kind (0 leather, 1 sole, 2 lining), and boot.png."""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import numpy as np
from forms import only
from lighter import lighter
import view
from scipy.ndimage import distance_transform_edt as edt, map_coordinates, gaussian_filter
BALL, HEEL, LEATHER, TOP, LONG, COL, ROW, H = 12., 24., 2.6, 138., 15., 72, 26, 2.   # sole at the ball and at the heel, leather, height, room before the toes: choices, mm
W = sys.argv[1]; noarm = only(json.load(open(W + '/way-rest-0.json'))['shapes'], ['leg', 'foot'])
st = lambda a, b, x: (lambda t: t*t*(3 - 2*t))(np.clip((x - a)/(b - a), 0, 1)); unit = lambda v: v/np.linalg.norm(v, axis=-1, keepdims=True)
lo = np.array([-115., -24., -10.]); hi = np.array([255., 180., 172.]); ax = [np.arange(a, b, H) for a, b in zip(lo, hi)]; g = np.stack(np.meshgrid(*ax, indexing='ij'), -1); v = noarm(g.reshape(-1, 3))[0].reshape(g.shape[:3]); X, Y, Z = g[..., 0], g[..., 1], g[..., 2]
signed = lambda b: (edt(~b) - edt(b))*H; shut = signed(signed(v < 0) < 14) + 14; shut = np.where(v < shut, v, shut)   # closes the spaces between the toes
fore = (v < 0) & (Y < 40) & (X > 120); zt = Z[fore].mean(); xt = X[(v < 0) & (Y < 40)].max() + LONG; half = np.ptp(Z[fore])/2
q = np.stack([(X - (xt - 88))/90, (Y - 6)/35, (Z - zt + .16*np.maximum(X - xt + 70, 0))/(half - 2.)], -1); toe = ((np.abs(q)**2.15).sum(-1)**(1/2.15) - 1)*34; k = 12.; h = np.clip(.5 + .5*(toe - shut)/k, 0, 1); shut = toe*(1 - h) + shut*h - k*h*(1 - h)   # the firm toe
shut = gaussian_filter(shut, 2.2); upper = shut - LEATHER; at = lambda F, p: map_coordinates(F, ((p - lo)/H).T, order=1, mode='nearest')
plan = ((upper < 0) & (Y > 4) & (Y < 32)).any(1); plan = gaussian_filter((edt(~plan) - edt(plan))*H, 3.); pl = lambda p: map_coordinates(plan, ((p[:, [0, 2]] - lo[[0, 2]])/H).T, order=1, mode='nearest')
flat = (upper < 0) & (Y > 0) & (Y < 32); x0, x1 = X[flat].min(), X[flat].max(); C = np.array([(x0 + x1)/2, 28., Z[flat].mean()]); ank = (v < 0) & (np.abs(Y - TOP) < 1.1); mid = np.array([X[ank].mean(), TOP, Z[ank].mean()])
def ray(F, d, o, n=280):
    t = np.arange(0, n, 1.); V = np.stack([F(o + d*k) for k in t], 1); out = V > 0; i = out.argmax(1); i[~out.any(1)] = n - 1; j = np.arange(len(d)); a, b = V[j, np.maximum(i - 1, 0)], V[j, i]; return t[i] - np.clip(b/np.maximum(b - a, 1e-6), 0, 1)
top_of = lambda x: BALL + (HEEL - BALL)*(1 - st(x0 + 72, x0 + 160, x)) + 5*st(x1 - 60, x1, x); BREAST = x0 + 70; under = lambda x: np.where(x < BREAST, 0., (HEEL - 11)*(1 - st(BREAST + 22, BREAST + 84, x))) + 5*st(x1 - 60, x1, x)   # the toe goes up 5 mm
P, tri, base = [], [], 0
def patch(p, turn=False):
    global base
    r, c = p.shape[:2]; q = np.arange(r*c).reshape(r, c) + base
    for i in range(r - 1):
        for j in range(c): a, b, e, f = q[i, j], q[i, (j+1) % c], q[i+1, j], q[i+1, (j+1) % c]; tri.extend([(a, b, e), (b, f, e)] if turn else [(a, e, b), (b, e, f)])
    P.append(p.reshape(-1, 3)); base += r*c
# columns: even steps along the outline of the sole
th = np.linspace(0, 2*np.pi, 721)[:-1]; way = lambda a: np.stack([np.cos(a), 0*a, np.sin(a)], 1); o0 = np.array([C[0], 10., C[2]]); d = way(th); e = o0 + d*ray(pl, d, o0)[:, None]; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[e, e[:1]], axis=0), axis=1))]
a = np.interp(np.arange(COL)*L[-1]/COL, L, np.r_[th, 2*np.pi]); d = way(a); out = o0 + d*ray(pl, d, o0)[:, None]; ys = top_of(out[:, 0])
low = np.stack([C[0] + 0*a, ys - 1, C[2] + 0*a], 1); bottom = low + d*ray(lambda p: at(upper, p), d, low)[:, None]; da = unit((bottom - mid)*[1, 0, 1]); e0 = unit(bottom - C); fine = []
for k in np.linspace(0, 1, 170): o = C + (mid - C)*k; w = unit(e0*(1 - k) + da*k); fine.append(o + w*ray(lambda p: at(upper, p), w, np.broadcast_to(o, w.shape))[:, None])
fine = np.array(fine); L = np.r_[np.zeros((1, COL)), np.cumsum(np.linalg.norm(np.diff(fine, axis=0), axis=2), axis=0)]; up = np.stack([np.stack([np.interp(np.linspace(0, L[-1, j], ROW), L[:, j], fine[:, j, k]) for j in range(COL)], 1) for k in range(3)], 2)
for _ in range(3): s = (np.roll(up, 1, 1) + np.roll(up, -1, 1) + 2*up)/4; up[1:-1] = .5*up[1:-1] + .5*s[1:-1]
up += unit((up - mid)*[1, 0, 1])*(6*st(78, TOP, up[..., 1]))[..., None]   # room at the opening
f = up[..., 0]; up[-1, :, 1] += 7*np.exp(-((up[-1, :, 0] - up[-1, :, 0].min())/16)**2) - 5*np.exp(-((up[-1, :, 0] - up[-1, :, 0].mean())/22)**2)   # the edge is higher at the back and lower over the elastic
# creases where the foot bends, soft
b = (up[..., 0] - (x0 + 176) - .35*(up[..., 2] - zt)); up[..., 1] -= 1.5*np.exp(-(b/5.5)**2)*st(26, 44, up[..., 1]) + 1.1*np.exp(-((b - 15)/5)**2)*st(26, 44, up[..., 1])
lip = up[-1]; cen = lip.mean(0); inn = lip + (cen - lip)*.10; inn[:, 1] = lip[:, 1] - 14; groove = up[0] + (C - up[0])*[.03, 0, .03]; groove[:, 1] = ys - 2
patch(np.concatenate([groove[None], up, (lip + [0, 1.5, 0] + (cen - lip)*.05)[None], inn[None]]))
yb = under(out[:, 0]); c0 = np.array([C[0], 0, C[2]])
def ring(y, k): w = (out - c0)*[1, 0, 1]; l = np.linalg.norm(w, axis=1)[:, None]; p = c0 + w*(l + 3.2 - k)/l; p[:, 1] = y; return p
patch(np.array([ring(ys - 1, 8.), ring(ys + .4, 2.6), ring(ys, .8), ring(ys - 1.5, 0), ring((ys + yb)/2, .7), ring(yb + 1.5, 1.), ring(yb, 2.4), ring(yb, 16.), ring(yb*0 + 5, 40.)]), True)
P = np.concatenate(P); T = np.array(tri); n0 = COL*(ROW + 3); k = (np.arange(len(P)) < COL*(ROW + 1)) & (np.arange(len(P)) >= COL); f = noarm(P)[0]; print('points', len(P), 'triangles', len(T), 'box', P.min(0).round(), P.max(0).round(), 'upper to foot, least %.1f mm' % f[k].min())
full = P, T; P, T, N, kind = lighter(P, T, n0, COL, 900, 40, [0, 2, 3, 5, 6, 7, 8], [2, 3, 5, 6]); print('light:', len(P), 'points', len(T), 'triangles')
np.savez(W + '/boot.npz', P=P, T=T, N=N, kind=kind, full_P=full[0], full_T=full[1]); col = np.where((np.arange(len(P)) < 0)[:, None], 0, np.where(kind[:, None] == 0, (.42, .25, .14), (.17, .13, .11)))
view.picture([(P, T, col), (P*[1, 1, -1], T[:, ::-1], col)], W + '/boot.png', yaws=(0, 35, 90, 180), centre=(60, 80, 0), half=170, size=520, wide=1.2, pitch=14)
