"""The 50 numbers of the pulses (fine-form-20261230, branch wip/geckospeach-fine-learned) for folders of sounds: how many lie inside the 10 to 90 % range of real men.   LEARNED=<fine-form-20261230/learned of that branch> python3 folds.py <out.json> <name>=<folder of wav> ..."""
import sys, os, json; H = os.environ['LEARNED']; sys.path[:0]=[H]; sys.argv[0]=H+'/compare.py'
import compare as C, real as R, numpy as np, glob; from multiprocessing import Pool
G=C.S['men']
if __name__=='__main__':
    out={}
    with Pool(3) as pool:
        for a in sys.argv[2:]:
            n,d=a.split('='); Q=C.run(sorted(glob.glob(d+'/*.wav')),pool,n!='teacher'); T={k:R.table([q[1] for q in Q if q[1]],*b) for k,b in C.STEP.items()}; ins=[]
            for k in ('period','strength','form1','form2','noise0','noise1','noise2','noise3','noise4','noise5'):
                for s in C.STEP: lo,m,hi,_=G[f'{k} {s}']; x=T[s][k]; ins.append((k,s,round(float(x),2),bool(lo<=x<=hi)))
            D=C.deep(Q); out[n]=dict(inside=sum(i[3] for i in ins),numbers=ins,deep={k:round(v,2) for k,v in D.items()}); print(n,'inside',out[n]['inside'],'of 50; by kind',{k:sum(i[3] for i in ins if i[0]==k) for k in dict.fromkeys(i[0] for i in ins)},out[n]['deep'],flush=True)
    json.dump(out,open(sys.argv[1], 'w'))
