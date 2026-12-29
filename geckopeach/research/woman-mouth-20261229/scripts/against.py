"""Formants and colour of the voices of measure.py against af_heart (`heart`): mean size of the error of F1 to F4 (%), mean ratio, colour in 14 bands (dB).   python3 against.py <measures.json>"""
import json, os, sys, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../identity-20261229/scripts'); from measure import off
m = json.load(open(sys.argv[1])); h = m['heart']
for n, v in m.items(): print('%-10s against af_heart' % n, *off(v['formants'], h['formants'])[:2], 'colour %.2f' % np.abs(np.array(v['colour']) - h['colour']).mean())
