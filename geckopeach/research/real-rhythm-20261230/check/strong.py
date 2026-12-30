"""Length of strong against weak vowels (ln), last vowel left out; content words and small words apart.  python3 strong.py <lines.jsonl ...>"""
import sys,warnings,numpy as np; from ft import load; warnings.simplefilter('ignore')
for f in sys.argv[1:]:
    R={}; [R.setdefault(x['reader'],[]).append(x) for x in load(f)]
    sx=lambda L:'F' if np.nanmedian(np.concatenate([x['v'][:,2] for x in L]))>12*np.log2(1.55) else 'M'
    def m(L):
        v=np.concatenate([np.c_[np.log(np.maximum(x['v'][:-1,4],.03)),x['v'][:-1,1]*(1-x['func'][x['v'][:-1,0].astype(int)]),x['v'][:-1,1]] for x in L]); a=v[v[:,1]>0,0]; b=v[v[:,2]==0,0]; c=v[(v[:,2]>0)&(v[:,1]==0),0]; return a.mean()-b.mean(),a.mean()-c.mean(),1000*np.exp(a.mean()),1000*np.exp(b.mean())
    for g,w in(('F','woman'),('M','man')):
        A=np.array([m(L) for n,L in R.items() if '-' not in n and sx(L)==g and len(L)>=5]); ids={x['id'] for n,L in R.items() if '-' not in n and sx(L)==g for x in L}
        print(f.split('/')[-1],w,len(A),'readers: strong less weak, lowest %.2f middle %.2f highest %.2f; ms strong %.0f weak %.0f |'%(A[:,0].min(),np.median(A[:,0]),A[:,0].max(),np.median(A[:,2]),np.median(A[:,3])),'  '.join('%s %.2f (%.0f, %.0f ms)'%(n,*(lambda z:(z[0],z[2],z[3]))(m([x for x in L if x['id'] in ids]))) for n,L in R.items() if n.startswith(w+'-')))
