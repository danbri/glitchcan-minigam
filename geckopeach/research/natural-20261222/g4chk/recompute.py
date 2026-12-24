"""All main tables of the two records again from their own score files.   python3 recompute.py <folder with four/scores.json, man/scores-vm.json, man/scores-t20.json, man/device.json>"""
import json, numpy as np, sys, os
S0 = sys.argv[1] + '/'; sys.argv = ['x', S0 + 'man/scores-vm.json']; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../signal'); from stats import compare
J = json.load(open(S0 + 'four/scores.json')); w = lambda d: (lambda a: np.c_[a, a.mean(1)])(np.array([J[d][i] for i in sorted(J[d])])); S = 'bdl rms slt clb'.split(); N = lambda n: np.mean([w(f'vm/{n}-{s}-s0') for s in S], 0); p = lambda t, m, s, x='': print('%-28s' % t, '  '.join('%+.1f +- %.1f' % z for z in zip(m, s)), x)
print('near6, near9, fault7, utmos, ear'); m, s, t, d = compare([N('h0'), N('h1')], [N('a0'), N('a1')]); p('four: h - a', m, s, (d.mean(1)[:, 4].round(1), (d.mean(0)[:, 4] < 0).sum()))
for q in S: m, s, t, d = compare([w(f'vm/{n}-{q}-s0') for n in ('h0', 'h1')], [w(f'vm/{n}-{q}-s0') for n in ('a0', 'a1')]); p('   ' + q, m, s)
f = lambda p, n: np.mean([w(f'{p}/{n}-s{s}') for s in range(4)], 0); se = lambda d: d.std(0, ddof=1) / len(d) ** .5
for z in ('vf', 't20'):
    for a, b in (('M5', 'old-man'), ('M5', 'bdl'), ('wr7', 'old-woman'), ('wr7', 'slt')):
        try: d = f(z, a) - f(z, b); p(f'{z} {a} - {b}', d.mean(0), se(d), (d[:, 4] < 0).sum())
        except KeyError as e: print('no', e)
J, T, D = (json.load(open(S0 + 'man/' + n + '.json')) for n in ('scores-vm', 'scores-t20', 'device')); n = lambda J, x: (lambda a: np.c_[a, a.mean(1)])(np.mean([[J[f'{x}-s{s}'][i][0] for i in sorted(J[f'{x}-s{s}'])] for s in range(4)], 0) * 100)
for a, b in ('ug', 'gh', 'uh'): m, s, t, d = compare([n(J, a + '0'), n(J, a + '1')], [n(J, b + '0'), n(J, b + '1')]); p(f'man: {a} - {b}', m, s, d.mean(1)[:, 4].round(1))
print([k for k in T][:20])
for b in ('h1', 'live', 'man3'): d = n(T, 'u0') - n(T, b); p('T20 u0 - ' + b, d.mean(0), se(d), (d[:, 4] < 0).sum())
g = lambda x: (lambda a: np.c_[a, a.mean(1)])(np.array([D[x][i] for i in sorted(D[x])])[:, :4])
for c in ('none', 'speaker', 'room', 'both'): d = g('u0+' + c) - g('live+' + c); p('device u0 - live ' + c, d.mean(0), se(d))
