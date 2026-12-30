"""Row F: does our voice put weight where no reader puts it? ARCTIC, 9 readers of the same sentences.   python3 weight.py <ta.jsonl>"""
import sys, warnings, numpy as np; from ft import load; warnings.simplefilter('ignore')
R={}; [R.setdefault(x['reader'],{}).__setitem__(x['id'],x) for x in load(sys.argv[1])]; OUR=[n for n in R if '-' in n]; RD=[n for n in R if '-' not in n]; I=sorted(set.intersection(*(set(v) for v in R.values()))); print(len(I),'sentences',len(RD),'readers')
def words(x,scale=1):
    v=x['v']; m=np.nanmean(v[:,2]); return scale*np.array([np.nanmax(v[v[:,0]==n,2]) if (v[:,0]==n).any() else np.nan for n in range(len(x['text']))])-scale*m
sd={n:np.nanmean([np.nanstd(words(R[n][i])) for i in I]) for n in R}; mid=np.median([sd[n] for n in RD])
def of(n,others,say=0,norm=False):
    none=0; over=under=0; small=0; c=[]; got=[]
    for i in I:
        f=lambda q: words(R[q][i], mid/sd[q] if norm else 1)
        a=f(n); O=np.array([f(o) for o in others]); func=R[n][i]['func']; top=lambda z: int(np.nanargmax(z)); t=top(a); tops=[top(o) for o in O]
        votes=np.mean([z==t for z in tops]); got.append(votes); none+=votes==0; small+=func[t]
        hi=np.nanmax(O,0); lo=np.nanmin(O,0); ov=np.flatnonzero(a>hi+1); un=np.flatnonzero(a<lo-1); over+=len(ov); under+=len(un)
        con=(func==0)&np.isfinite(a)&np.isfinite(np.nanmean(O,0)); c.append(np.corrcoef(a[con],np.nanmean(O,0)[con])[0,1]) if con.sum()>=4 else None
        if say and (votes==0 or len(ov)): print('   ',i,n,'highest:',R[n][i]['text'][t],'| readers:',[R[n][i]['text'][z] for z in tops],'| over all readers:',[(R[n][i]['text'][z],round(float(a[z]-hi[z]),1)) for z in ov])
    k=10/len(I); return [100*none/len(I),100*np.mean(got),over*k,under*k,100*small/len(I),np.nanmean(c)]
H=['highest word is that of no reader, %','readers with the same highest word, %','words > 1 st over all readers, in 10 sentences','words > 1 st under all readers','highest word is a small word, %','content words like the mean reader, r']
for norm in (False,True):
    print('\nwidth of all persons made equal' if norm else '\nsemitones as they are'); A=np.array([of(n,[o for o in RD if o!=n],norm=norm) for n in RD]); B={n:np.mean([of(n,[o for o in RD if o!=q],norm=norm) for q in RD],0) for n in OUR}
    for j,h in enumerate(H): print('%-52s readers low, middle, high %6.2f %6.2f %6.2f |'%(h,A[:,j].min(),np.median(A[:,j]),A[:,j].max()),'  '.join(f'{n} {B[n][j]:.2f}' for n in OUR))
print(); [of(n,RD,1) for n in ('woman-rhythm','man-rhythm')]
