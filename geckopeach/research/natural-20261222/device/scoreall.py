"""gate/score.py for the given folders only (its --sets takes all folders of a place).   python3 scoreall.py <folder> ..."""
import sys, os, time; sys.path.insert(0, '/home/user/wt-gate/geckopeach/research/controller-20261223/gate'); import score, numpy as np
for d in sys.argv[1:]: t = time.time(); o = score.folder(d); score.row('%s n=%d' % (os.path.basename(d), len(o)), score.wm(np.array([v[0] for v in o.values()]))); print('   %.0f s' % (time.time() - t), flush=True)
