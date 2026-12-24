"""Brings the shirt nearer to the shoulders in the data file of clothes-fit.js: python3 shoulder.py <in.bin> <out.bin>. Run it ONE time after bake.py, in the same work folder (mesh.json, rest.json); then mesh-file.mjs.
Before, the shirt stood 25 to 45 mm off the skin there, so the head of the sleeve was higher than the shoulder line. Why: docs/people-body/garments.md."""
import sys, gzip
from lib import *
from lighter import smooth
from scipy.spatial import cKDTree
D,full,noarm,names=load('rest.json'); m=mesh(); P=m['pos']*1000; T=m['tri']; b=bytearray(gzip.decompress(open(sys.argv[1],'rb').read()))
n,moved,points,tris=np.frombuffer(b,'<u4',4); M=np.frombuffer(b,'<i2',3*n,16).reshape(3,n).T.copy(); Q=P+M/20; end=16+6*n; after=end+6*points+2*points+6*tris; share=np.frombuffer(b,'<u2',n,after)
st=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); ROOM, KEEP = 9., .22   # mm of room; the part of the room above it that stays
z=abs(Q[:,2]); w=st(112,160,z)*st(1290,1375,Q[:,1])*(m['part']==2)*(share!=65535)*(Q[:,1]<1515)
i=np.where(w>0)[0]; q=Q[i]; for_d=lambda p: np.asarray(full(p)[0]); d=for_d(q)
g=np.stack([for_d(q+e)-for_d(q-e) for e in np.eye(3)],1); g/=np.maximum(np.linalg.norm(g,axis=1),1e-9)[:,None]
way=np.maximum(0,d-ROOM)*(1-KEEP)*w[i]; move=-g*way[:,None]
# One smooth field for all layers of cloth: far from the skin, and near the collar, the nearest skin can be the neck; those points go with the cloth beside them.
good=(d<46)&(q[:,1]<1478); far,at=cKDTree(q[good]).query(q,k=14); h=np.exp(-(far/14)**2)+1e-9; move=(move[good][at]*h[...,None]).sum(1)/h.sum(1)[:,None]*np.minimum(1,w[i]/np.maximum(1e-6,(w[i][good][at]*h).sum(1)/h.sum(1)))[:,None]
new=q+move; way=np.linalg.norm(move,axis=1); print(len(i),'points, moved by up to',way.max().round(1),'mm; room before',np.median(d).round(1),'after',np.median(for_d(new)).round(1),'least',for_d(new).min().round(1))
M[i]=np.floor((new-P[i])*20+.5); go=M.any(1)
R=m['pos']+M/20000.; N=m['nor']+smooth(R,T,m['part'],5e-5)-smooth(m['pos'],T,m['part'],5e-5); N=N/np.maximum(np.linalg.norm(N,axis=1),1e-9)[:,None]
tail=after+2*n+3*moved   # the normals of the shoe
out=np.array([n,go.sum(),points,tris],'<u4').tobytes()+M.T.astype('<i2').tobytes()+bytes(b[end:after+2*n])+np.floor(N[go]*127+.5).astype('i1').tobytes()+bytes(b[tail:])
z=gzip.compress(out,9,mtime=0); open(sys.argv[2],'wb').write(z); print(len(out),'bytes,',len(z),'compressed')
