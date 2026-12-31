"""tail.py with the MIDDLE fall too, not only the quickest fifth; readers in groups.   python3 tail2.py <folder with src/> <folder with the ten ARCTIC readers> <folder of rooms.py> <out.json>"""
import glob, json, os, sys, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../scripts'); import tail
src, ten, ours, out = sys.argv[1:]; V = {'a-' + os.path.basename(d): d + '/*.wav' for d in glob.glob(ten + '/*')}
for d in glob.glob(src + '/*'): n = os.path.basename(d); V[{'h': 'h-', 'd': 'd-'}.get(n[0], 't-') + n if n != 'lj' else 'l-lj'] = d + '/*.wav'
for d in glob.glob(ours + '/*-*'): V['o-' + os.path.basename(d)] = d + '/*/*.wav'
J = {}
for n, g in sorted(V.items()):
    F = sorted(glob.glob(g)); X = [tail.read(F[int(i)]) for i in np.linspace(0, len(F) - 1, min(60, len(F)))]; J[n] = {}
    for b, sos in tail.B.items():
        v = np.array([x for f in X for x in tail.falls(f, sos)[0]])
        if len(v) >= 12: J[n][b] = [len(v), *np.round(np.percentile(v[:, 0], [20, 50]), 3).tolist(), *np.round(np.percentile(v[:, 1], [20, 50]), 1).tolist(), *np.round(np.percentile(v[:, 2], [20, 50]), 1).tolist()]
json.dump(J, open(out, 'w'), indent=0); C = ['T quickest fifth', 'T middle', 'L40 fifth', 'L40 middle', 'L80 fifth', 'L80 middle']; m = lambda n, k: np.mean([J[n][b][k + 1] for b in J[n]])
G = {'all': [n for n in J if n[0] != 'o' and J[n]], 'studio': [n for n in J if n[0] in 'ahdl' and J[n]], 'at home': [n for n in J if n[0] == 't' and J[n]], 'studio without ARCTIC': [n for n in J if n[0] in 'hdl' and J[n]]}
for k, c in enumerate(C):
    print(c); [print('   %-22s %d: ' % (g, len(N)) + ' / '.join('%.2f' % v for v in np.percentile([m(n, k) for n in N], [10, 50, 90]))) for g, N in G.items()]; print('   ', '  '.join('%s %.2f' % (n[2:], m(n, k)) for n in J if n[0] == 'o'))
