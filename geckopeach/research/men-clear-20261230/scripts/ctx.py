import json,glob,collections,sys,numpy as np
sys.path.insert(0,'/home/user/wt-men2/geckopeach/research/men-clear-20261230/scripts'); from trial import measure
VL=set('P T K F TH S SH CH HH'.split()); VC=set('B D G V DH Z ZH JH'.split())
def cl(x): return '_' if x=='_' else 'voiceless' if x in VL else 'voiced' if x in VC else 'open'
def get(snd,P):
    c=collections.defaultdict(list)
    for k,i,n,d,*v in snd:
        p=P[i]; nx=p[n+1]['p'] if n+1<len(p) and p[n+1]['t0']-p[n]['t1']<.03 else '_'; c[k,cl(nx)].append((v[13],v[14],d))
    return c
def table(ours,K):
    R={p:[] for p in 'pl'}
    for p in 'pl':
        c=collections.defaultdict(list)
        for f in glob.glob(f'lev/{p}[0-9]*.json'):
            J=json.load(open(f))
            for k,v in get(J['sounds'],J['borders']).items(): c[k]+=v
        R[p]=c
    for k in K:
        for n in('_','voiceless','voiced','open'):
            s='%-3s before %-10s'%(k,n)
            for name,c in[('VCTK',R['p']),('Libri',R['l'])]+list(ours.items()):
                v=np.array(c.get((k,n),[]))
                s+=' | %s %3d: '%(name,len(v))+(' '.join('%5.0f'%x for x in(*np.quantile(v[:,0],[.05,.5,.95]),*np.quantile(v[:,1],[.5,.95]))) if len(v)>4 else ' '*29)
            print(s)
if __name__=='__main__':
    d,F,*K=sys.argv[1:]; O={}
    for f in F.split(','):
        r=measure(f'{d}/{f}'); O[f]=get(r['sounds'],{i:json.load(open(f'{d}/{f}/{i}.json')) for i in {x[1] for x in r['sounds']}})
    print('loudness 5, 50, 95 % and of the loudest 20 ms 50, 95 %'); table(O,K)
