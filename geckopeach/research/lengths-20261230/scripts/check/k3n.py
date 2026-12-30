"""The chance of a word with ten names.   CHK=<work folder of prep.py> python3 k3n.py"""
from k3 import *
print('\n=== ten names for the chance')
for g,b in(('f','woman'),('m','man')):
    r0=run(b+'90',g,b+'8')[0]; rr=[run(f'{b}9n{k}',g,b+'8')[0] for k in range(10)]
    print(b,'r less the form without the chance of a word:',[round(float(np.mean([r[s]-r0[s] for s in r0])),3) for r in rr])
    d=[]
    for i in('sa1','sa2'):
        E=[e for e in H if e[1]==i]; R=np.array([words(*e,'man8')[1] for e in E]); f=words(*E[0],'man8')[2]; R=R[:,:-1]; f=f[:-1]; R=R-np.nanmean(R,1,keepdims=True); M=np.nanmean(R,0)
        for k in range(10): a=words(*E[0],f'{b}9n{k}')[0][:-1]; d.append(((a-a.mean()-M)[f==0]))
    print(b,'content words of sa1, sa2 against the mean of 16 readers: SD',round(float(np.std(np.concatenate(d))),3),'; n words',len(d[0])+len(d[10]))
