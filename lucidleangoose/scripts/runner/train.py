"""Train a small residual recruitment policy using offline AVBD rollouts.
Run from lucidleangoose. Requires NumPy, C++17 and Node for the browser tests.
"""
import os
os.environ['OPENBLAS_NUM_THREADS']='1'
os.environ['OMP_NUM_THREADS']='1'
import numpy as np
import ctypes as c
import json, subprocess, argparse, tempfile
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor

here=Path(__file__).resolve().parent
root=here.parent.parent
clips=json.loads((root/'docs/people-body/run-reference.json').read_text())['clips']
train,holdout=clips[:2],clips[2]
def windows(clip):
    f=np.array(clip['frames'])
    for i in range(1,len(f)-4,2):
        for s in (0,1):
            pose=f[i,s::2]
            rate=15*(f[i+1,s::2]-f[i-1,s::2])
            yield [*pose,.06*rate[0],.08*rate[1],float(clip['id']=='09_01'),*f[i+2,s::2],*f[i+4,s::2]]
bank=np.array([w for clip in train for w in windows(clip)]).round(6)
temp=tempfile.TemporaryDirectory()
so=Path(temp.name)/'rollout.so'
subprocess.run(['g++','-std=c++17','-O3','-fno-math-errno','-fPIC','-shared',str(here/'rollout.cpp'),'-o',str(so)],check=True)
forward=c.CDLL(str(so)).rollout
forward.argtypes=[c.c_void_p,c.c_void_p,c.c_int,c.c_int]+[c.c_double]*6+[c.c_int,c.c_int,c.c_void_p]
forward.restype=None
def roll(p,kg=74,pace=2.65,kick=0,n=600,friction=.88,at=300,cue=0):
    assert kg in (74,110)
    out=np.zeros((n,24))
    p=np.ascontiguousarray(p,dtype=np.float64)
    assert len(p)==22
    rise,reach=(-.049,.957) if kg==74 else (.027,1.035)
    forward(p.ctypes.data,bank.ctypes.data,len(bank),n,kg,rise,reach,friction,pace,kick,at,cue,out.ctypes.data)
    return out

# Each coefficient is a change in rest length expressed as radians or
# a gain on context. Keep a bounded dependence on both forecast frames.
low=np.array([-.16,-.08,-.16,-.15,-.15,-.15,-.23,-.17,-.1,-.18,.025,-.13,-.19,-.16,.02,-.05,-.05,-.32,-.46,-.26,.20,-.45])
high=np.array([.18,.24,.18,.18,.19,.15,.23,.17,.1,.18,.32,.17,.19,.16,.28,.05,.05,.15,.46,.26,1.,.22])
initial=np.array([0,.09,0,0,0,0,0,.02,0,0,.06,0,-.04,-.02,.04,-.006,-.003,-.05,.02,.08,.5,-.03])

# AMP-style least squares game. A two-frame observer sees only pose
# and differences. No speed, mass, ID, phase or solver quantities.
def transitions(a):
    return np.concatenate([np.c_[a[:-1],np.diff(a,axis=0)],np.c_[a[:-1],np.diff(a,axis=0)][:,[1,0,3,2,5,4,7,6,9,8,11,10]]])
human=np.concatenate([transitions(np.asarray(c['frames'])) for c in train])
centre=human.mean(0)
scale=np.maximum(.05,human.std(0))
def standard(x):
    return np.clip((x-centre)/scale,-3,3)
pairs=np.triu_indices(12)
def features(z):
    return np.c_[np.ones(len(z)),z,.3*z[:,pairs[0]]*z[:,pairs[1]]]
ref=standard(human)
ref2=np.square(ref).sum(1)
pos=features(ref)
def fit(neg):
    # Equal class priors. Ridge penalty on polynomial coefficients.
    return np.linalg.solve(pos.T@pos/len(pos)+neg.T@neg/len(neg)+.06*np.eye(pos.shape[1]),pos.mean(0)-neg.mean(0))
def motion(a):
    z=standard(transitions(a[180::4,:6]))
    dist=np.square(z).sum(1)[:,None]+ref2-2*z@ref.T
    return features(z),dist.min(1).mean()/12
def score(a,pace,judge,weight):
    if not a[-1,22] or not np.isfinite(a).all():
        return 500+np.sum(a[:,22]==0),None
    b=a[180:]
    loads=a[:,6:8].sum(1)
    w=loads[180:]
    feats,tracking=motion(a)
    amp=np.maximum(0,1-.25*np.square(feats@judge-1)).mean()
    work=b[:,13:19].mean(0)*120
    loss=22*(pace-b[:,8].mean())**2+1.2*np.mean((b[:,8]-pace)**2)
    loss+=.72*max(0,loads.max()-2.7)**2+.14*max(0,a[:,12].max()-1.25)**2
    loss+=.48*max(0,b[:,12].max()-.4)**2+24*((w<.001).mean()-.255)**2
    loss+=16*np.mean((b[:,6:8]>.02).all(1))+.06*np.mean(b[:,20]**2)+.02*np.mean(b[:,19]**2)
    loss+=.08*work[0]+.09*abs(work[2]+work[5])+.008*abs(work).sum()
    loss+=.8*tracking+weight*(1-amp)
    return loss,feats

def metrics(a):
    if not a[-1,22] or not np.isfinite(a).all():
        return dict(completed=False)
    b=a[240:]
    _,d=motion(a)
    return dict(speed=b[:,8].mean(),peak=a[:,6:8].sum(1).max(),slip=b[:,12].max(),
                flight=(b[:,6:8].sum(1)<.001).mean(),tracking=d)
def train_actor(rounds,size,seed,weight,previous=None):
    rng=np.random.default_rng(seed)
    refining=previous is not None
    mu=initial.copy() if not refining else np.array(previous['actor'])
    dev=(high-low)*(.024 if refining else .12)
    best=mu.copy()
    log=[]
    neg=motion(roll(best))[0]
    with ThreadPoolExecutor(4) as pool:
        for gen in range(rounds):
            judge=fit(neg)
            candidates=np.clip(rng.normal(mu,dev,(size,len(mu))),low,high)
            candidates[0]=mu
            candidates[1]=best
            scenarios=[(74,2.4),(110,2.9),(74,2.9),(110,2.4)]
            if gen%2:scenarios=scenarios[2:]+scenarios[:2]
            if gen<rounds//2:scenarios=scenarios[:2]
            if gen>=rounds*3//4:scenarios+=[(74,2.65),(110,2.65)]
            if refining:
                scenarios=[(74,2.65),(110,2.65),(74,2.9),(110,2.9),(74,2.4),(110,2.4)]
            def evaluate(p):
                values=[]
                obs=[]
                for i,(kg,pace) in enumerate(scenarios):
                    cue=252+gen%5*9 if refining and i>=2 else 0
                    kick=(6 if (i+gen)%2 else -6) if refining and i<2 else 0
                    if not refining:kick=0 if gen%3 else (6 if i%2 else -6)
                    a=roll(p,kg,pace,kick,n=675 if refining else 420 if gen<rounds//2 else 536,at=268,cue=cue)
                    value,features=score(a,2.65 if cue else pace,judge,weight)
                    if cue:
                        value+=12*(a[-90:,8].mean()-(5.3-pace))**2+12*(a[180:cue,8].mean()-pace)**2
                        value+=1.2*max(0,a[:,6:8].sum(1).max()-2.8)**2
                    values.append(value)
                    if features is not None:obs.append(features[::4])
                return np.mean(values)*.75+.25*max(values),obs
            records=list(pool.map(evaluate,candidates))
            order=np.argsort([v for v,_ in records])
            winners=order[:size//5]
            top=candidates[winners]
            best=top[0]
            neg=np.vstack([x for i in winners for x in records[i][1]])
            mu=.2*mu+.8*top.mean(0)
            dev=np.maximum((high-low)*.008,.67*dev+.33*top.std(0))
            log.append([gen,records[order[0]][0],records[order[size//2]][0],(pos@judge).mean(),(neg@judge).mean()])
            print(*np.round(log[-1],4),flush=True)
    return best,fit(neg),log

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('output',type=Path)
    parser.add_argument('--rounds',type=int,default=48)
    parser.add_argument('--size',type=int,default=48)
    parser.add_argument('--weight',type=float,default=1.6)
    parser.add_argument('--refine',type=Path,help='Use a fitted actor to start cue reversal training')
    args=parser.parse_args()
    prior=json.loads(args.refine.read_text()) if args.refine else None
    if prior:assert prior['ampWeight']==args.weight
    result,judge,history=train_actor(args.rounds,args.size,8179,args.weight,prior)
    report={'ampWeight':args.weight,'rounds':args.rounds,'size':args.size,'actor':result.round(7).tolist(),'critic':judge.round(7).tolist(),
            'history':np.round(history,5).tolist(),'bank':bank.tolist()}
    if prior:
        report['initial']={k:v for k,v in prior.items() if k!='bank'}
    args.output.write_text(json.dumps(report,indent=1)+'\n')
    print(result)
    for kg in (74,110):
        for pace in (2.4,2.65,2.9):
            print(kg,pace,metrics(roll(result,kg,pace,n=1200)))
