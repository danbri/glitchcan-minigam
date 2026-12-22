"""The start point of the design: the setting of transfer-<voice>.json with the full transfer (G+abcd).  python3 pick.py <voice>  -> start-<voice>.json"""
import json, os, sys
import common as c
v = sys.argv[1]; json.dump(json.load(open(os.path.join(c.D, 'transfer-%s.json' % v)))['G+abcd'], open(os.path.join(c.D, 'start-%s.json' % v), 'w'), indent=0)
