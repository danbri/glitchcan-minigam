#!/usr/bin/env python3
"""Join detections into persons with stable anonymous ids, then clean the 2D points.

  python3 track.py --work DIR --clip DATA_DIR --shot s04

Reads DIR/work/raw_<shot>.npz and DATA_DIR/fixes.json (hand-written identity fixes, see SKILL.md).
Writes DATA_DIR/pose2d/<shot>_<person>.npz (raw and clean, schema in SCHEMA.md).
Without a "persons" entry in fixes.json it only prints the automatic tracks.
"""
import argparse, json, os
import numpy as np
from scipy.optimize import linear_sum_assignment
from common import NAMES65, FLIP, pictures, VIDEO_FPS

MAXGAP = 4      # longest gap that is filled, film pictures (0.25 s)
MINSCORE = 0.30

def fuse(kp):
    """(4 views, 65, 3) -> position, score, spread (px, rms of the views around the fused point)."""
    w = np.clip(kp[..., 2], 0.02, None); med = np.median(kp[..., :2], 0)
    d = np.hypot(*np.moveaxis(kp[..., :2] - med, -1, 0)); w2 = w / (1 + (d / 4) ** 2)
    xy = (kp[..., :2] * w2[..., None]).sum(0) / w2.sum(0)[..., None]
    sp = np.sqrt(((kp[..., :2] - xy) ** 2).sum(-1).mean(0))
    return xy, kp[..., 2].mean(0), sp

def autotrack(pic, box, xy, sc, step):
    tracks = []; tid = np.full(len(pic), -1)
    for k in np.unique(pic):
        ids = np.where(pic == k)[0]; act = [t for t in range(len(tracks)) if k - pic[tracks[t]] <= 8 * step]
        if act:
            C = np.zeros((len(ids), len(act)))
            for i, a in enumerate(ids):
                for j, t in enumerate(act):
                    b = tracks[t]; w = np.minimum(sc[a, :17], sc[b, :17]); w = np.where(w > .3, w, 0)
                    h = np.sqrt(np.prod(box[a, 2:4] - box[a, :2])); dist = np.hypot(*(xy[a, :17] - xy[b, :17]).T)
                    C[i, j] = (np.minimum(dist, h) * w).sum() / max(w.sum(), 1e-6) / h if w.sum() > 1 else 1
            for i, j in zip(*linear_sum_assignment(C)):
                if C[i, j] < .3: tid[ids[i]] = act[j]; tracks[act[j]] = ids[i]
        for a in ids:
            if tid[a] < 0: tid[a] = len(tracks); tracks.append(a)
    return tid

def unswap(xy, sc, idx):
    """Viterbi over (as given, mirrored) for one group of left points; returns the mirrored flags."""
    T = len(xy); L = np.array(idx); R = FLIP[L]; best = np.zeros((T, 2)); bk = np.zeros((T, 2), int); last = [None, None]
    def g(t, s): return np.concatenate([xy[t, R], xy[t, L]]) if s else np.concatenate([xy[t, L], xy[t, R]])
    ok = [np.isfinite(xy[t][np.r_[L, R]]).all() for t in range(T)]; p = None
    for t in range(T):
        prior = np.array([0, 3.0])          # px per point against the model's own answer
        if not ok[t]: 
            if t: best[t] = best[t - 1]; bk[t] = [0, 1]
            continue
        if p is None: best[t] = prior; bk[t] = [0, 1]
        else:
            for s in (0, 1):
                c = [best[t - 1, q] + min(np.hypot(*(g(t, s) - g(p, q)).T).mean(), 25) for q in (0, 1)]
                bk[t, s] = int(np.argmin(c)); best[t, s] = min(c) + prior[s]
        p = t
    s = int(best[-1].argmin()); f = np.zeros(T, bool)
    for t in range(T - 1, -1, -1): f[t] = s; s = bk[t, s]
    return f & np.array(ok)

def clean(xy, sc, sp, size):
    """flag: 0 no data, 1 measured, 2 filled over a short gap. Local weighted quadratic, window +-2."""
    T, J = sc.shape; out = np.full((T, J, 2), np.nan, np.float32); flag = np.zeros((T, J), np.uint8); t = np.arange(T)
    for j in range(J):
        ok = np.isfinite(xy[:, j, 0]) & (sc[:, j] > MINSCORE) & (sp[:, j] < .045 * size)
        # single-picture spikes: far from the median of the neighbours while these agree with each other
        for i in range(1, T - 1):
            if ok[i - 1] and ok[i] and ok[i + 1]:
                a, b, c = xy[i - 1, j], xy[i, j], xy[i + 1, j]
                if np.hypot(*(b - (a + c) / 2)) > .06 * size and np.hypot(*(b - (a + c) / 2)) > 1.5 * np.hypot(*(a - c)): ok[i] = False
        g = np.where(ok)[0]
        if len(g) < 3: continue
        prev = np.searchsorted(g, t, 'right') - 1; nxt = np.searchsorted(g, t, 'left')
        for i in t:
            if not ok[i]:
                if prev[i] < 0 or nxt[i] >= len(g) or g[nxt[i]] - g[prev[i]] - 1 > MAXGAP: continue
            r = 2 if ok[i] else MAXGAP
            n = np.where(ok[max(0, i - r):i + r + 1])[0] + max(0, i - r); d = n - i
            w = sc[n, j] / (1 + (sp[n, j] / (.01 * size)) ** 2) * np.exp(-.5 * (d / 1.1) ** 2 if ok[i] else -.5 * (d / 2.) ** 2)
            deg = 2 if len(n) >= 4 and d.min() < 0 < d.max() else (1 if len(n) >= 3 else 0)
            A = np.stack([d ** q for q in range(deg + 1)], 1).astype(float); sw = np.sqrt(w)[:, None]
            out[i, j] = np.linalg.lstsq(A * sw, xy[n, j] * sw, rcond=None)[0][0] if not (ok[i] and deg == 0) else xy[i, j]
            flag[i, j] = 1 if ok[i] else 2
    return out, flag

def warp(M, x):
    q = np.einsum('tij,tpj->tpi', M, np.concatenate([x, np.ones_like(x[..., :1])], -1)); return (q[..., :2] / q[..., 2:]).astype(np.float32)

def main():
    p = argparse.ArgumentParser(); p.add_argument('--work', required=True); p.add_argument('--clip', required=True)
    p.add_argument('--shot', required=True); p.add_argument('--list', action='store_true'); a = p.parse_args()
    z = np.load(f'{a.work}/work/raw_{a.shot}.npz'); pic, box, kp = z['pic'], z['box'], z['kp']
    f = [fuse(k) for k in kp]; xy = np.array([q[0] for q in f]); sc = np.array([q[1] for q in f]); sp = np.array([q[2] for q in f])
    step = int(np.diff(np.unique(pic)).min()); tid = autotrack(pic, box, xy, sc, step)
    np.save(f'{a.work}/work/tid_{a.shot}.npy', tid)
    fx = json.load(open(f'{a.clip}/fixes.json')).get(a.shot, {}) if os.path.exists(f'{a.clip}/fixes.json') else {}
    if a.list or 'persons' not in fx:
        for t in range(tid.max() + 1):
            q = np.where(tid == t)[0]
            if len(q) >= 5: print(f't{t}: {pic[q[0]]}-{pic[q[-1]]} n={len(q)} x {xy[q[0],:17,0].mean():.0f}->{xy[q[-1],:17,0].mean():.0f} h {np.median(box[q,3]-box[q,1]):.0f} score {sc[q,:17].mean():.2f}')
        return
    P = pictures(a.work); os.makedirs(f'{a.clip}/pose2d', exist_ok=True)
    for person, segs in fx['persons'].items():
        rows = {}
        for t, k0, k1 in segs:
            for q in np.where(tid == t)[0]:
                if k0 <= pic[q] <= k1: rows[int(pic[q])] = q
        k0, k1 = min(rows), max(rows); T = k1 - k0 + 1
        X = np.full((T, 65, 2), np.nan, np.float32); S = np.zeros((T, 65), np.float32); U = np.full((T, 65), np.nan, np.float32); B = np.full((T, 5), np.nan, np.float32)
        for k, q in rows.items(): X[k - k0], S[k - k0], U[k - k0], B[k - k0] = xy[q], sc[q], sp[q], box[q]
        size = float(np.nanmedian(B[:, 3] - B[:, 1])) if 'size' not in fx else fx['size']
        C, CS, CU = X.copy(), S.copy(), U.copy()
        legs = [11, 13, 15, 17, 18, 19]; arms = [5, 7, 9] + list(range(23, 44))
        # forced ranges first (seen by eye), then the automatic test
        for part, r0, r1 in fx.get('mirror', {}).get(person, []):
            L = np.array({'legs': legs, 'arms': arms, 'body': legs + arms + [1, 3]}[part]); R = FLIP[L]
            for k in range(max(r0, k0), min(r1, k1) + 1):
                for M in (C, CS, CU): M[k - k0][np.r_[L, R]] = M[k - k0][np.r_[R, L]]
        sw = unswap(C, CS, legs[1:]); 
        for k in np.where(sw)[0]:
            L = np.array(legs[1:]); R = FLIP[L]
            for M in (C, CS, CU): M[k][np.r_[L, R]] = M[k][np.r_[R, L]]
        for r in fx.get('drop', {}).get(person, []):   # [first point, last point, first picture, last picture]
            CS[max(r[2] - k0, 0):r[3] - k0 + 1, r[0]:r[1] + 1] = 0
        # the film moves about 1 px in the gate and the tripod turns: clean in the reference picture, then map back
        cam = f'{a.work}/work/cam_{a.shot}.npz'
        if os.path.exists(cam):
            z_ = np.load(cam); M = z_['H'][np.arange(k0, k1 + 1) - int(z_['start'])]; good = np.isfinite(M).all((1, 2)); M[~good] = np.eye(3)
            cl, flag = clean(warp(np.linalg.inv(M), C), CS * good[:, None], CU, size); cl = warp(M, cl); flag[~good] = 0; cl[~good] = np.nan
        else: cl, flag = clean(C, CS, CU, size)
        # hidden: points under a skirt or behind a person are guesses of the model even with a good score
        # level: 0 no point, 1 seen, 2 inferred under cloth or behind an edge that is seen, 3 guess (nothing seen)
        lev = np.ones((T, 65), np.uint8)
        for v, nme in ((2, 'inferred'), (3, 'guess')):
            for r in fx.get(nme, {}).get(person, []): lev[max(r[2] - k0, 0):max(r[3] - k0 + 1, 0), r[0]:r[1] + 1] = v
        edge = (cl[..., 0] < 4) | (cl[..., 0] > 636) | (cl[..., 1] < 4) | (cl[..., 1] > 474); lev[edge] = 3      # outside the picture: the model invents these
        lev[flag == 0] = 0
        n = np.arange(k0, k1 + 1)
        np.savez_compressed(f'{a.clip}/pose2d/{a.shot}_{person}.npz', picture=n.astype(np.int16), video_frame=np.array([P[k] for k in n], np.int16),
            video_time=np.array([P[k] / VIDEO_FPS for k in n], np.float32), names=np.array(NAMES65), box=B.astype(np.float16),
            raw_xy=np.round(X * 8) / 8, raw_score=S.astype(np.float16), raw_spread=U.astype(np.float16),
            clean_xy=np.round(cl * 8) / 8, clean_flag=flag, level=lev, leg_mirror_fixed=sw)
        b = slice(0, 17); print(person, f'{k0}-{k1}', 'found', len(rows), 'of', T, 'size', round(size), 'legs mirrored', int(sw.sum()),
            'body: seen %.2f inferred %.2f guess %.2f none %.2f; feet seen %.2f; hands seen %.2f;' % (*[(lev[:, :17] == v).mean() for v in (1, 2, 3, 0)], (lev[:, 17:23] == 1).mean(), (lev[:, 23:] == 1).mean()),
            'filled %.3f' % (flag[:, :17] == 2).mean(), 'spread px %.2f' % np.nanmedian(U[:, :17]),
            'smooth residual px %.2f' % np.nanmedian(np.hypot(*np.moveaxis((C - cl)[:, :17], -1, 0))))
if __name__ == '__main__': main()
