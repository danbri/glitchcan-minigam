"""quick.py <tag dirs...>: only the source and level measures of research/men-20261222/scripts/measure.py (same definitions), from <dir>/ref.json. Median over tokens or
sentences, SE by bootstrap over sentences. Also: level of the vowel spectrum at 1-2.5, 2.5-5 and 5-8 kHz, and share of vowels without voice."""
import sys, json, os, importlib.util
import numpy as np, parselmouth, soundfile as sf
from parselmouth.praat import call
from scipy.signal import butter, sosfiltfilt
M = os.path.dirname(os.path.abspath(__file__)) + '/../../../men-20261222/'
FS = 16000; VOW = set('IY IH EY EH AE AH ER AA AO OW UW UH'.split()); db = lambda x: 10 * np.log10(np.maximum(x, 1e-12))
R = json.load(open(M + 'reference.json'))['measures']
def meas(d):
    rows = []
    for r in json.load(open(d + '/ref.json')):
        x, fs = sf.read(f"{d}/{r['wav']}", dtype='float64'); s = parselmouth.Sound(x, FS); o = dict(cpp=[], hnr=[], hnrhf=[], h12=[], h1a3=[], b1=[], b2=[], b3=[], unv=[]); vl = []
        fm = s.to_formant_burg(0.005, 5, 5000, 0.025, 50); pit = s.to_pitch_cc(0.005, 60, 15, False, 0.03, 0.45, 0.01, 0.35, 0.14, 300)
        har = s.to_harmonicity_cc(0.01, 60, 0.1, 1.0); hb = parselmouth.Sound(sosfiltfilt(butter(4, [2000, 5000], 'bandpass', fs=FS, output='sos'), x), FS).to_harmonicity_cc(0.01, 60, 0.1, 1.0)
        for p in r['phones']:
            if p['p'] not in VOW: continue
            t0, t1 = p['t0'], p['t1']; du = t1 - t0; m = (t0 + t1) / 2; w = x[int((t0 + .2 * du) * FS):int((t1 - .2 * du) * FS) + 1]
            if len(w) < 200: continue
            vl.append(db(np.mean(w ** 2))); ts = np.arange(t0 + .2 * du, t1 - .2 * du + 1e-6, .005)
            if not p['s'] or du < .05: continue
            o['hnr'].append(np.median([har.get_value(t) or -200 for t in ts])); o['hnrhf'].append(np.median([hb.get_value(t) or -200 for t in ts]))
            f0 = np.nanmedian([pit.get_value_at_time(t) or np.nan for t in ts]); o['unv'].append(100. * (f0 != f0)); c = int(m * FS); n = 640
            if f0 != f0 or c < n or c + n > len(x): continue
            S = 20 * np.log10(np.abs(np.fft.rfft(x[c - n // 2:c + n // 2] * np.hanning(n), 8192)) + 1e-9); fr = np.arange(len(S)) * FS / 8192; pk = lambda fc, w: S[(fr > fc - w) & (fr < fc + w)].max(); f3 = fm.get_value_at_time(3, m)
            o['h12'].append(pk(f0, .15 * f0) - pk(2 * f0, .15 * f0)); f3 == f3 and o['h1a3'].append(pk(f0, .15 * f0) - pk(f3, 150))
            P = 10 ** (S / 10); b = lambda a, z: db(P[(fr >= a) & (fr < z)].sum()); lo = b(50, 1000); o['b1'].append(b(1000, 2500) - lo); o['b2'].append(b(2500, 5000) - lo); o['b3'].append(b(5000, 8000) - lo)
            ce = np.fft.irfft(S)[:FS // 60 + 1]; qi = np.arange(len(ce)); l0 = FS // 300; g = np.polyfit(qi[l0:], ce[l0:], 1); j = l0 + int(np.argmax(ce[l0:])); o['cpp'].append(ce[j] - np.polyval(g, j))
        pp = call([s, pit], 'To PointProcess (cc)'); n = len(vl); T = lambda k: np.median(vl[int(n * k / 3):int(np.ceil(n * (k + 1) / 3))])
        o['jit'] = [100 * call(pp, 'Get jitter (local)', 0, 0, .0033, .0167, 1.3)]; o['shim'] = [100 * call([s, pp], 'Get shimmer (local)', 0, 0, .0033, .0167, 1.3, 1.6)]; o['vfall'] = [T(0) - T(2)]; rows.append(o)
    return rows
N = dict(cpp='src.cpp', hnr='src.hnr', hnrhf='src.hnrhf', jit='src.jitter', shim='src.shimmer', vfall='level.fall', h12='src.h12', h1a3='src.h1a3', b1=None, b2=None, b3=None, unv=None)
def stat(k, rows, rg): f = (lambda a: np.mean(a) if k == 'unv' else np.median(a)); g = lambda ix: f(np.concatenate([rows[i][k] for i in ix])); n = len(rows); return g(range(n)), np.std([g(rg.integers(0, n, n)) for _ in range(200)])
if __name__ == '__main__':
    D = sys.argv[1:]; T = {}
    for d in D:
        f = d.rstrip('/') + '/quick.json'
        if not os.path.exists(f): json.dump(meas(d), open(f, 'w'))
        T[d] = json.load(open(f))
    print(f"{'':8s}{'men':>7s}{'SD':>6s}{'low':>6s}{'high':>6s} " + ''.join(f'{os.path.basename(d.rstrip("/")):>18s}' for d in D))
    for k, n in N.items():
        r = R.get(n) if n else None; c = f"{r['mean']:7.2f}{r['sd']:6.2f}{r['lo']:6.1f}{r['hi']:6.1f} " if r else ' ' * 26
        print(f'{k:8s}' + c + ''.join('%11.2f +-%5.2f' % stat(k, T[d], np.random.default_rng(1)) for d in D))
