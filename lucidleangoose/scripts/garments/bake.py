"""The data file of clothes-fit.js: python3 bake.py <out.bin>. Little endian: number of points of the clothes mesh, points and triangles of a shoe (uint32); 3 n displacements, x then y then z (int16, 1/20 mm); shoe places (int16, 1/20 mm), part (uint16: 0 leather, 1 sole), triangles (uint16); for each point of the clothes mesh the share of the belt bone in thousandths, or 65535 for a point that is not drawn (uint16)."""
import sys
from lib import *
U=np.load('U.npy'); U[~np.load('live.npy')]=0
# The collar goes up with the shoulders. The lower inner edge of its stand stays down, or a slit opens above the shoulder.
m=mesh(); P=m['pos']*1000; T=m['tri'][m['part'][m['tri'][:,0]]==2]; k=np.unique(np.round(P*20).astype(int),axis=0,return_inverse=True)[1].ravel()
e=np.sort(np.concatenate([k[T[:,[0,1]]],k[T[:,[1,2]]],k[T[:,[2,0]]]]),1); e,c=np.unique(e,axis=0,return_counts=True); edge=np.isin(k,e[c==1].ravel())&(m['part']==2)&(P[:,1]>1450)&(P[:,1]<1479); U[edge,1]=np.minimum(U[edge,1],0); print('points of the edge',edge.sum())
z=np.load('shoe.npz'); i16=lambda v: np.round(v*20).astype('<i2').tobytes()
b=np.array([len(U),len(z['P']),len(z['T'])],'<u4').tobytes()+i16(U.T)+i16(z['P'])+(z['C'][:,0]<.02).astype('<u2').tobytes()+z['T'].astype('<u2').tobytes()+np.load('share.npy').astype('<u2').tobytes()
open(sys.argv[1],'wb').write(b); print(len(b))
