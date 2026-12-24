"""Inputs and reference tracks of one voice of an mnet network, for ../port/same-tracks.mjs (../port/dump.py for several speakers).  python3 mdump.py <ema.pkl> <speaker> <out.json> [n sentences of V] [voices.json name]      with a voice: its mix says the sentences of the speaker"""
import json, sys, pickle
from mnet import *
from mdata import mdata, S_
ck, sp, out = sys.argv[1:4]; q = pickle.load(open(ck, 'rb')); D, tr, va, te = mdata([sp]); P = json.load(open(S_ + f'{sp}/plan-man.json')); VO = json.load(open(sys.argv[5]))[sys.argv[6]] if len(sys.argv) > 6 else None; SH = fold(jax.tree.map(jnp.asarray, q['SH']), VO['mix'] if VO else [float(s == sp) for s in q['spk']])
if VO: mv = json.load(open(S_ + 'spk-shift.json'))[sp] - np.log(VO['pitch'] / 125.3) / .25; [d['flt'].__setitem__((slice(None), 12), d['flt'][:, 12] + mv) for d in D.values()]  # the page takes the pitch of the voice away, not that of the speaker
f = jax.jit(lambda i, l, p: net(SH['net'], i, l, p)[0]); b = bounds(); T = 480; o = {}
for i in va[sp][:int(sys.argv[4]) if len(sys.argv) > 4 else 20]:
    d = D[i]; n = len(d['idx']); j = np.minimum(np.arange(T), n - 1); r = np.asarray(f(d['idx'][j][None], d['flt'][j][None], d['pr'][j][None]))[:n]; v = {k: np.asarray(S.sig(r[:, z], b[k])) if k in b else r[:, z] for z, k in enumerate(OUT)} | {'n%d' % k: np.clip(r[:, 22 + k], -9, 2) for k in range(5)} | {'q%d' % (4 + k): .5 * np.tanh(r[:, 27 + k]) for k in range(2)}
    o[i] = dict(dur=d['dur'], al=[[p[0], p[1][0], p[1][3], p[2]] for p in d['al']], gci=[float(x) for x in d['gci']], w=P[i]['w'], x=P[i]['x'], src=P[i]['src'], flt=np.round(d['flt'].astype(float), 7).tolist(), pr=np.round(d['pr'].astype(float), 7).tolist(), rel=d['rel'], out={k: [float('%.8g' % z) for z in v[k]] for k in v})
json.dump(o, open(out, 'w')); print(len(o))
