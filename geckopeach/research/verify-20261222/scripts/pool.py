import json,sys,numpy as np
GP='/tmp/claude-0/s/771556418488/scratchpad/adv/m/geckopeach';sys.path.insert(0,GP);sys.path.insert(0,GP+'/tools');sys.path.insert(0,GP+'/research/release3-20261221/scripts')
import sets
from ctcloss import ctc_text
D={}
for l in open('/tmp/claude-0/s/771556418488/scratchpad/adv/r3w/rows-x.jsonl'):
  r=json.loads(l)
  if r['v']=='man': D.setdefault((r['s'],r['n']),{}).setdefault((r['i'],r['seed']),{}).update(r['m'])
names={}
for (s,n),d in D.items(): names.setdefault(s,{})[n]=len(d)
print({s:{k:v for k,v in x.items()} for s,x in names.items()})
def diff(s,b,n,ms):
  o=[];w=[]
  for k in D[(s,b)]:
    if k in D.get((s,n),{}) and all(m in D[(s,b)][k] and m in D[(s,n)][k] for m in ms):
      c=len(ctc_text(sets.SETS[s][k[0]])); o.append(c*np.mean([D[(s,n)][k][m][0]-D[(s,b)][k][m][0] for m in ms])); w.append(c)
  return o,w
rng=np.random.default_rng(1)
def rep(l,parts,ms):
  o=[];w=[]
  for p in parts:
    a,b=diff(*p,ms); 
    if a: a=np.array(a);b=np.array(b);ix=rng.integers(0,len(a),(4000,len(a)));print('   ',p,'%+.1f +- %.1f n %d'%(1000*a.sum()/b.sum(),1000*(a[ix].sum(1)/b[ix].sum(1)).std(),len(a)));o+=list(a);w+=list(b)
  o=np.array(o);w=np.array(w);ix=rng.integers(0,len(o),(4000,len(o)));print(l,'pooled %+.1f +- %.1f n %d'%(1000*o.sum()/w.sum(),1000*(o[ix].sum(1)/w[ix].sum(1)).std(),len(o)))
W=['w2v2-base|clean','w2v2-base|tel']
globals()['P']=(rep,W)
if len(sys.argv)>1: exec(sys.argv[1])
