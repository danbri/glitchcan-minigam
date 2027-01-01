# Offline tool. Measures blackbird gestures (pitch and level curves) in a recording.
#   python3 extract-gestures.py in-48k-mono.wav out.json TAG     (needs numpy and scipy)
# Output per note: t (s), p = [[frame of 2.5 ms, Hz, dB]...], w = [warble rate Hz, depth in octaves] for fast warbles.
# Method and limits: ../../docs/birdsong-20270101.md
# phrase picker + partial tracker
import sys,json,numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfiltfilt,stft
src,out,tag=sys.argv[1:4]
sr,x=wavfile.read(src); x=x.astype(float)/32768
x=sosfiltfilt(butter(4,1200,'hp',fs=sr,output='sos'),x)
H=120; W=400; NF=2048
def spec(y): 
  f,t,Z=stft(y,sr,nperseg=W,noverlap=W-H,nfft=NF,window='hann'); return f,20*np.log10(abs(Z)+1e-9)
# loudness frames 10 ms for choosing phrases
n=len(x)//480; e=20*np.log10(np.sqrt((x[:n*480].reshape(n,480)**2).mean(1))+1e-9)
fl=np.percentile(e,20); th=max(np.percentile(e,97)-20,fl+12)
on=np.where(e>th)[0]; ph=[]
for i in on:
  if ph and i-ph[-1][1]<45: ph[-1][1]=i
  else: ph.append([i,i])
ph=[(a,b) for a,b in ph if 90<b-a<450]
ph.sort(key=lambda p:-np.percentile(e[p[0]:p[1]],90))
res=[]
for a,b in ph[:24]:
  s=max(0,a*480-2400); y=x[s:b*480+4800]; f,P=spec(y); df=f[1]
  top=P.max(); T=P.shape[1]; lo,hi=int(1300/df),int(11000/df)
  floor=np.median(P,axis=1)
  tracks=[];act=[]
  recent=np.full(len(f),-200.)
  for t in range(T):
    c=P[:,t]; recent=np.maximum(recent-0.25*H/sr*1000/1.0, c)   # echo mask decays 0.25 dB/ms
    pk=[k for k in range(lo,hi) if c[k]>=c[k-1] and c[k]>c[k+1] and c[k]>top-32 and c[k]>floor[k]+8]
    pk=[k for k in pk if c[k]>recent[max(0,k-4):k+5].max()-6]
    pk=sorted(pk,key=lambda k:-c[k]); keep=[]
    for k in pk:
      if all(abs(k-j)>18 and c[k]>c[j]-22 for j in keep) and not any(abs(k/j-r)<.03 for j in keep for r in(2,3,4)): keep.append(k)
      if len(keep)==2: break
    cand=[]
    for k in keep:
      d=.5*(c[k-1]-c[k+1])/(c[k-1]-2*c[k]+c[k+1]); cand.append(((k+d)*df,c[k]))
    new=[]
    for tr in sorted(act,key=lambda r:-r[-1][2]):
      pf=tr[-1][1]; pred=pf*(pf/tr[-3][1])**.5 if len(tr)>3 else pf
      if cand:
        j=min(range(len(cand)),key=lambda j:abs(np.log2(cand[j][0]/pred)))
        if abs(np.log2(cand[j][0]/pred))<.13 and t-tr[-1][0]<=2:
          tr.append((t,)+cand.pop(j)); new.append(tr); continue
      if t-tr[-1][0]<2: new.append(tr)
      else: tracks.append(tr)
    for cd in cand: new.append([(t,)+cd])
    act=new
  tracks+=act
  notes=[]
  for tr in tracks:
    if len(tr)<4: continue
    tt=np.array([q[0] for q in tr]);F=np.array([q[1] for q in tr]);A=np.array([q[2] for q in tr])
    notes.append((tt,F,A))
  # trim each track to its own loud part, drop echoes and fragments
  good=[]
  for tt,F,A in sorted(notes,key=lambda q:-q[2].max()):
    pkv=A.max(); ix=np.where(A>pkv-11)[0]; c=A.argmax()
    i0=ix[0]; i1=ix[-1]; tt,F,A=tt[i0:i1+1],F[i0:i1+1],A[i0:i1+1]
    if len(tt)<5: continue
    L=np.log2(F); jag=np.median(abs(np.diff(L,2)))
    if jag>.02: continue
    bad=False
    for ot,oF,oA in good:
      # an echo: same band as a louder note that began earlier (up to 250 ms ago)
      if ot[0]<=tt[0]+1 and tt[0]-ot[-1]<100:
        lo_,hi_=oF.min()*.94,oF.max()*1.06
        if ((F>lo_)&(F<hi_)).mean()>.6 and A.max()<oA.max()-5: bad=True
      ov=min(ot[-1],tt[-1])-max(ot[0],tt[0])
      if ov>.5*(tt[-1]-tt[0]):
        r=np.median(F)/np.median(oF[(ot>=tt[0]-2)&(ot<=tt[-1]+2)]) if ((ot>=tt[0]-2)&(ot<=tt[-1]+2)).any() else 9
        if A.max()<oA.max()-14 and r<1.5: bad=True
        if min(abs(r-h) for h in(1,2,3,4,.5))<.06*max(1,r) and A.max()<oA.max()-3: bad=True
    if not bad: good.append((tt,F,A))
  if not good: continue
  # fast warbles: the smooth tracker cannot follow them, so measure centre, rate and depth
  f3,t3,Z3=stft(y,sr,nperseg=224,noverlap=224-H,nfft=NF,window='hann'); P3=20*np.log10(abs(Z3)+1e-9)
  b3=(f3>1400)&(f3<4200); S3=P3[b3]; F3=f3[b3][S3.argmax(0)]; A3=S3.max(0); m3=A3.max()
  cov=np.zeros(len(A3),bool)
  for tt,F,A in good:
    if np.median(F)<4200: cov[max(0,tt[0]-2):tt[-1]+3]=True
  i=0; warb=[]
  lv=np.convolve(np.pad(A3,4,'edge'),np.ones(9)/9,'valid')
  while i<len(A3):
    if cov[i] or lv[i]<m3-13: i+=1; continue
    j=i; pk=lv[i]
    while j<len(A3) and not cov[j] and lv[j]>max(m3-15,pk-7): pk=max(pk,lv[j]); j+=1
    if j-i>=18:
      L=np.log2(F3[i:j]); k=15; c=np.convolve(np.pad(L,k//2,'edge'),np.ones(k)/k,'valid'); r=L-c
      dep=(np.percentile(r,90)-np.percentile(r,10))/2; ac=np.correlate(r,r,'full')[len(r)-1:]; ac=ac/(ac[0]+1e-12)
      lags=range(3,min(17,len(ac)-1)); g=max(lags,key=lambda q:ac[q]); tone=np.median(S3[:,i:j].max(0)-np.median(S3[:,i:j],0))
      if .012<dep<.3 and ac[g]>.15: warb.append((i,j,c,lv[i:j]-m3,round(sr/H/g,1),round(float(dep),3),round(float(ac[g]),2)))
    i=max(j,i+1)
  m=max(g[2].max() for g in good); good=[g for g in good if g[2].max()>m-26]
  t0=min(g[0][0] for g in good); js=[]
  for tt,F,A in sorted(good,key=lambda q:q[0][0]):
    F=np.exp(np.convolve(np.pad(np.log(F),1,'edge'),[.25,.5,.25],'valid'))
    ix=sorted(set(list(range(0,len(tt),2))+[len(tt)-1]))
    js.append({'t':round((tt[0]-t0)*H/sr,4),'p':[[int(tt[i]-tt[0]),int(round(F[i])),round(float(A[i]-m),1)] for i in ix]})
  for i,j,c,a_,rate,dep,q in warb:
    ix=sorted(set(list(range(0,j-i,6))+[j-i-1]))
    js.append({'t':round((i-t0)*H/sr,4),'w':[rate,dep],'p':[[int(k),int(round(2**c[k])),round(float(a_[k]),1)] for k in ix]})
  mn=min(n['t'] for n in js)
  for n in js: n['t']=round(n['t']-mn,4)
  t0+=int(round(mn*sr/H)); js.sort(key=lambda n:n['t'])
  res.append({'src':tag,'at':round(s/sr+t0*H/sr,3),'dur':round(max(n['t']+n['p'][-1][0]*H/sr for n in js),2),'notes':js})
json.dump(res,open(out,'w'),separators=(',',':'))
for r in res: print(sum('w' in n for n in r['notes']),[n['w'] for n in r['notes'] if 'w' in n][:4],r['at'],r['dur'],len(r['notes']),'low share',round(sum(n['p'][-1][0] for n in r['notes'] if n['p'][0][1]<3300)/sum(n['p'][-1][0] for n in r['notes']),2))
