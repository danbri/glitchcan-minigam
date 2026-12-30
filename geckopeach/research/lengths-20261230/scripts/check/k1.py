"""r with the reader, and groups of sounds, ours less the reader; borders by hand.   CHK=<work folder of prep.py> python3 k1.py"""
import json,numpy as np,sys; from hand import *
H=load(); C={}
def plan(n,i):
    d,n2=('plan0',n[:-1]) if n in('woman90','man90') else ('plan',n)
    if (n,i) not in C: C[n,i]=json.load(open(f'{B}/{d}/{n2}/{i}.json'))
    return C[n,i]
def sentence(s,i,h,Wd,pau,n,base):
    o=plan(n,i); o0=plan(base,i); R=[(a,b) for a,b in match(o0,h) if not h[b]['syl']]
    a=[x for x,_ in R]; b=[y for _,y in R]
    ours=np.log([max(.005,o[x]['t1']-o[x]['t0']) for x in a]); rd=np.log([max(.005,h[y]['t1']-h[y]['t0']) for y in b])
    g=lambda k:np.array([o0[x][k] for x in a]); lastw=[max([q['w'] for q in h if q['t1']<=p[0]+.02],default=-1) for p in pau]
    # last syllable before a pause of either form or of the reader
    L=np.array([o0[x]['last'] or o[x]['last'] for x in a],bool); w=g('w'); syl=g('s')
    for lw in lastw:
        S=[o0[x]['s'] for x in range(len(o0)) if o0[x]['w']==lw]
        if S: L|=syl==max(S)
    m=~L; q=dict(o=ours-ours[m].mean(),h=rd-rd[m].mean(),m=m,r=g('r'),st=g('st'),ac=g('ac'),func=g('func'),w=w,ro=ours,rh=rd,p=[o0[x]['p'] for x in a])
    q['so']=len(ours)/np.exp(ours).sum(); q['sh']=len(ours)/np.exp(rd).sum(); return q
def meas(q,k):
    v=(q['r']==1)&q['m']; f=q['func']==1; L=q[k]; c=~(q['r']==1)&q['m']
    return {'vowels of small words':L[v&f],'second stress':L[v&(q['st']==2)],'strong vowels':L[v&(q['ac']==1)],'weak vowels':L[v&(q['st']==0)&~f],'consonants of small words':L[c&f],'cons before':L[c&(q['r']==0)&~f],'cons after':L[c&(q['r']==2)&~f],'last vowel':L[(q['r']==1)&~q['m']]}
def run(n,g,base,use=lambda i:True):
    Q={}
    for s,i,h,Wd,p in H:
        if s[0]==g and use(i): Q.setdefault(s,[]).append(sentence(s,i,h,Wd,p,n,base))
    r={s:np.mean([np.corrcoef(q['o'][q['m']],q['h'][q['m']])[0,1] for q in v]) for s,v in Q.items()}
    e={s:np.std(np.concatenate([(q['o']-q['h'])[q['m']] for q in v])) for s,v in Q.items()}
    M={}
    for s,v in Q.items():
        for k in meas(v[0],'o'):
            a,b=[np.concatenate([meas(q,z)[k] for q in v]) for z in 'oh']
            if len(a)>=3: M.setdefault(k,[]).append((a.mean(),b.mean(),len(a)))
        for nm,f in (('SD all',lambda q:q['m']),('SD vowels',lambda q:q['m']&(q['r']==1)),('SD consonants',lambda q:q['m']&(q['r']!=1))): M.setdefault(nm,[]).append((np.mean([q['o'][f(q)].std() for q in v]),np.mean([q['h'][f(q)].std() for q in v]),len(v)))
        M.setdefault('speed',[]).append((np.exp(np.mean([np.log(q['so']) for q in v])),np.exp(np.mean([np.log(q['sh']) for q in v])),len(v)))
    return r,e,M,Q
se=lambda x:np.std(x,ddof=1)/len(x)**.5
if __name__=='__main__':
    D=[];AL={}
    for g,b in (('f','woman'),('m','man')):
        X={n:run(n,g,b+'8') for n in(b+'8',b+'9',b+'90')}; S=sorted(X[b+'8'][0])
        print('\n==',b,len(S),'readers', 'readers sentences',sum(len(v) for v in X[b+'8'][3].values()))
        for n in X: print(n,'r %.3f'%np.mean([X[n][0][s] for s in S]),'error SD %.3f'%np.mean([X[n][1][s] for s in S]))
        for a,c in((b+'8',b+'9'),(b+'8',b+'90'),(b+'90',b+'9')):
            d=np.array([X[c][0][s]-X[a][0][s] for s in S]); AL.setdefault(a[len(b):]+'>'+c[len(b):],[]).extend(d); print(a,'->',c,'r %+.3f +- %.3f, better for %d of %d'%(d.mean(),se(d),(d>0).sum(),len(d)))
        for k in X[b+'8'][2]:
            t=[]
            for n in X:
                a=np.array(X[n][2][k]); d=(np.log(a[:,0]/a[:,1]) if k=='speed' else a[:,0]-a[:,1]); t.append('%6.3f (%+.3f +- %.3f)'%(a[:,0].mean(),d.mean(),se(d)))
            print('%-26s readers %6.3f [%d readers, %d ex.] '%(k,a[:,1].mean(),len(a),a[:,2].sum()),' | '.join(t))
    for k,v in AL.items(): print('all 16',k,'%+.3f +- %.3f, better %d'%(np.mean(v),se(v),(np.array(v)>0).sum()))
