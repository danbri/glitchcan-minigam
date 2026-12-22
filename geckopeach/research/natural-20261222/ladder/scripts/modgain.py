"""Ratio of the modulation spectra of the log envelope, engine at the recorded times (B) against the recording: python3 -I modgain.py <work>. Mean over cepstral tracks 1..30 and all sentences."""
import json, os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cross import *
W = sys.argv[1]; d = W + '/bdl'; fr = np.linspace(0, 100, 41); S = np.zeros((2, 41))
for i in json.load(open(W + '/ids.json')):
    R = rd(f'{d}/{i}.wav'); B = rd(f'{d}/B/{i}.wav')[:len(R)]
    for k, x in enumerate((R, B)):
        E = env(x, pitch(x)); l = level(E); E = np.maximum(E, np.percentile(l, 90) - 45); C = np.fft.irfft(E, NF, axis=1)[:, 1:31]; C -= C.mean(0)
        P = (np.abs(np.fft.rfft(C * np.hanning(len(C))[:, None], 2048, axis=0)) ** 2).sum(1); f = np.fft.rfftfreq(2048, .005); S[k] += np.array([P[np.abs(f - q) < 1.25].mean() for q in fr])
q = np.sqrt(S[1] / S[0]); q = np.convolve(np.pad(q, 1, 'edge'), [.25, .5, .25], 'valid')
json.dump({'hz': fr.tolist(), 'ratio': q.round(3).tolist(), 'down': np.minimum(1, q).round(3).tolist(), 'up': np.clip(1 / q, 1, 3).round(3).tolist()}, open(W + '/modgain.json', 'w')); print(dict(zip(fr.tolist(), q.round(2).tolist())))
