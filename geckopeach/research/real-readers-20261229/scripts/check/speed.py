import json,numpy as np,sys; sys.path.insert(0,'/home/user/wt-realchk/geckopeach/research/real-readers-20261229/scripts/check'); from lay import *
R=json.load(open('all.json')); W=json.load(open('who.json')); ids=['s%02d'%i for i in range(24)]
def span(x): q=np.flatnonzero(~quiet(x)); k=~quiet(x)[q[0]:q[-1]+1]; return (q[-1]-q[0])*.005, k.sum()*.005
D={}
for n in W:
    if W[n]['accent'] not in ('American','Canadian') if 'accent' in W[n] else True: continue
    D[n]={i:np.log(span(read(f'rd/{n}/{i}.flac')[0])[1]) for i in ids if os.path.exists(f'rd/{n}/{i}.flac')}
for n in ('airreal','presentreal'): D[n]={i:np.log(span(read(f'our/{n}/{i}.wav')[0])[1]) for i in ids}
for g in 'FM':
    N=[n for n in D if n in W and W[n]['sex']==g]
    def f(n): e=[D[n][i]-np.mean([D[m][i] for m in N if m!=n and i in D[m]]) for i in D[n]]; return np.mean(e),np.std(e)
    v=np.array([f(n) for n in N]); o=f({'F':'airreal','M':'presentreal'}[g]); print(g,'length of a sentence against the mean reader: readers mean ln %.2f to %.2f, ours %.2f; SD over the sentences: readers %.3f [%.3f %.3f], ours %.3f, readers under ours %d of %d'%(v[:,0].min(),v[:,0].max(),o[0],np.median(v[:,1]),*np.quantile(v[:,1],[.05,.95]),o[1],(v[:,1]<o[1]).sum(),len(v)))
