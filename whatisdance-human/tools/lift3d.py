#!/usr/bin/env python3
"""3D estimate of each person of one shot from the clean 2D points.

  python3 lift3d.py --work DIR --clip DATA_DIR --shot s04

1. all 2D points go into the reference picture of the shot (the tripod only turns, so a homography is exact)
2. MotionBERT gives a first depth order (243-frame window, normal and mirrored input)
3. a sparse least-squares fit: reprojection + MotionBERT depth differences + constant bone lengths, the same
   left and right + smooth motion + one ground plane for all persons + feet that stand still in contact
Settings and the reason for each: SKILL.md, "3D". Writes DATA_DIR/pose3d/<shot>_<person>.npz and
DATA_DIR/ground_<shot>.json. Depth from one camera is an estimate.
"""
import argparse, glob, hashlib, json, os
from common import session
import numpy as np
import scipy.sparse as sps
from scipy.linalg import solveh_banded

J = ['left_shoulder','right_shoulder','left_elbow','right_elbow','left_wrist','right_wrist','left_hip','right_hip','left_knee',
     'right_knee','left_ankle','right_ankle','nose','left_ear','right_ear','left_big_toe','right_big_toe','left_heel','right_heel']
SRC = [5,6,7,8,9,10,11,12,13,14,15,16,0,3,4,17,20,19,22]
I = {n: i for i, n in enumerate(J)}
# bone, length as a part of the body height (Drillis and Contini 1966 for the limbs), sigma of the prior on the length (part)
B = [(0,2,.186,'uarm'),(1,3,.186,'uarm'),(2,4,.146,'farm'),(3,5,.146,'farm'),(0,1,.215,'shoulders'),(6,7,.135,'hips'),
     (0,6,.292,'side'),(1,7,.292,'side'),(6,8,.245,'thigh'),(7,9,.245,'thigh'),(8,10,.246,'shank'),(9,11,.246,'shank'),
     (10,15,.115,'ankle_toe'),(11,16,.115,'ankle_toe'),(10,17,.050,'ankle_heel'),(11,18,.050,'ankle_heel'),(15,17,.140,'heel_toe'),(16,18,.140,'heel_toe'),
     (13,14,.088,'ears'),(12,13,.075,'nose_ear'),(12,14,.075,'nose_ear')]
SOFT = {'side': .02, 'hips': .006, 'shoulders': .012}       # metres; trunk and shoulder girdle do bend
MB = {'left_hip':4,'left_knee':5,'left_ankle':6,'right_hip':1,'right_knee':2,'right_ankle':3,'left_shoulder':11,'left_elbow':12,
      'left_wrist':13,'right_shoulder':14,'right_elbow':15,'right_wrist':16,'nose':9}
MBPAIR = [(0,2),(2,4),(1,3),(3,5),(0,1),(6,7),(0,6),(1,7),(6,8),(8,10),(7,9),(9,11),(0,12),(1,12)]

def homog(H, xy):
    q = np.concatenate([xy, np.ones_like(xy[..., :1])], -1) @ H.T; return q[..., :2] / q[..., 2:]

def h36m(x, w):
    """(T,65,2),(T,65) -> (T,17,3) in the MotionBERT joint order"""
    m = lambda a, b: ((x[:, a] + x[:, b]) / 2, np.minimum(w[:, a], w[:, b]))
    hip, sh, ear = m(11, 12), m(5, 6), m(3, 4)
    top = (ear[0] + .6 * (ear[0] - sh[0]), ear[1] * .8); spine = ((hip[0] + sh[0]) / 2, np.minimum(hip[1], sh[1]))
    o = [hip, 12, 14, 16, 11, 13, 15, spine, sh, 0, top, 5, 7, 9, 6, 8, 10]
    o = [(x[:, q], w[:, q]) if isinstance(q, int) else q for q in o]
    return np.concatenate([np.stack([a for a, _ in o], 1), np.stack([b for _, b in o], 1)[..., None]], -1)

def motionbert(sess, h, up=3):
    """Returns (T,17,3) root-relative, in units of the input pixels. up=3: 16 pictures a second -> 48, near the 50 of the training data."""
    T = len(h); t = np.arange(T); tt = np.linspace(0, T - 1, (T - 1) * up + 1)
    g = np.stack([[np.interp(tt, t, h[:, j, c]) for c in range(3)] for j in range(17)]).transpose(2, 0, 1).astype(np.float32)
    lo, hi = np.nanmin(g[..., :2], (0, 1)), np.nanmax(g[..., :2], (0, 1)); hgt = np.median(np.ptp(g[..., 1], 1)); S = max(hgt * 1.4, 1)
    # the body stays near the centre of the picture, as in the training data: follow the pelvis slowly
    from scipy.ndimage import gaussian_filter1d
    c = gaussian_filter1d(g[:, 0, :2], 60, axis=0, mode='nearest'); g[..., :2] = (g[..., :2] - c[:, None]) / S * 2
    n = len(g); out = np.zeros((n, 17, 3)); W = np.zeros(n); win = np.hanning(245)[1:-1] + 1e-3
    FL = [0,4,5,6,1,2,3,7,8,9,10,14,15,16,11,12,13]
    for s in (range(0, max(n - 243, 0) + 121, 121) if n > 243 else [0]):
        s = min(s, max(n - 243, 0)); ix = np.clip(np.arange(s, s + 243), 0, n - 1); a = g[ix]
        b = a[:, FL].copy(); b[..., 0] *= -1
        ra = sess.run(None, {'input': a[None]})[0][0]; rb = sess.run(None, {'input': b[None]})[0][0][:, FL]; rb[..., 0] *= -1
        r = (ra + rb) / 2; r = r - r[:, :1]
        k = np.arange(s, s + 243) < n; out[ix[k]] += r[k] * win[k, None, None]; W[ix[k]] += win[k]
    out = (out / W[:, None, None])[::up]; a = g[::up]
    # scale of the output against the input picture coordinates
    p = (a[:, 1:, :2] - a[:, :1, :2]); q = out[:, 1:, :2]; w = a[:, 1:, 2:]; sc = (p * q * w).sum() / (q * q * w).sum()
    r2 = 1 - (w * (p - sc * q) ** 2).sum() / (w * p ** 2).sum()
    return out * sc * S / 2, r2, sc

def solve(uv, w, mb, f, cc, H0, plane, contact, X0=None, L0=None, iters=25, pull=()):
    """uv (T,19,2) nan = no data. mb (T,19,3) or nan, pixels, root-relative. Returns X (T,19,3) camera metres."""
    T, N = w.shape; ok = np.isfinite(uv[..., 0]) & (w > 0); L = L0 or {n: v * H0 for _, _, v, n in B}
    ppm = None
    if X0 is None:
        # start: depth from the picture size of the trunk and legs in the MotionBERT pose
        s3 = np.zeros(T)
        for t in range(T):
            r = [np.linalg.norm(mb[t, a] - mb[t, b]) / (v * H0) for a, b, v, n in B if n in ('uarm', 'farm', 'thigh', 'shank', 'side') and np.isfinite(mb[t, [a, b]]).all()]
            s3[t] = np.median(r) if r else np.nan
        g = np.isfinite(s3); s3 = np.interp(np.arange(T), np.where(g)[0], s3[g])
        from scipy.ndimage import median_filter, gaussian_filter1d
        s3 = gaussian_filter1d(median_filter(s3, 15, mode='nearest'), 5, mode='nearest'); Z = f / s3
        X = np.zeros((T, N, 3)); c = np.nanmean(np.where(ok[..., None], uv, np.nan), 1)
        for k in (0, 1): q = np.isfinite(c[:, k]); c[:, k] = np.interp(np.arange(T), np.where(q)[0], c[q, k])      # pictures with no data at all
        for t in range(T):
            for j in range(N):
                d = mb[t, j, 2] / s3[t] if np.isfinite(mb[t, j, 2]) else (X[t, 10 + (j in (16, 18)), 2] - Z[t] if j > 14 else 0)
                p = uv[t, j] if ok[t, j] else c[t]; X[t, j, 2] = Z[t] + d; X[t, j, :2] = (p - cc) * X[t, j, 2] / f
    else: X = X0.copy()
    n = T * N * 3; id3 = lambda t, j: (t * N + j) * 3; lam = 1e-3; tt = np.arange(T); lens = []
    for it in range(iters):
        R, C, V, res = [], [], [], []; nr = 0
        def add(cols, vals, r):       # cols, vals (m,k)  r (m)
            nonlocal nr
            m, k = cols.shape; R.append(np.repeat(np.arange(nr, nr + m), k)); C.append(cols.ravel()); V.append(vals.ravel()); res.append(r); nr += m
        t, j = np.where(ok); P = X[t, j]; b = id3(t, j); d = f * P[:, :2] / P[:, 2:] + cc - uv[t, j]
        e = np.hypot(*d.T); sg = np.sqrt(w[t, j]) / 2.0 / np.sqrt(1 + (e / 8) ** 2)     # 2 px, Cauchy at 8 px
        for a in (0, 1): add(np.stack([b + a, b + 2], 1), np.stack([f / P[:, 2], -f * P[:, a] / P[:, 2] ** 2], 1) * sg[:, None], d[:, a] * sg)
        for a, c in MBPAIR:            # depth differences, 7 cm
            q = (mb[:, c, 2] - mb[:, a, 2]) * (np.nanmean(X[:, :12, 2], 1)) / f; g = np.isfinite(q); tg = tt[g]
            r = X[tg, c, 2] - X[tg, a, 2] - q[g]; s = 1 / .07 / np.sqrt(1 + (r / .2) ** 2)
            add(np.stack([id3(tg, c) + 2, id3(tg, a) + 2], 1), np.stack([s, -s], 1), r * s)
        lens = {}
        for a, c, v, nme in B: lens.setdefault(nme, []).append(np.linalg.norm(X[:, a] - X[:, c], axis=1)[ok[:, a] & ok[:, c]])
        if it > 3:
            for nme, v in lens.items():
                v = np.concatenate(v); pr = [q[2] for q in B if q[3] == nme][0] * H0
                if len(v) > 10: m = np.median(v); L[nme] = float(np.clip((m * 1. + pr * .6) / 1.6, .8 * pr, 1.2 * pr))
        for a, c, v, nme in B:
            D = X[:, a] - X[:, c]; l = np.linalg.norm(D, axis=1) + 1e-9; s = 1 / (SOFT.get(nme, .004) * max(1, 6 - it)); u = D / l[:, None] * s
            add(np.concatenate([id3(tt, a)[:, None] + np.arange(3), id3(tt, c)[:, None] + np.arange(3)], 1), np.concatenate([u, -u], 1), (l - L[nme]) * s)
        for tp, jp, zp in pull:        # hands that hold each other: same depth, 4 cm
            add((id3(tp, jp) + 2)[:, None], np.full((len(tp), 1), 25.), (X[tp, jp, 2] - zp) * 25)
        for a in range(3):             # smooth: second difference 5 cm across, 2 cm in depth
            s = 1 / (.05 if a < 2 else .02); tm = np.repeat(tt[1:-1], N); jj = np.tile(np.arange(N), T - 2); c = id3(tm, jj) + a
            add(np.stack([c - 3 * N, c, c + 3 * N], 1), np.tile([s, -2 * s, s], (len(c), 1)), (X[tm - 1, jj, a] - 2 * X[tm, jj, a] + X[tm + 1, jj, a]) * s)
        F = np.cross(X[:, 7] - X[:, 6], (X[:, 6] + X[:, 7] - X[:, 0] - X[:, 1])); F /= np.linalg.norm(F, axis=1, keepdims=True) + 1e-9   # pelvis forward
        for hp, kn, an, to in ((6, 8, 10, 15), (7, 9, 11, 16)):      # a knee does not bend backward (one-sided, 1 cm)
            q = ((X[:, to] - X[:, an]) * F).sum(1) - .04; g = q < 0; tg = tt[g]      # toes point forward of the pelvis plane, turn-out allowed
            if g.any(): add(np.concatenate([id3(tg, v)[:, None] + np.arange(3) for v in (to, an)], 1), np.concatenate([F[g], -F[g]], 1) * 50, q[g] * 50)
            G = F + .7 * (X[:, to] - X[:, an]) / (np.linalg.norm(X[:, to] - X[:, an], axis=1, keepdims=True) + 1e-9); G /= np.linalg.norm(G, axis=1, keepdims=True) + 1e-9
            q = ((X[:, kn] - (X[:, hp] + X[:, an]) / 2) * G).sum(1) - .005; g = q < 0; tg = tt[g]
            if g.any(): add(np.concatenate([id3(tg, v)[:, None] + np.arange(3) for v in (kn, hp, an)], 1), np.concatenate([G[g], -G[g] / 2, -G[g] / 2], 1) * 100, q[g] * 100)
        if plane is not None:
            nn, h = plane              # nn: up in camera axes; height of P = nn.P + h
            for q in (10, 11, 15, 16, 17, 18):
                off = .075 * H0 / 1.6 if q in (10, 11) else .015; hh = X[:, q] @ nn + h - off
                s = np.where(contact[:, (q % 2 if q < 12 else (q - 15) % 2)], 1 / .012, np.where(hh < 0, 1 / .02, 0)); g = s > 0
                add(id3(tt[g], q)[:, None] + np.arange(3), nn[None] * s[g, None], hh[g] * s[g])
            # balance: in contact the body mass stays over the feet in depth, 10 cm (a picture shows no lean toward the camera)
            fw = np.array([0, 0, 1.]) - nn * nn[2]; fw /= np.linalg.norm(fw); k = contact.sum(1); tg = tt[k > 0]
            if len(tg):
                wa = contact[tg] / k[tg, None]; cj = [6, 7, 0, 1, 10, 11]; cw = np.concatenate([np.tile([.3, .3, .2, .2], (len(tg), 1)), -wa], 1)
                add(np.concatenate([id3(tg, v)[:, None] + np.arange(3) for v in cj], 1), (cw[..., None] * fw).reshape(len(tg), -1) * 10, np.einsum('tj,tj->t', cw, X[tg][:, cj] @ fw) * 10)
            for side in (0, 1):
                cs = contact[:, side]; g = np.where(cs[1:] & cs[:-1])[0] + 1
                for q in (10 + side, 15 + side, 17 + side):
                    for a in range(3): add(np.stack([id3(g, q) + a, id3(g - 1, q) + a], 1), np.tile([1 / .012, -1 / .012], (len(g), 1)), (X[g, q, a] - X[g - 1, q, a]) / .012)
        r = np.concatenate(res); A = sps.csr_matrix((np.concatenate(V), (np.concatenate(R), np.concatenate(C))), (nr, n))
        M = (A.T @ A + sps.identity(n) * max(lam, 10. / (1 + it) ** 2)).tocoo(); u = 9 * N; k = (M.col >= M.row) & (M.col - M.row < u)
        ab = np.zeros((u, n)); ab[u - 1 + M.row[k] - M.col[k], M.col[k]] = M.data[k]
        dx = np.clip(solveh_banded(ab, -(A.T @ r), overwrite_ab=True, check_finite=False), -.3, .3)
        X += dx.reshape(T, N, 3); X[..., 2] = np.maximum(X[..., 2], .5)
        if np.abs(dx).max() < 1e-4 and it > 8: break
    return X, L

def main():
    p = argparse.ArgumentParser(); p.add_argument('--work', required=True); p.add_argument('--clip', required=True); p.add_argument('--shot', required=True); a = p.parse_args()
    cam = json.load(open(f'{a.clip}/cameras.json')); sc = cam['shots'][a.shot]; f = sc['focal_px']; cc = np.array([320., 240.])
    H = np.load(f'{a.work}/work/cam_{a.shot}.npz'); S = session(f'{a.work}/models/motionbert/motionbert_3d_243.onnx'); os.makedirs(f'{a.clip}/pose3d', exist_ok=True)
    fx = json.load(open(f'{a.clip}/fixes.json')).get(a.shot, {}); people = {}
    for fn in sorted(glob.glob(f'{a.clip}/pose2d/{a.shot}_*.npz')):
        z = np.load(fn); name = fn[:-4].split('_')[-1]; pic = z['picture'].astype(int); r = fx.get('range3d', {}).get(name)
        if fx.get('range3d') is not None and r is None: continue
        g = (pic >= r[0]) & (pic <= r[1]) if r else np.ones(len(pic), bool); pic = pic[g]
        x = z['clean_xy'][g].astype(float); fl = z['clean_flag'][g]; w = np.where(fl > 0, np.clip(z['raw_score'][g].astype(float), .2, 1), 0) * np.where(fl == 2, .4, 1) * np.array([0, 1, .5, .05])[z['level'][g]]
        for i, k in enumerate(pic):
            h = H['H'][k - int(H['start'])]
            if np.isfinite(h).all(): x[i] = homog(np.linalg.inv(h), x[i])
            else: w[i] = 0; x[i] = np.nan
        # for MotionBERT only: gaps are bridged and get confidence 0
        xi = x.copy(); t = np.arange(len(pic))
        for j in range(65):
            for c in range(2):
                q = np.isfinite(x[:, j, c]); xi[:, j, c] = np.interp(t, t[q], x[q, j, c]) if q.sum() > 1 else np.nanmean(x[..., c])
        inp = h36m(xi, w); key = f'{a.work}/work/mb_{a.shot}_{name}_{hashlib.md5(inp.astype(np.float32).tobytes()).hexdigest()[:10]}.npz'
        if os.path.exists(key): c_ = np.load(key); mb, r2, scl = c_['mb'], float(c_['r2']), float(c_['scl'])
        else: mb, r2, scl = motionbert(S, inp); np.savez(key, mb=mb, r2=r2, scl=scl)
        m = np.full((len(pic), 19, 3), np.nan)
        for n, q in MB.items(): m[:, I[n]] = mb[:, q]
        people[name] = dict(pic=pic, uv=x[:, SRC], w=w[:, SRC], lev=z['level'][g][:, SRC], mb=m, mb0=m, r2=r2, H0=fx.get('height', {}).get(name, 1.62)); print(name, len(pic), 'MotionBERT picture fit r2 %.3f scale %.2f' % (r2, scl), flush=True)
    if not people: return print('range3d is empty: no 3D for this shot')
    for n, q in people.items():
        q['X'], q['L'] = solve(q['uv'], q['w'], q['mb'], f, cc, q['H0'], None, None)
    # contact: the foot is slow in the reference picture and is low; ground plane: through the contact points of all persons
    def contacts(q, plane):
        T = len(q['pic']); c = np.zeros((T, 2), bool)
        for s in (0, 1):
            v = np.linalg.norm(np.gradient(q['X'][:, [10 + s, 15 + s]], axis=0)[..., :2], axis=-1).min(1); seen = (q['w'][:, [10 + s, 15 + s]] > 0).any(1)
            low = np.ones(T, bool) if plane is None else (q['X'][:, 10 + s] @ plane[0] + plane[1]) < .16
            k = (v < .022) & seen & low; k = k & (np.r_[False, k[:-1]] | np.r_[k[1:], False]); c[:, s] = k
        return c
    def ground(cs):
        pt = np.concatenate([np.concatenate([q['X'][c[:, s], 10 + s] for s in (0, 1)]) for q, c in zip(people.values(), cs)])
        if 'tilt_deg' in sc and sc['tilt_deg'] is not None:
            th = np.radians(sc['tilt_deg']); nn = np.array([0, -np.cos(th), -np.sin(th)])
        else:
            nn = np.array([0, -1., 0]); W = np.ones(len(pt))
            for _ in range(30):
                A = np.c_[pt[:, 0] * 0, pt[:, 2], np.ones(len(pt))][:, 1:]; so = np.linalg.lstsq(A * W[:, None], pt[:, 1] * W, rcond=None)[0]; e = pt[:, 1] - A @ so; W = 1 / np.sqrt(1 + (e / .04) ** 2)
            nn = np.array([0, -1, so[0]]) / np.hypot(1, so[0])
        h = -np.median(pt @ nn) + .075; return (nn, h), pt
    # MotionBERT leans every body 12 to 16 degrees toward the camera (its training cameras looked down). One pitch
    # angle for each person and shot, measured on the tall pictures of its own output, removes that lean.
    def lean(q, nn):
        X = q['mb0']; v = (X[:, 0] + X[:, 1] - X[:, 10] - X[:, 11]) / 2; tall = -v[:, 1] > .9 * np.percentile(-v[:, 1], 95)
        fw = np.array([0, 0, 1.]) - nn * nn[2]; fw /= np.linalg.norm(fw); return np.degrees(np.arctan2(np.median((v @ fw)[tall]), np.median((v @ nn)[tall])))
    def pitch(m, deg): c, s = np.cos(np.radians(deg)), np.sin(np.radians(deg)); o = m.copy(); o[..., 2] = c * m[..., 2] + s * m[..., 1]; return o
    plane = None
    for rnd in range(5):
        cs = [contacts(q, plane) for q in people.values()]; plane, pt = ground(cs)
        cs = [contacts(q, plane) for q in people.values()]
        for q in people.values():
            q['pitch'] = lean(q, plane[0]); q['mb'] = pitch(q['mb0'], q['pitch'])
        print('lean removed, degrees', [round(float(q['pitch']), 1) for q in people.values()])
        for q, c in zip(people.values(), cs): q['X'], q['L'] = solve(q['uv'], q['w'], q['mb'], f, cc, q['H0'], plane, c, q['X'], q['L'], 12); q['c'] = c
        print('round', rnd, 'tilt %.2f deg, camera height %.2f m' % (np.degrees(np.arctan2(-plane[0][2], -plane[0][1])), plane[1]), 'contact spread cm %.1f' % (100 * np.std(pt @ plane[0])), flush=True)
    nn, h = plane; zf = np.array([0, 0, 1.]); fwd = zf - nn * (zf @ nn); fwd /= np.linalg.norm(fwd); Rw = np.stack([np.cross(nn, -fwd), nn, -fwd])
    json.dump(dict(up_in_camera=nn.round(5).tolist(), camera_height_m=round(float(h), 3), tilt_deg_down=round(float(np.degrees(np.arctan2(-nn[2], -nn[1]))), 2), focal_px=f,
        camera_to_world=Rw.round(6).tolist(), note='world = camera_to_world @ X_camera + (0, camera_height, 0); y up, z toward the camera, metres under the assumed body heights'), open(f'{a.clip}/ground_{a.shot}.json', 'w'), indent=1)
    def save(folder, extra={}):
        for n, q in people.items():
            X = q['X']; e = np.hypot(*np.moveaxis(f * X[..., :2] / X[..., 2:] + cc - q['uv'], -1, 0)); e[(q["w"] <= 0) | (q["lev"] == 3)] = np.nan
            W_ = X @ Rw.T + np.array([0, h, 0]); sup = np.isfinite(e) & (q['lev'] < 3)
            bl = {nme: [float(np.std(np.linalg.norm(X[:, a_] - X[:, c_], axis=1))) for a_, c_, _, m in B if m == nme] for nme in q['L']}
            sl = [np.linalg.norm(np.diff(W_[:, 10 + s, [0, 2]], axis=0), axis=1)[q['c'][1:, s] & q['c'][:-1, s]] for s in (0, 1)]; sl = np.concatenate(sl)
            st = dict(reprojection_px_median=float(np.nanmedian(e[:, :12])), reprojection_px_p90=float(np.nanpercentile(e[:, :12], 90)), bone_std_mm_max=1000 * max(max(v) for k, v in bl.items() if k not in SOFT),
                      foot_slide_mm_per_picture=float(1000 * np.median(sl)) if len(sl) else None, depth_pitch_correction_deg=float(q['pitch']), contact_share=float(q['c'].any(1).mean()), motionbert_picture_r2=float(q['r2']), assumed_height_m=q['H0'], bone_lengths_m={k: round(v, 4) for k, v in q['L'].items()}, **extra.get(n, {}))
            print(n, {k: (round(v, 2) if isinstance(v, float) else v) for k, v in st.items()}, flush=True)
            np.savez_compressed(f'{a.clip}/{folder}/{a.shot}_{n}.npz', picture=q['pic'].astype(np.int16), names=np.array(J), xyz=W_.astype(np.float32).round(4), supported=sup, level=q['lev'], contact=q['c'], stats=json.dumps(st))
    save('pose3d')
    if fx.get('touch'):                # a second version in which holding hands meet
        old = {n: q['X'].copy() for n, q in people.items()}; w3 = lambda n, side, k0, k1: (np.where((people[n]['pic'] >= k0) & (people[n]['pic'] <= k1))[0], I[side + '_wrist'])
        for rnd in range(10):
            z = []
            for p0, s0, p1, s1, k0, k1 in fx['touch']:
                (t0, j0), (t1, j1) = w3(p0, s0, k0, k1), w3(p1, s1, k0, k1); m = (people[p0]['X'][t0, j0, 2] + people[p1]['X'][t1, j1, 2]) / 2; z += [(p0, t0, j0, m), (p1, t1, j1, m)]
            for n, q in people.items(): q['X'], q['L'] = solve(q['uv'], q['w'], q['mb'], f, cc, q['H0'], plane, q['c'], q['X'], q['L'], 8, [(t, j, m) for p_, t, j, m in z if p_ == n])
        ex = {}
        for n, q in people.items():
            d = np.linalg.norm(q['X'] - old[n], axis=2); k = np.zeros(len(d), bool)
            for r in fx['touch']:
                if n in (r[0], r[2]): k |= (q['pic'] >= r[4]) & (q['pic'] <= r[5])
            if k.any(): ex[n] = dict(moved_cm_during_touch={J[j]: round(float(100 * np.median(d[k, j])), 1) for j in range(12)}, moved_cm_other_pictures=round(float(100 * np.median(d[~k][:, :12])), 1)); print(n, ex[n])
        os.makedirs(f'{a.clip}/pose3d_touch', exist_ok=True); save('pose3d_touch', ex)
if __name__ == '__main__': main()
