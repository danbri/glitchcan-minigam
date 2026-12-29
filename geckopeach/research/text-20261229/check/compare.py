"""Section 9: are the clips the same as new ones, and how like is each to the wave of Kokoro?   python3 compare.py   (M = folder with the new clips own/ and ceil/ of clips.py)"""
import scipy.fft as sf_
import glob,os,subprocess,numpy as np,scipy.signal as ss,sys,json
C='/home/user/wt-text/geckopeach/research/text-20261229/'; M='/tmp/claude-0/s/771556418488/scratchpad/cktext/'
def rd(f): return np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-f','f32le','-ac','1','-ar','16000','-'],capture_output=True).stdout,np.float32).astype(float)
def best(a,b,lag=1600):
    n=min(len(a),len(b)); a=a[:n]; b=b[:n]; N=sf_.next_fast_len(2*n); X=np.fft.irfft(np.fft.rfft(a,N)*np.conj(np.fft.rfft(b,N)),N); X=np.r_[X[-lag:],X[:lag+1]]; k=np.abs(X).argmax()-lag; b2=np.roll(b,k); return k, a@b2/np.sqrt((a@a)*(b2@b2)), a, b2
def coh(a,b):
    f,c=ss.coherence(a,b,16000,nperseg=512); return [round(float(c[(f>=l)&(f<h)].mean()),3) for l,h in ((0,500),(500,1500),(1500,4000),(4000,8000))]
ids='k1 k2 k3 k4 k5 k6 p1 t1 t2 t3 t4 t5 t6 t7 t8'.split()
R={}
def same(name,mine,theirs):
    v=[best(rd(mine%i),rd(theirs%i))[1] for i in ids]; print('%-34s same clip? correlation min %.4f median %.4f'%(name,min(v),np.median(v)))
same('own2 (new, no Kokoro)',M+'own/clips/%s-own2.mp3',C+'chain/clips/%s-own2.mp3'); same('man3own',M+'own/clips/%s-man3own.mp3',C+'chain/clips/%s-man3own.mp3')
for n,d in (('kokoro','ceiling'),('hear2','ceiling'),('man3','ceiling'),('chain2','chain')): same(n+' (new)',M+'ceil/clips/%s-'+n+'.mp3',C+d+'/clips/%s-'+n+'.mp3')
print('against the Kokoro clip: best lag correlation, coherence 0-0.5, 0.5-1.5, 1.5-4, 4-8 kHz (mean of the texts)')
for n,d in (('hear2','ceiling'),('hear1','ceiling'),('hear0','ceiling'),('man3','ceiling'),('chain2','chain'),('chain0','chain'),('direct2','chain'),('own2','chain'),('own0','chain'),('owndirect2','chain'),('man3own','chain')):
    A=[]
    for i in ids: k,c,a,b=best(rd(C+f'ceiling/clips/{i}-kokoro.mp3'),rd(C+f'{d}/clips/{i}-{n}.mp3')); A.append([c,*coh(a,b)])
    print('%-11s'%n,np.round(np.mean(A,0),3),'max corr %.3f'%max(abs(x[0]) for x in A))
A=[]
for i in ids: a=rd(C+f'ceiling/clips/{i}-kokoro.mp3'); b=rd(M+f'ceil/clips/{i}-kokoro.mp3'); k,c,a,b=best(a,b); A.append([c,*coh(a,b)])
print('kokoro himself',np.round(np.mean(A,0),3))
