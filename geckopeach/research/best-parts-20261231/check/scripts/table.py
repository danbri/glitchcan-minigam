"""Five judges, paired differences.   python3 table.py <name,name: score files -uqd.json and -sd.json, put together> <form-base,...>      mean difference (standard error over the texts), in how many texts higher"""
import json, sys, numpy as np
K = (('uqd', 'u', 'UTMOS22'), ('sd', 'u', 'SCOREQ'), ('sd', 'q', 'DistillMOS'), ('uqd', 'p808', 'DNSMOS P.808'), ('uqd', 'q', 'NISQA (not used)')); J = {k: {} for k in ('uqd', 'sd')}
for f in sys.argv[1].split(','):
    for k in J:
        for n, o in json.load(open(f'{f}-{k}.json')).items(): J[k].setdefault(n, {}).update(o)
v = lambda k, m, n: {i: float(np.mean(x[m])) for i, x in J[k][n].items() if m in x}; pairs = [p.rsplit('-', 1) if p.count('-') == 1 else p.split('/') for p in sys.argv[2].split(',')]; forms = list(dict.fromkeys(b for p in pairs for b in p[::-1]))
print('| form | texts | ' + ' | '.join(k[2] for k in K) + ' |\n|---|---|' + '---|' * len(K))
for n in forms: print(f'| {n} | {len(v("uqd", "u", n))} | ' + ' | '.join('%.3f' % np.mean(list(v(a, b, n).values())) for a, b, _ in K) + ' |')
for a, b in pairs:
    r = []
    for k, m, _ in K: x, y = v(k, m, a), v(k, m, b); I = sorted(set(x) & set(y)); d = np.array([x[i] - y[i] for i in I]); r.append('%+.3f (%.3f) %d' % (d.mean(), d.std(ddof=1) / len(d) ** .5, (d > 0).sum()))
    print(f'| **{a} - {b}** | {len(I)} | ' + ' | '.join(r) + ' |')
