import sys,os,json,argparse,importlib.util
HERE=os.path.dirname(os.path.abspath(__file__))  # usage: python3 -I <this> <work dir with d/ (bdl) and rms/ (donor)>
sp=importlib.util.spec_from_file_location('s',os.path.join(HERE,'../../../tools/swap.py')); m=importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
import numpy as np
S=sys.argv[1]
a=argparse.Namespace(dir=S+'/d',donor=S+'/rms',ids=','.join('a%04d'%i for i in range(1,61)))
A={}
bands=[(0,500),(500,1000),(1000,2500),(2500,4000),(4000,5000),(5000,8001)]
k=np.hanning(13);k/=k.sum()
for it in m.load(a):
    F=m.FREQ; M=it.masks()
    for c in 'RBD':
        s=it.S[c]; db=s.ls*4.343
        son=M['vow']|M['lrwy']|M['nas']
        for K in ('vow','lrwy','nas','stop','fric','pause'):
            A.setdefault((c,'nrg',K),[]).append(m.energy(s.ls)[M[K]])
            for b in bands:
                fb=(F>=b[0])&(F<b[1]); A.setdefault((c,'lev%d'%b[0],K),[]).append(10*np.log10(np.exp(s.ls[:,fb]).sum(1))[M[K]])
        sm=np.apply_along_axis(lambda v:np.convolve(np.pad(v,6,mode='edge'),k,'valid'),1,db) # ~100 Hz smooth
        big=np.convolve(np.ones(41)/41,[1]); 
        wide=np.apply_along_axis(lambda v:np.convolve(np.pad(v,40,mode='edge'),np.hanning(81)/np.hanning(81).sum(),'valid'),1,db)
        for b in bands:
            fb=(F>=b[0])&(F<b[1])
            A.setdefault((c,'peak%d'%b[0]),[]).append((np.sqrt(((db-wide)[:,fb]**2).mean(1)))[M['vow']])
            A.setdefault((c,'d%d'%b[0]),[]).append(np.sqrt((np.diff(db[:,fb],axis=0)**2).mean(1))[M['vow'][1:]&M['vow'][:-1]])
            A.setdefault((c,'de%d'%b[0]),[]).append(np.sqrt((np.diff(db[:,fb],axis=0)**2).mean(1))[M['edge15'][1:]])
            ap=20*np.log10(np.where(s.v[:,None],s.ap,1)+1e-6)
            A.setdefault((c,'ap%d'%b[0]),[]).append(ap[:,fb].mean(1)[M['vow']&s.v])
            z=[]
            A.setdefault((c,'sd%d'%b[0]),[]).append(np.concatenate([db[son][:,fb].std(0)]))
        A.setdefault((c,'voicedvow'),[]).append(s.v[M['vow']]*1.); A.setdefault((c,'voicedstop'),[]).append(s.v[M['stop']]*1.);A.setdefault((c,'voicedfric'),[]).append(s.v[M['fric']]*1.);A.setdefault((c,'voicedpause'),[]).append(s.v[M['pause']]*1.)
        A.setdefault((c,'jit f0'),[]).append(abs(np.diff(s.f0))[M['vow'][1:]&s.v[1:]&s.v[:-1]])
keys=sorted({k[1:] for k in A},key=str)
for q in keys: print(q,'  '.join('%s %.2f'%(c,np.mean(np.concatenate(A[(c,)+q]))) for c in 'RBD'))
