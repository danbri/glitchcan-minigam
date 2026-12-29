"""Kokoro says texts: phone times, pitch, energy and the sound (16 kHz).
  python3 say.py <texts.json {id: text}> <out.pkl> [--threads 2] [--part k/n] [--minutes m] [--sound24 folder] [--voice am_michael]
out.pkl: {id: fields of ../../natural-20261222/kokoro/labels.py + x (float16, 16 kHz) + f0 + phrases + text}. The file is written every 20 texts; a second start goes on from it."""
import json, os, pickle, sys, time
H = os.path.dirname(os.path.abspath(__file__)); K0 = H + '/../../natural-20261222/kokoro'; sys.path.insert(0, K0)
import numpy as np, scipy.signal as ss
from kok import Kokoro, phrases; from labels import label
import kok; kok.W = os.environ.get('KOKORO_WORK', kok.W); A = sys.argv; opt = lambda k, d: type(d)(A[A.index(k) + 1]) if k in A else d
T = json.load(open(A[1])); out = A[2]; k, n = map(int, opt('--part', '0/1').split('/')); T = {i: T[i] for i in list(T)[k::n]}; O = pickle.load(open(out, 'rb')) if os.path.exists(out) else {}; T = {i: t for i, t in T.items() if i not in O}
s24 = opt('--sound24', ''); end = time.time() + 60 * opt('--minutes', 1e6); K = Kokoro(opt('--voice', 'am_michael'), threads=opt('--threads', 2)); P = phrases(T) if T else {}; t = time.time(); sec = 0
def save(): pickle.dump(O, open(out + '.t', 'wb'), protocol=4); os.replace(out + '.t', out)
for q, (i, p) in enumerate(P.items()):
    if time.time() > end: break
    try: u = K.units(p); d, f, e = K.front(u); L = label(u, p, d, f, e); y = K.sound(u, d, f, e)
    except Exception as z: print('left out', i, str(z)[:60]); continue
    if not np.isfinite(y).all() or np.abs(y).max() < .01: print('left out', i, 'sound'); continue
    sec += len(y) / 24000; L.update(f0=f.astype(np.float32), x=ss.resample_poly(y, 2, 3).astype(np.float16), phrases=p, text=T[i]); O[i] = L
    if s24: import soundfile as sf; os.makedirs(s24, exist_ok=True); sf.write(f'{s24}/{i}.wav', y, 24000, subtype='FLOAT')
    if q % 20 == 19: save(); print(q + 1, 'of', len(P), '%.1f min of speech, %.0f s' % (sec / 60, time.time() - t), flush=True)
save(); print('end', len(O), 'texts; new speech %.1f min in %.0f s' % (sec / 60, time.time() - t))
