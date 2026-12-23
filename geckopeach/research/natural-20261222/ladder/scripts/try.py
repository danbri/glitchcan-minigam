import sys, json, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cross import *
d, i = sys.argv[1:3]; r = [x for x in json.load(open(d + '/lref.json')) if x['id'] == i][0]
o = steps(d, r, json.load(open(d + '/segs.json'))[i], json.load(open(d + '/T-f0.json'))[i])
os.makedirs(d + '/try', exist_ok=True)
def lsd(a, b):
    n = min(len(a), len(b)); S = lambda x: 10 * np.log10(np.abs(np.array([np.fft.rfft(x[k:k + 400] * np.hanning(400)) for k in range(0, n - 400, 160)])) ** 2 + 1e-9)
    A, B = S(a), S(b); m = A.max(1) > A.max() - 40; return float(np.sqrt(np.mean((A - B)[m] ** 2)))
def snr(a, b):
    n = min(len(a), len(b)); a, b = a[:n], b[:n]; return 10 * np.log10(np.sum(a ** 2) / np.sum((a - b) ** 2))
for k in ('rec', 'eng', 'live', 'pros'): print(k, 'chain against raw: spectral distance %.2f dB, SNR %.1f dB' % (lsd(o['raw-' + k], o[k]), snr(o['raw-' + k], o[k])))
print('PSOLA identity: distance %.2f' % lsd(o['raw-rec'], o['same-pros']))
for k, v in o.items(): sf.write(f'{d}/try/{i}-{k}.wav', v / np.abs(v).max() * .7, FS); print(k, round(len(v) / FS, 2), 'crest %.1f' % (20 * np.log10(np.abs(v).max() / v.std())))
