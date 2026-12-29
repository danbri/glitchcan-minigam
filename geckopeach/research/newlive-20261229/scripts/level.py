# level.py <folder a (reference wav)> <folder b> : distance of b to a, minus the floor of noise (Judge), and raw dB difference of loudness
import sys; sys.path.insert(0,'/home/user/wt-newlive/geckopeach/research/text-20261229/scripts')
from drive import *
from scipy.signal import resample_poly
S='/tmp/claude-0/s/771556418488/scratchpad/nl/'
D=pickle.load(open(S+'own.pkl','rb'))['D']; A=[]; a,b=sys.argv[1:3]
def rd(f):
    y,fs=L.sf.read(f); return y if fs==16000 else resample_poly(y,1,fs//16000)
for i,d in D.items():
    x=rd(f'{S}{a}/{i}.wav'); y=rd(f'{S}{b}/{i}.wav'); n=len(x)
    # delay
    c=[np.dot(x[400:n-400],np.pad(y,(0,2000))[400+k:n-400+k]) for k in range(-200,201)]; k=int(np.argmax(np.abs(c)))-200; y=np.pad(y,(0,2000))[k:k+n] if k>=0 else np.pad(y,(-k,2000))[:n]
    J=Judge({**d,'x':x}); r=J(y); g=20*np.log10(np.sqrt((y**2).mean()/(x**2).mean())); cc=np.corrcoef(x,y)[0,1]
    A.append([*r[:3],g,k,cc]); print(i,np.round(A[-1],3),'floor %.2f'%J.floor,flush=True)
print('mean',np.round(np.mean(A,0),3))
