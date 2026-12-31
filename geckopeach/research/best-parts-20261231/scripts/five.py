"""Table of the five judges.   python3 five.py <name of the two score files of judge.sh> <teacher> <base> <form,form,...>
Means; form minus base (standard error over the texts) and in how many texts it is higher; share of the loss teacher - base (mean over UTMOS22, SCOREQ, DistillMOS, DNSMOS P.808; NISQA-TTS and a judge that hears less than 0.03 of loss are not in it)."""
import json, sys, numpy as np
o, T, B, F = sys.argv[1:]; A, S = (json.load(open(f'{o}-{k}.json')) for k in ('uqd', 'sd')); M = [('UTMOS22', A, 'u'), ('SCOREQ', S, 'u'), ('DistillMOS', S, 'q'), ('DNSMOS P.808', A, 'p808'), ('NISQA (not used)', A, 'q')]
v = lambda J, k, n: {i: float(np.mean(x[k])) for i, x in J[n].items()}
print('| form | ' + ' | '.join(m[0] for m in M) + ' |\n|---|' + '---|' * len(M))
for n in [T, B, *F.split(',')]: print(f'| {n} | ' + ' | '.join('%.3f' % np.mean(list(v(J, k, n).values())) for _, J, k in M) + ' |')
for n in F.split(','):
    r, s = [], []
    for m, J, k in M:
        a, b, t = v(J, k, n), v(J, k, B), v(J, k, T); I = sorted(set(a) & set(b) & set(t)); d = np.array([a[i] - b[i] for i in I]); r.append('%+.3f (%.3f) %d/%d' % (d.mean(), d.std(ddof=1) / len(d) ** .5, (d > 0).sum(), len(d)))
        lost = np.mean([t[i] - b[i] for i in I])
        if 'NISQA' not in m and lost > .03: s.append(d.mean() / lost)
    print(f'| {n} - {B} | ' + ' | '.join(r) + ' | share %.2f (%s)' % (np.mean(s), ' '.join('%.2f' % x for x in s)))
