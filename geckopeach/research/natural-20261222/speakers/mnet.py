"""One network for several speakers. The shared network is that of ../r3net (k8: 29 outputs, valve). Each speaker has a small vector: it moves the bias of the three hidden layers and of the outputs, and the gain of the planner,
and it has its own constants g (source, equaliser, noises). A voice is a mix of speakers: four numbers with sum 1 (fold). So a voice is again a network of the old form, with other biases: the page needs no other code.
Tube length: whole sections of the page (sections / 43): bdl 45, rms 48, slt 36, clb 38 (fits: 1.047, 1.116, 0.829, 0.872 = 45.0, 48.0, 35.6, 37.5). Not trained."""
import os, sys
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../r3net', H]
from net3 import *
LB = (.7, 1.3); S.GL['length'] = (*LB, 1.); SPK = ['bdl', 'rms', 'slt', 'clb']; SECT = dict(bdl=45, rms=48, slt=36, clb=38); rawlen = lambda n: jnp.float32(S.inv(n / 43, *LB)); BIAS = dict(a='ab', c='cb', b='bb', o='ob', g='gain')
def start(SH, spk=SPK):
    n = SH['net']; g = {**SH['g']}; return dict(net=n, s={k: jnp.zeros((len(spk), *n[b].shape)) for k, b in BIAS.items()}, g={**{k: jnp.stack([jnp.asarray(v, jnp.float32)] * len(spk)) for k, v in g.items()}, 'length': jnp.stack([rawlen(SECT[s]) for s in spk])})
def fold(Q, mix, sections=None):
    """the voice `mix` (one weight for each speaker) -> dict(net, g) of the old form"""
    mix = jnp.asarray(mix, jnp.float32); n = {**Q['net'], **{b: Q['net'][b] + mix @ Q['s'][k] for k, b in BIAS.items()}}; g = {k: jnp.tensordot(mix, v, 1) for k, v in Q['g'].items()}; g['length'] = jax.lax.stop_gradient(g['length'] if sections is None else rawlen(sections)); return dict(net=n, g=g)
