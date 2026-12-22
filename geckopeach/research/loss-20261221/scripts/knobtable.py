"""The knobs of the map: name -> (value now, minus, plus, lo, hi). Steps: 8 % of the range of tools/knobs.mjs, cut at the
range ends (one-sided there). Knobs without a range: a table of our own, about 8-10 % of the value.
SKIP: why a knob is not in the map."""
import json, os, subprocess
HERE = os.path.dirname(os.path.abspath(__file__))
# Sentinel knobs (-1, 0 or null = 'use another knob'): moved about the value that is in force now.
EFFECTIVE = {'CONS_KNOBS.dhInitVoicing': (0.5, 0, 1), 'CONS_KNOBS.dhMedVoicing': (0.5, 0, 1), 'CONS_KNOBS.dhMedAbduct': (0.4, 0, 0.6),
             'CONS_KNOBS.dhMedDeg': (1, 0.8, 1.05), 'CONS_KNOBS.dhPkDb': (12, -12, 18), 'CONS_KNOBS.votAbduct': (0.7, 0.2, 1.2),
             'CONS_KNOBS.funcVelLead': (0.07, 0.01, 0.12), 'CONS_KNOBS.aPreVelLead': (0.07, 0.01, 0.12), 'VOWEL_KNOBS.aReduce': (0.6, 0, 0.8),
             'VOWEL_KNOBS.aInit': (0.6, 0, 0.8), 'VOWEL_KNOBS.aMedRed': (0.6, 0, 0.8), 'VOWEL_KNOBS.aPreC': (1, 0.4, 1.3), 'VOWEL_KNOBS.aPreVL': (1, 0.4, 1.3)}
OWN = {**{'VOWEL_KNOBS.' + k: (0.5, 1.2) for k in ('durTense', 'preLDur', 'preRDur', 'preNasDur', 'aMedDur', 'aPreClus')}, 'VOICE_KNOBS.accentStep': (0.6, 1.2),
       'CONS_KNOBS.vBurst': (0.5, 6), 'CONS_KNOBS.dhInitGain': (0.3, 3), 'CONS_KNOBS.dhGain': (0.3, 3), 'CONS_KNOBS.wallGain': (0, 0.5),
       'ACOUSTIC.radScale': (0.5, 1.5), 'ACOUSTIC.sideArea': (0, 1.5), 'ACOUSTIC.sideLen': (0.05, 0.25), 'ACOUSTIC.outGain': (2, 6), 'ACOUSTIC.loss': (0.996, 1.0),
       'ACOUSTIC.viscous': (0, 0.006), 'ACOUSTIC.hfLoss': (0, 0.1), 'ACOUSTIC.wall': (0, 2), 'ACOUSTIC.wallMass': (0.8, 2.5), 'ACOUSTIC.wallRes': (500, 2000),
       'ACOUSTIC.noseViscous': (0, 3), 'VOICE.f0': (85, 140), 'VOICE.tractCm': (14, 18.5), 'VOICE.Rd': (0.4, 1.4), 'VOICE.rdLoud': (0, 1), 'VOICE.jitter': (0, 0.02),
       'VOICE.shimmer': (0, 0.1), 'VOICE.fricScale': (0.7, 1.4), 'VOICE.lipNoise': (0.4, 3)}
SKIP = {'on/off or integer switch': 'CONS_KNOBS.velumBurst CONS_KNOBS.velumShutOn CONS_KNOBS.velumShutFunc CONS_KNOBS.wallPoles CONS_KNOBS.srcFrontMax CONS_KNOBS.lipJet GESTURE_KNOBS.labRelOn GESTURE_KNOBS.glideBodyWait VOWEL_KNOBS.onsetMedial VOWEL_KNOBS.v2vMax ART_KNOBS.lipContact',
        'text or word list': 'VOWEL_KNOBS.onsetWords VOWEL_KNOBS.aPreCSet VOWEL_KNOBS.aPreVLSet FRONT_KNOBS.weakForms FRONT_KNOBS.lang FRONT_KNOBS.weakOff FRONT_KNOBS.initStrong',
        'off, and a jump to another rule when set (no derivative at off)': 'VOICE_KNOBS.accentRiseSyl VOICE_KNOBS.accentFallSyl VOICE_KNOBS.accentFallShare GESTURE_KNOBS.velarTipL GESTURE_KNOBS.velarTipF GESTURE_KNOBS.labRelV GESTURE_KNOBS.labRelAp GESTURE_KNOBS.labRelDur',
        'the voice sets its own field, the global does nothing': 'SOURCE_KNOBS.rdLoud',
        'the same as another knob of the map': 'VOICE_KNOBS.rdScale'}


def listed():
    p = subprocess.run(['node', os.path.join(HERE, 'worker.mjs')], input='{"cmd":"list"}\n', capture_output=True, text=True)
    return json.loads(p.stdout)['knobs']


def table():
    skip = {k for v in SKIP.values() for k in v.split()}
    T = {}
    L = listed()
    for n, d in L.items():
        if n in skip or n.startswith('LIQUID_KNOBS'): continue
        t = n.split('.')[0]
        v, r = d['value'], d['range']
        if n in EFFECTIVE: v, *r = EFFECTIVE[n]
        elif n in OWN: r = OWN[n]
        elif t == 'OMEGA': r = (v * 0.5, v * 1.7)
        elif t == 'PLACE':
            if n.split('.')[1] not in ('dental', 'alveolar', 'postalveolar', 'palatal', 'velar'): continue
            r = (v - 0.06, v + 0.06)
        elif t == 'DUR':
            if n.split('.')[1] in ('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW AX DX').split(): continue  # vowels: VOWEL_MS
            r = (v * 0.5, v * 1.5)
        elif t == 'VOWEL_MS':
            if v is None: continue
            r = (v * 0.5, v * 1.5)
        elif not r: continue
        lo, hi = r
        h = 0.08 * (hi - lo)
        a, b = max(lo, v - h), min(hi, v + h)
        T[n] = [v, None if v - a < 0.2 * h else a, None if b - v < 0.2 * h else b, lo, hi]
    for v in 'AA AE AH AO EH ER EY IH IY OW UH UW'.split():  # vowel shape: offset of a mode weight or of the lip aperture
        for q in range(4): T['SHAPE.%s.%d' % (v, q)] = [0, -0.05, 0.05, -0.3, 0.3]
        T['SHAPE.%s.4' % v] = [0, -0.15, 0.15, -0.9, 0.9]
    return T


if __name__ == '__main__':
    T = table()
    import collections
    print(len(T), collections.Counter(n.split('.')[0] for n in T))
    print('one-sided', [n for n, t in T.items() if t[1] is None or t[2] is None])
