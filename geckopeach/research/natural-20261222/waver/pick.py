"""The 4 sentences of the pairs, before any sound: the 20 of texts.json in the order of length, cut into four equal groups, a shuffle with the seed 20261224, the first of each group.   python3 pick.py"""
import json, os, random
T = json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/texts.json')); I = sorted(T, key=lambda i: (len(T[i]), i)); r = random.Random(20261224)
for k in range(4): g = I[5 * k:5 * k + 5]; r.shuffle(g); print(g[0], T[g[0]])
