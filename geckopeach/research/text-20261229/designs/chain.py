# whole chain at the recorded times and pitch of bdl: text -> student picture -> hear-90 -> engine -> measure.py.   chain.py train <steps> <C> <GV> <out> | chain.py measure <pred.pkl> <key> <out.json>
import sys,os,json,pickle
S='/tmp/claude-0/s/771556418488/scratchpad/'; CI='/home/user/wt-ci-sound/geckopeach/ci/sound/'
if sys.argv[1]=='measure':
    import numpy as np
    pred=pickle.load(open(sys.argv[2],'rb'))[sys.argv[3]]; src=open(CI+'measure.py').read().replace("from hear import hearing, norm, picture","from hear import hearing, norm\npicture = lambda d, z: PRED[len(d['x']), round(float(d['gci'][0]),5)].astype(np.float16)")
    src=src.replace("/tmp/measure-",f"/tmp/measure-c{os.getpid()}-"); sys.argv=[CI+'measure.py',S+'hear.pkl',sys.argv[4]]; exec(compile(src,CI+'measure.py','exec'),dict(__file__=CI+'measure.py',__name__='__main__',PRED=pred)); sys.exit()
_,_,steps,C_,GV_,out=sys.argv; sys.argv=['x','bdl',steps,C_,GV_]
import stu; from stu import *
W0='/home/user/wt-ci-sound/geckopeach/research/natural-20261222/'
sys.path[:0]=[W0+'diff/scripts']; import synth
B40=np.asarray(synth.melbank(512,40),np.float64)
def raw(x,n): y=np.pad(np.asarray(x,float),(200,400+160*n)); j=np.arange(n)[:,None]*160+np.arange(400); return 10*np.log10(np.abs(np.fft.rfft(y[j]*_w0,512))**2/(400*.375)@B40.T+1e-7)
_w0=np.hanning(401)[:-1]; z=json.load(open(CI+'hear.json')); mu,sd=np.array(z['mean']),np.array(z['spread'])
D=pickle.load(open('/home/user/wt-diff-dl/r3spk/data/bdl.pkl','rb')); D={i:d for i,d in D.items() if i[4:]<='b0148' and d['split'] in('train','V')}; O={}
for i,d in D.items():
    n=len(d['idx']); a=[q for q in d['al'] if q[0] in PI and q[0]!='_']; g=d['gci']; p=np.diff(g); vo=(d['vo'][1:]>0)&(d['vo'][:-1]>0); O[i]=[*feats([q[0] for q in a],[q[1][0] for q in a],[q[1][3] for q in a],[0]*len(a),n,(g[1:]+g[:-1])/2,np.where(vo,1/np.maximum(p,.002),0.)),raw(d['x'],n)]
tr=[i for i in D if D[i]['split']=='train']; V=[i for i in D if D[i]['split']=='V']; P=run('bdl-all',{i:tuple(v) for i,v in O.items()},tr,V,int(steps))
# run() scales by its own numbers: make them again
A=np.concatenate([O[i][3][O[i][2]] for i in tr]); fl=np.percentile(A.max(1),95)-55; Zc=lambda i:np.maximum(O[i][3],fl); m=np.concatenate([Zc(i)[O[i][2]] for i in tr]); m1,s1=m.mean(0),m.std(0)
def say(i): q=O[i]; return np.asarray(net(P,q[0][None],q[1][None]))[0]*s1+m1
R=dict(true={},floor={},pred={},spread={}); T40=tr[:60]; Pt=np.concatenate([say(i)[O[i][2]] for i in T40]); Yt=np.concatenate([Zc(i)[O[i][2]] for i in T40]); k=Yt.std(0)/Pt.std(0); mp=Pt.mean(0); print('spread factor',k.mean().round(3))
for i in V:
    key=(len(D[i]['x']),round(float(D[i]['gci'][0]),5)); p=say(i); f=lambda v:(v-mu)/sd; R['true'][key]=f(O[i][3]); R['floor'][key]=f(Zc(i)); R['pred'][key]=f(p); R['spread'][key]=f((p-mp)*k+mp)
pickle.dump(R,open(out,'wb'))
