"""A second family of judges (DNSMOS, not used by any of the three agents) for folders of wav.  python3 mosall.py <out.json> <name=folder> ..."""
import sys, os, glob, json, numpy as np, soundfile as sf
from scipy.signal import resample_poly
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../..'); from harness import mos
N = ('dnsmos-p808', 'dnsmos-sig'); M = [mos.get(n, 1) for n in N]; o = {}
for a in sys.argv[2:]:
    n, d = a.split('='); o[n] = {}
    for f in sorted(glob.glob(d + '/*.wav')):
        x, fs = sf.read(f); x = resample_poly(x, 16000, fs) if fs != 16000 else x; o[n][os.path.basename(f)[:-4]] = [float(m.score(x.astype(np.float32))) for m in M]
    v = np.array(list(o[n].values())); print('%-12s n %d ' % (n, len(v)), '  '.join('%s %.2f +- %.2f' % (k, a, s) for k, a, s in zip(N, v.mean(0), v.std(0, ddof=1) / len(v) ** .5)), flush=True)
json.dump(o, open(sys.argv[1], 'w'))
