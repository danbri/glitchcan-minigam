"""Row E: r of the lengths with the mean of the VCTK readers (PocketSphinx), when our lengths are made wrong by a known size.  python3 pan.py <fa.pkl> <who.json> <phr.json> <pow folder>"""
import sys,json,pickle,glob,os,numpy as np
from multiprocessing import Pool
sys.path.insert(0,'/home/user/wt-rhythm2chk/geckopeach/research/real-rhythm-20261230/scripts')
import borders as B, soundfile as sf
F,W,PH,D=pickle.load(open(sys.argv[1],'rb')),json.load(open(sys.argv[2])),json.load(open(sys.argv[3])),sys.argv[4]
ld=lambda d:(lambda v:v-v.mean())(np.log(np.maximum(d,.03)))
def job(a):
    f,i=a; x,fs=sf.read(f'{D}/{f}/{i}.wav'); b=B.sphinx(x,[[p for p,_ in w['phones']] for q in PH[i] for w in q['words']]); own=[q['t1']-q['t0'] for q in json.load(open(f'{D}/{f}/{i}.json')) if q['p']!='_']
    return f,i,b and [c-a for a,c in b],own
if __name__=='__main__':
    J=[(f,i) for f in sorted(os.listdir(D)) for i in PH if i[0]=='s']; R={}
    with Pool(1) as p:
        for f,i,b,o in p.imap(job,J): R.setdefault(f,{})[i]=(b,o)
    for g,w in(('F','woman'),('M','man')):
        us=[n for n in F if n in W and n[0]=='p' and W[n]['sex']==g and W[n]['accent'] in('American','Canadian')]
        def r(get,skip=None):
            c=[]
            for i in PH:
                if i[0]!='s': continue
                m=[ld(np.array(F[u][i]['ps']['dur'])) for u in us if u!=skip and i in F[u] and F[u][i].get('ps')]; v=get(i)
                if v is None or len(m)<4: continue
                m=np.mean(m,0)
                if len(m)==len(v): c.append(np.corrcoef(ld(np.array(v)),m)[0,1])
            return np.mean(c),len(c)
        a=[r(lambda i:F[u][i]['ps']['dur'] if i in F[u] and F[u][i].get('ps') else None,u)[0] for u in us]; print(g,len(us),'readers lowest %.2f middle %.2f highest %.2f'%(min(a),np.median(a),max(a)))
        for m in('same','n15','n30','n45','half','all'):
            f=f'{w}-now-{m}'; x,n=r(lambda i:R[f][i][0]); y,_=r(lambda i:R[f][i][1]) if True else 0; print('  ',f.ljust(16),'PocketSphinx %.2f'%x,'own times against the same readers %.2f'%y,n)
