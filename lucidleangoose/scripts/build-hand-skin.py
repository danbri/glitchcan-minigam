"""The skin of both hands with finger bones, from the two source meshes of build-heath-human.py. Record: docs/people-body/hands.md.
Run from lucidleangoose: python3 scripts/build-hand-skin.py <directory with the GLB files>. Writes docs/studies/hands/hand-F.bin and hand-M.bin.
Each hand is made straight and put on the bones of the simulated hand at zero angles (docs/studies/hands/hand-frames.json, from `hand3 frames`):
a point of a finger keeps its place along the finger (as a share of each bone) and round it; the palm follows its knuckles smoothly.
File: 'LHN1', vertices, indices; for each vertex the 24 bytes of LGH1, then the straight hand (3 int16, 1e-5 m, palm frame), share of the hand
against the forearm (u8), 0, four segments (u8: 0 palm, 1 to 12 fingers, 13 to 15 thumb, + 16 for the half bone at its joint) and four weights (u8).
"""
import importlib.util, json, struct, sys
from collections import defaultdict
from pathlib import Path
import numpy as np
from scipy.interpolate import RBFInterpolator
from scipy.spatial.transform import Rotation
sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location('human', Path(__file__).parent/'build-heath-human.py'); human = importlib.util.module_from_spec(spec); spec.loader.exec_module(human)
unit = human.unit
FRAMES = json.loads(Path('docs/studies/hands/hand-frames.json').read_text())
HAND = .191*.957  # length of Ana's hand
# Lengths of the source hands (m, measured), direction of the back of the thumb in the source, and how far the skin lies outside (+) or inside the contact shape.
FORM = {'F': dict(long=.190, thumb=(.75, 0, .65)), 'M': dict(long=.186, thumb=(.85, 0, .5))}
FINGERS = ['Index', 'Middle', 'Ring', 'Pinky']
SHARE = {'Index': (.245, .143, .097), 'Middle': (.266, .170, .108), 'Ring': (.244, .165, .107), 'Pinky': (.204, .117, .093), 'Thumb': (.251, .196, .158)}
CUT = .800  # triangles below this height (rest pose of the source body) belong to the hand
smooth = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))


def subdivide(q, extra, tri, key):
    """One step of Loop subdivision. q: places, extra: columns that go linearly, key: vertices with the same key are one point of the surface."""
    edges, new, ne = {}, [], []
    nb, faces = defaultdict(set), defaultdict(int); opp = defaultdict(list)
    place = {}
    for i, k in enumerate(key): place.setdefault(k, q[i])
    for t in tri:
        k = key[t]
        for a in range(3):
            u, v, w = k[a], k[(a+1) % 3], k[(a+2) % 3]; e = (min(u, v), max(u, v)); faces[e] += 1; opp[e].append(w); nb[u].add(v); nb[v].add(u)
    rim = {v for e, c in faces.items() if c != 2 for v in e}
    even = {}
    for k in nb:
        if k in rim: even[k] = place[k]; continue
        n = len(nb[k]); b = 3/16 if n == 3 else 3/(8*n); even[k] = (1-n*b)*place[k]+b*sum(place[x] for x in nb[k])
    out, n0 = [], len(q)
    for t in tri:
        m = []
        for a in range(3):
            i, j = t[a], t[(a+1) % 3]; e = (min(i, j), max(i, j))
            if e not in edges:
                u, v = key[i], key[j]; s = (min(u, v), max(u, v)); edges[e] = n0+len(new)
                new.append(.375*(place[u]+place[v])+.125*(place[opp[s][0]]+place[opp[s][1]]) if faces[s] == 2 else .5*(place[u]+place[v])); ne.append(.5*(extra[i]+extra[j]))
            m.append(edges[e])
        out += [[t[0], m[0], m[2]], [m[0], t[1], m[1]], [m[2], m[1], t[2]], m]
    return np.concatenate([[even[k] for k in key], new]), np.concatenate([extra, ne]), np.array(out)


def keys(q): return np.unique(np.round(q*2e5).astype(np.int64), axis=0, return_inverse=True)[1].ravel()


def line(name, bones, q, w, back, long):
    """Middle line of a finger from its tip to its first joint, through the middle of the flesh. Gives the four joints and the frame of each bone."""
    share = np.array(SHARE[name])*long; p = [bones[name+str(i)] for i in (1, 2, 3)]; own = q[w > .55]
    d = unit(p[2]-p[1]); tip = own[np.argmax(own@d)]; path = [tip, p[2], p[1], p[0], p[0]+.05*unit(p[0]-p[1])]
    for _ in range(4):
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
        def at(u): return np.array([np.interp(u, s, [x[i] for x in path]) for i in range(3)])
        stops = [.35*share[2], share[2], share[2]+share[1], share[2]+share[1]+share[0]*(.42 if name != 'Thumb' else .3)]; mids = []
        for u in stops:
            c, t = at(u), unit(at(max(0, u-.004))-at(u+.004)); b = unit(back-(back@t)*t); l = np.cross(b, t); near = own[np.abs((own-c)@t) < .006]
            x, y = (near-c)@l, (near-c)@b; mids.append(c+l*(x.max()+x.min())/2+b*(y.max()+y.min())/2)
        t = unit(mids[0]-mids[1]); end = mids[0]+t*((own-mids[0])@t).max(); path = [end, *mids, mids[3]+.05*unit(mids[3]-mids[2])]
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]; total = share.sum()
    joints = [at(total), at(total-share[0]), at(share[2]), at(0)]; rot = []
    for a, b in zip(joints, joints[1:]):
        t = unit(b-a); n = unit(back-(back@t)*t); rot.append(np.stack([np.cross(-t, n), -t, n], 1))
    return joints, rot


def build(form, folder):
    asset, digest = human.SOURCES[form]; J, names, (P, N, W, uv, mat), ind, _ = human.read_asset(folder/(asset+'.glb'), digest); F = FORM[form]
    # The body mesh of build-heath-human.py, for the part of each vertex above the wrist.
    raw = (human.OUT/('heath-human-'+form+'.bin')).read_bytes(); n, m = struct.unpack_from('<II', raw, 4); body = np.frombuffer(raw, np.dtype([('p', '<i2', 4), ('n', 'i1', 4), ('uv', '<f2', 2), ('l', 'u1', 8)]), n, 16); assert n == len(P)
    c = lambda b: sum(J[names.index(s+b)] for s in ['Left', 'Right'])/2; k = .88/(c('UpLeg')[1]-c('Foot')[1]); joint, point = (J-c('UpLeg'))*k, (P-c('UpLeg'))*k; tri = ind.reshape(-1, 3)
    low = (body['p'][:, 1] < CUT*1e4) & (body['l'][:, 4] > 160); verts, tris, base, report = [], [], 0, {}
    for side, sg in (('Right', 1), ('Left', -1)):
        at = lambda b: joint[names.index(side+b)]; wrist = np.array([-.018, .808, sg*(.225 if form == 'F' else .245)]); elbow = np.array([-.021, 1.055, sg*(.215 if form == 'F' else .237)])
        R = Rotation.align_vectors(unit(wrist-elbow), unit(at('Hand')-at('ForeArm')))[0].as_matrix(); flip = np.array([1, 1, sg])
        T = tri[(low & (np.sign(body['p'][:, 3]) == sg))[tri].all(1)]; used, T = np.unique(T, return_inverse=True); T = T.reshape(-1, 3)
        q = ((point[used]-at('Hand'))@R.T)*flip; bones = {b[len(side)+4:]: (R@(at(b[len(side):])-at('Hand')))*flip for b in names if b.startswith(side+'Hand')}
        if sg < 0: T = T[:, ::-1]
        member = np.stack([sum(W[used, names.index(side+'Hand'+f+str(i))] for i in (1, 2, 3, 4)) for f in FINGERS+['Thumb']], 1)
        keep = np.c_[body['p'][used, :3], uv[used], body['l'][used, :5], member, mat[used], body['n'][used, :3]/127*flip]
        q, keep, T = subdivide(q, keep, T, keys(q)); member = keep[:, 10:15]; L = F['long']
        # Direction of the back of the hand from the wrist and the knuckles.
        across = bones['Index1']-bones['Pinky1']; down = (bones['Index1']+bones['Pinky1'])/2; back = unit(np.cross(across, down)); back *= np.sign(back[2]); scale = HAND/L
        seg, mapped, lateral, src, dst = [], [], [], [], []
        for n_, name in enumerate(FINGERS+['Thumb']):
            thumb = name == 'Thumb'; b = unit(np.array(F['thumb'], float)) if thumb else back; js, rot = line(name, bones, q, member[:, n_], b, L); fr = FRAMES[3*n_:3*n_+3]; w = member[:, n_]; own = w > .55
            y = np.stack([(q-js[i])@rot[i] for i in range(3)]); ls = [np.linalg.norm(js[i+1]-js[i]) for i in range(3)]; lt = [f['long'] for f in fr]
            # Smooth share of each bone along the finger; the width of the change is the radius of the joint.
            u = np.zeros(len(q)); z = [1-smooth(-.9*r, .9*r, -(y[i][:, 1])-ls[i]) for i, r in ((0, fr[0]['thick']), (1, fr[1]['thick']))]; share3 = np.stack([z[0], (1-z[0])*z[1], (1-z[0])*(1-z[1])], 1)
            pos = np.zeros_like(q); size = []
            for i in range(3):
                mid = own & (np.abs(-y[i][:, 1]/ls[i]-.55) < .22) & (np.hypot(y[i][:, 0], y[i][:, 2]) < 1.45*fr[i]['thick']); half = [(np.percentile(y[i][mid, a], 97)-np.percentile(y[i][mid, a], 3))/2 for a in (0, 2)]; r = fr[i]['thick']; g = [np.clip(.97*r/h, .7, 1.6) for h in half]; size.append([round(1000*h, 1) for h in half]+[round(1000*r, 1)])
                far = np.hypot(y[i][:, 0]/half[0], y[i][:, 2]/half[1]); fade = 1-smooth(1.2, 2.2, far); x = y[i]*np.c_[1+(g[0]-1)*fade, np.full(len(q), lt[i]/ls[i]), 1+(g[1]-1)*fade]; pos += share3[:, i, None]*(np.array(fr[i]['at'])+x@np.array(fr[i]['r']).reshape(3, 3).T)
            report[side[0]+name] = size; mapped.append(pos); seg.append(share3); lateral.append((share3*np.stack([np.hypot(y[i][:, 0]/size[i][0], y[i][:, 2]/size[i][1])*1000 for i in range(3)], 1)).sum(1))
            r0 = np.array(fr[0]['r']).reshape(3, 3); a = np.array(fr[0]['at'])
            if thumb: # rings of flesh round the whole near bone and the start of the next one
                for i, part in ((0, .15), (0, .5), (0, .85), (1, .3)):
                    for ca, sa in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
                        h = np.array(size[i][:2])/1000; e = np.array([ca*h[0], -part*ls[i], sa*h[1]]); src.append(js[i]+rot[i]@e); dst.append(np.array(fr[i]['at'])+np.array(fr[i]['r']).reshape(3, 3)@(e*[1.05, lt[i]/ls[i], 1.05]))
            else:
                for e in ([0, 0, 0], [0, 0, .008], [0, 0, -.008], [0, -.35*ls[0], 0]): src.append(js[0]+rot[0]@np.array(e)); dst.append(a+r0@(np.array(e)*[1, lt[0]/ls[0], 1.1]))
        for x in (-.02, 0, .02):
            for zz in (-.012, .012):
                for yy in (.03, 0, -.02): p = np.array([x, yy, zz]); src.append(p); dst.append(p*scale)
        palm = RBFInterpolator(np.array(src), np.array(dst)-np.array(src)*scale, kernel='linear', smoothing=1e-4)(q)+q*scale
        # Membership of a finger rises from the web to its middle.
        w5 = np.zeros_like(member); 
        for n_ in range(5):
            i = 3*n_; js = FRAMES[i]; r0 = np.array(js['r']).reshape(3, 3); along = -((mapped[n_]-js['at'])@r0)[:, 1]/js['long']; w5[:, n_] = member[:, n_]*(smooth(-.15, .40, along) if n_ < 4 else smooth(.60, 1.10, along)*(1-smooth(1.3, 2, lateral[4])))
        rest = np.clip(1-w5.sum(1), 0, 1); tot = rest+w5.sum(1); out = (rest[:, None]*palm+sum(w5[:, i, None]*mapped[i] for i in range(5)))/tot[:, None]
        # Smooth the change of place over the mesh between the palm and the fingers.
        kq = keys(q); nk = kq.max()+1; pair = np.unique(np.sort(np.concatenate([kq[T[:, [0, 1]]], kq[T[:, [1, 2]]], kq[T[:, [2, 0]]]]), 1), axis=0); deg = np.bincount(pair.ravel(), minlength=nk)[:, None]; first = np.zeros(nk, int); first[kq] = np.arange(len(q))
        def even(v, k, free): # k rounds of the mean of the neighbours, as far as `free` lets a point go
            x = v[first]; g = free[first][:, None]
            for _ in range(k): n = np.zeros_like(x); np.add.at(n, pair[:, 0], x[pair[:, 1]]); np.add.at(n, pair[:, 1], x[pair[:, 0]]); x = x+g*(n/deg-x)*.7
            return x[kq]
        free = (1-smooth(.75, 1, w5.max(1)))*(1-smooth(-.02, -.008, q[:, 1])); out = q*scale+even(out-q*scale, 12, free)
        W16 = np.zeros((len(q), 32)); W16[:, 0] = rest
        for n_ in range(5):
            for i in range(3): W16[:, 1+3*n_+i] = w5[:, n_]*seg[n_][:, i]
        # Bend: how much of a point follows a bone is taken again from the straight hand, so that a knuckle turns about the simulated joint.
        fingers = np.clip(member[:, :4].sum(1), 0, 1)
        for n_ in range(5):
            fr = FRAMES[3*n_:3*n_+3]; f = w5[:, n_]; r0 = np.array(fr[1]['r']).reshape(3, 3); al = -((out-fr[0]['at'])@np.array(fr[0]['r']).reshape(3, 3))[:, 1]; cut = [0, fr[0]['long'], fr[0]['long']+fr[1]['long']]
            z = [smooth(-1.0*fr[i]['thick'], 1.0*fr[i]['thick'], al-cut[i]) for i in range(3)]; mem = member[:, n_]/np.maximum(1e-6, member.sum(1)+rest*0)*np.clip(member.sum(1), 0, 1)
            if n_ == 4: # the near bone of the thumb moves the flesh round it, less and less toward the palm and the web
                p = (out-fr[0]['at'])@np.array(fr[0]['r']).reshape(3, 3); near = 1-smooth(.8*fr[0]['thick'], fr[0]['thick']+.022, np.hypot(p[:, 0], p[:, 2])); own = smooth(.7, 1.1, -p[:, 1]/fr[0]['long']); f = (1-fingers)*smooth(-.15, .75, -p[:, 1]/fr[0]['long'])*(near*(1-own)+np.maximum(near, member[:, 4])*own)
            a = [f if n_ == 4 else mem*z[0], z[1], z[2]]; full = [a[0]*(1-a[1]), a[0]*a[1]*(1-a[2]), a[0]*a[1]*a[2]]
            for i in range(3): W16[:, 1+3*n_+i] = full[i]
        W16[:, 0] = np.clip(1-W16[:, 1:16].sum(1), 0, 1)
        W16 = even(W16, 4, np.ones(len(q))*.8)
        # Half bones: at the middle of a change between two bones the point follows the bone that has made half of the turn. This keeps the thickness.
        for n_ in range(5):
            for i in range(3):
                a, b_ = (0 if i == 0 else 3*n_+i), 1+3*n_+i; both = 2*np.minimum(W16[:, a], W16[:, b_]) if i or n_ == 4 else 2*np.minimum(np.minimum(W16[:, a], W16[:, b_]), 1); W16[:, a] -= both/2; W16[:, b_] -= both/2; W16[:, 16+b_] += both
        top = np.argsort(-W16, 1)[:, :4]; wt = np.take_along_axis(W16, top, 1); wt = np.round(255*wt/wt.sum(1, keepdims=True)).astype(int); wt[:, 0] += 255-wt.sum(1)
        # Smooth normals of the straight hand.
        fn = np.cross(out[T[:, 1]]-out[T[:, 0]], out[T[:, 2]]-out[T[:, 0]]); nn = np.zeros((nk, 3))
        for a in range(3): np.add.at(nn, kq[T[:, a]], fn)
        hand = 1-smooth(-.045, -.012, q[:, 1])
        # The edge toward the forearm follows the body mesh, and the change goes over some rows of points: no crack.
        e, c = np.unique(np.sort(np.concatenate([kq[T[:, [0, 1]]], kq[T[:, [1, 2]]], kq[T[:, [2, 0]]]]), 1), axis=0, return_counts=True); far = np.full(nk, 99); far[e[c == 1].ravel()] = 0
        for _ in range(6): np.minimum.at(far, pair[:, 0], far[pair[:, 1]]+1); np.minimum.at(far, pair[:, 1], far[pair[:, 0]]+1)
        hand = hand*smooth(0, 4, far[kq].astype(float)); nn = unit(hand[:, None]*unit(nn)[kq]+(1-hand)[:, None]*keep[:, 16:19])
        v = np.zeros(len(q), np.dtype([('p', '<i2', 4), ('n', 'i1', 4), ('uv', '<f2', 2), ('l', 'u1', 8), ('s', '<i2', 3), ('h', 'u1'), ('o', 'u1'), ('g', 'u1', 4), ('w', 'u1', 4)])); assert v.itemsize == 40
        v['p'][:, :3] = np.round(keep[:, :3]); v['p'][:, 3] = sg*(keep[:, 15]+2); v['n'][:, :3] = np.round(127*nn*flip); v['uv'] = keep[:, 3:5]; v['l'][:, :5] = np.round(keep[:, 5:10]); v['l'][:, 5] = 255*(form == 'M'); v['s'] = np.round(out*flip*1e5); v['h'] = np.round(255*hand); v['g'] = top; v['w'] = wt
        verts.append(v); tris.append((T if sg > 0 else T[:, ::-1])+base); base += len(v); print(form, side, len(v), 'vertices', len(T), 'triangles')
    print('  half width, half depth, radius of the shape (mm):', *[k+' '+' '.join('/'.join(str(float(a)) for a in b) for b in v)+';' for k, v in report.items() if k[0] == 'R']); v, t = np.concatenate(verts), np.concatenate(tris).astype('<u4'); path = Path('docs/studies/hands')/('hand-'+form+'.bin'); path.write_bytes(struct.pack('<4sII', b'LHN1', len(v), t.size)+v.tobytes()+t.tobytes()); print(path, path.stat().st_size)


if __name__ == '__main__':
    for f in 'FM': build(f, Path(sys.argv[1]))
