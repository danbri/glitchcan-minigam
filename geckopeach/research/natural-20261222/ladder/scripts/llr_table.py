import json,numpy as np,sys
R=[json.loads(l) for l in open(sys.argv[1])]; P=[r for r in R if r['set']=='pair']
print(len(P),'pairs rows'); 
for c in ('to','should','for'):
    for q in ('pp','pt','tp','tt'):
        v=[r['llr'] for r in P if r['ctx']==c and r['c']==q]
        if v: print(c,q,'(vowel from %s, release from %s)'%tuple(q),'n',len(v),'mean LLR %+.2f se %.2f, heard as p %.0f %%'%(np.mean(v),np.std(v)/len(v)**.5,100*np.mean(np.array(v)>0)))
A=[r for r in R if r['set']=='arctic']
for s in ('bdl','rms','aew','jmk','eng'):
    o=[]
    for p in 'PT':
        v=np.array([r['llr'] for r in A if r['s']==s and r['p']==p]); 
        if len(v): o.append(f'/{p}/ n {len(v)} median {np.median(v):+.1f} heard as p {100*np.mean(v>0):.0f} %')
    print(s,o)
