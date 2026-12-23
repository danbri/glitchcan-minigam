import numpy as np, sys, json
from lib import mesh
U=np.load('U.npy'); m=mesh(); U[~np.load('live.npy')]=0; n=len(U); q=np.round(U*20).astype('<i2')
h=2166136261
for v in np.round(m['pos'][::97].ravel()*1000).astype(np.int64)&0xffffffff: h=((h^int(v))*16777619)&0xffffffff
np.concatenate([np.array([n,h],'<u4').tobytes() and np.frombuffer(np.array([n,h],'<u4').tobytes(),'<i2'),q.T.ravel()]).tofile(sys.argv[1]); print(n,h,2*3*n+8)
