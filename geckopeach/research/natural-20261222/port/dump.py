"""Inputs and reference tracks of the network for the test of src/net-voice.js.  python3 dump.py <net.pkl> <t20|val> <out.json> [data.pkl]     data.pkl: data-rel.pkl for a network with releases
A network with habits (g4man): HABITS=<z.pkl of zdata.py> before the command.
A network with the level input: also <levels.pkl of join2/levdata2.py> <factor of export-net.py --level>.
Reference: ctrl/net.py and the decoding of diff/scripts/synth.py, as ctrl/render.py uses them. T20 only tests the port here; nothing is chosen with it."""
import json, os, pickle, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../ctrl')
from net import *
from render import ids_of
W = '/home/user/wt-diff-dl/ctrl/'; D = pickle.load(open(sys.argv[4] if len(sys.argv) > 4 else W + 'data.pkl', 'rb')); U = json.load(open(W + 'usable.json')); P = json.load(open(W + 'plan.json')); q = pickle.load(open(sys.argv[1], 'rb')); a = q['args']; o = {}
if a.get('tube', 43) == 46: S.COM['place'] = tuple((v + .5) * 46 / 43 - .5 for v in S.COM['place'])
SH = jax.tree.map(jnp.asarray, q['SH']); f = jax.jit(lambda i, l, p: net(SH['net'], i, l, p, sm=tuple(int(v) for v in a['sm'].split(',')), resid=not a['noresid'])[0]); b = bounds(); T = 360; nf = 26 if 'vb' in SH['g'] else 23; LV = pickle.load(open(sys.argv[5], 'rb')) if len(sys.argv) > 5 else None
HB = pickle.load(open(os.environ['HABITS'], 'rb')) if 'HABITS' in os.environ else None
if HB: sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../g4man'); from habits import cols
for i in ids_of(sys.argv[2], D, U):
    d = D[i]; nl = nf + (LV is not None); d, nl = ({**d, 'flt': np.c_[d['flt'][:, :nf], cols(d, HB[i])]}, nl + 3 * HB[i].shape[1]) if HB else (d, nl); d = {**d, 'flt': np.c_[d['flt'][:, :nf], float(sys.argv[6]) * LV[i]].astype(np.float32)} if LV else d; n = len(d['idx']); j = np.minimum(np.arange(T), n - 1); r = np.asarray(f(d['idx'][j][None], d['flt'][j][None, :, :nl], d['pr'][j][None]))[:n]; X = params(jnp.asarray(r), SH['g'])
    v = {k: np.asarray(S.sig(r[:, z], b[k])) if k in b else r[:, z] for z, k in enumerate(OUT)}
    if r.shape[1] == 29: v |= {'n%d' % k: np.clip(r[:, 22 + k], -9, 2) for k in range(5)}; v |= {'q%d' % (4 + k): .5 * np.tanh(r[:, 27 + k]) for k in range(2)}
    o[i] = dict(dur=d['dur'], al=[[p[0], p[1][0], p[1][3], p[2]] for p in d['al']], gci=[float(x) for x in d['gci']], w=P[i]['w'], x=P[i]['x'], src=P[i]['src'], flt=np.round(d['flt'][:, :nl].astype(float), 7).tolist(), pr=np.round(d['pr'].astype(float), 7).tolist(), **(dict(rel=d['rel']) if nf == 26 else {}), **(dict(level=dict(t=[k * .01 for k in range(n)], v=LV[i].astype(float).tolist())) if LV else {}), **(dict(habits=HB[i].astype(float).tolist()) if HB else {}), out={k: [float('%.8g' % z) for z in v[k]] for k in v})
json.dump(o, open(sys.argv[3], 'w')); print(len(o))
