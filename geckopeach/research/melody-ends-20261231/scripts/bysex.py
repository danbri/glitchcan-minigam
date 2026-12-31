"""The texts of ends2.py texts, women and men apart (the woman says those of women, the man those of men).   python3 bysex.py <table> <texts.json> <out prefix>      -> <prefix>-F.json, -M.json"""
import json, sys; from tables import Table
T = Table(sys.argv[1]); t = json.load(open(sys.argv[2]))
for g in 'FM': o = {i: v for i, v in t.items() if T.g[int(i)] == g}; json.dump(o, open(f'{sys.argv[3]}-{g}.json', 'w')); print(g, len(o))
