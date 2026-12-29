from like2 import *
mm={k:[like(R[a],R[b],k) for a,b in itertools.combinations(MEN,2)] for k in X}; ww={k:[like(R[a],R[b],k) for a,b in itertools.combinations(WOMEN,2)] for k in X}
print('models',list(X)); print('men highest ',row(lambda k:max(mm[k]))); print('men median  ',row(lambda k:np.median(mm[k]))); print('women highest',row(lambda k:max(ww[k]))); print('women median',row(lambda k:np.median(ww[k])))
half=lambda v,k:float(unit(v[k][::2].mean(0))@unit(v[k][1::2].mean(0)))
print('halves lowest',row(lambda k:min(half(R[a],k) for a in R)))
T=eer(); print('clip threshold',{k:[round(float(z),3) for z in v] for k,v in T.items()})
D='copy pitch- pitch+ speed- speed+ colour- colour+ quiet tube-long tube-short'.split()
am=voice('/tmp/claude-0/s/771556418488/scratchpad/identity/dev/michael'); S={'michael':am,**{a:R[a] for a in MEN}}
C={(s,m):voice(W+'ctl/'+s+'-'+m) for s in S for m in D}
for m in D: print('%-11s michael'%m,row(lambda k:like(C['michael',m],am,k)),'| 5 men: mean',row(lambda k:np.mean([like(C[s,m],S[s],k) for s in MEN])),'| lowest',row(lambda k:min(like(C[s,m],S[s],k) for s in MEN)),'| over highest-two-men:',row(lambda k:np.mean([like(C[s,m],S[s],k)>max(mm[k]) for s in S])))
