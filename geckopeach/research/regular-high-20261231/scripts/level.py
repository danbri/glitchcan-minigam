"""Depth of single folders at the readers' line, by loudness.   python3 level.py <range-men.json> <m|w> name=<glob> ...    (the slopes and the readers' ranges come from range.py)"""
import glob, json, sys, numpy as np, depth; from multiprocessing import Pool
J = json.load(open(sys.argv[1])); B = np.array(J['line']); P = Pool(2); C = depth.COL.index; ref = J['ref']; print('%-14s' % '' + '   '.join('%-22s' % k for k in J['loudness'] if '0.1' not in k))
print('%-14s' % 'readers' + '   '.join('%5.1f %5.1f %5.1f     ' % tuple(v['readers'][1:4]) for k, v in J['loudness'].items() if '0.1' not in k))
for a in sys.argv[3:]:
    n, g = a.split('=', 1); R = depth.many(sorted(glob.glob(g)), sys.argv[2] == 'm', P); x = np.c_[np.log2(R[:, C('f0')]), np.minimum(np.abs(R[:, C('move')]), 60) / 10, R[:, C('loud')] / 10]; y = np.clip(depth.D(R)[:, :3], -8, 45); o = []
    for k in J['loudness']:
        if '0.1' in k: continue
        lo, band = k.split(' '); lo = int(lo); hi = {-4: 9, -8: -4, -14: -8, -24: -14}[lo]; s = (x[:, 2] * 10 > lo) & (x[:, 2] * 10 <= hi); j = 1 if band == '1-2.5' else 2; h = np.array([ref[0], ref[1], np.median(x[s, 2])]); o.append('%5.1f (%4d)           ' % (np.median(y[s, j] - (x[s] - h) @ B[:, j]), s.sum()))
    print('%-14s' % n + '   '.join(o), flush=True)
