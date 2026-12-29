"""One machine judge (UTMOS22, 1 to 5) on the clips, only as a warning light: it does not decide.   python3 mos2.py <folder of clips2.py> <out.json> name ..."""
import glob, json, os, sys
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../..')
from harness import mos
m = mos.get('utmos22', threads=2); O = {n: np.array([m.score(sf.read(f, dtype='float32')[0]) for f in sorted(glob.glob(f'{sys.argv[1]}/wav/{n}-*.wav'))]) for n in sys.argv[3:]}
for n, v in O.items(): print('%-12s %.3f +-%.3f' % (n, v.mean(), v.std(ddof=1) / len(v) ** .5))
D = lambda a, b: (O[b] - O[a]).round(3); [print(b, 'minus', a, '%+.3f +-%.3f, higher in %d of %d' % (d.mean(), d.std(ddof=1) / len(d) ** .5, (d > 0).sum(), len(d))) for a, b in (('own2', 'own3'), ('own2', 'own3breath'), ('own2', 'own3pulse'), ('chain2', 'chain3')) if a in O and b in O for d in [D(a, b)]]; json.dump({n: [round(float(x), 3) for x in v] for n, v in O.items()}, open(sys.argv[2], 'w'))
