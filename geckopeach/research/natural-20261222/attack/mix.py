"""Listening file with controls: one sentence, six versions in mixed order, same loudness.
  python3 mix.py <id> <out dir>      reads /home/user/wt-diff-dl (fits, recordings)
Controls made from the recording: 30 Hz ring modulator (the classic dalek effect), constant pitch through WORLD, WORLD unchanged."""
import sys, numpy as np, soundfile as sf, pyworld as pw
i, out = sys.argv[1], sys.argv[2]; D = '/home/user/wt-diff-dl'; rd = lambda p: sf.read(p)[0].astype(float)
x = rd(f'{D}/bdl/{i}.wav'); fs = 16000; t = np.arange(len(x)) / fs
f0, tt = pw.harvest(x, fs, f0_floor=60, f0_ceil=300); f0 = pw.stonemask(x, f0, tt, fs); sp = pw.cheaptrick(x, f0, tt, fs); ap = pw.d4c(x, f0, tt, fs)
c = np.where(f0 > 0, np.median(f0[f0 > 0]), 0.)
V = dict(live=rd(f'{D}/e10/A/{i}.wav'), copy=rd(f'{D}/fit/a-2250/{i}.wav'), livetract=rd(f'{D}/fit/td-a-ph1/{i}.wav'), ring=x * np.sin(2 * np.pi * 30 * t), monotone=pw.synthesize(c, sp, ap, fs), world=pw.synthesize(f0, sp, ap, fs))
O = ['world', 'ring', 'copy', 'monotone', 'live', 'livetract']; y = []; p = 0.
def level(v):
    f = v[:len(v) // 400 * 400].reshape(-1, 400); e = np.sqrt((f ** 2).mean(1)); return np.sqrt((e[e > e.max() * .03] ** 2).mean())
for k, n in enumerate(O):
    v = V[n]; e = np.abs(v) > np.abs(v).max() * .01; a, b = np.argmax(e), len(e) - np.argmax(e[::-1]); v = v[max(0, a - 800):b + 1600]; v = v * (.06 / level(v)); print(k + 1, n, '%.1f s' % p, 'peak %.2f' % np.abs(v).max()); sf.write(f'{out}/{n}.wav', v, fs)
    y += [v, np.zeros(fs)]; p += len(v) / fs + 1
y = np.concatenate(y); assert np.abs(y).max() < 1; sf.write(f'{out}/mix.wav', y, fs)
