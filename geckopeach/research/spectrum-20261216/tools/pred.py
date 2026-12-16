# predicted engine LTAS = render LTAS + (variant transfer - base transfer); error vs ref in 1.5-7 kHz (125 Hz bins)
import json, sys, subprocess, numpy as np, os
sys.path.insert(0, os.path.dirname(__file__))
import fine as F
repo, voice, refd, engd = sys.argv[1:5]; variants = sys.argv[5:]
fq=np.arange(513)*16000/1024
ref=F.run(refd); eng=F.run(engd)
def tfc(ov):
    out=subprocess.run(['node',os.path.join(os.path.dirname(__file__),'tf.mjs'),repo,voice,ov],env={**os.environ,'JSON':'1'},capture_output=True,text=True).stdout.strip().split('\n')[-1]
    m=np.array(json.loads(out)); return m
base=tfc('{}')
bins=list(range(1500,7000,125))
def binned(spec): return np.array([10*np.log10((10**(spec[(fq>=lo)&(fq<lo+125)]/10)).mean()) for lo in bins])
def tbinned(m): return np.array([10*np.log10((10**(m[(m[:,0]>=lo)&(m[:,0]<lo+125),1]/10)).mean()) for lo in bins])
R=binned(ref); E=binned(eng); B=tbinned(base)
def err(P):
    d=P-R; d-= (P[:4]-R[:4]).mean()*0  # absolute (dB re 0-8k approx)
    sel=[i for i,b in enumerate(bins) if 2000<=b<5000]
    return np.sqrt(np.mean(d[sel]**2)), d
e,d=err(E); print('%-50s rms2-5k %.1f'%('render',e), ' '.join('%4.0f'%x for x in d[::2]))
for v in variants:
    P=E+tbinned(tfc(v))-B; e,d=err(P); print('%-50s rms2-5k %.1f'%(v[:50],e), ' '.join('%4.0f'%x for x in d[::2]))
print(' '*64, ' '.join('%4d'%(b//100) for b in bins[::2]))
