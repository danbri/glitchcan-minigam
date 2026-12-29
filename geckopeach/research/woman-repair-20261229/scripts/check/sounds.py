# own measures of the check: python3 sounds.py out.json <folder> voices...   (slt, clb from recordings; five women without labels)
import json,glob,sys,os,numpy as np,soundfile as sf,parselmouth as pm
from parselmouth.praat import call
from concurrent.futures import ProcessPoolExecutor
from scipy.signal import resample_poly,butter,sosfiltfilt,bilinear,lfilter
V=set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split());D='/home/user/wt-diff-dl/r3spk/'
STOPS=set('P T K B D G CH JH'.split())
def kw(x,fs):  # ITU-R BS.1770 K filter for any rate (analogue prototypes)
    f0,G,Q=1681.974450955533,3.999843853973347,.7071752369554196;K=np.tan(np.pi*f0/fs);Vh=10**(G/20);Vb=Vh**.4996667741545416;a0=1+K/Q+K*K
    x=lfilter(np.array([Vh+Vb*K/Q+K*K,2*(K*K-Vh),Vh-Vb*K/Q+K*K])/a0,[1,2*(K*K-1)/a0,(1-K/Q+K*K)/a0],x)
    f0,Q=38.13547087602444,.5003270373238773;K=np.tan(np.pi*f0/fs);a0=1+K/Q+K*K
    return lfilter([1,-2,1],[1,2*(K*K-1)/a0,(1-K/Q+K*K)/a0],x)
def sounds(a):
    f,ph,late=a;x,fs=sf.read(f);x=x.mean(1) if x.ndim>1 else x
    if fs>24000:x=resample_poly(x,1,2);fs//=2   # all to 24 kHz: Kokoro has nothing over 12 kHz
    ph=[(q['p'],q['t0'],q['t1']) if isinstance(q,dict) else tuple(q[:3]) for q in ph];O=[]
    ks={'full':kw(x,fs)};y=sosfiltfilt(butter(8,7400,fs=fs,output='sos'),x);ks['to7.4k']=kw(y,fs)
    for name,k in ks.items():
        e=np.convolve(k**2,np.ones(int(.01*fs))/int(.01*fs),'same')
        cut=lambda a,b:e[max(0,int((a+late)*fs)):int((b+late)*fs)]
        vs=[(a,b,cut(a,b).mean()) for p,a,b in ph if p in V and b-a>.03 and len(cut(a,b))]
        if not vs:continue
        for j,(p,a,b) in enumerate(ph):
            if p in V or p in('_','SIL','pau') or b-a<.015:continue
            prev=[v for v in vs if v[1]<=a+.001];nxt=[v for v in vs if v[0]>=b-.001];r=[v[2] for v in prev[-1:]+nxt[:1]]
            s=cut(a,b+(.01 if p in STOPS else 0))
            if not len(s):continue
            g=np.convolve(s,np.ones(int(.02*fs))/int(.02*fs),'valid').max() if p in STOPS and len(s)>.02*fs else s.mean()
            last=j==max(i for i,q in enumerate(ph) if q[0] not in('_','SIL','pau'))
            O.append((name,p,10*np.log10(g/np.mean(r)+1e-9),last))
    # middle of the energy of the hisses over 1 kHz (to 7.4 kHz, and to 12 kHz)
    C=[]
    for p,a,b in ph:
        if p in('S','SH','Z','CH','JH','ZH','F','TH') and b-a>.04:
            s=x[int((a+late)*fs):int((b+late)*fs)];P=abs(np.fft.rfft(s*np.hanning(len(s)),4096))**2;h=np.fft.rfftfreq(4096,1/fs)
            for nm,hi in(('to7.4k',7400),('full',12000)):m=(h>1000)&(h<hi);C.append((nm,p,(P*h)[m].sum()/P[m].sum()))
    weak=[10*np.log10(ks_ and ks_ or 1) for ks_ in []]
    lv=ks['full'];z=[(p,10*np.log10((lv[int((a+late)*fs):int((b+late)*fs)]**2).mean()+1e-12)) for p,a,b in ph if p in V and b-a>.03]
    v=np.array([q for _,q in z]);
    return O,C,(np.percentile(v,10)-np.percentile(v,75),v[-1]-np.median(v)) if len(v)>3 else None
def voice(f):  # no labels: size of the tract, regularity
    x,fs=sf.read(f);x=x.mean(1) if x.ndim>1 else x
    if fs!=16000:x=resample_poly(x,16000//8000,fs//8000);fs=16000
    s=pm.Sound(x,fs);p=s.to_pitch_ac(.01,100.,15,False,.03,.45,.01,.35,.14,400.);hz=p.selected_array['frequency'];t=p.xs();I=s.to_intensity(100.,.01);it=np.array([I.get_value(q) or -99 for q in t],float);it=np.nan_to_num(it,nan=-99);ok=(hz>0)&(it>it.max()-15);F={}
    fm=s.to_formant_burg(.005,5,5500.,.025,50.);R=np.array([[fm.get_value_at_time(k,q) for k in(1,2,3,4)] for q in t[ok]])
    H={}
    for nm,lo,hi in(('0.1-1',100,1000),('1-2',1000,2000),('2-4',2000,4000),('4-7',4000,7000)):
        b=sosfiltfilt(butter(4,[lo,hi],'bp',fs=fs,output='sos'),x);q=[]
        for tt,h in zip(t[ok],hz[ok]):
            T=fs/h;n=int(2*T);c=int(tt*fs)-n//2-int(T/2);best=-1
            if c<0 or c+n+int(T*1.05)+2>len(b):continue
            u=b[c:c+n];eu=(u*u).sum()
            for L in range(int(T*.96),int(T*1.04)+2):w=b[c+L:c+L+n];best=max(best,(u*w).sum()/np.sqrt(eu*(w*w).sum()+1e-20))
            q.append(best)
        H[nm]=q
    c=call(s,'To PowerCepstrogram',60,.002,5000,50);cpps=call(c,'Get CPPS','no',.02,.0005,60,330,.05,'parabolic',.001,.05,'Straight','Robust')
    pp=call(s,'To PointProcess (periodic, cc)',100,400);j=100*call(pp,'Get jitter (local)',0,0,.0001,.02,1.3);sh=100*call([s,pp],'Get shimmer (local)',0,0,.0001,.02,1.3,1.6)
    # H1-H2 at voiced loud frames
    d=[]
    for tt,h in zip(t[ok],hz[ok]):
        a=int(tt*fs)-400;u=x[a:a+800]
        if a<0 or len(u)<800:continue
        P=abs(np.fft.rfft(u*np.hanning(800),8192));g=lambda f0:P[int((f0*.9)*8192/fs):int((f0*1.1)*8192/fs)+1].max();d.append(20*np.log10(g(h)/g(2*h)))
    return R,H,cpps,j,sh,d,hz[ok]
if __name__=='__main__':
    out,d,*N=sys.argv[1:];O={}
    W={n:sorted(glob.glob(f'{d}/{n}/*.wav')) for n in N};L={n:[(f,json.load(open(f[:-3]+'json')),0. if n=='heart' else .011) for f in W[n]] for n in N}
    for s in('slt','clb'):
        R=json.load(open(D+s+'/ref/ref.json'))[::6];L[s]=[(D+s+'/wav/'+r['wav'],r['phones'],0.) for r in R];
    for s in 'slt clb eey ljm lnh'.split():W[s]=sorted(glob.glob(D+'real/'+s+'/*.wav'))
    with ProcessPoolExecutor(2) as ex:
        for n in L:
            r=list(ex.map(sounds,L[n]));A={};C={}
            for o,c,_ in r:
                for nm,p,v,last in o:A.setdefault((nm,p),[]).append(v)
                for nm,p,v in c:C.setdefault((nm,p),[]).append(v)
            q=[z for _,_,z in r if z];O.setdefault(n,{}).update(level={nm:{p:[round(float(np.median(v)),1),len(v),round(float(1.25*np.std(v)/len(v)**.5),1)] for (m,p),v in A.items() if m==nm} for nm in('full','to7.4k')},centre={nm:{p:round(float(np.median(v))) for (m,p),v in C.items() if m==nm} for nm in('full','to7.4k')},weak_vowels=round(float(np.mean([z[0] for z in q])),1),last_vowel=round(float(np.mean([z[1] for z in q])),1))
        for n in W:
            r=list(ex.map(voice,W[n]));F=np.nanmedian(np.concatenate([a[0] for a in r]),0);c=35400;k=lambda x:round(float(x),2)
            O.setdefault(n,{}).update(formants=[round(float(z)) for z in F],tract_cm=k((5*c/4/F[2]+7*c/4/F[3])/2),harmonics={b:k(10*np.log10(max(1e-3,(m:=np.median(np.concatenate([a[1][b] for a in r])))/(1-m)))) for b in r[0][1]},cpps=k(np.mean([a[2] for a in r])),jitter=k(np.nanmedian([a[3] for a in r])),shimmer=k(np.nanmedian([a[4] for a in r])),h1h2=k(np.median(np.concatenate([a[5] for a in r]))),hz=k(np.median(np.concatenate([a[6] for a in r]))));print(n,{a:b for a,b in O[n].items() if a not in('level','centre')},flush=True);json.dump(O,open(out,'w'),indent=1)
    for nm in('full','to7.4k'):
        print(nm);M=[n for n in O if 'level' in O[n]];print('%-4s'%'',*['%13s'%n for n in M])
        for p in 'S SH CH JH ZH Z F TH T K P B D G V DH HH M N NG L R W Y'.split():print('%-4s'%p,*['%6.1f±%-3.1f%3d'%(O[n]['level'][nm][p][0],O[n]['level'][nm][p][2],O[n]['level'][nm][p][1]) if p in O[n]['level'][nm] else '%13s'%'-' for n in M])
        print('centre S SH',{n:(O[n]['centre'][nm].get('S'),O[n]['centre'][nm].get('SH')) for n in M})
