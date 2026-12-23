"""The closed form of model.py against the impulse response of the JavaScript Tract, on 40 static shapes."""
import json, sys
import numpy as np, jax.numpy as jnp
import model as M
p = sys.argv[1]
c = M.Const(p); S = json.load(open(p))['shapes']
A = jnp.asarray([s['areas'] for s in S], jnp.float32)
v = jnp.asarray([max(s['velum'], 0) for s in S], jnp.float32); lat = jnp.asarray([s['lat'] for s in S], jnp.float32)
wn = np.zeros((len(S), c.n - M.NOISE0), np.float32); wn[:, 38 - M.NOISE0] = 1
H, Hn = M.tract(c, A, v, lat, None, jnp.ones(len(S)), jnp.asarray(wn))
f = np.arange(M.NB) * M.FS / M.NF
def fr(ir):
    x = np.asarray(ir) ; return np.abs(np.fft.rfft(x, M.NF * 4))[::4][:M.NB]
def peaks(h):
    d = 20 * np.log10(h + 1e-12); out = []
    for i in range(3, M.NB - 1):
        if d[i] > d[i-1] and d[i] >= d[i+1]:
            o = .5 * (d[i-1] - d[i+1]) / (d[i-1] - 2*d[i] + d[i+1]); out.append((i + o) * M.FS / M.NF)
    return out[:5]
res = []
b = slice(3, 250)
for i, s in enumerate(S):
    a = fr(s['ir']) ; m = np.abs(np.asarray(H[i])) * .33 * c.ACOUSTIC['outGain']
    an = fr(s['irn']); mn = np.abs(np.asarray(Hn[i])) * .33 * c.ACOUSTIC['outGain'] * .5
    e = 20*np.log10(m[b]/a[b]); en = 20*np.log10(mn[b]/np.maximum(an[b],1e-12)) if an.max() > 1e-6 else np.zeros(1)
    pa, pm = peaks(a), peaks(m); k = min(len(pa), len(pm), 4)
    res.append((np.sqrt(np.mean(e**2)), np.abs(e).max(), np.median(en), np.std(en), np.abs(np.array(pa[:k]) - pm[:k]).max() if k else 0))
    print(s['name'], 'glottal rms/max dB %.3f %.3f | noise med %.2f sd %.2f | formant diff max %.2f Hz' % res[-1])
r = np.array(res); print('MEAN', r.mean(0), 'MAX', r.max(0))
