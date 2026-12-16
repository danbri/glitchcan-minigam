# WORLD diagnostics: which envelope manipulation moves UTMOS22. wdiag.py "glob" [n]
import sys, glob, numpy as np, pyworld as pw
from scipy.ndimage import uniform_filter1d, gaussian_filter1d
sys.path.insert(0,'/home/user/glitchcan-minigam/.claude/worktrees/agent-a9b1a425fd0e5eacf')
from geckopeach.harness import audio, mos
m=mos.get('utmos22',threads=2)
fs=16000
files=sorted(glob.glob(sys.argv[1]))[:int(sys.argv[2]) if len(sys.argv)>2 else 20]
res={}
for f in files:
    x=audio.load16k(f).astype(np.float64)
    f0,t=pw.harvest(x,fs); sp=pw.cheaptrick(x,f0,t,fs); ap=pw.d4c(x,f0,t,fs)
    L=np.log(sp+1e-20); nb=L.shape[1]; hz=fs/2/(nb-1)
    Ls=uniform_filter1d(L,9,axis=0)          # 45 ms time smoothing (5 ms frames)
    Lf=gaussian_filter1d(L,60/hz,axis=1)      # 60 Hz sd frequency smoothing
    Lf2=gaussian_filter1d(L,150/hz,axis=1)
    V={'world':L,'tsmooth45':Ls,'tsharp1':L+1.0*(L-Ls),'tsharp.5':L+0.5*(L-Ls),
       'fsmooth60':Lf,'fsharp.5':L+0.5*(L-Lf2),'fflat.3':L-0.3*(L-Lf2)}
    res.setdefault('orig',[]).append(m.score(x.astype(np.float32)))
    for k,LL in V.items():
        y=pw.synthesize(f0,np.exp(LL),ap,fs); y=y/np.abs(y).max()*0.7
        res.setdefault(k,[]).append(m.score(y.astype(np.float32)))
print(sys.argv[1][-40:], ' '.join('%s %.2f'%(k,np.mean(s)) for k,s in res.items()), flush=True)
