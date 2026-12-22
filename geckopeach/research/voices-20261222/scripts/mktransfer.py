"""Settings of the transfer test: base (old voice), G (its repair), G + the man's step by parts.  python3 mktransfer.py  -> transfer-<voice>.json"""
import json, os
import common as c
for v in ('woman', 'boy', 'girl'):
    o = {'base': {}, 'G': c.G[v], **{'G+' + p: c.transfer(v, p) for p in ('a', 'b', 'c', 'd')}, 'G+abcd': c.transfer(v, 'abcd')}
    json.dump(o, open(os.path.join(c.D, 'transfer-%s.json' % v), 'w'), indent=0); print(v, {k: len(x) for k, x in o.items()})
    for k, x in o['G+abcd'].items():
        a = c.value(v, k, c.G[v]); m0 = c.GC.get(k, c.STEPS[k][0] if k in c.STEPS else None)
        if a != m0 and k not in c.ONLY_G: print('   ', k, 'man', m0, '->', c.COMBO[k], '  ', v, a, '->', x)
    print('   not moved:', [k for k in c.COMBO if c.part(k) and k not in o['G+abcd'] ])
