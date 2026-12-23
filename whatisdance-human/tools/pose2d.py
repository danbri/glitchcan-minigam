#!/usr/bin/env python3
"""Person boxes and 65-point poses for one shot, with four views of each crop (flip x shift).

  python3 pose2d.py --work DIR --clip DATA_DIR --shot s04 [--step 1] [--minh 0]

Writes DIR/work/raw_<shot>.npz (all detections, no identities) and saves every 20 pictures, so
a stopped run continues. Face points are dropped inside common.pose and never saved.
"""
import argparse, json, os, time
import numpy as np
from common import load, session, detect, pose

SHIFTS = ((-5, -4), (5, 4))
def between(a, b):
    """Boxes for a picture between two detected pictures: union of the boxes that match, all others kept."""
    out = []; used = set()
    for p in a:
        best = None
        for j, q in enumerate(b):
            i = np.maximum(0, np.minimum(p[2:4], q[2:4]) - np.maximum(p[:2], q[:2])).prod(); u = (p[2:4] - p[:2]).prod() + (q[2:4] - q[:2]).prod() - i
            if j not in used and i / u > .4 and (best is None or i / u > best[0]): best = (i / u, j)
        if best: q = b[best[1]]; used.add(best[1]); out.append(np.r_[np.minimum(p[:2], q[:2]), np.maximum(p[2:4], q[2:4]), min(p[4], q[4])])
        else: out.append(p)
    return np.array(out + [q for j, q in enumerate(b) if j not in used]).reshape(-1, 5)

def main():
    p = argparse.ArgumentParser(); p.add_argument('--work', required=True); p.add_argument('--clip', required=True)
    p.add_argument('--shot', required=True); p.add_argument('--step', type=int, default=1); p.add_argument('--minh', type=float, default=0)
    p.add_argument('--fast', action='store_true', help='two views (normal and mirrored, shifted) and boxes from every second picture')
    a = p.parse_args(); s = [x for x in json.load(open(f'{a.clip}/shots.json'))['shots'] if x['id'] == a.shot][0]
    out = f'{a.work}/work/raw_{a.shot}.npz'; pic, box, kp = [], [], []; start = s['from']
    if os.path.exists(out):
        z = np.load(out); pic, box, kp = list(z['pic']), list(z['box']), list(z['kp']); start = int(z['next'])
    D = session(f'{a.work}/models/dwpose/yolox_l.onnx'); Q = session(f'{a.work}/models/dwpose/dw-ll_ucoco_384.onnx')
    def save(n):
        np.savez_compressed(out + '.tmp.npz', pic=np.array(pic, int), box=np.array(box, np.float32).reshape(-1, 5), kp=np.array(kp, np.float32).reshape(-1, 2 if a.fast else 4, 65, 3), next=n)
        os.replace(out + '.tmp.npz', out)
    t = time.time()
    while start <= s['to']:
        end = min(start + 20 * a.step - 1, s['to']); F = load(a.work, start, end)
        ks = list(range(start, end + 1, a.step)); det = {k: detect(D, F[k - start]) for i, k in enumerate(ks) if not a.fast or i % 2 == 0 or k == ks[-1]}
        for i, k in enumerate(ks):
            g = F[k - start]; b = det[k] if k in det else between(det[ks[i - 1]], det[ks[i + 1]]); b = b[(b[:, 3] - b[:, 1]) >= a.minh]
            views = [((False,), SHIFTS[0]), ((True,), SHIFTS[1])] if a.fast else [((False, True), x) for x in SHIFTS]
            r = np.concatenate([pose(Q, g, b, flips=fl, shift=sh) for fl, sh in views], 1) if len(b) else []
            for i in range(len(b)): pic.append(k); box.append(b[i]); kp.append(r[i])
        start = end + 1; save(start); print(a.shot, start, len(pic), round(time.time() - t), 's', flush=True)
if __name__ == '__main__': main()
