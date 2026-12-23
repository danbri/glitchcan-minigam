import json,numpy as np
A=json.load(open('../ctrl/al.json'));F=json.load(open('front.json'));o={};L=[];pu=[];TH=.05
for i,al in A.items():
    if not F[i]['same']: continue
    al=[a for a in al if not(a[0]=='_' and a[1][3]-a[1][0]<.02)]
    wi=[k for k,w in enumerate(F[i]['w']) for _ in w['phones']]; b=[0]*len(F[i]['w'])
    for x,y,z in zip(al,al[1:],al[2:]):
        if y[0]=='_':
            assert wi[x[2]]!=wi[z[2]]; d=z[1][0]-x[1][3]; L.append(d); w=wi[x[2]]; e=F[i]['w'][w]['end']; pu.append((d,bool(e),z[0])); b[w]=int(d>=TH)
    o[i]=b
L=np.array(L);print(len(L),np.percentile(L,[0,5,10,25,50,75,90,95,100]))
for lo,hi in ((0,.03),(.03,.05),(.05,.08),(.08,.15),(.15,.5)): q=[p for p in pu if lo<=p[0]<hi]; print(lo,len(q),'with mark',sum(p[1] for p in q),'before a stop',sum(p[2] in 'P B T D K G CH JH'.split() for p in q))
print('marks inside',sum(bool(w['end']) for i in o for w in F[i]['w'][:-1]),'with break',sum(b and bool(w['end']) for i in o for b,w in zip(o[i],F[i]['w'][:-1])),'breaks',sum(map(sum,o.values())))
json.dump(o,open('breaks.json','w'))
