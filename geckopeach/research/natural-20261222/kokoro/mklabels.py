"""The label set: inside values of Kokoro for the texts of mktexts.py, no sound.   python3 mklabels.py <texts.json> <folder> <part> <parts> <minutes>
Writes shards <folder>/<part>-<n>.npz: for each id |d (steps of 25 ms), |f (pitch, 0.1 Hz), |n (energy, 0.01). It goes on where it stopped."""
import json, os, sys, time, numpy as np
from kok import Kokoro
T = json.load(open(sys.argv[1])); d, part, parts, lim = sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), float(sys.argv[5]) * 60; os.makedirs(d, exist_ok=True); K = Kokoro(); I = list(T)[part::parts]; t0 = time.time(); B = 250; new = 0
for a in range(0, len(I), B):
    f = f'{d}/{part}-{a // B:04d}.npz'
    if os.path.exists(f): continue
    if time.time() - t0 > lim: break
    o = {}
    for i in I[a:a + B]: u = K.units(T[i]['phrases']); x, f0, n = K.front(u); o[i + '|d'] = x.astype(np.uint8); o[i + '|f'] = np.round(f0.clip(0, 3000) * 10).astype(np.uint16); o[i + '|n'] = np.round(n.clip(-300, 300) * 100).astype(np.int16)
    np.savez_compressed(f + '.tmp.npz', **o); os.replace(f + '.tmp.npz', f); new += len(o) // 3; print(new, 'texts, %.0f s, processor %.0f s' % (time.time() - t0, time.process_time()), flush=True)
