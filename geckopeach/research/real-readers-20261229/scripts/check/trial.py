import json,sys,os,subprocess,numpy as np; C='/home/user/wt-realchk/geckopeach/research/real-readers-20261229/scripts/'; sys.path.insert(0,C+'check')
from levels import person,E; from lay import ours; import glob
forms,texts,w,sex,*N=sys.argv[1:]; os.makedirs(w,exist_ok=True); T=json.load(open(texts)); ks=list(T); J=int(os.environ.get('JOBS',2))
G=json.load(open(C+'../data/goalA.json'))[sex]
q=[]
for z in range(J): json.dump({k:T[k] for k in ks[z::J]},open(f'{w}/t{z}.json','w')); q.append(subprocess.Popen(['nice','node',C+'../../high-sounds-20261229/scripts/say.mjs',forms,'data',f'{w}/t{z}.json',w,'breath',*N],stdout=subprocess.DEVNULL))
assert not any(p.wait() for p in q)
P=lambda v,a,b:10*np.log10((10**(np.array(v)[...,a:b]/10)).sum(-1))
import goalD
for n in N:
    r=person({i:ours(f'{w}/{n}',i) for i in T}); t={}
    for k,i,m,d,*v in r['sounds']: t.setdefault(k,[]).append(v)
    print('\n'+n+' less the middle of half A'+''.join('%6g'%(e/1000) for e in E[:-1])+'  loud | 2-4 less 5.5-9.5; over 1 2 4 8 kHz',r['over'])
    for k in os.environ.get('SHOW','V: L N M S Z SH CH JH F').split():
        if k in t: m=np.median(np.array(t[k])[:,:14],0); g=goalD.G[sex].get(k); print('%-3s%4d%22s'%(k,len(t[k]),'')+''.join('%6.0f'%x for x in (m-g if g is not None else m)),'| %.1f'%np.median(P(np.array(t[k]),5,7)-P(np.array(t[k]),8,10)))
