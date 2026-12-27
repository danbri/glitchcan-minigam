# HH, HO, HX made again by an own overlap-add: pulses of the corpus file (not Praat), border by border map of the phone lists (no joined units, no limit), pitch of the target by pyin. Nothing of tool.py is used.
import sys,difflib; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from lib import *
FS=48000
def al(w,i): a=[[p[0],float(p[1][0]),float(p[1][3])] for p in D(w,i)['al']]; return a
def trim(a):
    a=list(a)
    while a[0][0]=='_': a.pop(0)
    while a[-1][0]=='_': a.pop()
    return a
def make(i,T,tx):
    d=D('bdl',i); x=raw('bdl',i); A=trim(al('bdl',i)); g=np.asarray(d['gci'],float); v=np.asarray(d['vo'])>0; T=[[p,a,b] for p,a,b in T]; k=(A[-1][2]-A[0][1])/(T[-1][2]-T[0][1]); s0=A[0][1]; tt=lambda t:(t-T[0][1])*k+s0
    B=[(0,0)]; 
    for tag,i1,i2,j1,j2 in difflib.SequenceMatcher(None,[p[0] for p in A],[p[0] for p in T],autojunk=False).get_opcodes():
        if tag=='equal': B+=[q for a,b in zip(A[i1:i2],T[j1:j2]) for q in ((tt(b[1]),a[1]),(tt(b[2]),a[2]))]
    B=sorted(set(B)); ys=np.maximum.accumulate([b[0] for b in B]+[len(x)/FS]); xs=np.maximum.accumulate([b[1] for b in B]+[len(x)/FS]); keep=np.r_[True,np.diff(ys)>1e-4]; back=lambda t: np.interp(t,ys[keep],xs[keep])
    f0t,f0v=f0(tx); ok=~np.isnan(f0v); med=1/np.median(np.diff(g)[(np.diff(g)<1/57)&v[1:]]); goal=lambda t: med*np.interp((t-s0)/k+T[0][1],f0t[ok],f0v[ok])/np.median(f0v[ok])
    n=len(x)+FS//4; z=np.zeros(n); w=np.zeros(n); px=np.pad(x,FS); t=0.
    while t<len(x)/FS:
        s=back(t); j=int(np.searchsorted(g,s)); j=min(max(j,1),len(g)-1); vo=g[j]-g[j-1]<1/57 and g[j-1]<=s<=g[j]
        if vo: c=g[j] if g[j]-s<s-g[j-1] else g[j-1]; h=int((g[j]-g[j-1])*FS); step=1/goal(t)
        else: c=s; h=int(.005*FS); step=.005
        o=int(round(c*FS))+FS; a=int(round(t*FS)); q=np.hanning(2*h+1); l=max(0,h-a); z[a-h+l:a+h+1]+=(px[o-h:o+h+1]*q)[l:]; w[a-h+l:a+h+1]+=q[l:]; t+=step
    return (z/np.maximum(w,.5))[:len(x)]
for k in ('HH1','HH2','HO1','HO2','HX1','HX2'):
    i=P[k]['id']; c=mp3(k)
    if k[1]=='O': T=[p for p in json.load(open(S+'oo/%s/info.json'%i[-4:]))[i]['phones']]; T=trim(T); tx=wav(S+'oo/%s/%s.wav'%(i[-4:],i))
    else: w='slt' if k[1]=='X' else 'bdl'; T=trim(al(w,i)); tx=raw(w,i)
    y=make(i,T,tx); sf.write(S+k+'-own.wav',y,FS); y=finish(y); w2=dict(HO='slt',HX='ours',HH='ours')[k[:2]]
    if w2=='ours': o=json.load(open(W+f'which/ours/{i}.json'))['phones']; ox=wav(W+f'which/ours/{i}.wav')
    else: o=al('slt',i); ox=raw('slt',i)
    z=finish(make(i,trim(o),ox)); rec=finish(raw('bdl',i))
    print('%-4s mel distance of the page clip to: own remake %.2f, the recording unchanged %.2f, own remake with the wrong times (%s) %.2f dB'%(k,md(c,y),md(c,rec),w2,md(c,z)),flush=True)
