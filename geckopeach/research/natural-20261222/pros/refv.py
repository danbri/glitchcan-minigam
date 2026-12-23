import sys,json,pickle,numpy as np,soundfile as sf
sys.path.insert(0,'/home/user/wt-pros/geckopeach/research/natural-20261222/pros')
import jitter as J
D=pickle.load(open('../ctrl/data.pkl','rb'));ids=open(sys.argv[1]).read().split();N={};R=[];S=[]
from say import *
from cdata import features
for i in ids:
    d=D[i];x,fs=sf.read(f'../bdl400/{i}.wav');g=J.refine(x,d['gci'],d['vo']);assert np.all(np.diff(g)>.002),(i,np.diff(g).min());S.append(g-d['gci'])
    k=(d['vo'][1:]&d['vo'][:-1])>0;R.append(np.diff(np.log(np.diff(g)[k])));n=len(d['idx']);t=np.arange(n)*.01
    f=np.interp(t,(g[1:]+g[:-1])/2,1/np.diff(g));h=np.hanning(9)[1:-1];q=np.convolve(np.pad(f,3,'edge'),h/h.sum(),'valid');lf=np.log(q/120)/.25;fl=d['flt'].copy();fl[:,12]=lf;fl[:,13]=np.gradient(lf)*5
    # check of the two columns with the old instants
    f=np.interp(t,(d['gci'][1:]+d['gci'][:-1])/2,1/np.diff(d['gci']));q=np.convolve(np.pad(f,3,'edge'),h/h.sum(),'valid');assert np.allclose(np.log(q/120)/.25,d['flt'][:,12],atol=1e-3)
    N[i]={**d,'gci':g,'flt':fl}
R=np.concatenate(R);S=np.concatenate(S);print('step sd after %.2f%% median|step| %.2f%%'%(100*R.std(),100*np.median(np.abs(R))),'shift ms p50 %.3f p90 %.3f'%tuple(1e3*np.percentile(np.abs(S),[50,90])));pickle.dump(N,open(sys.argv[2],'wb'))
