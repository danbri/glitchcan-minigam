"""The adult lower third of the face as a named term of its own: python3 scripts/sdf-head/adult.py <in.json> <out.json> [strength]
Not fitted: designed by eye from general anatomy, on top of the fit to the mesh. A clearer angle of the jaw, less round cheeks beside the mouth, a longer and firmer chin.
Seven soft bumps with the mark 'n': 'adult ...'. Without them the head is the fitted one; fit errors are measured without them. Each goes with a shape of the face, so the jaw and the muscles move it."""
import copy, json, sys
from corner import shift
S = float(sys.argv[3]) if len(sys.argv) > 3 else 1.
# name, side, middle, radii, mm outwards, shape that it goes with
TERM = [('angle of the jaw', 'pair', (-50, -76, 52), (20, 13, 13), 3.2, 'jaw'), ('edge of the jaw', 'pair', (-14, -101, 36), (22, 9, 12), 1.8, 'jaw'), ('hollow of the cheek', 'pair', (2, -62, 45), (17, 17, 14), -1.7, 'cheek'), ('cheek bone', 'pair', (-6, -25, 57), (16, 9, 12), 1.4, 'cheek bone'), ('chin, lower edge', 'mid', (10, -121, 0), (17, 8, 17), 4.5, 'chin'), ('chin, front', 'mid', (26, -106, 0), (10, 9, 14), 2.2, 'chin'), ('fold from nose to mouth', 'pair', (17, -53, 27), (7, 11, 5), -0.8, 'mouth corner')]
data = json.load(open(sys.argv[1])); data_ = copy.deepcopy(data)
if any(b.get('n', '').startswith('adult') for b in data['bumps']): sys.exit('the term is there already')
for n, s, m, r, a, _ in TERM: data_['bumps'].append(dict(s=s, v=[*map(float, m), *map(float, r), .01, .01, .01], a=-a * S, n='adult ' + n))
json.dump(shift(data, data_, [t[5] for t in TERM]), open(sys.argv[2], 'w'), separators=(',', ':'))
