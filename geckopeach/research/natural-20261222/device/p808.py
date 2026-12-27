"""Only DNSMOS P.808 of folders (../signal/dnsmos.py is three times slower) -> <folder>/dnsmos.json {id: [0, 0, p808]}   python3 p808.py <folder> ..."""
import sys, os, json, glob, numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../../..')
from scipy.signal import resample_poly
from geckopeach.harness import mos
M = mos.get('dnsmos-p808', threads=1)
for d in sys.argv[1:]:
    J = {}
    for f in sorted(glob.glob(d + '/*.wav')): x, fs = sf.read(f); x = resample_poly(x, 1, fs // 16000) if fs != 16000 else x; J[os.path.basename(f)[:-4]] = [0, 0, round(float(M.score(x.astype(np.float32))), 4)]
    json.dump(J, open(d + '/dnsmos.json', 'w')); a = np.array(list(J.values()))[:, 2]; print(os.path.basename(d), 'P.808 %.3f +- %.3f' % (a.mean(), a.std(ddof=1) / len(a) ** .5), flush=True)
