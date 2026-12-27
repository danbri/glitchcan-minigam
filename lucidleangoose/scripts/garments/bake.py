"""The data file of clothes-fit.js: python3 bake.py <out.bin>. Compressed with gzip; inside, little endian: number of points of the clothes mesh, of moved points among them, points and triangles of a shoe (uint32); 3 n displacements, x then y then z (int16, 1/20 mm);
shoe places (int16, 1/20 mm), part (uint16: 0 leather, 1 sole), triangles (uint16); for each point of the clothes mesh the share of the belt bone in thousandths, or 65535 for a point that is not drawn (uint16); then the normals
(3 int8 for each, length 127): of the points with a displacement, in their order, and of the shoe. The app computes no normals. tests/clothes-fit.test.js compares them with the triangles."""
import sys
from lib import *
from lighter import smooth
U=np.load('U.npy'); U[~np.load('live.npy')]=0
# The old inner piece in the collar (panel.py). Near its seam it stays as a lining: it moves with the collar, and its free edge goes under the skin of the neck. The middle, and all below LOW at the point of the opening, are not drawn.
from panel import panel
from scipy.spatial import cKDTree
KEEP, DEEP, LOW = 24., 5., 1440.   # mm
st=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); m=mesh(); P=m['pos']*1000; T=m['tri']; k=np.unique(np.round(P*20).astype(int),axis=0,return_inverse=True)[1].ravel(); inner=panel(P,T,m['part']); mine=np.zeros(len(T),bool); mine[inner]=1
other=(m['part'][T[:,0]]==2)&~mine; both=np.intersect1d(k[T[inner]],k[T[other]]); pts=np.unique(T[inner]); seam=pts[np.isin(k[pts],both)]; outer=np.unique(T[other]); outer=outer[np.isin(k[outer],both)]
far,at=cKDTree(P[outer]).query(P[pts]); w=1-st(0,16,far)[:,None]; away=(P[pts]-[-20,0,0])*[1,0,1]; away/=np.linalg.norm(away,axis=1)[:,None]; U[pts]=U[outer[at]]-(1-w)*DEEP*away
d=np.full(len(P),0.); d[pts]=far; c=P[T].mean(1); gone=mine&((d[T].min(1)>KEEP)|(c[:,1]<LOW)|(c[:,1]>1525))
share=np.load('share.npy'); share[pts]=0; lost=np.unique(T[gone]); lost=lost[~np.isin(lost,T[~gone])]; share[lost]=65535
# A triangle goes only when all its points are marked. The ones on the border keep a point and stay.
print('inner piece',mine.sum(),'triangles, not drawn',gone.sum(),'by its points',(share[T]==65535).all(1).sum())
z=np.load('shoe.npz'); i16=lambda v: np.floor(v*20+.5).astype('<i2'); M=i16(U); moved=M.any(1)
# Normals: those of the source mesh plus the change that the displacement makes in the normals of the triangles.
Q=m['pos']+M/20000.; N=m['nor']+smooth(Q,T,m['part'],5e-5)-smooth(m['pos'],T,m['part'],5e-5)
def i8(N): N=N/np.maximum(np.linalg.norm(N,axis=1),1e-9)[:,None]; return np.floor(N*127+.5).astype('i1').tobytes()
b=np.array([len(U),moved.sum(),len(z['P']),len(z['T'])],'<u4').tobytes()+M.T.tobytes()+i16(z['P']).tobytes()+z['kind'].astype('<u2').tobytes()+z['T'].astype('<u2').tobytes()+share.astype('<u2').tobytes()+i8(N[moved])+i8(z['N'])
import gzip; z=gzip.compress(b,9,mtime=0); open(sys.argv[1],'wb').write(z); print('moved',moved.sum(),'bytes',len(b),'compressed',len(z))
