"""The men study's measures (../../men-20261222/scripts, unchanged) for renders of render.mjs, with the range of the seven men.
  python3 -I meas.py <root> <out.json> <name> ...       <root>/<name>/ = output of render.mjs. Aligns with PocketSphinx, measures, prints a table."""
import importlib.util, json, os, sys
M = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/../../men-20261222/scripts')
def mod(n):
    sp = importlib.util.spec_from_file_location(n, f'{M}/{n}.py'); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m
root, out, names = sys.argv[1], sys.argv[2], sys.argv[3:]
p, me, tb = mod('prep'), mod('measure'), mod('table'); ref = json.load(open(M + '/../reference.json'))['measures']
R = json.load(open(out)) if os.path.exists(out) else {}
for n in names:
    d = f'{root}/{n}'; p.engine(d, d + '/items.json'); p.align(d); v = tb.values(tb.T(me.run(d))); R[n] = {k: float(f'{x:.4g}') for k, x in v.items() if x == x and k in ref}
    json.dump(R, open(out, 'w'), separators=(',', ':'))
K = ['src.hnrhf', 'src.hnr', 'src.jitter', 'src.shimmer', 'src.cpp', 'src.h12', 'src.h1a3', 'f0.fall', 'f0.range', 'f0.median', 'level.fall', 'level.vowelSD', 'move.F1speed', 'move.F2speed', 'glide.mono.F1', 'glide.mono.F2', 'flap.T.closure', 'flap.D.closure', 'fric.S.level', 'fric.SH.level', 'fric.TH.level', 'fric.Z.level']
print(f"{'':16s}{'low':>8s}{'high':>8s}" + ''.join(f'{n:>8s}' for n in R))
for k in K:
    if k in ref: print(f"{k:16s}{ref[k]['lo']:8.3g}{ref[k]['hi']:8.3g}" + ''.join(f"{R[n].get(k, float('nan')):8.3g}" for n in R))
