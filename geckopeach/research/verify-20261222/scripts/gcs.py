import json,sys,numpy as np
S='/tmp/claude-0/s/771556418488/scratchpad/adv/';GP=S+'m/geckopeach';sys.path.insert(0,GP)
from harness.text import normalise,edits
T=[x['text'] if isinstance(x,dict) else x for x in json.load(open(GP+'/research/freshset-20261221/sentences.json'))]
n=np.array([len(normalise(t)) for t in T],float);ix=np.random.default_rng(0).integers(0,150,(4000,150))
h=json.load(open(S+'lw/gcseed.json'));A=[]
for j in('parakeet-tdt','moonshine-base'):
  b=json.load(open(GP+'/research/geometry-20261221/confirm/fresh/base/hyp-%s.json'%j))
  r=json.load(open(GP+'/research/release3-20261221/runs/confirm/fresh/GC-s7/hyp-%s.json'%j))['man']
  for c in('clean','tel'):
    E=lambda f:np.array([[edits(normalise(T[i]),normalise(f(e,i))) for i in range(150)] for e in range(3)],float)
    g=E(lambda e,i:h['%s|%s|%d|%d'%(j,c,e,i)]);o=E(lambda e,i:b['%s|%d|%d'%(c,e,i)]);d=(g-o);A.append(d)
    p=lambda x:'%+.2f+-%.2f'%(100*x.sum()/n.sum(),(100*x[ix].sum(1)/n[ix].sum(1)).std())
    print(j,c,'GC by seed',np.round(100*g.sum(1)/n.sum(),1),'base by seed',np.round(100*o.sum(1)/n.sum(),1),'diff by seed',[p(x) for x in d],'3 seeds',p(d.mean(0)),'| same text as release3 seed 7: %d/150'%sum(h['%s|%s|0|%d'%(j,c,i)]==r[c][i] for i in range(150)))
A=np.array(A);print('mean 4 cells by seed',[p(A[:,e].mean(0)) for e in range(3)],'3-seed',p(A.mean((0,1))))
