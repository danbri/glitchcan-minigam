"""Changes of the pulses and of the breath, as rules with few numbers. No recording, no network.
rule (all may be left out):
 per      change of the period from pulse to pulse in loud voice, %;  amp: change of the strength, dB;  shape: change of the shape (units of the network output)
 weak     the voice changes ten times as much when it is so many dB weaker (0 = the same everywhere);  most: the largest period change, %
 wan      slow change of the period, % (keeps 0.8 of itself from pulse to pulse)
 beat     size of the measured beat of a man's breath (1 = as in src/folds.js); n0..n4, hf, hiss: dB for the breath bands, the hiss at the folds and the hiss in the mouth, only where there is voice
 full     breath beats fully with pulses down to so many dB under the loud ones (without it: ln strength -1.6 and over; this voice stays under that)
 hb       1: the hiss in the mouth beats too, where there is voice
 size     mean size of the breath over the period
 corner   size of the closing corner (place, period: where it is, and the usual period of the voice, s)"""
import numpy as np
BREATH = np.array([[.6, .2, .2, .1, .1, 0, 0, .3, .1, -.5, -.5, -.2], [3.9, 2.4, .4, -.6, -2, -3.4, -3.2, -1.2, -1, -2, -1, 1.5]])
def changes(g, vo, rule, logA, seed=1):
    """closure instants (s), voiced or not, ln strength of the pulses -> new instants, px of net3.engine3"""
    if not rule: return g, None
    R = lambda k, d=0.: float(rule.get(k, d)); r = np.random.default_rng(seed); n = len(g); T = np.diff(g, append=2 * g[-1] - g[-2]); v = np.asarray(vo) > 0; z = r.normal(size=(4, n)); u = 8.686 * (np.asarray(logA, float) - np.percentile(np.asarray(logA)[v], 95)); u = np.convolve(np.pad(u, 1, 'edge'), [.25, .5, .25], 'valid')
    f = 10 ** (np.maximum(0, -u - 2) / R('weak')) if R('weak') else np.ones(n); most = R('most', 5.); s = np.where(v, 1., 0.); d, w = np.zeros(n), 0.
    for i in range(1, n): w = .8 * w + .6 * z[1, i]; d[i] = .92 * d[i - 1] + s[i] * T[i - 1] * np.clip(min(most, R('per') * f[i]) * z[0, i] + R('wan') * w, -12, 12) / 100
    h = np.minimum(f, most / max(R('per'), .1)); px = dict(dA=s * z[2] * h * R('amp') / 8.686, dR=s * z[3] * h * R('shape'), nz=np.array([R(f'n{j}') for j in range(5)]) / 8.686, hf=R('hf') / 8.686, fr=R('hiss') / 8.686)
    if 'beat' in rule: c = rule['beat'] * BREATH; px['be'] = (c - 10 * np.log10(np.mean(10 ** (c / 10), 1, keepdims=True))) / 8.686 + np.log(R('size', .83)); px['hb'] = R('hb')
    px['lk'] = np.exp(-np.percentile(np.asarray(logA)[v], 95)) / 5 * 10 ** (R('full') / 20) if 'full' in rule else 1.
    if 'corner' in rule: px['co'] = np.array([rule['corner'], R('place', 1.12), np.log(R('period', .0088)), 1.5])
    return g + d, px
