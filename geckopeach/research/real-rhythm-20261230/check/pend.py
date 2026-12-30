"""The same ends in the plan of our voice (before the sound).  python3 pend.py <pick.json> <plan.json>"""
import sys,json,numpy as np
K=json.load(open(sys.argv[1])); O=json.load(open(sys.argv[2]))
for k in('short','wh','yesno'):
    for f in O:
        e=[];u=[]
        for i,v in O[f].items():
            if K[i][0]!=k: continue
            y=np.array(v[-1]['y']); m=y.mean(1); e.append(m[-1]-m[:-1].mean() if len(m)>1 else 0); u.append(y[-1,3]-y[-1,0])
        e=np.array(e);u=np.array(u); print(k.ljust(6),f.ljust(13),f'n {len(e)} middle {np.median(e):5.1f} 25 75 {np.quantile(e,.25):5.1f} {np.quantile(e,.75):5.1f} | over the mean {100*(e>0).mean():3.0f} % over +2 {100*(e>2).mean():3.0f} % | up > 1 st {100*(u>1).mean():3.0f} % | high and up {100*((e>0)&(u>1)).mean():3.0f} %')
for f in O:
    p=[]
    for i,v in O[f].items():
        if K[i][0]=='list': 
            for s in v:
                c=[n for n,e in enumerate(s['ends'][:-1]) if e==',']; p+=[s['pauses'][a] for a,b in zip(c,c[1:]) if b-a<=3]; p+=[s['pauses'][c[-1]]] if len(c)>1 and c[-1]-c[-2]<=3 else []
    p=np.array(p); print('list',f,len(p),'%.0f %%'%(100*(p>0).mean()), 'length %.2f'%np.median(p[p>0]) if (p>0).any() else '')
