"""python3 mkconfirm.py <voice> <name in line-<voice>.json>  -> ../confirm-<voice>.json {base, G, new}"""
import json, os, sys
import common as c
v, n = sys.argv[1:3]; o = {'base': {}, 'G': c.G[v], 'new': json.load(open(os.path.join(c.D, 'line-%s.json' % v)))[n]}
json.dump(o, open(os.path.join(c.D, 'confirm-%s.json' % v), 'w'), indent=0); print(v, n, {k: len(x) for k, x in o.items()})
