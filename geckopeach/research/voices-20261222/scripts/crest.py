"""Crest factor (peak over vowel RMS, dB) of the tools/check.mjs text for each setting; limit 19.  python3 crest.py <voice> <settings.json>"""
import json, sys
import common as c
T = 'The quick brown fox jumps over the lazy dog. She sells sea shells, then he hides fifty big cats. Measure the azure hinge, judge the young thing! Why? Oil, ahoy, rhythm, vision.'
R = c.lossrun.Runner('crest', sys.argv[1])
for n, k in json.load(open(sys.argv[2])).items():
    r = R.ask(cmd='render', knobs=k, text=T, seed=7, out=R.tmp); print('%-6s %-14s crest %.1f dB, %.2f s, finite %s' % (sys.argv[1], n, r['crest'], r['dur'], r['finite']))
