"""Forms made later, from the sounds `true` alone (closings by real.py): what in N is not chance?   python3 more.py <folder with man-true ...> <out folder>
pulsenoise: made noise, but its power in 24 bands is new for each pulse (that of N in this pulse);  halfnoise: N and made noise, half of the power each;  sizenoise: |N| of each pulse at each frequency, phases by chance"""
import glob, os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); import numpy as np, soundfile as sf, source as S, real as R
for w in ('man', 'woman'):
    for q, f in enumerate(sorted(glob.glob(f'{sys.argv[1]}/{w}-true/*.flac'))):
        x = R.load(f); g, v, _ = R.pulses(x, 1); t = S.cut(x, g, v); rng = np.random.default_rng(q); m = S.made(t, len(x), None, rng); own = t['own']; one = S.made({**t, 'own': np.eye(len(own))}, len(x), None, rng)
        for n, N in dict(flat2=m, pulsenoise=one, halfnoise=(t['N'] + m) / 2 ** .5, sizenoise=np.abs(t['N']) * np.exp(1j * np.angle(m))).items(): d = f'{sys.argv[2]}/{w}-{n}'; os.makedirs(d, exist_ok=True); s = S.sound(x, t, N=N); sf.write(d + '/' + os.path.basename(f), np.clip(s / np.sqrt((s ** 2).mean()) * .05, -.99, .99), 16000)
