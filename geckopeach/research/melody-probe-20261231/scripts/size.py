"""Can it be heard? The difference of two arms in semitones, each arm as wide as the readers.   python3 size.py <arm>-minus-<arm> ...  (use , between the two: p,b+m+a)
RMS of the height of a syllable and of the movement in it; the largest height difference in a sentence (middle of the sentences); sentences with two or more syllables that differ by 3 semitones or more, %; and the error to the reader."""
from score import *
s = Scores(); c = {}
def wide(a):
    if a not in c:
        R = s.mix(a); O = []
        for n in s.sets: D = s.D[n]; k = D.oh & D.ov; O.append(np.c_[R[n], D.hc, D.v, D.i + sum(1 + s.D[m].i.max() for m in s.sets[:s.sets.index(n)])][k])
        v = np.concatenate(O); v[:, 0] *= v[:, 2].std() / v[:, 0].std(); v[:, 1] = v[:, 1] * v[:, 3].std() / v[:, 1].std(); c[a] = v
    return c[a]
for q in sys.argv[1:]:
    a, b = q.split(','); A = wide(a); B = wide(b) if b != 'reader' else np.c_[A[:, 2:4], A[:, 2:]]; d = np.abs(A[:, 0] - B[:, 0]); i = np.unique(A[:, 4], return_inverse=True)[1]; m = np.zeros(i.max() + 1); np.maximum.at(m, i, d); print(f'{a} to {b}: height RMS {(d ** 2).mean() ** .5:.2f}, movement RMS {((A[:, 1] - B[:, 1]) ** 2).mean() ** .5:.2f}, largest in a sentence {np.median(m):.1f}, sentences with two syllables or more over 3 semitones {100 * (np.bincount(i, d > 3) >= 2).mean():.0f} %')
