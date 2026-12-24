"""Network file of the controller (research/natural-20261222/ctrl, a pickle) -> the weights file of the page (src/net-voice.js reads it).
  python3 geckopeach/tools/export-net.py <best.pkl> <out.bin> [--bits 8|16|32]
Format: 4 bytes: length of the JSON header; the header; padding to 4 bytes; the arrays one after the other, each at a multiple of 4 bytes.
A matrix (inputs x outputs) is stored by outputs, and each output has its own scale in the header (value = scale x whole number).
The constants of the voice go with it; also those of net.py extras(): a fine equaliser, spectra of breath, hiss and floor, stored pulse shapes.
Several voices in one file (research/natural-20261222/speakers/mnet.py): --voices voices.json {name: {mix: [weight of each speaker], sections, pitch: Hz (median), rate, table: releases, dips: 0 = without the measured pitch curves in the consonants}}. The matrices are shared; each voice has its own biases, gains and constants (header: voices).
A later network of the same form (same features and outputs, any number of hidden values, any filters) needs only this command. Record: docs/geckopeach-netvoice-20261223.md"""
import argparse, json, os, pickle, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../research/natural-20261222/ctrl'); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../research/natural-20261222/diff/scripts')
from cdata import FV, PHONES, OUT, NM, bounds
ap = argparse.ArgumentParser(); ap.add_argument('net'); ap.add_argument('out'); ap.add_argument('--bits', type=int, default=8); ap.add_argument('--sections', type=int, default=43, help='sections of the training tube at 48 kHz'); ap.add_argument('--fixlen', action='store_true', help='the training did not use the length'); ap.add_argument('--level', type=float, default=1., help='factor on the level input (vary/calib.py)'); ap.add_argument('--voices'); ap.add_argument('--habits', help='bank of real phones (g4man/bank.py) for a network with habits'); ap.add_argument('--amount', type=float, default=1.); ap.add_argument('--near', type=int, default=12); a = ap.parse_args()
q = pickle.load(open(a.net, 'rb')); w, g, args = {k: np.asarray(v, np.float64) for k, v in q['SH']['net'].items()}, q['SH']['g'], q['args']
VO = json.load(open(a.voices)) if a.voices else None; BIAS = dict(a='ab', c='cb', b='bb', o='ob', g='gain')
BASE = w
def top(G, m, real):
    """Constants of a mix m. Above 7 kHz the filters come from the real speakers only (weights real): a recording played slower has an empty top band (speakers/NET.md 15)."""
    g = {k: np.tensordot(m, x, 1) for k, x in G.items()}
    if real is None: return g
    mel = lambda f: np.log10(1 + f / 700); F = np.linspace(0, 8000, 801); x = mel(F) / mel(8000); w = np.clip((F - 6200) / 800, 0, 1); w = w * w * (3 - 2 * w); real = np.array(real, float)
    def fit(ks, first):  # one filter: its keys, the number of its first cosine
        c = np.concatenate([g[k] for k in ks]); r = np.concatenate([np.tensordot(real, G[k], 1) for k in ks]); B = np.stack([np.cos(np.pi * (j + first) * x) for j in range(24)], 1); y = (1 - w) * (B[:, :len(c)] @ c) + w * (B[:, :len(r)] @ r)
        return np.linalg.lstsq(np.vstack([B, 1e-2 * np.eye(24)]), np.r_[y, np.zeros(24)], rcond=None)[0]
    e = fit(['eq', 'eq2'], 1); g['eq'], g['eq2'] = e[:6], e[6:]
    for k in ('ea', 'ef', 'el'): g[k] = fit([k], 0)
    return g

def voice(v):
    """biases and constants of a mix of speakers (mnet.py fold)"""
    m = np.array(v['mix'], float); return {**BASE, **{b: BASE[b] + m @ np.asarray(q['SH']['s'][k], float) for k, b in BIAS.items()}}, top({k: np.asarray(x, float) for k, x in q['SH']['g'].items()}, m, v.get('gmix'))
if VO: w, g = voice(next(iter(VO.values())))
import synth as S
sg = lambda x, k: float(S.GL[k][0] + (S.GL[k][1] - S.GL[k][0]) / (1 + np.exp(-float(x))))
if w['ob'].shape[0] not in (22, 29): sys.exit('this network has %d outputs; src/net-voice.js has code for 22 and 29' % w['ob'].shape[0])
if w['ob'].shape[0] == 29: OUT = OUT + ['n%d' % k for k in range(5)] + ['q4', 'q5']  # bands of glottal noise, finer shape modes (net.py widen)
if a.sections != 43: S.COM['place'] = tuple((v + .5) * a.sections / 43 - .5 for v in S.COM['place'])  # the place of the hiss: the same part of the tube (research/natural-20261222/r3net/net3.py)
X = 'w0' in g
if args.get('noresid'): w['gain'] = 0 * w['gain']
NI = int(w['a'].shape[0]); NF = NI - 5 * w['f'].shape[1]; NF -= 22 * (NF > 40); NZ = args.get('nz', 0); NF -= 3 * NZ  # features of a step: 23, + 3 of the releases (r3net), + 1 level (vary)
W = dict(emb=FV @ w['f'] + w['e'], **{k: w[k] for k in 'abco'}); blob = b''; arr = {}
for k, m in W.items():
    m = m.T; i, o = m.shape[1], m.shape[0]; b = 32 if k == 'emb' else a.bits  # m: (outputs, inputs)
    if b == 32: d = m.astype('<f4'); sc = None
    else: t = 2 ** (b - 1) - 1; sc = np.maximum(np.abs(m).max(1), 1e-9) / t; d = np.round(m / sc[:, None]).astype('<i2' if b == 16 else 'i1'); sc = [float('%.7g' % x) for x in sc]
    arr[k] = dict(at=len(blob), inputs=i, outputs=o, bits=b, scale=sc); d = d.tobytes(); blob += d + bytes(-len(d) % 4)
if NZ: BK = json.load(open(a.habits)); assert BK['n'] == NZ; m = np.array(BK['rows']).T; sc = np.maximum(np.abs(m).max(1), 1e-9) / 127; d = np.round(m / sc[:, None]).astype('i1').tobytes(); arr['habits'] = dict(at=len(blob), inputs=m.shape[1], outputs=m.shape[0], bits=8, scale=[float('%.7g' % x) for x in sc]); blob += d + bytes(-len(d) % 4)
f = lambda v: [float('%.8g' % x) for x in np.asarray(v).ravel()]
HERE = os.path.dirname(os.path.abspath(__file__))
def own(w, g, sections, length, table):
    """the part of the header that is different for each voice"""
    return dict(bias=dict(a=f(w['ab']), b=f(w['bb']), c=f(w['cb']), o=f(w['ob'])), gain=f(w['gain']), **(dict(chance=[f(v) for v in w['z']]) if 'z' in w else {}),
        **(dict(release=json.load(open(table))) if 'vb' in g else {}),  # when a stop opens: phone x class -> [depth dB, a, b] (r3net/releases.py)
        voice=dict(sections=sections, length=length, returnPhase=sg(g['rp'], 'rp'), bar=sg(g['bar'], 'bar'), floor=sg(g['floor'], 'floor'), eq=f(g['eq']) if not X else f(np.concatenate([g['eq'], g['eq2']])), **(dict(breath=f(g['ea']), hiss=f(g['ef']), floorShape=f(g['el']), pulse=dict(base=f(g['w0']), shapes=[f(v) for v in g['wb']], weights=[f(v) for v in g['ws']]), **(dict(gates=[f(np.exp(np.clip(v, -4, 3))) for v in np.asarray(g['ga'])]) if 'ga' in g else {}), **(dict(burst=f(g['vb'])) if 'vb' in g else {}), **(dict(clicks=[f(v) for v in g['gb']]) if 'gb' in g else {})) if X else {})))
head = dict(format='geckopeach-net-1', name=os.path.basename(a.net), step=int(q['step']), heldOutLoss=round(float(q['val']), 4), phones=PHONES, outputs=OUT, range={k: [float(x) for x in bounds()[k][:2]] for k in OUT if k in bounds()}, smooth=[int(v) for v in args['sm'].split(',')], slow=NM,
    planner=NI > 5 * w['f'].shape[1] + 40, **({'level': a.level} if NF in (24, 27) else {}), **(dict(habits=dict(n=NZ, near=a.near, amount=a.amount, **{'from': BK['from']})) if NZ else {}), arrays=arr)
if VO:  # pitch: times the pitch of data/prosody-man.json (its median: MAN Hz); mid: what the network subtracts from its pitch input
    MAN = 125.3; head['voices'] = {n: dict(**own(*voice(v), 43, v['sections'] / 43, v.get('table') or HERE + '/../research/natural-20261222/speakers/tables/all.json'), pitch=round(v['pitch'] / MAN, 5), rate=v.get('rate', 1), **({'dips': v['dips']} if 'dips' in v else {}), mid=round(float(np.log(v['pitch'] / MAN) / .25), 5), mix=v['mix']) for n, v in VO.items()}
else: head.update(own(w, g, a.sections, 1. if a.fixlen else sg(g['length'], 'length'), HERE + '/../research/natural-20261222/r3net/release-table.json'))
h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * (-(4 + len(h)) % 4); open(a.out, 'wb').write(np.uint32(len(h)).astype('<u4').tobytes() + h + blob); print(a.out, os.path.getsize(a.out), 'bytes, header', len(h), 'voices', {n: (v['voice']['length'], v['pitch']) for n, v in head['voices'].items()} if VO else head['voice'])
