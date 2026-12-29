"""Five recognisers; likeness of means, and clip against clip.  functions for ctlrun.py and vrun.py. The folders are those of the machine of the check"""
import sys, os, glob, json, zlib, itertools, numpy as np, soundfile as sf, sherpa_onnx
sys.path.insert(0,'/home/user/wt-identitychk/geckopeach/research/natural-20261222/ear/scripts'); from norm import norm
A='/home/user/wt-diff-dl/r3spk/'; W='/tmp/claude-0/s/771556418488/scratchpad/identitychk/'
M=dict(resnet=A+'spkrec/wespeaker_en_voxceleb_resnet34_LM.onnx',titanet=A+'spkrec/nemo_en_titanet_small.onnx',eres2net=A+'spkrec/3dspeaker_speech_eres2net_sv_en_voxceleb_16k.onnx',campp=W+'spk/wespeaker_en_voxceleb_CAM++.onnx',speakernet=W+'spk/nemo_en_speakerverification_speakernet.onnx')
X={k:sherpa_onnx.SpeakerEmbeddingExtractor(sherpa_onnx.SpeakerEmbeddingExtractorConfig(model=m,num_threads=2)) for k,m in M.items()}
def vec(p):
    x,fs=sf.read(p); x=norm(x,fs,1).astype(np.float32); o={}
    for k,e in X.items(): s=e.create_stream(); s.accept_waveform(16000,x); s.input_finished(); v=np.array(e.compute(s)); o[k]=v/np.linalg.norm(v)
    return o
def voice(d):
    F=[f for f in sorted(glob.glob(d+'/*.wav')) if sf.info(f).duration>1.0]; c=W+'vec/'+d.strip('/').replace('/','_')+'.npz'; os.makedirs(W+'vec',exist_ok=True); h=str([(os.path.basename(f),os.path.getsize(f),zlib.crc32(open(f,'rb').read())) for f in F])
    if os.path.exists(c):
        z=np.load(c)
        if str(z['h'])==h: return {k:z[k] for k in X}
    V=[vec(f) for f in F]; o={k:np.array([v[k] for v in V]) for k in X}; np.savez(c,h=h,**o); return o
unit=lambda v:v/np.linalg.norm(v); like=lambda a,b,k:float(unit(a[k].mean(0))@unit(b[k].mean(0)))
MEN,WOMEN='aew ahw bdl jmk rms'.split(),'clb eey ljm lnh slt'.split()
R={s:voice(A+'real/'+s) for s in MEN+WOMEN}
row=lambda f:' '.join('%5.2f'%f(k) for k in X)
def eer():
    T={}
    for k in X:
        s=[];d=[]
        for a in R: S=R[a][k]@R[a][k].T; s+=list(S[np.triu_indices(len(S),1)])
        for a,b in itertools.combinations(R,2):
            if (a in MEN)==(b in MEN): d+=list((R[a][k]@R[b][k].T).ravel())
        s,d=np.array(s),np.array(d); t=np.linspace(-.2,1,1201); e=[abs((s<q).mean()-(d>=q).mean()) for q in t]; q=t[int(np.argmin(e))]; T[k]=(q,(s<q).mean(),(d>=q).mean())
    return T
