"""The pitch of the four women again with the width that each of them spoke (extra test of A3).   python3 own-width.py <arm-a.json> <out.json>"""
import json, sys, numpy as np
J = json.load(open(sys.argv[1])); st = lambda h: 12 * np.log2(np.array(h) / 100); own = dict(slt=1.55, clb=1.65, eey=1.76, lnh=2.49); O = {i: dict(o=d['o'], text=d['text'], hz={}) for i, d in J.items()}
for r, s in own.items():
    for i, d in J.items(): O[i]['hz'][r + '1'] = (100 * 2 ** ((11.663 + (st(d['hz'][r]) - 11.663) * s / 3.236) / 12)).round(3).tolist()
json.dump(O, open(sys.argv[2], 'w'))
