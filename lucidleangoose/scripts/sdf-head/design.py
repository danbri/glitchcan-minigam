"""What is changed by design after the fit: python3 scripts/sdf-head/design.py <in.json> <out.json>
Neck: the neck of the mesh is 430 to 450 mm round; this one is about 350 mm. The seven shapes of the neck get these numbers, and the bumps of the fitted neck go away. The errors against the mesh in the region neck are then the size of the change.
Corner of the mouth: three small bumps that the fit put there make a pit below the corner, so they go away.
The places in the lists of moves are shifted, because the flat list gets shorter."""
import copy, json, sys
from field import Field
NECK = {'neck': (24, [-64, -80, 0, -106, -190, 8, 42, 41]), 'collar': (26, [-108, -240, 11, 46, 60, 46, 0, 0, .1]), 'throat': (22, [-63, -150, 4, 13, 34, 13, 0, 0, .35])}
for name, s in (('right', 1), ('left', -1)):
    NECK['sternomastoid ' + name] = (14, [-82, -62, 42 * s, -56, -222, 10 + 15 * s, 12, 11]); NECK['trapezius ' + name] = (24, [-112, -66, 14 * s, -126, -225, 10 + 34 * s, 18, 20])
PITS = ((20.7, -74.5, 30.5), (22.6, -76.8, 26.4), (23.8, -75.4, 21.8)) # middle of each bump, mm
def bare(d): return {k: v for k, v in d.items() if k not in ('moves', 'poses')}
def designed(data):
    d = copy.deepcopy(data); keep = [i for i, b in enumerate(d['bumps']) if b['s'] != 'one' and not any(max(abs(x - y) for x, y in zip(b['v'], p)) < .1 for p in PITS)]; d['bumps'] = [d['bumps'][i] for i in keep]
    for s in d['shapes']:
        if s['n'] in NECK: s['k'], v = NECK[s['n']]; s['v'] = [float(x) for x in v]
    new = {k: o for o, k in enumerate(Field(bare(d), True).name)}; place = {}
    for o, (k, j) in enumerate(Field(bare(data), True).name):
        if k[0] == 'bumps':
            if k[1] not in keep: continue
            k = ('bumps', keep.index(k[1]), k[2])
        elif k[0] == 'shapes' and d['shapes'][k[1]]['n'] in NECK: continue
        place[o] = new[(k, j)]
    move = lambda l: [[place[i], v] for i, v in l if i in place]; d['moves'] = {n: move(l) for n, l in d['moves'].items()}
    for c in d['poses']: c['moves'] = move(c['moves'])
    return d
if __name__ == '__main__': d = designed(json.load(open(sys.argv[1]))); json.dump(d, open(sys.argv[2], 'w'), separators=(',', ':')); print(len(d['bumps']), 'bumps,', len(Field(bare(d), True).x), 'numbers')
