"""Constant shapes: closed form (model.py) against the impulse responses of static.mjs, in bands up to 5 kHz and over it.  python3 static.py <js.json> <static.json> <out.json>"""
import json, sys, os, numpy as np, jax.numpy as jnp
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../diff/scripts')
import model as M
c = M.Const(sys.argv[1]); S = json.load(open(sys.argv[2])); f = np.arange(M.NB) * M.FS / M.NF; BD = [(100, 500), (500, 1000), (1000, 2000), (2000, 3500), (3500, 5000), (5000, 7800)]
A, v, l = (jnp.asarray([s[k] for s in S], jnp.float32) for k in ('areas', 'velum', 'lat'))
fr = lambda ir: np.abs(np.fft.rfft(ir, M.NF * 4))[::4][:M.NB]
lev = lambda h: np.array([10 * np.log10((h[(f >= a) & (f < b)] ** 2).mean() + 1e-20) for a, b in BD]); out = {}
H, _ = M.tract(c, A, v, l, None, jnp.ones(len(S))); D = np.array([lev(fr(s['voice'])) - lev(np.abs(np.asarray(H[i])) * .33 * c.ACOUSTIC['outGain']) for i, s in enumerate(S)])
iv = np.unravel_index(np.abs(D).argmax(), D.shape); print("voice source: largest band difference %.2f dB (%s, band %s); median %.3f" % (np.abs(D).max(), S[iv[0]]["name"], BD[iv[1]], np.median(np.abs(D)))); print("  over 0.2 dB:", [(S[i]["name"], np.round(D[i], 2).tolist()) for i in range(len(S)) if np.abs(D[i]).max() > .2]); out["voice"] = np.abs(D).max()
for k in ('old', 'exact'):
    R = []
    for at in S[0][k]:
        w = np.zeros((len(S), c.n - M.NOISE0), np.float32); w[:, int(at) - M.NOISE0] = 1
        _, N = M.tract(c, A, v, l, None, jnp.ones(len(S)), jnp.asarray(w)); m = np.abs(np.asarray(N)) * .33 * c.ACOUSTIC['outGain'] * .5
        for i, s in enumerate(S): R.append((s['name'], int(at), lev(fr(s[k][at])) - lev(m[i])))
    E = np.array([r[2] for r in R]); print(k, 'hiss source, engine minus closed form, all shapes and places: largest under 5 kHz %.2f dB, over %.2f; RMS %.2f' % (np.abs(E[:, :5]).max(), np.abs(E[:, 5]).max(), np.sqrt((E ** 2).mean())))
    for r in R:
        if r[0] in ('s', 'sh', 'f') and r[1] in (37, 38, 39, 40): print('  ', k, r[0], r[1], 'area behind %.3f, at %.3f' % (next(s['areas'][r[1] - 1] for s in S if s['name'] == r[0]), next(s['areas'][r[1]] for s in S if s['name'] == r[0])), np.round(r[2], 1))
    out[k] = dict(max5k=float(np.abs(E[:, :5]).max()), rms=float(np.sqrt((E ** 2).mean())), rows=[(r[0], r[1], np.round(r[2], 2).tolist()) for r in R])
json.dump(out, open(sys.argv[3], 'w'), default=float)
