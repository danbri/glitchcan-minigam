"""Test wvs: is the extra pulse shape a SOURCE? Use after patch.py on a copy of the work folder: python3 patch-state.py <folder>, then fit.py --cond a with SRC=wv.
The weights of the four learned shapes are not free tracks. They are one fixed function (second order, 36 constants for a sentence) of Rd, pulse level and pitch.
So the source has the same tracks as the present engine. If this keeps the gain of wv, a source rule can make it. If not, wv works as a filter in time (work of the mouth, or more source state)."""
import sys
p = sys.argv[1] + '/synth.py'; s = open(p).read()
def r(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a); s = s.replace(a, b)
r("P['t']['wt'] = track(np.zeros((K, 4)), K)", "P['g']['ws'] = (.02 * np.random.default_rng(2).normal(size=(9, 4))).astype(np.float32)")
r("not in ('eq', 'w0', 'wb')", "not in ('eq', 'w0', 'wb', 'ws')")
r("C = P['g']['w0'] + fr['wt'] @ P['g']['wb']", """tf = (jnp.arange(T) + .5) * M.HOP / M.FS; lp = jnp.log(jnp.maximum(jnp.diff(gci, append=gci[-1] + .008), .002) / .008)
        a1, a2, a3 = jnp.interp(tf, gci, p['Rd']), jnp.interp(tf, gci, jnp.clip(p['logA'], -6, 1)) + 2.5, 3 * jnp.interp(tf, gci, jnp.clip(lp, -1, 1))
        C = P['g']['w0'] + jnp.stack([a1, a2, a3, a1 * a1, a2 * a2, a3 * a3, a1 * a2, a1 * a3, a2 * a3], 1) @ P['g']['ws'] @ P['g']['wb']""")
open(p, 'w').write(s)
