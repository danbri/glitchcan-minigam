"""Largest short level at a release: /t d th/ before /r l/ and, for control, /t d/ before a vowel. The same code for recordings and renders.
  python3 -I pulse.py <label=dir[,dir2 ...]> ...      dir: ref.json (phone times) + 16 kHz WAV     prints the median over tokens, and the quartiles
p1: largest 1 ms mean power at 2 to 7.5 kHz between a quarter of the stop (the middle, after a consonant) and the middle of the next sound, at most 40 ms after its start, dB re the mean power of the
sentence's vowels (middle 60 %, 0 to 8 kHz). p30: the same with 30 ms. --json out: all tokens."""
import json, os, sys
os.environ.setdefault('OMP_NUM_THREADS', '1')
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt
FS = 16000; SOS = butter(4, [2000, 7500], 'bandpass', fs=FS, output='sos'); db = lambda v: 10 * np.log10(v + 1e-14)
def tokens(d):
    o = []
    for r in json.load(open(d + '/ref.json')):
        x, fs = sf.read(f"{d}/{r['wav']}", dtype='float64'); assert fs == FS
        ph = r['phones']; y = np.concatenate([[0], np.cumsum(sosfiltfilt(SOS, x) ** 2)]); V = []
        for p in ph:
            if p['p'][0] in 'AEIOU' and len(p['p']) == 2:
                q = (p['t1'] - p['t0']) * .2; V.append(x[int((p['t0'] + q) * FS):int((p['t1'] - q) * FS) + 1] ** 2)
        v = db(np.mean(np.concatenate(V)))
        for i, p in enumerate(ph[:-1]):
            n = ph[i + 1]
            if p['p'] not in ('T', 'D', 'TH') or n['t0'] - p['t1'] > .03: continue
            w = n.get('word') == p.get('word') or p['p'] == 'TH'
            c = p['p'] + n['p'] if n['p'] in ('R', 'L') and w else p['p'] + 'V' if n['p'][0] in 'AEIOU' and w and p['p'] != 'TH' and (i == 0 or ph[i - 1].get('word') != p.get('word')) else None
            if not c: continue
            cons = i and ph[i - 1]['p'][0] not in 'AEIOU'; a = int((p['t0'] + (.5 if cons else .25) * (p['t1'] - p['t0'])) * FS); b = min(len(x), int(min((n['t0'] + n['t1']) / 2, n['t0'] + .04) * FS))
            if b - a < 500: continue
            f = lambda k: float(db(((y[a + k:b] - y[a:b - k]) / k).max()) - v)
            o.append(dict(s=r['id'], c=c, st=bool(i and ph[i - 1]['p'] == 'S'), t=round(a / FS, 3), p1=round(f(16), 2), p30=round(f(480), 2)))
    return o
if __name__ == '__main__':
    a = sys.argv[1:]; out = a[a.index('--json') + 1] if '--json' in a else None
    if out: del a[a.index('--json'):a.index('--json') + 2]
    A = {}
    for q in a:
        l, ds = q.split('='); T = sum((tokens(d) for d in ds.split(',')), []); A[l] = T; s = f'{l:10s}'
        for c in ('TR', 'THR', 'DR', 'TL', 'DL', 'TV', 'DV'):
            z = np.array([[t['p1'], t['p30']] for t in T if t['c'] == c])
            if len(z): s += f" | {c} n{len(z)} {np.median(z[:, 0]):.1f} ({np.percentile(z[:, 0], 25):.0f} {np.percentile(z[:, 0], 75):.0f}) {np.median(z[:, 1]):.1f}"
        print(s, flush=True)
    if out: json.dump(A, open(out, 'w'))
