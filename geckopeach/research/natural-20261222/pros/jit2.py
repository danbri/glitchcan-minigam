import sys,json,pickle,numpy as np,soundfile as sf
sys.path.insert(0,'/home/user/wt-pros/geckopeach/research/natural-20261222/pros')
import jitter as J
G=np.load('../ctrl/al.npz');F=json.load(open('feats.json'));te=open('../t20.txt').read().split()+open('v20.txt').read().split();I=[i for i in F if i not in te][::4]
import pickle
R=[]
for i in I:
    x,fs=sf.read(f'../bdl400/{i}.wav');g=J.refine(x,G[i+'|g'],G[i+'|v']);r=J.periods(x,g,G[i+'|v'],rmin=.8);R+=[(i,q) for q in r]
pickle.dump(R,open('jit.pkl','wb'));print(len(I),'sentences',len(R),'runs',sum(len(r) for _,r in R),'periods')
