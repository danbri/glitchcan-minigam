"""Clicks (steps of 12 dB in 1 ms over 7 kHz), spikes (single samples far over their neighbours, over 4 kHz) each second, and the highest sample, 48 kHz.   python3 faults.py <folder with <form>48/<noise>/*.wav> <form,form>
The two measures are those of best-parts-20261231/check/scripts/faults48.py. The last second is also shown apart: only the end is new."""
import glob, os, sys, numpy as np, soundfile as sf; from scipy.signal import firwin, fftconvolve; H = os.path.dirname(os.path.abspath(__file__)) + '/../../'
s = open(H + 'learned-correction-20261230/scripts/faults.py').read(); exec(s[s.index('def lines'):s.index("if sys.argv[1] == 'true'")]); q = open(H + 'best-parts-20261231/check/scripts/faults48.py').read(); HP = firwin(401, 4000, pass_zero=False, fs=48000); exec(next(l for l in q.split('\n') if l.startswith('def spikes')))
for n in sys.argv[2].split(','):
    o = []
    for f in sorted(glob.glob(f'{sys.argv[1]}/{n}48/*/*.wav')):
        x = sf.read(f)[0]; assert np.isfinite(x).all(); e = np.flatnonzero(np.abs(x) > .01)[-1]; z = x[max(0, e - 48000):]; o.append([jumps(x, 48000, 7000), spikes(x), jumps(z, 48000, 7000), spikes(z), np.abs(x).max()])
    o = np.array(o); print(f'{n:8s}{len(o)} sounds | clicks/s %.3f spikes/s %.3f | last second: %.3f, %.3f | highest sample %.2f' % (*o[:, :4].mean(0), o[:, 4].max()), flush=True)
