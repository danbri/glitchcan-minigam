# Synthetic: does the tract kernel overflow with several closed places? Only tract.c.
import ctypes, numpy as np, sys
sys.path[:0]=['/home/user/wt-ci-sound/geckopeach/research/natural-20261222/diff/scripts']
import model as M, jax.numpy as jnp
c=M.Const('/home/user/wt-diff-dl/r3spk/consts/46.json'); print('n',c.n)
def run(closed,floor=1.25e-4,base=3.):
    A=np.full((1,c.n),base,np.float32)
    for s in closed: A[0,s[0]:s[1]]=floor
    j=np.arange(M.NOISE0,c.n); wn=np.zeros((1,len(j)),np.float32); wn[0,12]=1
    H,N=M.tract(c,jnp.asarray(A),jnp.zeros(1),jnp.zeros(1),None,jnp.ones(1),jnp.asarray(wn)); return np.asarray(H),np.asarray(N)
for name,cl in dict(open=[],lips=[(44,46)],lips_tip=[(44,46),(38,40)],three=[(44,46),(38,40),(28,31)],four=[(44,46),(38,40),(33,35),(28,31)],five=[(44,46),(40,42),(36,38),(32,34),(28,30)]).items():
    H,N=run(cl); print(name,'H finite',np.isfinite(H).all(),'N finite',np.isfinite(N).all(),'max N',np.nanmax(np.abs(N)), 'max H',np.nanmax(np.abs(H)))
