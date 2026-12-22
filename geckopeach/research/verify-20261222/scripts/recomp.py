import json,sys,numpy as np,os
GP='/tmp/claude-0/s/771556418488/scratchpad/adv/m/geckopeach';sys.path.insert(0,GP)
from harness.text import normalise,edits
rng=np.random.default_rng(5)
J=['whisper-small','parakeet-tdt','moonshine-base','hubert-large']
R=GP+'/research/release3-20261221/runs/confirm/'
for st in('fresh','arctic'):
  B=R+st+'/base-s7/'
  T=json.load(open(B+'manifest.json'))['sentences'];n=np.array([len(normalise(t)) for t in T],float);N=len(T)
  F=[x['text'] if isinstance(x,dict) else x for x in json.load(open(GP+'/research/freshset-20261221/'+{'fresh':'sentences.json','arctic':'arctic.json'}[st]))]
  idx=rng.integers(0,N,(4000,N))
  print(st,N,'same list as frozen set',T==F)
  for v,c in(('man','GC'),('woman','GV-woman'),('boy','GV-boy'),('girl','GV-girl')):
    C=R+st+'/'+c+'-s7/'; assert json.load(open(C+'manifest.json'))['sentences']==T
    D=[];cells=[];z=[]
    for j in J:
      a=json.load(open(B+'hyp-%s.json'%j))[v];b=json.load(open(C+'hyp-%s.json'%j))[v]
      for k in('clean','tel'):
        assert len(a[k])==len(b[k])==N
        d=np.array([edits(normalise(T[i]),normalise(b[k][i]))-edits(normalise(T[i]),normalise(a[k][i])) for i in range(N)],float)
        D.append(d);cells.append(100*d.sum()/n.sum()); z.append(cells[-1]/(100*d[idx].sum(1)/n[idx].sum(1)).std())
    m=np.mean(D,0);cl=np.mean(D[::2],0);te=np.mean(D[1::2],0);f=lambda d:'%+.2f+-%.2f'%(100*d.sum()/n.sum(),(100*d[idx].sum(1)/n[idx].sum(1)).std())
    ma=np.array(json.load(open(B+'mos.json'))[v]);mb=np.array(json.load(open(C+'mos.json'))[v]);u=mb-ma
    print(v,'mean',f(m),'clean',f(cl),'tel',f(te),'better',sum(x<0 for x in cells),'of 8; cells under 1 SE',sum(abs(q)<1 for q in z),'under 2 SE',sum(abs(q)<2 for q in z),'UTMOS %+.3f+-%.3f'%(u.mean(),u[idx].mean(1).std()))
# seed noise: geometry base seeds 7,8,9 against release3 base
G=GP+'/research/geometry-20261221/confirm/'
for st in('fresh','arctic'):
  T=json.load(open(R+st+'/base-s7/manifest.json'))['sentences'];n=sum(len(normalise(t)) for t in T)
  tot=[]
  for j in J[1:]:
    h=json.load(open(G+st+'/base/hyp-%s.json'%j));a=json.load(open(R+st+'/base-s7/hyp-%s.json'%j))['man'];g=json.load(open(R+st+'/GC-s7/hyp-%s.json'%j))['man']
    for k in('clean','tel'):
      w=[100*sum(edits(normalise(t),normalise(h['%s|%d|%d'%(k,e,i)])) for i,t in enumerate(T))/n for e in range(3)]
      same=sum(h['%s|0|%d'%(k,i)]==a[k][i] for i in range(len(T)))
      ga=100*sum(edits(normalise(t),normalise(g[k][i])) for i,t in enumerate(T))/n
      tot.append(w+[ga]);print(st,j,k,'base seeds 7 8 9:',np.round(w,1),'GC s7 %.1f'%ga,'identical text to release3 base %d/%d'%(same,len(T)))
  print(st,'3-judge mean by seed, GC:',np.round(np.mean(tot,0),2))
