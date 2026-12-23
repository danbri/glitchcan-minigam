"""Faults that a listener hears at once: clicks, level, silence.   python3 faults.py <folder with wav and info.json> [...]      (info.json of say.mjs; without it: the whole file, no phones)
click: a 1 ms frame (hop 0.5 ms, 48 or 16 kHz) of the band over 3.5 kHz that is 20 dB over the median of the 60 ms round it, over -45 dB of the speech level, and not in or 40 ms after a stop, an affricate or a flap (their burst is speech). Count for each second.
level: speech level of a text (active frames) minus the median of the folder, dB; also the level of each word (its loudest 50 ms) and the largest fall under the text.
silence: the longest time under -45 dB of the speech level inside a sentence where the text has no mark and no pause of our own, s; pauses: number for each text."""
import json, os, sys, glob
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt, resample_poly
STOP = set('P B T D K G CH JH DX'.split()); db = lambda v: 10 * np.log10(v + 1e-12)
def one(p, I):
    x, fs = sf.read(p); x = resample_poly(x, 16000, fs) if fs != 16000 else x; fs = 16000; e = np.convolve(x ** 2, np.ones(320) / 320, 'same'); act = e > e.max() * 10 ** -2.5; L = np.mean(e[act])
    h = sosfiltfilt(butter(6, 3500, 'high', fs=fs, output='sos'), x); n = len(h) // 8 - 2; f = np.array([np.mean(h[8 * i:8 * i + 16] ** 2) for i in range(n)]); f = db(f / L); m = np.array([np.median(f[max(0, i - 60):i + 60]) for i in range(n)]); c = (f > m + 20) & (f > -45); t = (np.arange(n) * 8 + 8) / fs
    ph = I['phones'] if I else []
    for q, a, b in ph:
        if q in STOP: c &= ~((t > a - .01) & (t < b + .04))
    k = t[c]; ev = [k[0]] if len(k) else []
    for v in k:
        if v - ev[-1] > .02: ev.append(v)
    r = dict(clicks=len(ev), at=[(round(float(v), 3), next((q for q, a, b in ph if a <= v < b), '_')) for v in ev], sec=float(act.sum() / fs), level=float(db(L)), peak=float(np.abs(x).max()), start=float(np.abs(x[:16]).max()), end=float(np.abs(x[-16:]).max()))
    if ph:
        w = 0; W = []; quiet = []; ends = set(); s = 0
        for n_, _ in I['ends']: s += n_; ends.add(s - 1)
        for j, (tx, n_) in enumerate(I['words']):
            a, b = ph[w][1], ph[w + n_ - 1][2]; w += n_; W.append((tx, float(db(e[int(a * fs):int(b * fs) + 1].max() / L))))
            if w < len(ph) and not (I['breaks'][j] or j in ends): quiet.append((a, ph[w][2], tx))
        r['words'] = W; low = e < L * 10 ** -4.5; z = (0, '')
        for a, b, tx in quiet:
            run = best = 0
            for v in low[int(a * fs):int(b * fs)]: run = run + 1 if v else 0; best = max(best, run)
            z = max(z, (best / fs, tx))
        r['silence'] = z; r['pauses'] = sum(I['breaks']) - 1
    return r
if __name__ == '__main__':
    for d in sys.argv[1:]:
        I = json.load(open(d + '/info.json')) if os.path.exists(d + '/info.json') else {}; R = {os.path.basename(p)[:-4]: one(p, I.get(os.path.basename(p)[:-4])) for p in sorted(glob.glob(d + '/*.wav'))}; json.dump(R, open(d + '/faults.json', 'w')); lv = np.array([r['level'] for r in R.values()]); md = np.median(lv); sec = sum(r['sec'] for r in R.values())
        print(f"{'/'.join(d.split('/')[-2:])}: n={len(R)} {sec:.1f} s active; clicks {sum(r['clicks'] for r in R.values())} = {sum(r['clicks'] for r in R.values()) / sec:.2f}/s; level {md:.1f} dB, texts {lv.min() - md:+.1f} to {lv.max() - md:+.1f}; peak {max(r['peak'] for r in R.values()):.2f}; first/last ms {max(r['start'] for r in R.values()):.4f} {max(r['end'] for r in R.values()):.4f}")
        if I:
            q = [(l, w, i) for i, r in R.items() for w, l in r['words']]; q.sort(); a = np.array([v[0] for v in q]); print(f'   words: loudest 50 ms against the text, SD {a.std():.1f} dB; weakest', ', '.join(f'{w} ({i}) {l:.0f}' for l, w, i in q[:6]), '| strongest', ', '.join(f'{w} ({i}) {l:+.0f}' for l, w, i in q[-3:])); s = sorted(((*r['silence'], i) for i, r in R.items()), reverse=True)[:3]; print('   longest silence without a mark', s)
            c = [(t, p, i) for i, r in R.items() for t, p in r['at']]; print('   clicks at', c[:14])
