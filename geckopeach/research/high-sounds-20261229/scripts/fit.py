"""How loud is the part over 7.4 kHz, from the part under it? Ridge regression on sound of a teacher (heart.py, 24 kHz): five parts of the 40 bands of the picture -> 7.4-9.2 and 9.2-11.3 kHz, dB, each 10 ms.
  python3 fit.py <folders of heart.py>      prints the error for each fourth sentence that is kept out, and the numbers `from` of a person (highOf() in new-voice.js)"""
import os,sys,glob,json,numpy as np,soundfile as sf
R=os.path.dirname(os.path.abspath(__file__))+'/../../'; sys.path.insert(0,R+'text-20261229/scripts')
from feat import raw,level
from scipy.signal import resample_poly,butter,sosfiltfilt
z=json.load(open(R+'../ci/sound/hear.json')) if os.path.exists(R+'../ci/sound/hear.json') else json.load(open(R+'../../ci/sound/hear.json'));MU,SD=np.array(z['mean']),np.array(z['spread'])
def get(d):
    X,Y,P,I=[],[],[],[]
    for f in sorted(glob.glob(d+'/*.wav')):
        x,fs=sf.read(f); a=resample_poly(x,1,3); s=level(a); g=np.sqrt((s**2).mean()/(a**2).mean()); n=len(a)//160+1
        p=np.maximum((raw(s,n)-MU)/SD,-6); y=[]
        for lo,hi in((7400,9200),(9200,11300)):
            b=sosfiltfilt(butter(6,(lo,hi),'bp',fs=fs,output='sos'),x*g)**2; w=np.hanning(1201)[:-1]; e=np.convolve(b,w/w.sum(),'same')[::480][:n]; y.append(10*np.log10(np.pad(e,(0,n-len(e)))+1e-10))
        ph=np.full(n,'_',dtype='<U3'); 
        for q in json.load(open(f[:-3]+'json')): ph[int(q['t0']*100):int(q['t1']*100)]=q['p']
        X.append(p);Y.append(np.array(y).T);P.append(ph);I.append(np.full(n,len(I)))
    return np.concatenate(X),np.concatenate(Y),np.concatenate(P),np.concatenate(I)
if __name__=='__main__':
    for d in sys.argv[1:]:
        X,Y,P,I=get(d); tr=I%4>0; te=~tr; act=X.max(1)>-1
        for name,F in dict(all=X,top10=X[:,30:],top4=X[:,36:],last=X[:,39:],five=np.stack([X[:,39],X[:,36:39].mean(1),X[:,30:36].mean(1),X[:,20:30].mean(1),X[:,:20].mean(1)],1)).items():
            A=np.c_[F,np.ones(len(F))]; W=np.linalg.solve(A[tr].T@A[tr]+2*np.eye(A.shape[1]),A[tr].T@Y[tr]); e=Y[te]-A[te]@W; e=e[act[te]]; print(d,name,'error dB',np.sqrt((e**2).mean(0)).round(1),'spread',Y[te][act[te]].std(0).round(1))

def weights(d):
    X,Y,P,I=get(d); act=X.max(1)>-2.5; F=np.c_[X[:,39],X[:,36:39].mean(1),X[:,30:36].mean(1),X[:,20:30].mean(1),X[:,:20].mean(1),np.ones(len(X))]; return np.linalg.solve(F[act].T@F[act]+2*np.eye(6),F[act].T@Y[act]).T.round(2).tolist()
if __name__=='__main__':
    for d in sys.argv[1:]: print(d,weights(d))
