"""Long-term F1..F4 (median over loud voiced frames, Praat, ceiling by group), pitch, colour slope: ten ARCTIC speakers, michael and the voices.  apparent length = mean over F3,F4 of (2k-1)c/4F"""
import glob,sys,numpy as np,soundfile as sf,parselmouth as pm
from concurrent.futures import ProcessPoolExecutor
A='/home/user/wt-diff-dl/r3spk/real/'; I='/tmp/claude-0/s/771556418488/scratchpad/identitychk/'
V={**{s:(A+s,s in 'clb eey ljm lnh slt') for s in 'aew ahw bdl jmk rms clb eey ljm lnh slt'.split()},'michael':('/tmp/claude-0/s/771556418488/scratchpad/identity/dev/michael',False),**{n:(I+'v-soft/'+n,n=='woman') for n in 'present man3 lower higher woman'.split()}}
def one(a):
    f,w=a; x,fs=sf.read(f); s=pm.Sound(x.astype(float),fs); O=[]
    p=s.to_pitch_ac(.01,60.,15,False,.03,.45,.01,.35,.14,420. if w else 260.); it=s.to_intensity(60.)
    for ceil in (4600.,5000.,5500.):
        fm=s.to_formant_burg(.01,5,ceil,.025,50.); t=p.xs(); z=p.selected_array['frequency']; I0=np.array([it.get_value(q) or 0 for q in t]); m=(z>0)&(I0>np.nanmax(I0)-15)
        O.append(np.array([[fm.get_value_at_time(k,q) for k in (1,2,3,4)] for q in t[m]]))
    return O,z[z>0]
if __name__=='__main__':
    for n,(d,w) in V.items():
        F=sorted(glob.glob(d+'/*.wav'))[:20]
        with ProcessPoolExecutor(2) as ex: R=list(ex.map(one,[(f,w) for f in F]))
        r=[]
        for c in range(3):
            q=np.nanmedian(np.concatenate([a[0][c] for a in R if len(a[0][c])]),0); L=[(2*k-1)*35000/4/q[k-1] for k in (3,4)]; r.append((q.round().astype(int),np.round(L,1)))
        print('%-8s pitch %5.0f'%(n,np.median(np.concatenate([a[1] for a in R]))),' | '.join('%s L3 L4 %s'%(a,b) for a,b in r),flush=True)
