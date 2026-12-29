"""Likeness of each pair of voices in one folder.   python3 pairs.py <out.json> <folder> <names ...>"""
import json, sys; from like import voice, like
o, d, N = sys.argv[1], sys.argv[2], sys.argv[3:]; V = {n: voice(d + '/' + n) for n in N}; K = ('resnet', 'titanet', 'eres2net'); J = {f'{a} - {b}': [round(float(like(V[a], V[b], k)), 3) for k in K] for i, a in enumerate(N) for b in N[i + 1:]}; [print(k, v) for k, v in J.items()]; json.dump(J, open(o, 'w'), indent=1)
