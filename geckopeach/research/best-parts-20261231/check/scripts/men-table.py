"""python3 men-table.py <men: score files -uqd.json, -sd.json>    other melodies in the recordings of four real men: mean over the men for each sentence, then difference (standard error over the 20 sentences)"""
import json, sys, numpy as np
J = {k: json.load(open(f'{sys.argv[1]}-{k}.json')) for k in ('uqd', 'sd')}; K = (('uqd', 'u', 'UTMOS22'), ('sd', 'u', 'SCOREQ'), ('sd', 'q', 'DistillMOS'), ('uqd', 'p808', 'DNSMOS P.808'), ('uqd', 'q', 'NISQA (not used)')); I = list(J['uqd']['o']); S = sorted({i.split('-')[1] for i in I}); print('| in the voices of real men | ' + ' | '.join(k[2] for k in K) + ' |\n|---|' + '---|' * len(K))
for a, b, t in (('a', 'o', 'middle (manboth) - ours'), ('own', 'o', 'his own pitch - ours'), ('own', 'a', 'his own pitch - middle'), ('h', 'o', 'older Kokoro network - ours'), ('m', 'o', "am_michael's - ours"), ('x', 'o', "am_fenrir's - ours"), ('k', 'o', 'wrong sentence - ours')):
    r = []
    for f, m, _ in K: d = np.array([np.mean([np.mean(J[f][a][i][m]) - np.mean(J[f][b][i][m]) for i in I if i.endswith(s)]) for s in S]); r.append('%+.3f (%.3f)' % (d.mean(), d.std(ddof=1) / len(d) ** .5))
    print(f'| {t} | ' + ' | '.join(r) + ' |')
