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
def main():
    p = argparse.ArgumentParser(); p.add_argument('--work', required=True); p.add_argument('--clip', required=True)
    p.add_argument('--shot', required=True); p.add_argument('--step', type=int, default=1); p.add_argument('--minh', type=float, default=0)
    a = p.parse_args(); s = [x for x in json.load(open(f'{a.clip}/shots.json'))['shots'] if x['id'] == a.shot][0]
    out = f'{a.work}/work/raw_{a.shot}.npz'; pic, box, kp = [], [], []; start = s['from']
    if os.path.exists(out):
        z = np.load(out); pic, box, kp = list(z['pic']), list(z['box']), list(z['kp']); start = int(z['next'])
    D = session(f'{a.work}/models/dwpose/yolox_l.onnx'); Q = session(f'{a.work}/models/dwpose/dw-ll_ucoco_384.onnx')
    def save(n):
        np.savez_compressed(out + '.tmp.npz', pic=np.array(pic, int), box=np.array(box, np.float32).reshape(-1, 5), kp=np.array(kp, np.float32).reshape(-1, 4, 65, 3), next=n)
        os.replace(out + '.tmp.npz', out)
    t = time.time()
    while start <= s['to']:
        end = min(start + 20 * a.step - 1, s['to']); F = load(a.work, start, end)
        for k in range(start, end + 1, a.step):
            g = F[k - start]; b = detect(D, g); b = b[(b[:, 3] - b[:, 1]) >= a.minh]
            r = np.concatenate([pose(Q, g, b, shift=sh) for sh in SHIFTS], 1) if len(b) else []
            for i in range(len(b)): pic.append(k); box.append(b[i]); kp.append(r[i])
        start = end + 1; save(start); print(a.shot, start, len(pic), round(time.time() - t), 's', flush=True)
if __name__ == '__main__': main()
