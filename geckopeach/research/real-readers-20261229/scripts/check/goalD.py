# middle of half A with the right borders: VCTK readers of half A (rd, 24 sentences; rx, 12)
import json,numpy as np,os
A=json.load(open('/home/user/wt-realchk/geckopeach/research/real-readers-20261229/data/halves.json')); G={'F':{},'M':{}}
for s,v in A.items():
    if v['half']!='A': continue
    for d in ('lev','levx'):
        p=f'{d}/{s}.json'
        if os.path.exists(p):
            t={}
            for k,i,n,dd,*u in json.load(open(p))['sounds']: t.setdefault(k,[]).append(u[:14])
            for k,u in t.items():
                if len(u)>=2: G[v['sex']].setdefault(k,[]).append(np.median(u,0))
N={g:max(map(len,G[g].values())) for g in G}; G={g:{k:np.median(u,0) for k,u in G[g].items() if len(u)>=3} for g in G}
