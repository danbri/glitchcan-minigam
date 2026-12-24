"""Sentences from the long LibriVox pieces of fetch.py: Whisper base.en (readers 1743, 1255: small.en) gives words, signs and times; a cut is at the quietest place of the gap between two sentences.
  python3 cut.py [name ...]     W/src/lv-*/  ->  W/src/<name>/s_<piece>_<n>.wav, texts.json, words.json (all words with times, for the pauses).  1 thread
Kept: whole sentences of 6 to 18 words, 1.2 to 8 s; a longer sentence is divided at its signs with a pause of 0.2 s or more (the longest part of at most 18 words each time). The silence at both ends is cut to 60 ms."""
import sys, os, json, glob, re, numpy as np, soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
W = '/home/user/wt-diff-dl/teacher/src/'; M = WhisperModel('base.en', device='cpu', compute_type='int8', cpu_threads=1)
for d in [W + n for n in sys.argv[1:] if n[0] != '-'] or sorted(glob.glob(W + 'lv-*')):
    if os.path.exists(d + '/texts.json') and '--again' not in sys.argv: continue
    T, A = {}, {}; old = json.load(open(d + '/words.json')) if os.path.exists(d + '/words.json') else {}; [os.remove(p) for p in glob.glob(d + '/s_*.wav')]
    for n in json.load(open(d + '/long.json')):
        x, r = sf.read(f'{d}/{n}.wav'); y = resample_poly(x, 160, 441) if r == 44100 else resample_poly(x, 16000 // np.gcd(16000, r), r // np.gcd(16000, r)); w = old.get(n, [])
        for s in [] if w else M.transcribe(y.astype(np.float32), language='en', beam_size=1, word_timestamps=True, condition_on_previous_text=True)[0]: w += [[q.word.strip(), q.start, q.end] for q in s.words]
        A[n] = w; e = np.convolve(y ** 2, np.ones(320) / 320, 'same')[::80]; at = lambda t: int(np.clip(t * 200, 0, len(e) - 1)); th = np.percentile(e, 95) * 10 ** -3.2
        def gap(i):
            """the quietest place between word i-1 and word i, s"""
            if i <= 0 or i >= len(w): return None
            a, b = at(w[i - 1][2] - .12), at(w[i][1] + .12) + 1; return (a + int(np.argmin(e[a:b]))) / 200 if b > a else w[i][1]
        k = 0; j = 0; full = lambda i: w[i][0].rstrip('"\'')[-1:] in '.?!'; part = lambda i: i + 1 < len(w) and w[i][0].rstrip('"\'')[-1:] in ',;:-' and w[i + 1][1] - w[i][2] >= .2
        while j < len(w):
            e_ = next((i for i in range(j, len(w)) if full(i)), len(w) - 1)
            if e_ - j + 1 > 18: e_ = max([i for i in range(j + 5, min(j + 18, e_)) if part(i)], default=next((i for i in range(j, e_) if part(i)), e_))
            t = ' '.join(v[0] for v in w[j:e_ + 1]); m = e_ + 1 - j; g0, g1 = gap(j), gap(e_ + 1); j = e_ + 1
            if g0 is None or g1 is None or not 6 <= m <= 18 or re.search(r'\d', t): continue
            z = np.where(e[at(g0):at(g1)] > th)[0]
            if len(z) < 10: continue
            g0, g1 = max(g0, g0 + z[0] / 200 - .06), min(g1, g0 + z[-1] / 200 + .06)
            if 1.2 < g1 - g0 < 8: c = f's_{n}_{k:03d}'; k += 1; T[c] = t; sf.write(f'{d}/{c}.wav', x[int(g0 * r):int(g1 * r)], r, 'PCM_16')
    json.dump(T, open(d + '/texts.json', 'w')); json.dump(A, open(d + '/words.json', 'w')); print(os.path.basename(d), len(T), 'sentences', flush=True)
