"""An arm of score.py as a melody of four points in each syllable, for fair.py.   python3 melody.py <set> <folder> <name=arm> ...      -> <folder>/<name>.npy (semitones; fair.py gives it the middle and the width of the reader)
Height in the sentence and movement from the mix; the height of the sentence and the bend inside the syllable from the same networks."""
from score import *
where, out, *L = sys.argv[1:]; s = Scores([where]); os.makedirs(out, exist_ok=True)
def sentence(D, v): w = D.oh.astype(float); return (np.bincount(D.i, v * w) / np.maximum(np.bincount(D.i, w), 1e-9))[D.i]
for q in L:
    n, a = q.split('=', 1); N = a.replace('b+', 'r+p+h+').split('+'); D, V = s.D[where], s.D['dev']; R = s.mix(a)[where]; k = V.oh; A = np.c_[tuple(sentence(V, s.raw(m, 'dev')[:, 2]) for m in N) + (np.ones(len(V.h)),)]; c = np.linalg.solve(A[k].T @ A[k] + 1e-3 * np.eye(A.shape[1]), A[k].T @ sentence(V, V.h)[k]); H = np.c_[tuple(sentence(D, s.raw(m, where)[:, 2]) for m in N) + (np.ones(len(D.h)),)] @ c
    f = N[-1]; F = np.mean([np.load(p)[where][:, 3:7] for p in (sorted(glob.glob(f'{P}/{f}-[0-9].npz')))], 0); bend = F - F.mean(1, keepdims=True); bend -= ((bend @ X4) / (X4 @ X4))[:, None] * X4; y = (R[:, 0] + H)[:, None] + R[:, 1:2] * X4 + bend; np.save(f'{out}/{n}.npy', y.astype(np.float32)); o = D.T.o > 0; print(n, y.shape, 'SD %.2f, readers %.2f, r of all points %.3f' % (y[o].std(), D.T.y[o].std(), np.corrcoef(y[o], D.T.y[o])[0, 1]))
