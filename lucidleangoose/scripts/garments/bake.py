"""The data file of clothes-fit.js: python3 bake.py <out.bin>. Little endian: number of points of the clothes mesh, points and triangles of a shoe (uint32); 3 n displacements, x then y then z (int16, 1/20 mm); shoe places (int16, 1/20 mm), part (uint16: 0 leather, 1 sole), triangles (uint16); for each point of the clothes mesh the share of the belt bone in thousandths, or 65535 for a point that is not drawn (uint16)."""
import sys
from lib import *
U=np.load('U.npy'); U[~np.load('live.npy')]=0
# The old inner piece in the collar (panel.py). Near its seam it stays as a lining: it moves with the collar, and its free edge goes under the skin of the neck. The middle, and all below LOW, where it would come through the button band, are not drawn.
from panel import panel
from scipy.spatial import cKDTree
KEEP, DEEP, LOW = 24., 5., 1466.   # mm
st=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); m=mesh(); P=m['pos']*1000; T=m['tri']; k=np.unique(np.round(P*20).astype(int),axis=0,return_inverse=True)[1].ravel(); inner=panel(P,T,m['part']); mine=np.zeros(len(T),bool); mine[inner]=1
other=(m['part'][T[:,0]]==2)&~mine; both=np.intersect1d(k[T[inner]],k[T[other]]); pts=np.unique(T[inner]); seam=pts[np.isin(k[pts],both)]; outer=np.unique(T[other]); outer=outer[np.isin(k[outer],both)]
far,at=cKDTree(P[outer]).query(P[pts]); w=1-st(0,16,far)[:,None]; away=(P[pts]-[-20,0,0])*[1,0,1]; away/=np.linalg.norm(away,axis=1)[:,None]; U[pts]=U[outer[at]]-(1-w)*DEEP*away
d=np.full(len(P),0.); d[pts]=far; c=P[T].mean(1); gone=mine&((d[T].min(1)>KEEP)|(c[:,1]<LOW)|(c[:,1]>1525))
share=np.load('share.npy'); share[pts]=0; lost=np.unique(T[gone]); lost=lost[~np.isin(lost,T[~gone])]; share[lost]=65535
# a triangle goes when all its points are marked; triangles on the border keep a point, so they are cut by the list below
print('inner piece',mine.sum(),'triangles, not drawn',gone.sum(),'by its points',(share[T]==65535).all(1).sum())
z=np.load('shoe.npz'); i16=lambda v: np.round(v*20).astype('<i2').tobytes()
b=np.array([len(U),len(z['P']),len(z['T'])],'<u4').tobytes()+i16(U.T)+i16(z['P'])+(z['C'][:,0]<.02).astype('<u2').tobytes()+z['T'].astype('<u2').tobytes()+share.astype('<u2').tobytes()
open(sys.argv[1],'wb').write(b); print(len(b))
