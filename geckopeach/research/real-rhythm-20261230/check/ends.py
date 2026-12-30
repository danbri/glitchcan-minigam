"""Rows I, P, Q: ends of short statements and questions, pauses at list commas; readers and our forms say the same texts, one program.
  python3 ends.py <pick.json> <readers.pkl> [ours.pkl]"""
import sys,json,warnings,numpy as np; from ft import load; warnings.simplefilter('ignore')
K=json.load(open(sys.argv[1])); X={}; R={x['id']:x for x in load(sys.argv[2])}
if len(sys.argv)>3: [X.setdefault(x['reader'],{}).__setitem__(x['id'],x) for x in load(sys.argv[3])]
SEX={}
for r in {x['reader'] for x in R.values()}: SEX[r]='F' if np.nanmedian(np.concatenate([x['v'][:,2] for x in R.values() if x['reader']==r]))>12*np.log2(1.55) else 'M'
I={k:[i for i in R if K[i][0]==k and all(i in v for v in X.values())] for k in('short','yesno','wh','list')}
def end(x):
    v=x['v']; m=np.nanmean(v[:-1,2]); l=v[-1,2]; return (l-m if np.isfinite(l) else np.nan, v[-1,3] if np.isfinite(l) else np.nan)
def row(D,ids):
    e=np.array([end(D[i]) for i in ids],float).reshape(-1,2); n=len(e); lo=np.isfinite(e[:,0]); a=e[lo,0]; b=e[np.isfinite(e[:,1]),1]
    # last vowel without a pitch counts as low and not rising
    over=np.nansum(e[:,0]>0)/n; over2=np.nansum(e[:,0]>2)/n; up=np.nansum(e[:,1]>1)/n; both=np.nansum((e[:,0]>0)&(e[:,1]>1))/n; s=lambda p:100*(p*(1-p)/n)**.5
    return f'n {n:3d} | last vowel less the rest, middle {np.median(a):5.1f} (25 75 %: {np.quantile(a,.25):5.1f} {np.quantile(a,.75):5.1f}) mean {a.mean():5.1f}+-{a.std()/len(a)**.5:.1f} | over the mean {100*over:3.0f}+-{s(over):.0f} % | over +2 st {100*over2:3.0f} % | goes up > 1 st {100*up:3.0f}+-{s(up):.0f} % | high and up {100*both:3.0f} % | no pitch {100*(~lo).mean():.0f} %'
for k in('short','wh','yesno'):
    print('==',k)
    for g,w in(('F','woman'),('M','man'),('FM','')): 
        ids=[i for i in I[k] if SEX[K[i][2]] in g]; print('  readers',g.ljust(3),row(R,ids)); [print('  ',n.ljust(13),row(X[n],ids)) for n in X if (w and n.startswith(w+'-')) or not w]
print('== list: commas of the text inside the list part')
def commas(x):
    c=[n for n,e in enumerate(x['end'][:-1]) if e==',']; return c
def lst(D,ids):
    p=[]; 
    for i in ids:
        x=D[i]; c=commas(R[i])
        for a,b in zip(c,c[1:]):
            if b-a<=3: p.append(x['quiet'][a])
        if len(c)>1 and c[-1]-c[-2]<=3: p.append(x['quiet'][c[-1]])
    p=np.array(p); o=p[p>=.1]; return f'{len(p)} commas, with a pause of 0.1 s {100*np.mean(p>=.1):.0f} %, of 0.05 s {100*np.mean(p>=.05):.0f} %, length {np.median(o) if len(o) else 0:.2f} s; for each reader or half: '
for g,w in(('F','woman'),('M','man')):
    ids=[i for i in I['list'] if SEX[K[i][2]]==g]; print('  readers',g,lst(R,ids)); [print('  ',n.ljust(13),lst(X[n],ids)) for n in X if n.startswith(w+'-')]
