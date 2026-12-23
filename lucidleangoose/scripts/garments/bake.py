"""The data file of clothes-fit.js: python3 bake.py <out.bin>. Little endian: number of points of the clothes mesh, points and triangles of a shoe (uint32); 3 n displacements, x then y then z (int16, 1/20 mm); shoe places (int16, 1/20 mm), part (uint16: 0 leather, 1 sole), triangles (uint16); for each point of the clothes mesh the share of the belt bone in thousandths, or 65535 for a point that is not drawn (uint16)."""
import sys
from lib import *
U=np.load('U.npy'); U[~np.load('live.npy')]=0; z=np.load('shoe.npz'); i16=lambda v: np.round(v*20).astype('<i2').tobytes()
b=np.array([len(U),len(z['P']),len(z['T'])],'<u4').tobytes()+i16(U.T)+i16(z['P'])+(z['C'][:,0]<.02).astype('<u2').tobytes()+z['T'].astype('<u2').tobytes()+np.load('share.npy').astype('<u2').tobytes()
open(sys.argv[1],'wb').write(b); print(len(b))
