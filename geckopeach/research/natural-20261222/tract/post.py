"""48 kHz tract output of render.mjs -> 16 kHz wav (equaliser of the fit, floor when the option says so), and the distance to the copy with the SAME noise samples.
  python3 post.py <in dir of export.py> <render dir> variant,variant,... <out json>
Distance: 40 log-mel bands, 25 ms, frames of speech (measure.py), no level match. rms = mean over frames of the RMS over bands; bias by band group."""
import glob, json, os, sys
import numpy as np, soundfile as sf
from scipy.signal import resample_poly, firwin2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../diff/scripts')
import measure as D
I, O, V, J = sys.argv[1:5]; ref = {r['id']: r for r in json.load(open('/home/user/wt-diff-dl/bdl/ref.json'))} if os.path.exists('/home/user/wt-diff-dl/bdl/ref.json') else {}
res = {}
def cls(phones, T):
    c = np.array(['sil'] * T, object)
    for p in phones: c[int(np.ceil(p['t0'] * 100)):int(np.ceil(p['t1'] * 100))] = p['p'] if p['p'] in ('S', 'Z', 'SH', 'CH', 'JH') else D.OF.get(p['p'], 'sil')
    return c
for v in V.split(','):
    for f in sorted(glob.glob(f'{O}/{v}/*.f32')):
        i = os.path.basename(f)[:-4]; m = json.load(open(f'{I}/{i}.json')); o = json.load(open(f[:-4] + '.opt')); z = np.fromfile(f, np.float32); z = resample_poly(z, 1, 3)
        h = firwin2(255, np.linspace(0, 1, 257), np.load(f'{I}/{i}-eq.npy'), window='hann'); z = np.convolve(z, h)[127:127 + len(z)]
        if o['floor']:
            b = np.fromfile(f'{I}/{i}.bin', np.float32); q = b[-m['len']['floor']:]; z = z + resample_poly(q, 1, 3)
        z = np.clip(z[:m['dur']], -1, 1); sf.write(f'{O}/{v}/{i}.wav', z, 16000, subtype='FLOAT'); os.remove(f); y, _ = sf.read(f'{I}/copy/{i}.wav')
        X, Z = D.lm(y), D.lm(z); fl = X.max() - 60; X, Z = np.maximum(X, fl), np.maximum(Z, fl); d = Z - X; c = cls(ref[i]['phones'], len(d)) if i in ref else np.array(['sil'] * len(d), object); sp = c != 'sil'
        r = dict(rms=float(np.sqrt((d[sp] ** 2).mean(1)).mean()), sib=float(np.sqrt((d[np.isin(c, ['S', 'Z', 'SH', 'CH', 'JH'])] ** 2).mean())), sil=float(np.sqrt((d[~sp] ** 2).mean())), vow=float(np.sqrt((d[c == 'vowel'] ** 2).mean())))
        for g, (a, b) in D.GR.items(): k = (D.mid >= a) & (D.mid < b); r['b' + g] = float(d[sp][:, k].mean()); r['s' + g] = float(d[c == 'S'][:, k].mean()) if (c == 'S').any() else np.nan
        res.setdefault(v, {})[i] = r
    if v in res: K = list(next(iter(res[v].values()))); print('%-14s n=%d ' % (v, len(res[v])) + ' '.join('%s %.2f' % (k, np.nanmean([r[k] for r in res[v].values()])) for k in K), flush=True)
if os.path.exists(J): old = json.load(open(J)); old.update(res); res = old
json.dump(res, open(J, 'w'), indent=0)
