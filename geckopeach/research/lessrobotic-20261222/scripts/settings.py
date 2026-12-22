"""Writes settings.json (A live man, A2 = A + the hiss gains R of branch wip/geckopeach-hiss, B source, C contour, D flaps and movement, E all).  python3 settings.py <set-man.json of that branch>"""
import json, os, sys
f = os.path.dirname(os.path.abspath(__file__)) + '/../settings.json'
R = json.load(open(sys.argv[1]))['R'] if len(sys.argv) > 1 else json.load(open(f))['A2']
B = {'SOURCE_KNOBS.hfNoise': .04, 'SOURCE_KNOBS.hfLp': 6000, 'SOURCE_KNOBS.hfFloor': .15, 'SOURCE_KNOBS.drift': 18, 'SOURCE_KNOBS.jitCor': .036, 'SOURCE_KNOBS.shimCor': .045, 'SOURCE_KNOBS.corRho': .6}
C = {'VOICE_KNOBS.pitchTop': 2.6, 'VOICE_KNOBS.declination': 5, 'VOICE_KNOBS.declinationRate': 2.2, 'VOICE_KNOBS.finalLow': -5, 'VOICE_KNOBS.accentAlt': .5, 'VOICE_KNOBS.accentAltDb': -1.5,
     'VOICE_KNOBS.effortStart': 2, 'VOICE_KNOBS.effortEnd': -3, 'VOICE_KNOBS.effortFinal': -1.5, 'VOICE_KNOBS.promUnstressed': -4.5, 'VOICE_KNOBS.promFunc': -3.5, 'VOICE_KNOBS.effortRd': .05, 'VOICE.rdLoud': .3}
D = {'VOWEL_KNOBS.flapTD': 1, 'VOWEL_KNOBS.viscOpen': .4, 'VOICE_KNOBS.visc': 1.6, 'VOICE_KNOBS.viscAt': .15, 'VOICE_KNOBS.vowelSpeed': 1.6, 'VOWEL_KNOBS.v2v': .4, 'VOWEL_KNOBS.v2vAt': .35}
json.dump({'A': {}, 'A2': R, 'B': {**R, **B}, 'C': {**R, **C}, 'D': {**R, **D}, 'E': {**R, **B, **C, **D}}, open(f, 'w'), indent=1)
