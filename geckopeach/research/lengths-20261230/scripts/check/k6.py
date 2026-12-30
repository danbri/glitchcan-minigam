"""Right size of the differences? Slope of the reader on ours; single sounds; reader with reader.   CHK=<work folder of prep.py> python3 k6.py"""
from k1 import *
print('slope of the reader on ours (1 = right size of the differences; >1 = ours too small), within each sentence; r; SE over readers')
for g,b in(('f','woman'),('m','man')):
    for n in(b+'8',b+'90'):
        Q=run(n,g,b+'8')[3]; t=[]
        for nm,f in(('all',lambda q:q['m']),('vowels',lambda q:q['m']&(q['r']==1)),('consonants',lambda q:q['m']&(q['r']!=1))):
            S=[];Rr=[]
            for v in Q.values():
                x=np.concatenate([q['o'][f(q)]-q['o'][f(q)].mean() for q in v]); y=np.concatenate([q['h'][f(q)]-q['h'][f(q)].mean() for q in v]); S.append((x*y).sum()/(x*x).sum()); Rr.append(np.corrcoef(x,y)[0,1])
            t.append('%s slope %.2f +- %.2f r %.2f'%(nm,np.mean(S),se(S),np.mean(Rr)))
        print(n,' | '.join(t))
print('kinds: mean ours less reader, ln, new without chance (examples 25 or more)')
K={}
for g,b in(('f','woman'),('m','man')):
    for z,n in(('now',b+'8'),('new',b+'90')):
        for v in run(n,g,b+'8')[3].values():
            for q in v:
                for p,o,h,m in zip(q['p'],q['o'],q['h'],q['m']):
                    if m: K.setdefault(p,{}).setdefault(z,[]).append((o-h,h,o))
r=sorted(((p,len(v['new']),*[np.mean([a[0] for a in v[z]]) for z in('now','new')],np.mean([a[1] for a in v['new']])) for p,v in K.items() if len(v['new'])>=25),key=lambda a:a[3])
print('  '.join('%s %d: %+.2f>%+.2f (reader %+.2f)'%a for a in r))
# readers against each other on sa1, sa2: how much can be reached
R={}
for s,i,h,Wd,p in H:
    if i[:2]=='sa': R.setdefault(i,[]).append(sentence(s,i,h,Wd,p,'man90','man8'))
print('sa1, sa2: r of ours with a reader',{n:round(float(np.mean([np.corrcoef(q['o'][q['m']],q['h'][q['m']])[0,1] for s,i,h,Wd,p in H if i[:2]=='sa' for q in [sentence(s,i,h,Wd,p,n,'man8')]])),3) for n in('woman8','woman90','man8','man90')})
c=[]
for i in('sa1','sa2'):
    E=[]; o0=plan('man8',i)
    for s,j,h,Wd,p in H:
        if j==i: E.append({a:np.log(max(.005,h[b]['t1']-h[b]['t0'])) for a,b in match(o0,h) if not h[b]['syl'] and not o0[a]['last']})
    for a in range(len(E)):
        for b in range(a): k=[x for x in E[a] if x in E[b]]; c.append(np.corrcoef([E[a][x] for x in k],[E[b][x] for x in k])[0,1])
print('reader with reader r %.3f'%np.mean(c))
