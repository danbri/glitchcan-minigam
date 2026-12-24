"""Which part of the loudspeaker turns UTMOS22 round? UTMOS22 only, scale of ear x 100.   python3 part.py <seed root>"""
import sys, os, glob, json, numpy as np, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); sys.path.insert(0, H + '/../../../..'); sys.path.insert(0, H + '/../ear'); sys.argv = [sys.argv[0], '/tmp', *sys.argv[1:]]; R = sys.argv.pop(2)
from scipy.signal import resample_poly, butter, sosfiltfilt, sosfilt
from geckopeach.harness import mos
import importlib; dv = importlib.import_module('device'); sys.path.insert(0, H + '/../ear/scripts'); from norm import norm
s = json.load(open(H + '/../ear/ear-scale-nobdl.json'))['utmos']; U = mos.get('utmos22', 1); g = lambda x: (5 - float(U.score(norm(x, 16000, 1))) - s[0]) / (s[1] - s[0]) * 100; b = lambda f, k, n=4: butter(n, f, k, fs=16000, output='sos')
F = {'clean': lambda x: x, 'high-pass 200': lambda x: sosfilt(b(200, 'high'), x), 'high-pass 400': lambda x: sosfilt(b(400, 'high'), x), 'the same, zero phase': lambda x: sosfiltfilt(b(400, 'high', 2), x), '+5 dB at 1 kHz': lambda x: dv.peak(x, 1000, 5), '+5 dB at 3.2 kHz': lambda x: dv.peak(x, 3200, 5), 'low-pass 4 kHz': lambda x: sosfiltfilt(b(4000, 'low'), x)}
X = {n: [resample_poly(sf.read(p)[0], 1, 3) for p in sorted(glob.glob(f'{R}/{n}-s0/*.wav'))] for n in ('a1', 'h1', 'live')}; q = sorted(glob.glob('/home/user/wt-diff-dl/gate/base/rec/*.wav')); X['rec'] = [(lambda x, fs: x if fs == 16000 else resample_poly(x, 16000, fs))(*sf.read(p)) for p in q]
for k, f in F.items(): v = {n: np.array([g(f(x)) for x in X[n]]) for n in X}; e = lambda d: '%+.0f +- %.0f' % (d.mean(), d.std(ddof=1) / len(d) ** .5); print('%-22s' % k, ' '.join('%s %4.0f' % (n, v[n].mean()) for n in v), '| h1 - a1', e(v['h1'] - v['a1']), '| h1 - live', e(v['h1'] - v['live']), flush=True)
