from like2 import *
am=voice('/tmp/claude-0/s/771556418488/scratchpad/identity/dev/michael'); N='present lower higher woman'.split(); B=[('soft','v-soft'),('breath','v-breath')]
T=eer(); pairs=lambda A,k:[like(R[a],R[b],k) for a,b in itertools.combinations(A,2)]; J={}
C={s:voice(A+'v/m3-%s-s0'%s) for s in ('bdl','rms','slt','clb')}
print('models                 ',list(X)); print('men highest, median    ',row(lambda k:max(pairs(MEN,k))),'|',row(lambda k:np.median(pairs(MEN,k)))); print('engine copies bdl-rms  ',row(lambda k:like(C['bdl'],C['rms'],k)),' slt-clb',row(lambda k:like(C['slt'],C['clb'],k)))
print('engine copy of bdl to bdl',row(lambda k:like(C['bdl'],R['bdl'],k)))
m3=voice(W+'v-soft/man3')
for f,d in B:
    V={n:voice(W+d+'/'+n) for n in N}; print('==',f)
    for n in N: print('%-8s to michael %s | man3 %s | present %s'%(n,row(lambda k:like(V[n],am,k)),row(lambda k:like(V[n],m3,k)),row(lambda k:like(V[n],V['present'],k))),'| men',row(lambda k:np.mean([like(V[n],R[a],k) for a in MEN])),'| women',row(lambda k:np.mean([like(V[n],R[a],k) for a in WOMEN])))
    print('lower-higher',row(lambda k:like(V['lower'],V['higher'],k)),'higher-woman',row(lambda k:like(V['higher'],V['woman'],k)),'lower-woman',row(lambda k:like(V['lower'],V['woman'],k)))
    acc=lambda a,b,k:float((a[k]@b[k].T>=T[k][0]).mean())
    print('share of clip pairs that pass as the same person:')
    for n in N: print('%-8s michael %s | man3 %s | present %s'%(n,row(lambda k:acc(V[n],am,k)),row(lambda k:acc(V[n],m3,k)),row(lambda k:acc(V[n],V['present'],k))))
    g=lambda k:float((lambda S:(S[~np.eye(len(S),dtype=bool)]>=T[k][0]).mean())(V['present'][k]@V['present'][k].T)); print('present with itself',row(g))
