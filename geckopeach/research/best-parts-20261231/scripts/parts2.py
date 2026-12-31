"""Question 2: the best man with one part of the teacher at a time.   python3 parts2.py      (in the work folder; b-*.json: the test, q2-*.json: the arms; only the texts that all have)"""
import json, numpy as np
B, T = [json.load(open(f'b-{k}.json')) for k in ('uqd', 'sd')], [json.load(open(f'q2-{k}.json')) for k in ('uqd', 'sd')]
KK = ((0, 'u', 'UTMOS22'), (1, 'u', 'SCOREQ'), (1, 'q', 'DistillMOS'), (0, 'p808', 'DNSMOS P.808'), (0, 'q', 'NISQA (not used)'))
N = {'N-too': 'his lengths', 'N-oto': 'his melody', 'T-ooo': 'the true picture', 'N-ttt': 'his lengths, melody and levels', 'S-ttt': 'all parts of his, in our engine', 'michael': 'his own sound'}
I = sorted(T[0]['S-ttt']); v = lambda s, k, n: np.array([np.mean((B if n in ('both', 'michael') else T)[s][n][i][k]) for i in I])
print(f'{len(I)} texts\n\n| `both` with | ' + ' | '.join(n for *_, n in KK) + ' |\n|---|' + '---|' * len(KK))
print('| nothing (the level) | ' + ' | '.join('%.3f' % v(s, k, 'both').mean() for s, k, _ in KK) + ' |')
for n, t in N.items():
    D = [v(s, k, n) - v(s, k, 'both') for s, k, _ in KK]
    print(f'| {t} | ' + ' | '.join('%+.3f (%.3f)' % (d.mean(), d.std(ddof=1) / len(I) ** .5) for d in D) + ' |')
