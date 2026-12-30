"""Our sounds beside the sounds of TIMIT, whose borders were set by people. CHK = work folder of prep.py. Run alone: how many sounds have a partner."""
import json,os,glob,numpy as np,sys,collections
B=os.environ['CHK']; V=set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW AX'.split())
M={'ax':'AH','ix':'IH','ax-h':'AH','axr':'ER','ux':'UW','hv':'HH','nx':'N','em':'M','en':'N','eng':'NG','el':'L','dx':'DX'}
STOP={'bcl':'b','dcl':'d','gcl':'g','pcl':'p','tcl':'t','kcl':'k'}
def hand(f):
    P=[(int(a)/16000,int(b)/16000,p) for a,b,p in map(str.split,open(f+'.phn'))]; Wd=[(int(a)/16000,int(b)/16000,w) for a,b,w in map(str.split,open(f+'.wrd'))]
    o=[];k=0;pauses=[]
    while k<len(P):
        a,b,p=P[k]
        if p in('h#','pau','epi','q'):
            if p=='pau': pauses.append((a,b))
            k+=1; continue
        if p in STOP:
            q=STOP[p]
            if k+1<len(P) and (P[k+1][2]==q or (q in 'dt' and P[k+1][2] in('ch','jh'))): b=P[k+1][1]; q=P[k+1][2]; k+=1
            p=q
        syl=p in('em','en','eng','el'); o.append(dict(p=M.get(p,p.upper()),t0=a,t1=b,syl=syl)); k+=1
    for q in o:
        ov=[min(q['t1'],e)-max(q['t0'],s) for s,e,_ in Wd]; q['w']=int(np.argmax(ov))
    return o,Wd,pauses
SIM=[set('T D DX'.split()),set('S Z SH ZH'.split()),set('TH DH'.split()),set('F V'.split()),set('P B'.split()),set('K G'.split()),set('CH JH SH T D'.split()),set('N M NG'.split())]
def cost(a,b,syl):
    if a==b: return 0
    if a in V and b in V: return .3
    if (a in V)!=(b in V): return 9
    return .4 if any(a in s and b in s for s in SIM) else 9
def match(o,h):
    n,m=len(o),len(h); D=np.full((n+1,m+1),1e9); D[0]=np.arange(m+1); D[:,0]=np.arange(n+1); K=np.zeros((n+1,m+1),int); K[0]=2; K[:,0]=1
    for i in range(1,n+1):
        for j in range(1,m+1):
            dw=0 if o[i-1]['w']==h[j-1]['w'] else 9
            c=[D[i-1,j-1]+cost(o[i-1]['p'],h[j-1]['p'],0)+dw,D[i-1,j]+1,D[i,j-1]+1]; K[i,j]=int(np.argmin(c)); D[i,j]=min(c)
    i,j=n,m; r=[]
    while i or j:
        k=K[i,j]
        if k==0: i-=1;j-=1; r.append((i,j))
        elif k==1:i-=1
        else:j-=1
    return r[::-1]
sent=[]
def load():
    out=[]
    for d in sorted(glob.glob(B+'/timit/timit/dr*')):
        s=d.split('/')[-1].split('-')[1]
        for f in sorted(glob.glob(d+'/*.phn')):
            out.append((s,os.path.basename(f)[:-4],*hand(f[:-4])))
    return out
if __name__=='__main__':
    H=load(); bad=0;n=t=0
    for s,i,h,W,p in H:
        o=json.load(open(f'{B}/plan/man8/{i}.json')); a=max(q['w'] for q in o)+1
        if a!=len(W): bad+=1; print(i,a,len(W),' '.join(w for _,_,w in W)[:90])
        else: r=match(o,h); n+=len([1 for a,b in r if not h[b]['syl']]); t+=len(o)
    print('word counts differ',bad,'matched',n,'of',t)
