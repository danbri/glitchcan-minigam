"""The two opinion models on the raw sound (u, q), with the band and cut of norm.py (ub, qb), and with its noise floor too (un, qn).   NISQA=<nisqa_tts.tar> python3 opinions.py <out.json> name=<folder> ...
Only the 48 test sentences, or IDS=<id,id,...>. README.md, section 23."""
import sys,os,json,glob; os.environ.update(XLA_FLAGS='--xla_cpu_multi_thread_eigen=false intra_op_parallelism_threads=1',OMP_NUM_THREADS='1',JAX_PLATFORMS='cpu')
G=os.path.abspath(os.path.dirname(os.path.abspath(__file__))+'/../../../..')
sys.path[:0]=[G,G+'/research/where-lost-20261230/scripts',G+'/research/natural-20261222/ear/scripts',G+'/research/natural-20261222/signal']
import numpy as np, soundfile as sf, librosa
from harness import mos; from nisqa import Nisqa; from norm import norm
T=json.load(open(G+'/research/where-lost-20261230/data/texts.json'))['test']
if len(sys.argv)>1 and os.environ.get('IDS'): T=os.environ['IDS'].split(',')
def load(f): x,fs=sf.read(f); x=x.mean(1) if x.ndim>1 else x; return (x if fs==16000 else librosa.resample(x,orig_sr=fs,target_sr=16000,res_type='soxr_hq')).astype(np.float64)
U=mos.get('utmos22',1); Q=Nisqa(os.environ['NISQA']); s5=lambda x:x/np.sqrt((x**2).mean())*.05
out=sys.argv[1]; O=json.load(open(out)) if os.path.exists(out) else {}
for a in sys.argv[2:]:
    n,p=a.split('='); o=O.setdefault(n,{})
    for i in T:
        f=[f'{p}/{i}.{e}' for e in ('flac','wav') if os.path.exists(f'{p}/{i}.{e}')]
        if not f or i in o: continue
        x=load(f[0]); y=norm(x,16000,1).astype(float); b=norm(x,16000,1,floor=False).astype(float)
        o[i]=dict(u=U.score(x.astype(np.float32)),ub=U.score(b.astype(np.float32)),un=U.score(y.astype(np.float32)),q=Q(s5(x)),qb=Q(s5(b)),qn=Q(s5(y))); o[i]={k:float(v) for k,v in o[i].items()}
    json.dump(O,open(out,'w')); print(n,len(o),{k:round(np.mean([v[k] for v in o.values()]),3) for k in next(iter(o.values()))},flush=True)
