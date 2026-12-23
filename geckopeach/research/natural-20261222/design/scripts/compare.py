import json,sys,numpy as np
D='/home/user/wt-natural/geckopeach/research/natural-20261222/'; P=['ear','near6','near9','fault7','utmos']
def L(f): return {k.split('/')[-1][:-4]:v for k,v in json.load(open(f)).items()}
e=json.load(open(D+'diff/ear.json')); T={}
for k,v in e.items(): c,i=k.split('|'); T.setdefault(c,{})[i]=v
for s in ('nb','fl','wv','wv0','wvs'):
    try: T[s]=L(D+f'design/scores/ds-{s}.json')
    except FileNotFoundError: pass
f=lambda x:'%.1f+-%.1f'%(100*np.mean(x),100*np.std(x,ddof=1)/len(x)**.5)
for s in ('a','a-long','wv','wv0','wvs','world'):
    if s in T: print(s,len(T[s]),*[p+' '+f([v[p] for v in T[s].values()]) for p in P])
for a,b in (('wv0','a'),('wv','wv0'),('wvs','a'),('wv','wvs'),('wvs','wv0')):
    if a in T and b in T: k=sorted(set(T[a])&set(T[b])); print(a,'-',b,len(k),*[p+' '+f([T[a][i][p]-T[b][i][p] for i in k]) for p in P])
