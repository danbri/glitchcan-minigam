"""hear6.py of ../../../regular-high-20261231/check with a third form: a name that ends with -page is the room with the VOICE at the level of dry (as the page plays it), not the whole sound at equal level.
  python3 hear_room.py <noise.npz> <out.json> mold-page=fr/mold-a21 ...      (dry: the same folder with -dry in place of -a21)      table: as hear6.py"""
import os, sys
P = os.path.dirname(os.path.abspath(__file__)) + '/../../../regular-high-20261231/check/scripts/'; t = open(P + 'hear6.py').read()
t = t.replace('os.path.dirname(os.path.abspath(__file__))', repr(P[:-1])); a = "exec(compile(s, 'hear6', 'exec'))"; assert t.count(a) == 1
NEW = '''
def page(d, s, i):
    from norm import BAND, FLOOR, active, pink; from scipy.signal import fftconvolve
    D, Y = [fftconvolve(sf.read(f"{q}/{s}/{i}.wav")[0].astype(float), BAND, "same") for q in (d.replace("-a21", "-dry"), d)]; r = active(D)[1]; a = np.flatnonzero(active(Y)[0]); b, e = max(0, a[0] * 160 - 800), min(len(Y), (a[-1] + 1) * 160 + 1600)
    x = Y[b:e] * LEVEL / r; k = np.linspace(0, 1, 160); x[:160] *= k; x[-160:] *= k[::-1]; return np.clip(x + pink(len(x), 2) * LEVEL * FLOOR, -.99, .99).astype(np.float32)
'''
t = t.replace(a, f'''sub("K = {{s: norm(*sf.read(f'{{d}}/{{s}}/{{i}}.wav'), 1) for s in N}}", "K = {{s: page(d, s, i) if n.endswith('-page') else norm(*sf.read(f'{{d}}/{{s}}/{{i}}.wav'), 1) for s in N}}"); sub("for a in names:", {NEW!r} + "for a in names:"); {a}''')
exec(compile(t, 'hear_room', 'exec'))
