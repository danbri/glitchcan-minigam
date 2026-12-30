"""Words: against the mean of the other readers; the same word in different sentences; groups against all vowels.   CHK=<work folder of prep.py> python3 k3.py"""
from k1 import *
def words(s,i,h,Wd,pau,n):
    """ln length of each word less the mean over the words of the sentence that are not before a pause; hand: .wrd borders, joined words by the sounds"""
    o=plan(n,i); N=len(Wd); a=np.array([max(q['t1'] for q in o if q['w']==w)-min(q['t0'] for q in o if q['w']==w) for w in range(N)]); 
    b=[]; 
    for w in range(N):
        z=[q for q in h if q['w']==w]; b.append(max(q['t1'] for q in z)-min(q['t0'] for q in z) if z else np.nan)
    f=np.array([[q['func'] for q in o if q['w']==w][0] for w in range(N)]); la=np.array([any(q['last'] for q in o if q['w']==w) for w in range(N)])
    for p in pau: la[max([q['w'] for q in h if q['t1']<=p[0]+.02],default=N-1)]=True
    return np.log(a),np.log(np.array(b)),f,la,[w for _,_,w in Wd]
print('K3a. sa1, sa2: SD of a word against the mean of the other readers of the same sentence (each less its sentence mean)')
for k in (0,1):
    res={}
    for i in('sa1','sa2'):
        E=[e for e in H if e[1]==i]; R=np.array([words(*e,'man8')[1] for e in E]); f=words(*E[0],'man8')[2]; keep=np.arange(R.shape[1])<R.shape[1]-1; R=R[:,keep]; f=f[keep]; R=R-np.nanmean(R,1,keepdims=True)
        for j in range(len(R)):
            d=(R[j]-np.nanmean(np.delete(R,j,0),0))[f==k]; res.setdefault('reader',[]).append(d)
        for n in('woman8','woman9','woman90','man8','man9','man90'):
            a=words(*E[0],n)[0][keep]; a=a-a.mean(); res.setdefault(n,[]).append((a-np.nanmean(R,0))[f==k])
    print('small words' if k else 'content words',{n:round(float(np.nanstd(np.concatenate(v)) if n!='reader' else np.nanmedian([np.nanstd(np.concatenate([v[q],v[q+16]])) for q in range(16)])),3) for n,v in res.items()})
print('K3b. one and the same word in different sentences of one voice: SD of ln length less the sentence speed, pooled (words 3 or more times, not before a pause)')
for g,b in(('f','woman'),('m','man')):
    A={}
    for n in(b+'8',b+'9',b+'90'):
        by={}
        for e in H:
            if e[0][0]!=g: continue
            a,h,f,la,W=words(*e,n); m=~la; a=a-a[m].mean(); h=h-np.nanmean(h[m])
            for w in np.flatnonzero(m): by.setdefault((e[0],W[w]),[]).append((a[w],h[w]))
        q=[np.array(v) for v in by.values() if len(v)>=3]; q=[v[np.isfinite(v).all(1)] for v in q]; q=[v for v in q if len(v)>=3]; df=sum(len(v)-1 for v in q); A[n]=(sum(((v[:,0]-v[:,0].mean())**2).sum() for v in q)/df)**.5; A['readers']=(sum(((v[:,1]-v[:,1].mean())**2).sum() for v in q)/df)**.5
        c=[np.corrcoef((v-v.mean(0)).T)[0,1] for v in q]; dd=np.concatenate([v-v.mean(0) for v in q]); A[n+' r']=np.corrcoef(dd.T)[0,1]
    print(b,len(q),'words',df+len(q),'examples',{k:round(float(v),3) for k,v in A.items()})
print('K3c. word against the reader: r over words (not before a pause), content / small; SD of ln word length in a sentence')
for g,b in(('f','woman'),('m','man')):
    for n in(b+'8',b+'9',b+'90'):
        o=[[],[]]; s=[[],[]]
        for e in H:
            if e[0][0]!=g: continue
            a,h,f,la,W=words(*e,n); m=~la&np.isfinite(h); a=a-a[m].mean(); h=h-h[m].mean()
            for k in(0,1): o[k].append(np.c_[a,h][m&(f==k)])
        z=[np.concatenate(v) for v in o]; print(n,'error SD content %.3f small %.3f'%tuple(np.std(v[:,0]-v[:,1]) for v in z),'mean ours less reader content %+.3f small %+.3f'%tuple(np.mean(v[:,0]-v[:,1]) for v in z))
print('groups with the constant difference of all vowels taken away (vowel definition), and strong less weak')
for g,b in(('f','woman'),('m','man')):
    for n in(b+'8',b+'9',b+'90'):
        Q=run(n,g,b+'8')[3]; O={}
        for s,v in Q.items():
            al=np.concatenate([(q['o']-q['h'])[q['m']&(q['r']==1)] for q in v]).mean()
            G={k:np.concatenate([meas(q,'o')[k]-meas(q,'h')[k] for q in v]) for k in('vowels of small words','second stress','strong vowels','weak vowels')}
            for k in G:
                if len(G[k])>=3: O.setdefault(k,[]).append(G[k].mean()-al)
            O.setdefault('strong less weak',[]).append(G['strong vowels'].mean()-G['weak vowels'].mean())
        print(n,'  '.join('%s %+.3f +- %.3f (%d/%d)'%(k,np.mean(v),se(v),sum(np.sign(v)==np.sign(np.mean(v))),len(v)) for k,v in O.items()))
