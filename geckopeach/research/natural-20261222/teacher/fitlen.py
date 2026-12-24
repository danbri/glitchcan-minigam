"""Length of the tube and start values of the voice constants of a new speaker: ../speakers/fit.py, not changed, with the data of engprep.py.   python3 fitlen.py <code> [--steps 400]     -> W/eng/<code>/<code>/fit.pkl"""
import sys, os, json, pickle, shutil
H = os.path.dirname(os.path.abspath(__file__)); W = '/home/user/wt-diff-dl/teacher/'; code = sys.argv[1]; d = W + f'eng/{code}/'; os.makedirs(d + 'data', exist_ok=True); shutil.copy('/home/user/wt-diff-dl/r3spk/bdl-median-lf.json', d); D = pickle.load(open(d + 'data.pkl', 'rb'))
for k, i in enumerate(sorted(D)): D[i]['flt'] = D[i]['flt'][:, :23]; D[i]['split'] = 'V' if k % 5 == 0 else 'train'
pickle.dump(D, open(d + f'data/{code}.pkl', 'wb')); p = H + '/../speakers/fit.py'; s = open(p).read(); t = s.replace("S_ = W + 'r3spk/'", f"S_ = '{d}'"); assert s != t; exec(compile(t, p, 'exec'), {'__name__': '__main__', '__file__': p})
