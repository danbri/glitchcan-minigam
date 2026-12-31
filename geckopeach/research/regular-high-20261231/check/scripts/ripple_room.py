"""ripple.py for our voices after a small room (folds.py): python3 ripple_room.py <m|w> <pitch> <log with the lines of ripple.py> name=<glob> ...      also: how many SD over the readers' middle"""
import glob, os, re, sys, numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import folds, ripple
sex, mid, log = sys.argv[1], float(sys.argv[2]), sys.argv[3]; L = [l.split() for l in open(log) if re.match(r'[ahldf]-\S+\s+\d+ frames', l)]; k = [i for i, l in enumerate(L) if l[0] == ('a-clb' if sex == 'w' else 'a-ahw')][-1]; n = 30 if sex == 'w' else 26; R = np.array([[float(v) for v in l[3:5]] for l in L[k:k + n]]); st = np.array([l[0][0] != 'f' for l in L[k:k + n]]); print(len(R), 'readers, middle', np.median(R, 0), 'SD', R.std(0, ddof=1).round(2))
for a in sys.argv[4:]:
    m, g = a.split('=', 1)
    for how in ('dry', 'room15', 'room10', 'all'):
        V = np.concatenate([ripple.one((folds.change(sf.read(f)[0], how, i), sex, mid)) for i, f in enumerate(sorted(glob.glob(g)))]); V = V[V[:, 0] > np.median(V[:, 0])]; v = np.median(V[:, 1:], 0); print(m, how, v.round(2), 'readers over it', (R > v).sum(0), 'of them studio', (R[st] > v).sum(0), 'of', st.sum(), 'SD', ((v - np.median(R, 0)) / R.std(0, ddof=1)).round(1), flush=True)
