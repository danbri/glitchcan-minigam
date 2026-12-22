"""The bare body surface of Ana below the neck, from the MakeHuman base mesh (CC0). Record: docs/people-body/body-layers.md.
`body(mh, rest)` gives points, triangles and bone weights in the rest pose of the solver (x forward, y up, z to her right, m)."""
import json
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation
from scipy.interpolate import RBFInterpolator
unit = lambda v: v/np.maximum(1e-12, np.linalg.norm(v, axis=-1, keepdims=True))
smooth = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))

def load(mh):
    d = Path(mh)/'makehuman/data'; v, f, uv, tuv, group = [], [], [], [], ''; groups = {}
    for line in open(d/'3dobjs/base.obj'):
        w = line.split()
        if not w: continue
        if w[0] == 'v': v.append([float(x) for x in w[1:4]])
        elif w[0] == 'g': group = w[1]
        elif w[0] == 'f':
            q = [int(x.split('/')[0])-1 for x in w[1:]]; groups.setdefault(group, []).append(q)
    return d, np.array(v), groups

def target(d, name, n):
    o = np.zeros((n, 3))
    for line in open(d/'targets'/(name+'.target')):
        if line[0] == '#' or not line.strip(): continue
        w = line.split(); o[int(w[0])] = [float(x) for x in w[1:4]]
    return o

def volume(p, t): a, b, c = p[t[:, 0]], p[t[:, 1]], p[t[:, 2]]; return np.einsum('ij,ij->i', a, np.cross(b, c)).sum()/6

GIRTH = {'uarm': 1.05, 'farm': 1.03, 'thigh': 1.05, 'shin': 1.03}
COARSE = ['trunk', 'uarm.R', 'farm.R', 'hand.R', 'uarm.L', 'farm.L', 'hand.L', 'thigh.R', 'shin.R', 'foot.R', 'thigh.L', 'shin.L', 'foot.L', 'head']
def coarse(name):
    s = name[-2:]
    if name.startswith(('upperarm', 'shoulder01')): return 'uarm'+s if name.startswith('upperarm') else 'trunk'
    if name.startswith('lowerarm'): return 'farm'+s
    if name.startswith(('wrist', 'metacarpal', 'finger')): return 'hand'+s
    if name.startswith('upperleg'): return 'thigh'+s
    if name.startswith('lowerleg'): return 'shin'+s
    if name.startswith(('foot', 'toe')): return 'foot'+s
    if name.startswith(('head', 'jaw', 'neck03', 'eye', 'oris', 'tongue', 'levator', 'risorius', 'special', 'orbic', 'oculi', 'temporalis')): return 'head'
    return 'trunk'

def soften(p, tri, W):
    """Smooth the skin at the points of the breasts and between the legs: this body has no such detail, and it always wears a top and briefs."""
    n = len(p); i = np.r_[tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]; from scipy.sparse import csr_matrix
    A = csr_matrix((np.ones(2*len(i)), (np.r_[i[:, 0], i[:, 1]], np.r_[i[:, 1], i[:, 0]])), shape=(n, n)); A.data[:] = 1; deg = np.maximum(1, np.asarray(A.sum(1)).ravel())
    used = np.unique(tri); w = np.zeros(n); arm = W[:, 1:7].sum(1)
    for s in (1, -1):
        c = used[(p[used, 2]*s > .02) & (p[used, 1] > 1.12) & (p[used, 1] < 1.36) & (arm[used] < .2)]; top = p[c[p[c, 0].argmax()]]; w = np.maximum(w, 1-smooth(.022, .045, np.linalg.norm(p-top, axis=1)))
    low = used[(abs(p[used, 2]) < .02) & (p[used, 1] < .95) & (p[used, 1] > .8)]; y = p[low, 1].min(); w = np.maximum(w, (1-smooth(.02, .04, abs(p[:, 2])))*(1-smooth(y+.05, y+.09, p[:, 1]))*(p[:, 1] > y-.02)*(abs(p[:, 0]) < .13))
    for k in range(60):
        l = (A@p)/deg[:, None]-p; p += .6*w[:, None]*l; l = (A@p)/deg[:, None]-p; p -= (.62 if k < 40 else 0)*(w*(w < .5))[:, None]*l*0

def body(mh, rest, weight=0.0, age=.92, breast=0.0, girth=1.0, say=lambda *a: None):
    d, v, groups = load(mh); n = len(v); t = np.zeros_like(v)
    for r in ('caucasian', 'asian', 'african'): t += (target(d, f'macrodetails/{r}-female-young', n)*age+target(d, f'macrodetails/{r}-female-old', n)*(1-age))/3
    w = 'averageweight' if not weight else 'maxweight' if weight > 0 else 'minweight'
    for a, k in (('young', age), ('old', 1-age)):
        t += k*(1-abs(weight))*target(d, f'macrodetails/universal-female-{a}-averagemuscle-averageweight', n)
        if weight: t += k*abs(weight)*target(d, f'macrodetails/universal-female-{a}-averagemuscle-{w}', n)
    if breast:  # share of the way to the smallest cup: only used to find the chest wall under the breast
        t += breast*target(d, 'breast/female-young-averagemuscle-averageweight-mincup-averagefirmness', n)
    v = v+t; v = v[:, [2, 1, 0]]*[1, 1, -1]  # x forward, y up, z right. A proper turn; the winding stays.
    sk = json.load(open(d/'rigs/default.mhskel')); wt = json.load(open(d/'rigs/default_weights.mhw'))['weights']
    J = {k: v[i].mean(0) for k, i in sk['joints'].items()}; at = lambda b, e='head': J[sk['bones'][b][e]]
    W = np.zeros((n, len(COARSE)))
    for b, l in wt.items():
        l = np.array(l); W[l[:, 0].astype(int), COARSE.index(coarse(b))] += l[:, 1]
    quads = np.array([q for q in groups['body']]); tri = np.concatenate([quads[:, [0, 1, 2]], quads[:, [0, 2, 3]]]); used = np.unique(tri)
    W[used] /= W[used].sum(1, keepdims=True)
    R = {'PELVIS': 0, 'CHEST': 1, 'uarm.R': 2, 'farm.R': 3, 'hand.R': 4, 'uarm.L': 8, 'farm.L': 9, 'thigh.R': 10, 'shin.R': 11, 'foot.R': 12, 'thigh.L': 13, 'shin.L': 14, 'foot.L': 15, 'head': 16}
    T = lambda n: rest[R[n]]; wrist = {'R': rest[4], 'L': rest[4]*[1, 1, -1]}
    hip = (at('upperleg01.R')+at('upperleg01.L'))/2; k = (rest[0][1]-rest[12][1])/(hip[1]-(at('foot.R')+at('foot.L'))[1]/2)
    k = .5*k+.5*(rest[16][1]-rest[0][1])/(at('neck01')[1]-hip[1]); say('scale', k, 'height', k*np.ptp(v[used][:, 1]))
    out = np.zeros_like(v); trunk = (v-hip)*k+T('PELVIS')
    # trunk: stretch in height and width so that neck and shoulders are at their places
    y0, y1 = 0, rest[16][1]-rest[0][1]; s = y1/((at('neck01')[1]-hip[1])*k)
    def tr(p):
        q = (p-hip)*k; q[:, 1] *= 1+(s-1)*smooth(-.1, .1, q[:, 1]); sh = (at('upperarm01.R')-hip)*k
        f = 1+(T('uarm.R')[2]/sh[2]-1)*smooth(.15, .36, q[:, 1]); q[:, 2] *= f
        m = smooth(-.12, .06, q[:, 1])*(1-smooth(.36, .47, q[:, 1])); q[:, 0] = q[:, 0]*(1+.12*girth*m)-.024*m; return q+T('PELVIS')
    info = {'joint': {}}
    res = np.zeros_like(v); res += W[:, [0]]*tr(v)
    nk = tr(at('neck01')[None])[0]; res += W[:, [COARSE.index('head')]]*((v-at('neck01'))*k+nk)
    say('neck', nk, rest[16], 'shoulder', tr(at('upperarm01.R')[None])[0], T('uarm.R'))
    moves = {}; bump = lambda u: smooth(0, .25, u)*(1-smooth(.8, 1, u))*1.0
    for s_ in 'RL':
        chain = [('uarm', 'upperarm01', T('uarm.'+s_), T('farm.'+s_), 'lowerarm01'), ('farm', 'lowerarm01', T('farm.'+s_), wrist[s_], 'wrist'), ('hand', 'wrist', wrist[s_], None, None),
                 ('thigh', 'upperleg01', T('thigh.'+s_), T('shin.'+s_), 'lowerleg01'), ('shin', 'lowerleg01', T('shin.'+s_), T('foot.'+s_), 'foot'), ('foot', 'foot', T('foot.'+s_), None, None)]
        last = np.eye(3)
        for b, src, a, e, nxt in chain:
            def move(p, s_=s_, b=b, src=src, a=a, e=e, nxt=nxt, pre=last):
                p = (p-at(src+'.'+s_))*k; rot = pre if b == 'hand' else np.eye(3)
                if e is not None:
                    l = (at(nxt+'.'+s_)-at(src+'.'+s_))*k; ax, to = unit(l), unit(e-a); L = np.linalg.norm(l); st = np.linalg.norm(e-a)/L
                    x = np.cross(ax, to); c = ax@to; K = np.array([[0, -x[2], x[1]], [x[2], 0, -x[0]], [-x[1], x[0], 0]]); rot = np.eye(3)+K+K@K/(1+c)
                    h = p@ax; r = p-np.outer(h, ax); u = np.clip(h/L, 0, 1); p = r*(1+(girth*GIRTH[b]-1)*bump(u))[:, None]+np.outer(h+u*L*(st-1), ax)
                o = p@rot.T+a
                if b == 'thigh': o[:, 0] -= .016*bump(u)
                if b == 'foot': o[:, 0] -= .010; o[:, 1] -= .0085*np.clip((a[1]-o[:, 1])/.07, 0, 1)
                return o, rot
            o, last = move(v); res += W[:, [COARSE.index(b+'.'+s_)]]*o; moves[b+'.'+s_] = move
    info['volume'] = volume(res, tri); info['tall'] = np.ptp(res[used][:, 1])
    foot = {'tips': [], 'balls': []}
    for i in range(1, 6):
        b = f'toe{i}-{2 if i == 1 else 3}.R'; foot['tips'].append(moves['foot.R'](at(b, 'tail')[None])[0][0]); foot['balls'].append(moves['foot.R'](at(f'toe{i}-1.R')[None])[0][0])
    info['foot'] = foot; soften(res, tri, W); info['volume'] = volume(res, tri)
    back = -np.ones(n, int); back[used] = np.arange(len(used))
    return res[used], back[tri], back[quads], W[used], info
if __name__ == '__main__':
    import sys
    rest = np.array(json.load(open(sys.argv[2]))['rest'])
    for g in (1, 1.05, 1.1):
        p, t, q, W, i = body(sys.argv[1], rest, .2, girth=g); print(g, len(p), i['volume'], i['foot'], p.min(0), p.max(0))
