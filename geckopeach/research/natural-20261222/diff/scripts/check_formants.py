"""Formants and 3 dB bandwidths of model.py against the impulse response of the JavaScript Tract (resolution 1 Hz: zero-padded impulse response; model from its inverse FFT).
  python3 check_formants.py <js.json>"""
import json, sys
import numpy as np, jax.numpy as jnp
import model as M
c = M.Const(sys.argv[1]); S = json.load(open(sys.argv[1]))['shapes']
H, _ = M.tract(c, jnp.asarray([s['areas'] for s in S], jnp.float32), jnp.asarray([max(s['velum'], 0) for s in S], jnp.float32), jnp.asarray([s['lat'] for s in S], jnp.float32), None, jnp.ones(len(S)))
f = np.arange(M.NB) * M.FS / M.NF; dF, dB, n = [], [], 0
def fine(h):  # rational local fit: 1/|H|^2 is near a parabola at a resonance
    P = np.abs(h) ** 2; o = []
    for i in range(3, len(P) - 2):
        if P[i] > P[i - 1] and P[i] >= P[i + 1]:
            a, b, d = np.polyfit([-1, 0, 1], 1 / P[i - 1:i + 2] * P[i], 2); x = -b / 2 / a; m = d - b * b / 4 / a
            if a > 0 and m > 0: o.append((f[i] + x * f[1], 2 * np.sqrt(m / a) * f[1]))
    return o
for i, s in enumerate(S):
    a = fine(np.fft.rfft(s['ir'], M.NF * 4)[::4][:M.NB]); b = fine(np.asarray(H[i]))
    for p, q in list(zip(a, b))[:4]: dF.append(q[0] - p[0]); dB.append((q[1] - p[1]) / p[1] * 100); n += 1
print(len(S), 'shapes,', n, 'resonances: formant difference max %.3f Hz, bandwidth difference max %.2f %%, median %.4f %%' % (np.abs(dF).max(), np.abs(dB).max(), np.median(np.abs(dB))))
