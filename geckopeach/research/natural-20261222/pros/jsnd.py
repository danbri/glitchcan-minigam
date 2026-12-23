# the same measure of the irregularity in the SOUND of our voices (known instants) and of the recordings (refined instants)
import sys,json,pickle,numpy as np,soundfile as sf
sys.path.insert(0,'/home/user/wt-pros/geckopeach/research/natural-20261222/pros')
import jitter as J; from irrfit import det,stats,nm
ids=open('v20.txt').read().split();D=pickle.load(open('v20-ref.pkl','rb'));VO=set('B D G DX V DH Z ZH JH M N NG L R W Y'.split())
pr=lambda n,v:print('%-10s'%n+' '.join('%6.2f'%q for q in v),flush=True);print(' '*10+' '.join('%6s'%n for n in nm))
R=[]
for i in ids: x,fs=sf.read(f'../bdl400/{i}.wav');R+=J.periods(x,D[i]['gci'],D[i]['vo'],rmin=.8)
pr('recording',stats([np.log(r[:,1]) for r in R]))
for n,f in (('j145','vp-j145.json'),):
    Q=json.load(open(f));R=[]
    for i in ids:
        x,fs=sf.read(f'v/{n}/{i}.wav');g=np.array(Q[i]['gci']);v=np.zeros(len(g),int)
        for p in Q[i]['phones']:
            if p['p'][0] in 'AEIOU' or p['p'] in VO: v|=(g>=p['t0'])&(g<p['t1'])
        R+=J.periods(x,g,v,rmin=.8)
    pr(n,stats([np.log(r[:,1]) for r in R]))
