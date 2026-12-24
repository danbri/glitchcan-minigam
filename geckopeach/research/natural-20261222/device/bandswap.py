"""Which band makes the gain turn round? At recorded times both voices have the same pulse times, so bands can be exchanged (linear phase, cross-over at f Hz, no delay).
  python3 bandswap.py <rec folder> <low voice> <high voice> <f> ...  -> <rec>/swap/<low><f><high>"""
import sys, os, glob, numpy as np, soundfile as sf
R = sys.argv[1]; A = sys.argv[2:]
for l, h, f in zip(A[::3], A[1::3], A[2::3]):
    o = f'{R}/swap/{l}-{f}-{h}'; os.makedirs(o, exist_ok=True)
    for p in sorted(glob.glob(f'{R}/man/*.wav')):
        i = os.path.basename(p); a, b = (sf.read(f'{R}/{n}/{i}')[0] for n in (l, h)); n = min(len(a), len(b)); q = np.fft.rfftfreq(2 * n, 1 / 16000); w = 1 / (1 + np.exp(-(q - float(f)) / (.05 * float(f)))); sf.write(f'{o}/{i}', np.clip(np.fft.irfft(np.fft.rfft(a[:n], 2 * n) * (1 - w) + np.fft.rfft(b[:n], 2 * n) * w)[:n], -1, 1), 16000)
