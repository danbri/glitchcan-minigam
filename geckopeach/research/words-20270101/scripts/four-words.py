import json,numpy as np,soundfile as sf
S='/tmp/claude-0/s/771556418488/scratchpad/words1/four/'; Q=json.load(open(S+'q.json'))
def lev(p,i):
    x=sf.read(f'{S}wav/{p}/{i}.wav')[0]; e=np.convolve(x**2,np.ones(800)/800,'same'); return 10*np.log10(np.mean(x[e>e.max()/300]**2)+1e-12)
for o,a,b in (('womandrift','womanask2','womanask3'),('mancalm','manask2','manask3')):
    d=np.array([[lev(a,i)-lev(o,i),lev(b,i)-lev(o,i)] for i in Q]); print(a,'against',o,'mean %.1f, softer than 2 dB: %d of %d; trial %.1f, %d'%(d[:,0].mean(),(d[:,0]<-2).sum(),len(Q),d[:,1].mean(),(d[:,1]<-2).sum()))
    for i,(x,y) in zip(Q,d): print('  ',Q[i],'%.1f %.1f'%(x,y))
