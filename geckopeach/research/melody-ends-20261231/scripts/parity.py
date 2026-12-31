"""The engine (points.mjs) against forms.py on the same statements.   python3 parity.py <dump> <points.json> <person> <woman or man>"""
import json, sys, numpy as np; from trial import dump; import ends
P = json.load(open(sys.argv[2]))[sys.argv[3]]; D = []; C = []
for i, _, q in dump(sys.argv[1]):
    if i in P and len(P[i]) == 1: d = np.array(P[i][0]['y']) - ends.make('vote', q, sys.argv[4]); C.append(d.mean()); D.append(np.abs(d - d.mean()).max())
print(sys.argv[3], len(D), 'statements, largest difference %.4f semitones, constant %.3f to %.3f' % (max(D), min(C), max(C)))
