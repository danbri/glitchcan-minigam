"""As ../signal/dnsmos.py, three times faster (one run of the model for the three numbers).   python3 dns.py <folder> ..."""
import sys, os, json, glob, numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../../..')
from scipy.signal import resample_poly
from geckopeach.harness import mos
M = mos.get('dnsmos-ovrl', 1); K = ('dnsmos-sig', 'dnsmos-ovrl', 'dnsmos-p808')
for d in sys.argv[1:]:
    c = d + '/dnsmos.json'; J = json.load(open(c)) if os.path.exists(c) else {}
    for f in sorted(glob.glob(d + '/*.wav')):
        i = os.path.basename(f)[:-4]
        if i not in J: x, fs = sf.read(f); x = resample_poly(x, 1, fs // 16000) if fs != 16000 else x; s = M.scores(x.astype(np.float32)); J[i] = [round(float(s[k]), 4) for k in K]
    json.dump(J, open(c, 'w')); a = np.array([J[i] for i in sorted(J)]); print('%-44s n %d ' % (d[-44:], len(a)) + ' '.join('%s %.3f +- %.3f' % z for z in zip(('signal', 'overall', 'P.808'), a.mean(0), a.std(0, ddof=1) / len(a) ** .5)), flush=True)
