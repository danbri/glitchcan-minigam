# each sound of a form less the same sound of af_heart in the same text (own loudness measure), all 100 texts; mean, standard error over texts
import sounds,glob,json,sys,numpy as np
from concurrent.futures import ProcessPoolExecutor
N=sys.argv[1].split(',');D=sys.argv[2:]
def get(a):
    f,l=a;x=sounds.sounds((f,json.load(open(f[:-3]+'json')),l));return x[0]
R={}
with ProcessPoolExecutor(2) as ex:
    for d in D:
        for n in ['heart']+N:
            F=sorted(glob.glob(f'{d}/{n}/*.wav'));
            for f,o in zip(F,ex.map(get,[(f,0. if n=='heart' else .011) for f in F])):R[d+'/'+f.split('/')[-1],n]=o
out={}
for nm in('full','to7.4k'):
    print(nm,'texts',len({k[0] for k in R}));out[nm]={}
    for p in 'S Z SH ZH CH JH F TH T K P B D G V DH HH M N NG L R W Y'.split():
        s='%-3s'%p
        for n in N:
            d=[]
            for t in {k[0] for k in R}:
                a=[q for q in R[t,n] if q[0]==nm];b=[q for q in R[t,'heart'] if q[0]==nm]
                if [q[1] for q in a]!=[q[1] for q in b]:
                    # same sounds only when the lists are equal per kind
                    a1=[q[2] for q in a if q[1]==p];b1=[q[2] for q in b if q[1]==p]
                    if len(a1)!=len(b1):continue
                else:a1=[q[2] for q in a if q[1]==p];b1=[q[2] for q in b if q[1]==p]
                d+=[x-y for x,y in zip(a1,b1)]
            if len(d)>2:out[nm].setdefault(p,{})[n]=[round(float(np.mean(d)),1),round(float(np.std(d)/len(d)**.5),1),len(d)];s+='  %s %+5.1f±%.1f (%d)'%(n,*out[nm][p][n])
        print(s)
json.dump(out,open('pair.json','w'),indent=1)
