"""Where do we have a clear period and Kokoro does not?   python3 where.py <name of wav files in $PULSE/wav/dev> ...     share of the frames with a clear period (r over 0.6, 0.1 to 1 kHz) by the phone of Kokoro's label; median irregular over regular of the clear frames"""
import os, pickle, sys
import soundfile as sf, numpy as np
from regular import one
W = os.environ['PULSE'] + '/'; D = pickle.load(open(W + 'dev-mic.pkl', 'rb'))['D']; C = {'vowel': 'AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW', 'nasal, glide': 'M N NG L R W Y', 'voiced fricative': 'V DH Z ZH', 'voiced stop': 'B D G DX JH', 'no voice': 'P T K CH F TH S SH HH', 'silence': '_'}; K = {p: c for c, v in C.items() for p in v.split()}
O = {}
for n in sys.argv[1:] if __name__ == '__main__' else []:
    for i, d in D.items():
        T0 = np.array([a[1][0] for a in d['al']]); P = [a[0] for a in d['al']]; m = len(P); F, _ = one(sf.read(f'{W}wav/dev/{n}-{i}.wav')[0])
        for r in F:
            k = max(0, np.searchsorted(T0, r['t'], 'right') - 1); c = K.get(P[k], P[k]); q = r['r'] if r['v'] else 0.; O.setdefault((c + (', last 4 phones' if m - 6 < k < m - 1 and c in ('vowel', 'nasal, glide') else '')), {}).setdefault(n, []).append(q)
if __name__ == '__main__': print('%-32s' % '' + ''.join('%22s' % n for n in sys.argv[1:]))
for c, v in O.items(): print('%-32s' % c + ''.join('%6d %5.2f %8.1f' % (len(q := np.array(v.get(n, [0]))), (q > .6).mean(), 10 * np.log10(1 / max(np.median(q[q > .6]) if (q > .6).any() else .5, 1e-3) - 1)) for n in sys.argv[1:]))
