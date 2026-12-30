"""The other order: OUR times and melody on the TEACHER's own sound (Praat PSOLA).   python3 other-order.py <in.json of inputs.py> <folder of the teacher> <folder of steps.mjs> <out folder>
own: PSOLA with his times and pitch; times: our lengths, his pitch; melody: our lengths and pitch; round: `melody` taken back to his times and pitch by a second PSOLA (control for the fault of the method). README.md, section 23."""
import sys,json,os,numpy as np,soundfile as sf,librosa,parselmouth
C=parselmouth.praat.call; J=json.load(open(sys.argv[1])); T=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/../../data/texts.json'))['test']
HALF,LATE=.0125,.004
def say(x,D,src,dst,pit):
    s=parselmouth.Sound(x,16000); m=C(s,'To Manipulation',.01,60,450); C(m,'Extract pitch tier')
    t=C('Create PitchTier','p',0,len(x)/16000); [C(t,'Add point',float(a),float(h)) for a,h in pit]
    C([t,m],'Replace pitch tier')
    if dst is not None:
        d=C('Create DurationTier','d',0,len(x)/16000)
        for k in range(len(src)-1):
            a,b=src[k],src[k+1]; r=(dst[k+1]-dst[k])/max(b-a,1e-4)
            if b-a<.002: continue
            C(d,'Add point',float(a+1e-4),float(np.clip(r,.2,5))); C(d,'Add point',float(b-1e-4),float(np.clip(r,.2,5)))
        C([d,m],'Replace duration tier')
    return C(m,'Get resynthesis (overlap-add)').values[0]
for i in T:
    if i not in J: continue
    d=J[i]; x,fs=sf.read(f'{sys.argv[2]}/{i}.wav'); x=librosa.resample(x,orig_sr=fs,target_sr=16000,res_type='soxr_hq'); x=x/np.sqrt((x**2).mean())*.05
    P={k:json.load(open(f'{sys.argv[3]}/{k}/{i}.json')) for k in('times','melody')}
    his=[((k+.5)*HALF-LATE,h) for k,h in enumerate(d['hz']) if h>0]
    src=[0]+[v for a,b in zip(d['t0'],d['t1']) for v in(a,b)]+[len(x)/16000]
    O={'own':say(x,d,src,None,his)}
    for k in('times','melody'):
        q=P[k]['phones']; assert [z['p'] for z in q]==d['p'],i
        end=q[-1]['t1']+(len(x)/16000-d['t1'][-1]); dst=[0]+[v for z in q for v in(z['t0'],z['t1'])]+[end]
        s2=np.maximum.accumulate(src); d2=np.maximum.accumulate(dst); c=np.array(P[k]['closings']); hz=1/np.diff(c); tm=(c[1:]+c[:-1])/2
        # our pitch at the place in his time where the same sound is
        ok=np.array([(z>=0)&(z<=d2[-1]) for z in tm]); u=np.concatenate([[True],np.diff(d2)>1e-6]); at=np.interp(tm[ok],d2[u],s2[u]); g=np.r_[True,np.diff(at)>1e-4]
        # one point each 10 ms of voice is sufficient
        pts=list(zip(at[g],hz[ok][g])); keep=[]; last=-1
        for a,h in pts:
            if a-last>=.008: keep.append((a,h)); last=a
        O[k]=say(x,d,s2,d2,keep)
    y=O['melody']; tb=[]; last=-1
    for a,h in his:
        b=float(np.interp(a,s2,d2)); 
        if b-last>=.004: tb.append((b,h)); last=b
    O['round']=say(y/np.sqrt((y**2).mean())*.05,d,d2*(len(y)/16000/d2[-1]),s2,tb)
    if len(sys.argv)>5: O={'round':O['round']}
    for n,y in O.items(): f=f'{sys.argv[4]}/{n}'; os.makedirs(f,exist_ok=True); sf.write(f'{f}/{i}.flac',np.clip(y/np.sqrt((y**2).mean())*.05,-.99,.99),16000)
print('ok')
