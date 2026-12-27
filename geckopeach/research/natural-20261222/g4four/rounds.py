"""The lists of mixes of README.md section 5.  python3 rounds.py 1 <man|woman> > list      python3 rounds.py 2 <man|woman> <scores of search.py.json> > list      python3 rounds.py show <scores.json>: the table, best margin first
strain = |L - mean tube of the mix| + 10 x sum of the negative weights"""
import sys, json, itertools
R1 = dict(man=((1, .8, .6), (0, .25, -.25), (0, .4, -.4), (49, 51)), woman=((.2, .4, .6), (0, .25, -.25), (0, .3, -.3), (34, 35))); SEC = dict(bdl=45, rms=48, slt=36, clb=38)
W = lambda m, d, e: dict(bdl=m / 2 + d, rms=m / 2 - d, slt=(1 - m) / 2 + e, clb=(1 - m) / 2 - e)
def name(m, d, e, L, up=None): return ','.join('%s:%.4g' % (k, v) for k, v in W(m, d, e).items() if abs(v) > 1e-9) + f'>{L}' + (f'^{up}' if up else '')
P = {f'{x[0]}{n}': p for x in R1 for n, p in enumerate(itertools.product(*R1[x]))}
def strain(of): w = {k: float(v) for k, v in (q.split(':') for q in of.split(' ')[0].split(','))}; L = float(of.split('>')[1].split()[0]); return abs(L - sum(v * SEC[k] for k, v in w.items())) + 10 * sum(-v for v in w.values() if v < 0)
if __name__ == '__main__':
    if sys.argv[1] == 'show':
        J = json.load(open(sys.argv[2])); n = int(sys.argv[3]) if len(sys.argv) > 3 else 99
        for k, v in sorted(J.items(), key=lambda q: -q[1]['margin'])[:n]: print('%-6s %-50s %2d %4.0f  margin %+.3f  (%s)  cam %+.3f  strain %.1f' % (k, v['of'], v['sections'], v['pitch'], v['margin'], ' '.join('%+.3f' % v['margins'][r] for r in ('resnet', 'titanet', 'eres2net')), v['margins']['cam'], strain(v['of'])))
        sys.exit()
    x = sys.argv[2]
    if sys.argv[1] == '1': [print(f'{k}={name(*p)}') for k, p in P.items() if k[0] == x[0]]
    else:
        J = json.load(open(sys.argv[3]))
        for k in sorted((k for k in J if k in P), key=lambda q: -J[q]['margin'])[:4]:
            m, d, e, L = P[k]; q = (m, d * 1.4, e) if abs(d) > abs(e) else (m, d, e * 1.4)
            for t, z in dict(lo=(m, d, e, L, .92), hi=(m, d, e, L, 1.08), s=(m, d, e, L - 1), l=(m, d, e, L + 1), w=(*q, L)).items(): (t != 'w' or d or e) and print(f'{k}{t}={name(*z)}')
