"""One network for several speakers. The shared network is that of ../r3net (k8: 29 outputs, valve). Each speaker has a small vector: it moves the bias of the three hidden layers and of the outputs, and the gain of the planner,
and it has its own constants g (source, equaliser, noises). A voice is a mix of speakers: four numbers with sum 1 (fold). So a voice is again a network of the old form, with other biases: the page needs no other code.
Tube: exactly that of the page for each speaker (own number of sections, nose and side branches scale with it): bdl 45, rms 48, slt 36, clb 38 (fits: 1.047, 1.116, 0.829, 0.872 x 43 = 45.0, 48.0, 35.6, 37.5). Not trained."""
import os, sys
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../r3net', H]
from net3 import *
SPK = ['bdl', 'rms', 'slt', 'clb']; SECT = dict(bdl=45, rms=48, slt=36, clb=38); BIAS = dict(a='ab', c='cb', b='bb', o='ob', g='gain')
def start(SH, spk=SPK):
    n = SH['net']; g = {**SH['g']}; return dict(net=n, s={k: jnp.zeros((len(spk), *n[b].shape)) for k, b in BIAS.items()}, g={k: jnp.stack([jnp.asarray(v, jnp.float32)] * len(spk)) for k, v in g.items()})
def fold(Q, mix):
    """the voice `mix` (one weight for each speaker) -> dict(net, g) of the old form"""
    mix = jnp.asarray(mix, jnp.float32); n = {**Q['net'], **{b: Q['net'][b] + mix @ Q['s'][k] for k, b in BIAS.items()}}; g = {k: jnp.tensordot(mix, v, 1) for k, v in Q['g'].items()}; return dict(net=n, g=g)
def tube(n):
    """constants of a tube of n sections, as src/tract-core.js makes it (../tract/consts.mjs)"""
    c = M.Const(W + f'r3spk/consts/{n}.json'); c.own = True; return c
