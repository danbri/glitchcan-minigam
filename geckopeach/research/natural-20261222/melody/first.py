"""How irregular are the first periods of a voiced part, in the sound? Recordings of V against folders of join/say.mjs for the same texts.   python3 first.py <folder> ...
--same: the instants are found in the sound for all (the same treatment for both sides).
(the measure of pros/jsnd.py: rest after a local parabola; |first|, |second|, |third| period, median in %; ext: ln of the first period over the line through the next seven, mean and SD in %)"""
import sys, json, pickle, os, numpy as np, soundfile as sf
from scipy.signal import resample_poly
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../pros'); import jitter as J
B = '/home/user/wt-diff-dl/pros/'; ids = open(B + 'v20.txt').read().split(); D = pickle.load(open(B + 'v20-ref.pkl', 'rb')); VO = set('B D G DX V DH Z ZH JH M N NG L R W Y'.split()); Z = {}
def det(l, H=5):
    n = len(l); W = 2 * H + 1
    if n not in Z:
        A = np.zeros((n, n))
        for k in range(n): a = max(0, min(k - H, n - W)); z = np.arange(a, a + W) - k; A[k, a:a + W] = np.linalg.pinv(np.stack([z * 0 + 1., z, z * z], 1))[0]
        Z[n] = np.eye(n) - A
    return Z[n] @ l
def show(name, R):
    L = [np.log(r[:, 1]) for r in R if len(r) >= 14]; E = [det(l) for l in L]; mid = np.concatenate([e[6:-6] for e in E]); x = np.array([l[0] - np.polyval(np.polyfit(np.arange(1, 8), l[1:8], 1), 0) for l in L]) * 100; m = lambda k: 100 * np.median([abs(e[k]) for e in E])
    print('%-16s parts %3d  middle %.2f (90 %% %.2f)  first %.2f second %.2f third %.2f  last %.2f  ext mean %+.1f SD %.1f median| | %.1f' % (name, len(L), 100 * np.median(abs(mid)), 100 * np.percentile(abs(mid), 90), m(0), m(1), m(2), m(-1), x.mean(), x.std(), np.median(abs(x))), flush=True)
def same(p):
    """the way of the recordings for any sound: instants found in the sound, refined, then the periods"""
    x, fs = sf.read(p); x = resample_poly(x, 1, fs // 16000) if fs != 16000 else x; g, v, _, _ = E_.epochs(x); g = J.refine(x, g, v); return J.periods(x, g, v, rmin=.8)
import epochs as E_
if '--same' in sys.argv:
    show('recordings', [r for i in ids for r in same(f'{B}../bdl400/{i}.wav')])
    for d in sys.argv[1:]:
        if d != '--same': show(d.rstrip('/').split('/')[-1], [r for i in ids for r in same(f'{d}/{i}.wav')])
    sys.exit()
R = []
for i in ids: x, fs = sf.read(f'{B}../bdl400/{i}.wav'); R += J.periods(x, D[i]['gci'], D[i]['vo'], rmin=.8)
show('recordings', R)
for d in sys.argv[1:]:
    Q = json.load(open(d + '/info.json')); R = []
    for i in ids:
        x, fs = sf.read(f'{d}/{i}.wav'); x = resample_poly(x, 1, fs // 16000); g = np.array(Q[i]['gci']); v = np.zeros(len(g), int)
        for p, a, b in Q[i]['phones']:
            if p[0] in 'AEIOU' or p in VO: v |= (g >= a) & (g < b)
        R += J.periods(x, g, v, rmin=.8)
    show(d.rstrip('/').split('/')[-1], R)
