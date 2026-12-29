"""Kokoro's sound for the sentences of the picture network (labels of the rhythm training: steps, pitch, energy), 16 kHz, for person.py of ../../text-20261229/scripts.
  python3 sound.py <folder with <name>-*.xz of ci/rhythm/pack.py> <glob of pics-*.xz: only these ids> <out.pkl: to learn> <held.pkl: ids h...> [--voice af_heart] [--threads 2]
A second start goes on from the files. The sound stays out of the repository."""
import glob, os, pickle, sys, time
H = os.path.dirname(os.path.abspath(__file__)); G = H + '/../../..'; sys.path[:0] = [G + '/research/text-20261229/scripts', G + '/research/natural-20261222/kokoro', G + '/ci/rhythm']
import numpy as np, scipy.signal as ss, pack, kok
from labels import label
from feat import loadpics
A = sys.argv; opt = lambda k, d: type(d)(A[A.index(k) + 1]) if k in A else d; lab, pics, out, held = A[1:5]; voice = opt('--voice', 'af_heart'); K = kok.Kokoro(voice, threads=opt('--threads', 2)); t = time.time(); I = {i for f in glob.glob(pics) for i in loadpics(f)}
O = pickle.load(open(out + '.part', 'rb')) if os.path.exists(out + '.part') else {}; bad = []
def save(): pickle.dump(O, open(out + '.t', 'wb'), protocol=4); os.replace(out + '.t', out + '.part')
for f in sorted(glob.glob(f"{lab}/{voice.split('_')[1]}-*.xz")):
    R = [r for r in pack.load(f)[1] if r[0] in I and r[0] not in O]; P = kok.phrases({r[0]: r[1] for r in R}) if R else {}
    for n, (i, text, d, f0, e) in enumerate(R):
        u = K.units(P[i])
        if len(u) != len(d): bad.append(i); continue
        y = K.sound(u, d, f0, e)
        if not np.isfinite(y).all() or np.abs(y).max() < .01: bad.append(i); continue
        O[i] = {**label(u, P[i], d, f0, e), 'f0': np.asarray(f0, np.float32), 'phrases': P[i], 'text': text, 'x': ss.resample_poly(y, 2, 3).astype(np.float16)}
        if n % 50 == 49: save(); print(n + 1, 'of', len(R), '%.0f s' % (time.time() - t), flush=True)
save(); pickle.dump({i: v for i, v in O.items() if i[0] != 'h'}, open(out, 'wb'), protocol=4); pickle.dump({i: v for i, v in O.items() if i[0] == 'h'}, open(held, 'wb'), protocol=4); os.remove(out + '.part'); m = lambda h: sum(len(v['x']) for i, v in O.items() if (i[0] == 'h') == h) / 960000; print('to learn', sum(i[0] != 'h' for i in O), '%.1f min; held out' % m(False), sum(i[0] == 'h' for i in O), '%.1f min; left out' % m(True), bad)
