import json,gzip,re,numpy as np,sys
P='wip/geckopeach/research/voices-20261222/'
C={}
for l in gzip.open(P+'cache.jsonl.gz','rt'):
    r=json.loads(l)
    if r['k'] in C and C[r['k']]!=r['v']: print('dup diff',r['k'])
    C[r['k']]=r['v']
import glob
same=diff=0; ex=[]
for f in glob.glob('w/cache-x*.jsonl'):
    for l in open(f):
        r=json.loads(l)
        if len(r['k'].split('|')[0])!=20 or r['k'] not in C:
            if len(r['k'].split('|')[0])==20: C[r['k']]=r['v']
            continue
        if C[r['k']]==r['v']: same+=1
        else: diff+=1; ex.append((r['k'],C[r['k']],r['v']))
print('my new scores equal to committed',same,'different',diff,ex[:6])
S=json.load(open('conf.json'))
sys.path.insert(0,'wip/geckopeach'); 
from harness import text
def own(s):
    s=re.sub(r"[-–—]"," ",s.lower().replace("’","'")); return re.sub(r"[^a-z0-9' ]","",s).replace("'","").split()
def ed(a,b):
    d=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        p,d[0]=d[0],i
        for j,y in enumerate(b,1): p,d[j]=d[j],min(d[j]+1,d[j-1]+1,p+(x!=y))
    return d[-1]
J={'parakeet':'parakeet-tdt|%s|hyp','whisper':'whisper-small|%s|hyp','moonshine':'moonshine-base|%s|hyp','hubert':'hubert-large|%s'}
rng=np.random.default_rng(99)
for v in ('woman','boy','girl'):
    F=json.load(open('fp-%s.json'%v)); miss=0
    for nm,norm in (('own',own),('theirs',text.normalise)):
        E={}
        W=np.array([len(norm(t)) for t in S])
        for n in F:
            for j,m in J.items():
                for q in ('clean','tel'):
                    a=np.full((2,70),np.nan)
                    for s in (0,1):
                        for i in range(70):
                            x=C.get(F[n][s][i][0]+'|'+m%q)
                            if x is None: miss+=1; continue
                            a[s,i]=ed(norm(S[i]),norm(x[1] if isinstance(x,list) else x))
                    E[n,j,q]=a
        ix=rng.integers(0,70,(10000,70))
        def cmp(a,b,js,qs,seeds=(0,1)):
            f=lambda n:np.mean([E[n,j,q][list(seeds)].mean(0) for j in js for q in qs],0)
            A,B=f(a),f(b);d=A-B
            return 100*B.sum()/W.sum(),100*A.sum()/W.sum(),100*d.sum()/W.sum(),100*(d[ix].sum(1)/W[ix].sum(1)).std()
        print('##',v,nm,'missing',miss)
        for a,b in (('new','G'),('new','base'),('G','base')):
            for lab,js,qs in (('4 both',J,('clean','tel')),('4 clean',J,('clean',)),('4 tel',J,('tel',)),('3 both',list(J)[:3],('clean','tel')),('3 clean',list(J)[:3],('clean',))):
                print(a,b,lab,'%.1f -> %.1f  %+.2f +- %.2f'%cmp(a,b,js,qs))
        for s in (0,1): print('seed',7+s,'new-G','%.1f -> %.1f  %+.2f +- %.2f'%cmp('new','G',J,('clean','tel'),(s,)))
        if nm=='theirs':
            print('cells', ['%s %s %+.1f'%(j,q,cmp('new','G',[j],[q])[2]) for j in J for q in ('clean','tel')])
    M={n:np.array([[C.get(F[n][s][i][0]+'|utmos22',np.nan) for i in range(70)] for s in (0,1)]).mean(0) for n in F}
    for a,b in (('new','G'),('new','base')):
        d=M[a]-M[b]; print('UTMOS',a,b,M[b].mean().round(3),M[a].mean().round(3),'%+.3f +- %.3f'%(d.mean(),d.std(ddof=1)/70**.5))
    print('planned s',{n:round(sum(x[1] for x in F[n][0]),1) for n in F}, 'same fp new/G', sum(F['new'][0][i][0]==F['G'][0][i][0] for i in range(70)))
