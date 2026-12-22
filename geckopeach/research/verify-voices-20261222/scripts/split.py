import json,gzip,sys,numpy as np
sys.path.insert(0,'wip/geckopeach'); from harness import text
import importlib.util
s=importlib.util.spec_from_file_location('ls','wip/geckopeach/research/loss-20261221/scripts/sets.py');m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
D={m.S150[i] for i in m.MAP+m.VAL[40:]+m._o[110:]}|{m.S150[i] for i in m.LINE}
C={}
for l in gzip.open('wip/geckopeach/research/voices-20261222/cache.jsonl.gz','rt'):
    r=json.loads(l); C[r['k']]=r['v']
def ed(a,b):
    d=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        p,d[0]=d[0],i
        for j,y in enumerate(b,1): p,d[j]=d[j],min(d[j]+1,d[j-1]+1,p+(x!=y))
    return d[-1]
rng=np.random.default_rng(1)
def rep(v,F,S,a,b,sel,js,lab):
    dn=[];w=[]
    for i,t in enumerate(S):
        if not sel(t): continue
        r=text.normalise(t);e=[]
        for n in (a,b):
            x=[C.get(F[n][0][i][0]+'|%s|%s'%(j,q)) for j in js for q in ('clean','tel')]
            e.append(None if None in x else np.mean([ed(r,text.normalise(y[1])) for y in x]))
        if None in e: continue
        dn.append(e); w.append(len(r))
    dn=np.array(dn);w=np.array(w);d=dn[:,0]-dn[:,1];ix=rng.integers(0,len(w),(8000,len(w)))
    print(v,lab,'n',len(w),'%s %.1f -> %s %.1f: %+.1f +- %.1f'%(b,100*dn[:,1].sum()/w.sum(),a,100*dn[:,0].sum()/w.sum(),100*d.sum()/w.sum(),100*(d[ix].sum(1)/w[ix].sum(1)).std()))
S=json.load(open('check.json')); L=json.load(open('line.json')); chk=set(S)
print('check: used by man step (design or line):',sum(t in D for t in S),'unused',sum(t not in D for t in S)); print('line: in transfer set',sum(t in chk for t in L))
B=('w2v2-base','hubert-large')
for v in ('woman','boy','girl'):
    F=json.load(open('fpt-%s.json'%v))
    rep(v,F,S,'G+abcd','G',lambda t:1,B,'transfer all'); rep(v,F,S,'G+abcd','G',lambda t:t in D,B,'  used by man step'); rep(v,F,S,'G+abcd','G',lambda t:t not in D,B,'  NOT used'); rep(v,F,S,'G+abcd','G',lambda t:t not in D,B[1:],'  NOT used, hubert')
    F=json.load(open('fpl-%s.json'%v)); a='L0.05-0.35' if v=='woman' else 'L0.05-0.2'
    rep(v,F,L,a,'start',lambda t:1,B,'line all'); rep(v,F,L,a,'start',lambda t:t not in chk,B,'  not in transfer set')
    if v=='woman': rep(v,F,L,'L0.05-0.35','L0.05-0.2',lambda t:1,B,'0.35 vs 0.2')
