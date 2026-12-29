"""Second measure of the check, not the method of ../scripts/regular.py.   python3 second.py <name>=<glob of wav> ...
Praat: change of the period (its own pulses), harmonics over noise (HNR); envelope of 3-7 kHz and 1-3 kHz: how deep it moves with the pitch (0 to 2). Five values: loudness against the loud part, over -4, -4 to -8, -8 to -12, -12 to -16, -16 to -22 dB."""
import sys,glob,numpy as np,soundfile as sf,scipy.signal as ss,parselmouth
from parselmouth.praat import call
from multiprocessing import Pool
S={b:ss.butter(4,b,'band',fs=16000,output='sos') for b in ((3000,7000),(1000,3000),(80,1500))}
def one(p):
    x=sf.read(p)[0].astype(float); s=parselmouth.Sound(x,16000); pp=call(s,'To PointProcess (periodic, cc)',60,260); T=np.array([call(pp,'Get time from index',i+1) for i in range(call(pp,'Get number of points'))]); m=ss.sosfiltfilt(S[80,1500],x); e=np.convolve(m**2,np.ones(400)/400,'same'); act=e>e.max()*1e-3; mx=np.percentile(e[::80][act[::80]],95); P=np.diff(T); o=[]
    for i in range(2,len(P)-2):
        q=P[i-2:i+3]
        if q.max()>.0167 or q.max()/q.min()>1.6: continue
        l=10*np.log10(e[int(T[i]*16000)]/mx); o.append([0,l,abs(P[i]-.5*(P[i-1]+P[i+1]))/P[i]*100*(2/3)**.5])
    pi=s.to_pitch_ac(.01,60.,pitch_ceiling=260.); f=pi.selected_array['frequency']
    hn=s.to_harmonicity_cc(.01,60.); h=hn.values[0]; ht=hn.xs()
    for t,v in zip(ht,h):
        if v>-100: o.append([3,10*np.log10(e[int(t*16000)]/mx),v])
    for j,b in ((1,(3000,7000)),(2,(1000,3000))):
        y=np.abs(ss.hilbert(ss.sosfiltfilt(S[b],x)))**2; lowe=m
        for t,f0 in zip(pi.xs(),f):
            i=int(t*16000); h=int(1.5*16000/f0) if f0 else 0
            if not f0 or i-h<0 or i+h>=len(x): continue
            w=np.hanning(2*h+1); k=np.arange(-h,h+1); z=(w*y[i-h:i+h+1])@np.exp(-2j*np.pi*f0*k/16000)/((w*y[i-h:i+h+1]).sum()+1e-20); o.append([j,10*np.log10(e[i]/mx),2*abs(z)])
    return o
if __name__=='__main__':
    with Pool(3) as p:
        print('%-11s jitter%% by loudness (>-4,-8,-12,-16,-22) | HNR | env depth 3-7k | 1-3k'%'')
        for a in sys.argv[1:]:
            n,g=a.split('=',1); r=np.array(sum(p.map(one,sorted(glob.glob(g))),[]))
            f=lambda k,q:' '.join('%5.2f'%q(r[(r[:,0]==k)&(r[:,1]>=lo)&(r[:,1]<hi),2]) for lo,hi in ((-4,9),(-8,-4),(-12,-8),(-16,-12),(-22,-16))); mad=lambda v:np.median(v)/.6745
            print('%-11s'%n,f(0,mad),'|',f(3,np.median),'|',f(1,np.mean),'|',f(2,np.mean),flush=True)
