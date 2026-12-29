"""Changes of the pulses and of the breath, as rules with few numbers. No recording, no network.
rule (all may be left out):
 per      change of the period from pulse to pulse in loud voice, %;  amp: change of the strength, dB;  shape: change of the shape (units of the network output)
 weak     the voice changes ten times as much when it is so many dB weaker (0 = the same everywhere);  most: the largest period change, %
 loud     ln strength of a loud pulse of this voice (-1.57: mean of 40 sentences, spread 1 dB)
 pitch    what the reader asks for (1 = the pitch of the voice itself): for a lower voice this network makes all pulses weaker, so `loud` goes down with it
 wan      slow change of the period, % (keeps 0.8 of itself from pulse to pulse)
 beat     size of the measured beat of a man's breath (1 = as in src/folds.js); n0..n4, hf, hiss: dB for the breath bands, the hiss at the folds and the hiss in the mouth, only where there is voice
 full     breath beats fully with pulses down to so many dB under the loud ones (without it: ln strength -1.6 and over; this voice stays under that)
 hb       1: the hiss in the mouth beats too, where there is voice
 size     mean size of the breath over the period
 corner   size of the closing corner (place, period: where it is, and the usual period of the voice, s)"""
import numpy as np
BREATH = np.array([[.6, .2, .2, .1, .1, 0, 0, .3, .1, -.5, -.5, -.2], [3.9, 2.4, .4, -.6, -2, -3.4, -3.2, -1.2, -1, -2, -1, 1.5]])
def uneven(T, voiced, logA, z, rule):
    """periods (s), ln strengths -> how much each closure comes later (s), ln change of the strength. One pulse after the other, nothing from later: works in real time. The same: class Uneven in ../../../new-voice.js. z (3, N): normal random numbers"""
    R = lambda k, d=0.: float(rule.get(k, d)); per, amp, most, loud, w, d = R('per'), R('amp'), R('most', 6.), R('loud', -1.57) + 1.9 * np.log(min(1., R('pitch', 1.))), 0., 0.; D, A, X = [], [], []
    for i in range(len(T)):
        w = .8 * w + .6 * z[1][i]; f = min(10 ** (max(0., 8.686 * (loud - logA[i]) - 2) / R('weak')) if R('weak') else 1., most / max(per, .1))
        if i: d = .92 * d + (T[i - 1] * min(12., max(-12., per * f * z[0][i] + R('wan') * w)) / 100 if voiced[i] else 0.)
        D.append(d); A.append(f * amp / 8.686 * z[2][i] if voiced[i] else 0.); X.append(f if voiced[i] else 0.)
    return np.array(D), np.array(A), np.array(X)
def changes(g, vo, rule, logA, seed=1):
    """closure instants (s), voiced or not, ln strength of the pulses -> new instants, px of net3.engine3"""
    if not rule: return g, None
    R = lambda k, d=0.: float(rule.get(k, d)); n = len(g); z = np.random.default_rng(seed).normal(size=(4, n)); d, dA, f = uneven(np.diff(g, append=2 * g[-1] - g[-2]), np.asarray(vo) > 0, np.asarray(logA, float), z, rule)
    px = dict(dA=dA, dR=f * z[3] * R('shape'), nz=np.array([R(f'n{j}') for j in range(5)]) / 8.686, hf=R('hf') / 8.686, fr=R('hiss') / 8.686)
    if 'beat' in rule: c = rule['beat'] * BREATH; px['be'] = (c - 10 * np.log10(np.mean(10 ** (c / 10), 1, keepdims=True))) / 8.686 + np.log(R('size', .83)); px['hb'] = R('hb')
    px['lk'] = np.exp(-R('loud', -1.57)) / 5 * 10 ** (R('full') / 20) if 'full' in rule else 1.
    if 'corner' in rule: px['co'] = np.array([rule['corner'], R('place', 1.12), np.log(R('period', .0088)), 1.5])
    return g + d, px
def engine(rule):
    """px for the training: the breath that beats and the closing corner, no changes from pulse to pulse; the network finds the sizes of the breath bands itself"""
    q = {k: v for k, v in rule.items() if k not in ('per', 'amp', 'wan', 'weak', 'n0', 'n1', 'n2', 'n3', 'n4', 'hf', 'hiss')}; return changes(np.arange(9) * .01, np.ones(9), q, np.zeros(9))[1] | dict(dA=np.float32(0), dR=np.float32(0))
