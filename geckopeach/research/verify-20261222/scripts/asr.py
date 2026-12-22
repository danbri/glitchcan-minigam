import json,sys,numpy as np
S='/tmp/claude-0/s/771556418488/scratchpad/adv/';sys.path.insert(0,S+'m/geckopeach')
from harness.text import normalise,edits
D={};T={}
for l in open(S+'lw/asr-0.jsonl'):
  r=json.loads(l);D.setdefault((r['s'],r['q'],r['v'],r['e']),{}).update(r['m']);T[r['s'],r['q']]=r['t']
V=['gc','gc168','live','live168'];E=[7,8]
K=[k for k in T if all((*k,v,e) in D and len(D[(*k,v,e)])==4 for v in V for e in E)]
n=np.array([len(normalise(T[k])) for k in K],float);ix=np.random.default_rng(0).integers(0,len(K),(4000,len(K)));print(len(K),'sentences',{e:0 for e in E})
X={}
for v in V:
  for j in('moonshine-base','parakeet-tdt'):
    for c in('clean','tel'): X[v,j,c]=np.array([np.mean([edits(normalise(T[k]),normalise(D[(*k,v,e)]['%s|%s|hyp'%(j,c)])) for e in E]) for k in K])
p=lambda d:'%+.2f+-%.2f'%(100*d.sum()/n.sum(),(100*d[ix].sum(1)/n[ix].sum(1)).std())
for a,b in(('gc168','gc'),('live168','live'),('live','gc')):
  for j in('moonshine-base','parakeet-tdt'):
    for c in('clean','tel'): print(a,'-',b,j,c,'%.1f -> %.1f'%(100*X[b,j,c].sum()/n.sum(),100*X[a,j,c].sum()/n.sum()),p(X[a,j,c]-X[b,j,c]))
  d={c:np.mean([X[a,j,c]-X[b,j,c] for j in('moonshine-base','parakeet-tdt')],0) for c in('clean','tel')};print('  mean clean',p(d['clean']),'tel',p(d['tel']),'tel-clean',p(d['tel']-d['clean']),'all',p((d['tel']+d['clean'])/2))
