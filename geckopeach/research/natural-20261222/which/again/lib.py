import json,os,pickle,subprocess,sys,glob
import numpy as np, soundfile as sf, librosa, onnxruntime as ort
from scipy.signal import resample_poly, firwin, fftconvolve
W='/home/user/wt-diff-dl/'; G='/home/user/wt-which/geckopeach/'; S=os.environ.get('AGAIN','/tmp/again/'); R=G+'research/natural-20261222/which/'
P=json.load(open(R+'pick.json')); C={v['id']:(k,v) for k,v in json.load(open(R+'clips.json')).items()}
_D={}
def D(w,i):
    if w not in _D: _D[w]=pickle.load(open(f'{W}r3spk/data/{w}.pkl','rb'))
    return _D[w][w+'-'+i.split('-')[1]]
def mp3(k): return np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',G+'which/clips/'+C[k][0],'-f','f32le','-ac','1','-ar','48000','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
def wav(f):
    x,fs=sf.read(f); return resample_poly(x,48000//fs,1) if fs!=48000 else x
def raw(w,i): return resample_poly(D(w,i)['x'].astype(float),3,1)
# own finishing chain: linear band, first to last loud frame, silence, plain gain (no limiter), -> 48 kHz
F=firwin(2047,[60,7300],pass_zero=False,fs=48000)
def finish(x):
    x=fftconvolve(x,F,'same'); e=np.array([np.mean(x[i:i+480]**2) for i in range(0,len(x)-480,480)]); on=np.where(10*np.log10(e+1e-14)>10*np.log10(np.percentile(e,90))-35)[0]
    a=max(0,on[0]*480-2400); b=min(len(x),(on[-1]+1)*480+5760); return np.r_[np.zeros(14400),x[a:b],np.zeros(14400)]
def mel(x,fs=48000):
    y=resample_poly(x,1,3) if fs==48000 else x; y=y/np.sqrt(np.mean(y**2)); return 10*np.log10(librosa.feature.melspectrogram(y=y.astype(np.float32),sr=16000,n_fft=512,win_length=400,hop_length=160,n_mels=80,fmin=60,fmax=7000)+1e-3)
def align(x,y):
    """best shift in samples of y against x (48k)"""
    n=max(len(x),len(y)); c=np.fft.irfft(np.fft.rfft(x,2*n)*np.conj(np.fft.rfft(y,2*n))); k=int(np.argmax(np.abs(c[:]))); return k-2*n if k>n else k
def md(x,y):
    """mel distance, dB, speech frames only, best of small shifts"""
    A,B=mel(x),mel(y); best=9e9
    for k in range(-30,31):
        a=A[:,max(0,k):]; b=B[:,max(0,-k):]; n=min(a.shape[1],b.shape[1]); a,b=a[:,:n],b[:,:n]; w=(a.max(0)>-20)|(b.max(0)>-20); best=min(best,np.abs(a-b)[:,w].mean())
    return best
s_=None
def letters(x,text):
    """own times: forced CTC alignment of the letters with wav2vec2-base-960h -> [(letter, seconds)]"""
    global s_
    d=glob.glob('/root/.cache/huggingface/hub/models--Xenova--wav2vec2-base-960h/snapshots/*/')[0]
    if s_ is None: o=ort.SessionOptions(); o.intra_op_num_threads=2; s_=ort.InferenceSession(d+'onnx/model.onnx',o); s_.v=json.load(open(d+'vocab.json')) if False else None
    V=json.load(open(d+'vocab.json')); y=resample_poly(x,1,3); y=(y-y.mean())/y.std()
    L=s_.run(None,{s_.get_inputs()[0].name:y[None].astype(np.float32)})[0][0]; L=L-np.log(np.exp(L).sum(1,keepdims=True))
    T=[c for c in '|'.join(''.join(q for q in w if q.isalpha() or q=="'") for w in text.upper().replace('-',' ').split())]; ids=[V[c] for c in T]; n=len(L); bl=V['<pad>']; z=[bl]
    for q in ids: z+=[q,bl]
    m=len(z); A=np.full((n,m),-1e9); Bk=np.zeros((n,m),int); A[0,0]=L[0,bl]; A[0,1]=L[0,z[1]]
    for t in range(1,n):
        for j in range(m):
            o=[(A[t-1,j],0)]+([(A[t-1,j-1],1)] if j else [])+([(A[t-1,j-2],2)] if j>1 and z[j]!=bl and z[j]!=z[j-2] else []); v,b=max(o); A[t,j]=v+L[t,z[j]]; Bk[t,j]=b
    j=m-1 if A[-1,m-1]>=A[-1,m-2] else m-2; path=[]
    for t in range(n-1,-1,-1): path.append(j); j-=Bk[t,j]
    path=path[::-1]; out=[]
    for k,c in enumerate(T):
        fr=[t for t,j in enumerate(path) if j==2*k+1]; fr=[f for f in fr] ; w=np.exp(L[fr,ids[k]]); out.append((c,float((np.array(fr)*w).sum()/w.sum()*.02+.0125)))
    return out,float(A[-1].max()/n)
def f0(x):
    f,v,p=librosa.pyin(resample_poly(x,1,3),fmin=60,fmax=350,sr=16000,frame_length=1024,hop_length=160); return np.arange(len(f))*.01,f
