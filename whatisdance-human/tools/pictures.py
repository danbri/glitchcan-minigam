#!/usr/bin/env python3
"""Inverse telecine: find the clean film pictures in the archive.org video.

  python3 pictures.py --work DIR          (DIR/src/clip.m4v must exist, see fetch.py)

The video weaves 8 film pictures into each 15 video frames (30 fields, odd rows first).
Even rows and odd rows change at different frames. This tool measures both, locks the
15-frame cadence, and writes DIR/work/pictures.json: for each film picture the video frame
that holds both fields of that one picture. The skill whatisdance-human explains why.
"""
import argparse, json, os
import cv2, numpy as np

E = [1, 3, 5, 7, 9, 11, 13, 14]   # diff index (frame i -> i+1) at which even rows change
O = [1, 3, 5, 6, 8, 10, 12, 14]   # the same for odd rows

def measure(path, cache):
    if os.path.exists(cache):
        return np.load(cache)
    c = cv2.VideoCapture(path); prev = None; r = []
    while True:
        ok, f = c.read()
        if not ok: break
        g = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY).astype(np.float32)
        comb = np.abs(g[1:-1] - (g[:-2] + g[2:]) / 2).mean()
        if prev is None: e = o = 0.
        else:
            d = np.abs(g - prev); e = d[0::2].mean(); o = d[1::2].mean()
        r.append((e, o, comb, g.mean(), g.std())); prev = g
    r = np.array(r, np.float32); np.save(cache, r); return r

def main():
    p = argparse.ArgumentParser(); p.add_argument('--work', required=True); a = p.parse_args()
    m = measure(f'{a.work}/src/clip.m4v', f'{a.work}/work/fields.npy'); n = len(m)
    # m[i] holds the change frame i-1 -> i, so diff index d = i-1
    pe = np.zeros(15); po = np.zeros(15); pe[E] = 1; po[O] = 1
    pe = (pe - pe.mean()); po = (po - po.mean())
    le = np.log(m[:, 0] + 1); lo = np.log(m[:, 1] + 1)
    half = 22; score = np.zeros((n, 15))
    for ph in range(15):
        idx = (np.arange(n) - 1 - ph) % 15
        s = pe[idx] * le + po[idx] * lo
        score[:, ph] = np.convolve(s, np.ones(2 * half + 1), 'same')
    # Viterbi over phases, a change of phase is expensive (edits made after the transfer)
    pen = 12.; loc = np.zeros((n, 15))
    for ph in range(15):
        idx = (np.arange(n) - 1 - ph) % 15; loc[:, ph] = pe[idx] * le + po[idx] * lo
    D = loc[0].copy(); back = np.zeros((n, 15), int)
    for i in range(1, n):
        b = D.argmax(); stay = D >= D[b] - pen
        back[i] = np.where(stay, np.arange(15), b); D = np.where(stay, D, D[b] - pen) + loc[i]
    ph = np.zeros(n, int); ph[-1] = D.argmax()
    for i in range(n - 1, 0, -1): ph[i - 1] = back[i, ph[i]]
    # count pictures per field
    ke = ko = 0; rows = []
    Es, Os = set(E), set(O)
    for i in range(n):
        if i:
            d = (i - 1 - ph[i]) % 15
            if ph[i] != ph[i - 1]: ke = ko = max(ke, ko) + 1
            else:
                ke += d in Es; ko += d in Os
        rows.append((ke, ko))
    pics = {}
    for i, (e, o) in enumerate(rows):
        if e == o and (e not in pics or m[i, 2] < m[pics[e], 2]): pics[e] = i
    ks = sorted(pics)
    changes = [int(i) for i in range(1, n) if ph[i] != ph[i - 1]]
    out = dict(video_frames=n, video_fps=29.97, cadence='8 film pictures in 15 video frames, woven fields, odd rows first',
               picture_rate_in_video=29.97 * 8 / 15, phase_changes_at_video_frame=changes,
               pictures=[pics[k] for k in ks])
    json.dump(out, open(f'{a.work}/work/pictures.json', 'w'))
    cl = m[[pics[k] for k in ks], 2]; other = np.setdiff1d(np.arange(n), [pics[k] for k in ks])
    print('pictures', len(ks), 'phase changes', changes, [int(ph[i]) for i in changes])
    print('comb median: chosen', np.median(cl), 'others', np.median(m[other, 2]))
if __name__ == '__main__': main()
