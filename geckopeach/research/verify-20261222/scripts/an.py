import json,glob,sys,numpy as np
from collections import defaultdict
S='/tmp/claude-0/s/771556418488/scratchpad/adv/'
sys.path.insert(0,S+'m/geckopeach');sys.path.insert(0,S+'m/geckopeach/tools')
from ctcloss import ctc_text
from harness.text import normalise,edits
seeds=[int(x) for x in sys.argv[1].split(',')] if len(sys.argv)>1 else [7,8]
D=defaultdict(dict);T={}
for f in glob.glob(S+'lw/rows-[01].jsonl'):
  for l in open(f):
    r=json.loads(l)
    if r['e'] in seeds: D[(r['s'],r['q'],r['v'])].setdefault(r['e'],{}).update(r['m']);T[(r['s'],r['q'])]=r['t']
V=['old','old168','gc','gc168','live','live168']
M=['w2v2-base|clean','w2v2-base|tel','hubert-large|clean','hubert-large|tel']
def ok(k): return all(all(e in D[(k[0],k[1],v)] for e in seeds) for v in V)
K=[k for k in T if ok(k)]
rng=np.random.default_rng(0)
def val(k,v,ms,kind):
  o=[]
  for e in seeds:
    x=D[(k[0],k[1],v)][e]
    for m in ms:
      if kind=='loss': o.append(x[m][0]*len(ctc_text(T[k])))
      elif kind=='wer': o.append(100*edits(normalise(T[k]),normalise(x[m][1])))
      else: o.append(x['utmos22'])
  return np.mean(o)
con={'gc-old':{'gc':1,'old':-1},'old168-old':{'old168':1,'old':-1},'gc168-old':{'gc168':1,'old':-1},'gc168-gc':{'gc168':1,'gc':-1},'gc168-old168 (GC in new tract)':{'gc168':1,'old168':-1},'interaction GCx168':{'gc168':1,'gc':-1,'old168':-1,'old':1},'live168-live':{'live168':1,'live':-1},'live-gc':{'live':1,'gc':-1},'live168-old':{'live168':1,'old':-1},'inter livex168':{'live168':1,'live':-1,'old168':-1,'old':1}}
for st in('val','aa','both'):
  I=[k for k in K if st=='both' or k[0]==st]
  if not I: continue
  print('==',st,len(I),'sentences, seeds',seeds)
  ix=rng.integers(0,len(I),(4000,len(I)))
  for kind,ms in(('loss',M),('loss clean',M[::2]),('loss tel',M[1::2]),('wer',M),('wer clean',M[::2]),('wer tel',M[1::2]),('mos',M[:1])):
    kd=kind.split()[0]
    w=np.array([len(ctc_text(T[k])) if kd=='loss' else len(normalise(T[k])) if kd=='wer' else 1 for k in I],float)
    X={v:np.array([val(k,v,ms,kd) for k in I]) for v in V}; f=1000 if kd=='loss' else 1
    print(kind,'levels',{v:round(f*X[v].sum()/w.sum(),3 if kd=='mos' else 1) for v in V})
    for n,c in con.items():
      d=sum(a*X[v] for v,a in c.items());b=f*d[ix].sum(1)/w[ix].sum(1); print('   %-32s %+.3f +- %.3f'%(n,f*d.sum()/w.sum(),b.std()))
