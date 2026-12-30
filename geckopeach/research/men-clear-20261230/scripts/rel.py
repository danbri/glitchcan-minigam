import sys,glob,json,numpy as np; sys.path.insert(0,'/home/user/wt-men2/geckopeach/research/men-clear-20261230/scripts'); from size import person,one
d,b,*N=sys.argv[1:]; B=np.array([.954,.934,1.029,1.023])
def P(n):
    R=[one((w,[dict(q,t0=q['t0']+.011,t1=q['t1']+.011) for q in json.load(open(w[:-3]+'json'))])) for w in sorted(glob.glob(f'{d}/{n}/*.wav'))]; G={}
    for r,_ in R:
        for i,(v,*F) in enumerate(r): G.setdefault(v,[]).append(F)
    return {v:np.median(f,0) for v,f in G.items()}
b0=P(b)
for n in N:
    o=P(n); r=np.exp(np.mean([np.log(o[v]/b0[v]) for v in o],0))*B; print(n,r.round(3),'mean %.3f F3F4 %.3f'%(np.exp(np.log(r).mean()),(r[2]*r[3])**.5),flush=True)
