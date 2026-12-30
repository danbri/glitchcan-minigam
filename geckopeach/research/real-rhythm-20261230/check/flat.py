"""Is the rhythm flat? ARCTIC: spread of the lengths, words against the mean reader, strong against weak vowels, last vowel, words before a pause.  python3 flat.py <ta.jsonl>"""
import sys,warnings,numpy as np; from ft import load; warnings.simplefilter('ignore')
R={}; [R.setdefault(x['reader'],{}).__setitem__(x['id'],x) for x in load(sys.argv[1])]; RD=[n for n in R if '-' not in n]; OUR=[n for n in R if '-' in n]; I=sorted(set.intersection(*(set(v) for v in R.values())))
def wl(x): # ln length of each word, less the mean of the sentence
    v=x['v']; w=np.array([v[v[:,0]==n,4].sum() for n in range(len(x['text']))]); return w
def f(n,oth):
    o=[]
    for i in I:
        x=R[n][i]; d=np.log(np.maximum(x['dur'],.03)); d=d-d.mean(); M=np.mean([(lambda z:z-z.mean())(np.log(np.maximum(R[q][i]['dur'],.03))) for q in oth],0)
        v=x['v']; lv=np.log(np.maximum(v[:,4],.03)); s=v[:,1]>0; k=len(lv)-1; mid=np.arange(len(lv))<k
        o.append([d.std(),(d@M)/(M@M),np.std(d-M),lv[s&mid].mean()-lv[~s&mid].mean(),lv[-1]-lv[mid].mean(),np.log(x['b'][-1,1]-x['b'][0,0]),len(d)/(x['b'][-1,1]-x['b'][0,0]-x['quiet'][x['quiet']>=.1].sum())])
    return np.nanmean(o,0)
H=['spread of the lengths, SD of ln','slope against the mean reader','distance to the mean reader, SD of ln','strong less weak vowels, ln','last vowel less the others, ln','ln time of the sentence','sounds for 1 s without pauses']
A=np.array([f(n,[q for q in RD if q!=n]) for n in RD]); 
for j,h in enumerate(H): print(h.ljust(40),'readers low middle high %6.2f %6.2f %6.2f |'%(A[:,j].min(),np.median(A[:,j]),A[:,j].max()),'  '.join('%s %.2f'%(n,f(n,RD)[j]) for n in OUR))
