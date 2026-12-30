"""Real readers of CMU ARCTIC through the same kind of mouth network and engine (hear-0, Python engine, 16 kHz), 40 sentences each that it did not learn (sets V and T20).
  python3 arctic.py <hear.npz> <out folder> [readers]     -> <out>/<reader>-teacher, -heard, -even /<id>.flac
heard: closings of the folds from the recording. even: the same pitch without its quick changes (mean over 5 periods each side, weights of a bell), closings by rule."""
import os, sys; os.environ['JAX_PLATFORMS'] = 'cpu'; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../text-20261229/scripts')
import numpy as np, soundfile as sf; from drive import *; from mdata import mdata
def even(g, v):
    T = np.diff(g); on = (v[:-1] > 0) & (v[1:] > 0); l = np.log(np.clip(T, .002, .02)); w = np.exp(-.5 * (np.arange(-5, 6) / 2.5) ** 2); pad = lambda q: np.convolve(np.pad(q, 5, 'edge'), w, 'valid'); m = pad(on * l) / np.maximum(pad(on * 1.), 1e-9); m = np.where(on, m, l); tm = (g[1:] + g[:-1]) / 2; h = [g[0]]
    while h[-1] < g[-1]: h.append(h[-1] + float(np.exp(np.interp(h[-1], tm, m))))
    h = np.array(h); return h, v[np.clip(np.searchsorted(g, h), 0, len(g) - 1)]
if __name__ == '__main__':
    q = load(sys.argv[1]); out = sys.argv[2]
    for r in sys.argv[3:] or ['bdl', 'rms', 'slt', 'clb']:
        D, _, va, te = mdata([r]); s = Speaker(q, r, SEC[r])
        for i in va[r] + te[r]:
            d = D[i]; P = picture(d, Z); g, v = even(d['gci'], d['vo'])
            for n, y in (('teacher', d['x']), ('heard', s.say(d, P)), ('even', s.say({**d, 'gci': g, 'vo': v}, P))): f = f'{out}/{r}-{n}'; os.makedirs(f, exist_ok=True); assert np.isfinite(y).all(); sf.write(f'{f}/{i}.flac', np.clip(np.asarray(y, float) / np.sqrt(np.mean(np.asarray(y, float) ** 2)) * .05, -.99, .99), 16000)
        print(r, len(va[r] + te[r]), flush=True)
