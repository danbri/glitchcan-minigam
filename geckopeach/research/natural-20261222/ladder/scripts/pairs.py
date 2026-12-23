"""/p/ and /t/ word pairs for the engine, and splices: python3 pairs.py <work> <repo> (makes <work>/pairs/items.json, renders, splices)
Splice AB: vowel and its end from A, closure and release (and all after it) from B. Joined in the closure floor 12 ms after the vowel end."""
import json, os, subprocess, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cross import *
W, repo = sys.argv[1:3]; H = os.path.dirname(os.path.abspath(__file__)); d = W + '/pairs'; os.makedirs(d + '/spl', exist_ok=True)
PR = 'ship/shit lip/lit sip/sit cheap/cheat heap/heat cap/cat map/mat rap/rat hop/hot top/tot cup/cut soup/suit'.split()
FR = {'to': 'She chose the {} to Chelsea.', 'should': 'The {} should be in the garden.', 'for': 'He showed the {} for a week.'}
it = [{'id': f'{a}-{c}-{q}', 'text': f.format(w), 'word': w, 'pair': p, 'ctx': c, 'true': q} for p in PR for c, f in FR.items() for q, w in zip('pt', p.split('/')) for a in [p.replace('/', '_')]]
it += [{'id': f'chelsea-to-{q}', 'text': f'She chose the cheap {w} to Chelsea.', 'word': w, 'pair': 'ship/shit', 'ctx': 'to', 'true': q} for q, w in zip('pt', ('ship', 'shit'))]
json.dump(it, open(d + '/items.json', 'w'))
subprocess.run(['node', H + '/../../../men-20261222/scripts/engine.mjs', 'render', repo, 'man', d + '/items.json', d], check=True); P = json.load(open(d + '/planned.json')); n = 0
for a in [x for x in it if x['true'] == 'p']:
    b = a['id'][:-1] + 't'; sa, sb = P[a['id']], P[b]
    if len(sa) != len(sb): print('phones differ', a['id'], len(sa), len(sb)); continue
    k = [j for j, (u, v) in enumerate(zip(sa, sb)) if u['p'] != v['p']][0]; assert sa[k]['p'] == 'P' and sb[k]['p'] == 'T', (a['id'], sa[k], sb[k])
    x, y = rd(f"{d}/{a['id']}.wav"), rd(f'{d}/{b}.wav'); dt = max(abs(u['t0'] - v['t0']) for u, v in zip(sa[:k + 1], sb[:k + 1])); n += 1
    c = [int((s[k]['t0'] + .03) * FS) for s in (sa, sb)]; w = np.linspace(0, 1, 64)
    def j(u, cu, v, cv): z = np.concatenate([u[:cu], v[cv:]]); z[cu - 32:cu + 32] = (1 - w) * u[cu - 32:cu + 32] + w * v[cv - 32:cv + 32]; return z
    sf.write(f"{d}/spl/{a['id'][:-2]}-pt.wav", j(x, c[0], y, c[1]), FS); sf.write(f"{d}/spl/{a['id'][:-2]}-tp.wav", j(y, c[1], x, c[0]), FS)
print(len(it), 'renders', n, 'spliced pairs')
