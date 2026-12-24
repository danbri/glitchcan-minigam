"""DNSMOS (P.835 signal, overall, P.808) of folders: a judge with no layer of a speech model in it. Higher is better.  python3 dnsmos.py <folder> ...     -> <folder>/dnsmos.json"""
import sys, os, json, glob, numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../../..')
from scipy.signal import resample_poly
from geckopeach.harness import mos
K = ('dnsmos-sig', 'dnsmos-ovrl', 'dnsmos-p808'); M = [mos.get(k, threads=1) for k in K]; b = None
for d in sys.argv[1:]:
    c = d + '/dnsmos.json'; J = json.load(open(c)) if os.path.exists(c) else {}
    for f in sorted(glob.glob(d + '/*.wav')):
        i = os.path.basename(f)[:-4]
        if i in J: continue
        x, fs = sf.read(f); x = resample_poly(x, 1, fs // 16000) if fs != 16000 else x; J[i] = [round(float(m.score(x.astype(np.float32))), 4) for m in M]
    json.dump(J, open(c, 'w')); a = np.array([J[i] for i in sorted(J)]); print('%-40s n %d ' % (d[-40:], len(a)) + ' '.join('%s %.3f +- %.3f' % (k[7:], m, s) for k, m, s in zip(K, a.mean(0), a.std(0, ddof=1) / len(a) ** .5)), flush=True)
