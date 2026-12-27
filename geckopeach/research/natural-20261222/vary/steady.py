"""Steadiness of the periods on V: recordings of the man against voices, from the SOUND (pros/jitter.py periods).   python3 steady.py <folder of say.mjs> ...   (folder/info.json: pulse times)
step = |change of ln T| from period to period (the pitch movement is in it); rest = after a local parabola over 11 periods (the pitch movement is not in it); start = rest of the first measured period of a voiced part"""
import sys, os, json, pickle, numpy as np, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../pros'); import jitter as J; from scipy.signal import resample_poly
W = '/home/user/wt-diff-dl/'; ids = open(W + 'pros/v20.txt').read().split(); D = pickle.load(open(W + 'pros/v20-ref.pkl', 'rb')); VO = set('B D G DX V DH Z ZH JH M N NG L R W Y'.split()); Z = {}
def det(l):
    n = len(l); w = 11
    if n not in Z:
        A = np.zeros((n, n))
        for k in range(n): a = max(0, min(k - 5, n - w)); z = np.arange(a, a + w) - k; A[k, a:a + w] = np.linalg.pinv(np.stack([z * 0 + 1., z, z * z], 1))[0]
        Z[n] = np.eye(n) - A
    return Z[n] @ l
def line(n, R):
    """R: per sentence a list of runs"""
    S = [[np.log(r[:, 1]) for r in q if len(r) >= 14] for q in R]; st = np.concatenate([np.abs(np.diff(l)) for q in S for l in q]) * 100; e = np.concatenate([np.abs(det(l)[5:-5]) for q in S for l in q]) * 100; a = np.array([abs(det(l)[0]) for q in S for l in q]) * 100
    m = [np.mean(np.concatenate([np.abs(np.diff(l)) for l in q])) * 100 for q in S if q]; b = [np.mean(np.concatenate([np.abs(det(l)[5:-5]) for l in q])) * 100 for q in S if q]
    print('%-10s step mean %.2f +- %.2f median %.2f 90%% %.2f | rest mean %.2f +- %.2f median %.2f 90%% %.2f | start median %.2f | %d periods' % (n, np.mean(m), np.std(m) / len(m) ** .5, np.median(st), np.percentile(st, 90), np.mean(b), np.std(b) / len(b) ** .5, np.median(e), np.percentile(e, 90), np.median(a), len(st)))
line('recording', [J.periods(sf.read(f'{W}r3spk/bdl/wav/{i}.wav')[0], D[i]['gci'], D[i]['vo'], rmin=.8) for i in ids])
for d in sys.argv[1:]:
    Q = json.load(open(d + '/info.json')); R = []
    for i in ids:
        x, fs = sf.read(f'{d}/{i}.wav'); x = resample_poly(x, 16000, fs); g = np.array(Q[i]['gci']); v = np.zeros(len(g), int)
        for p, a, b in Q[i]['phones']:
            if p[0] in 'AEIOU' or p in VO: v |= (g >= a) & (g < b)
        R.append(J.periods(x, g, v, rmin=.8))
    line(os.path.basename(d.rstrip('/')), R)
