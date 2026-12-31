"""Does a judge put the melody of another real reader over ours?   python3 other.py <score name of ARCTIC> <folder of fair.py>      only recordings for which another reader had the same syllables; means over the sentences of the same text"""
import json, os, sys, numpy as np
f, d = sys.argv[1:]; J = {k: json.load(open(f'{f}-{k}.json')) for k in ('uqd', 'sd') if os.path.exists(f'{f}-{k}.json')}; I = [i for i in J['uqd']['other'] if open(f'{d}/other/1/{i}.wav', 'rb').read() != open(f'{d}/own4/1/{i}.wav', 'rb').read()]; print(len(I), 'recordings')
for k, m, n in (('uqd', 'u', 'UTMOS22'), ('sd', 'u', 'SCOREQ'), ('sd', 'q', 'DistillMOS'), ('uqd', 'p808', 'DNSMOS P.808')):
    if k not in J: continue
    for a in ('other', 'wrong', 'r', 'p', 'n'):
        for b in ('own4', 'other'):
            if a == b or a not in J[k] or b not in J[k]: continue
            r = {}; [r.setdefault(i.split('-')[1], []).append(np.mean(J[k][a][i][m]) - np.mean(J[k][b][i][m])) for i in I if i in J[k][a] and i in J[k][b]]; v = np.array([np.mean(x) for x in r.values()]); print(f'{n:13s} {a} - {b}: {v.mean():+.3f} ({v.std(ddof=1) / len(v) ** .5:.3f})')
