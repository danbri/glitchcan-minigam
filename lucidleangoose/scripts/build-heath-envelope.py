"""Outer study surface from the fitted musculoskeletal reference, no skin scan.
Run after build-heath-body.py with SciPy, scikit-image 0.25.2 and
fast-simplification 0.2.0. Source and attribution in docs/people-body/heath.md.
"""
import struct
from pathlib import Path
from hashlib import sha256
import numpy as np
from scipy.ndimage import gaussian_filter, binary_fill_holes, distance_transform_edt, label, map_coordinates
from scipy.sparse import coo_array
from scipy.sparse.csgraph import connected_components
from skimage.measure import marching_cubes
from fast_simplification import simplify

folder = Path(__file__).resolve().parents[1] / 'docs/studies/picture-house'
source = (folder/'heath-body.bin').read_bytes()
version,n,ni,_ = struct.unpack_from('<4I',source)
assert version==1
p = np.frombuffer(source,'<i2',n*6,16).reshape(-1,6)[:,:3]*.1
faces = np.frombuffer(source,'<u4',ni,16+n*12).reshape(-1,3)
step = 4.
origin = np.floor(p.min(0)/step)*step-40.
shape = np.ceil((p.max(0)+40.-origin)/step).astype(int)
grid = np.zeros(shape,bool)
def deposit(points):
    grid[tuple(np.rint((points-origin)/step).astype(int).T)]=True
a,b,c=p[faces].transpose(1,0,2)
deposit(p)
deposit((a+b+c)/3)
for l,r in [(a,b),(b,c),(c,a)]:
    deposit(.5*(l+r))
    for t in (.25,.75):
        deposit(l+t*(r-l))
# Use a smaller closing radius between the legs and at the fingers.
x,y,z=np.ogrid[tuple(slice(i) for i in shape)]
x=x*step+origin[0]
y=y*step+origin[1]
z=z*step+origin[2]
def smooth(v):
    t=np.clip(v,0.,1.)
    return t*t*(3.-2.*t)
def ellipsoid(centre,radii):
    d=((x-centre[0])/radii[0])**2+((y-centre[1])/radii[1])**2+((z-centre[2])/radii[2])**2
    grid[d<=1.]=True
# Fill the eye sockets, cheeks, neck, and the missing abdominal cavity.
ellipsoid((36,1639,0),(74,98,69))
ellipsoid((51,1593,0),(54,59,56))
ellipsoid((108,1622,0),(16,30,11))
ellipsoid((121,1609,0),(13,10,12))
ellipsoid((106,1576,0),(10,10,24))
ellipsoid((89,1547,0),(20,16,26))
for sign in (-1,1):
    ellipsoid((10,1622,sign*75),(16,33,9))
    ellipsoid((75,1616,sign*34),(25,35,29))
    ellipsoid((82,1633,sign*30),(21,22,23))
ellipsoid((-1,1501,0),(60,103,58))
ellipsoid((22,1120,0),(105,227,127))
ellipsoid((7,936,0),(94,153,132))
limb = np.maximum(1.-smooth((y-730)/100.),smooth((abs(z)-136)/53.)*(1.-smooth((y-1180)/110.)))
radius=17.-10.*limb
outside=distance_transform_edt(~grid,sampling=step)
filled=binary_fill_holes(outside<=radius)
inside=distance_transform_edt(filled,sampling=step)
# Embedded surface includes a shallow neutral covering before material depth.
field=inside-radius+4.8
body=gaussian_filter(field,2.1)
detail=np.maximum(smooth((y-1480)/90.),smooth((160.-y)/120.))
field=body+(gaussian_filter(field,1.12)-body)*detail
# The closing operation bridges the inner thighs. Give each a rounded
# medial surface below the natural groin, while retaining the pelvis.
thigh=(y[0,:,0]>500.) & (y[0,:,0]<750.)
gap=np.abs(z)-5.-.004*x*x
gap=gap+np.maximum(0.,540.-y[:,thigh,:])+np.maximum(0.,y[:,thigh,:]-709.)
inner=field[:,thigh,:]
blend=np.maximum(0.,5.-np.abs(gap-inner))
field[:,thigh,:]=np.minimum(gap,inner)-blend**2/20.
# Blend heel and forefoot pads into the turned-out soles. Keep the arch
# clear and fade the forefoot pad out below the top of the toes.
plantar=y[0,:,0] < -18.
yp=y[:,plantar,:]
sole=field[:,plantar,:]
# Centre xyz, radii xyz and upper fade limit, in fitted atlas mm.
pads=[(-39.,-55.,72.,35.,32.,29.,-18.),(132.,-66.,136.,49.,20.,40.,-55.)]
for cx,cy,cz,rx,ry,rz,top in pads:
    pad=ry*(1.-np.sqrt(((x-cx)/rx)**2+((yp-cy)/ry)**2+((abs(z)-cz)/rz)**2))
    blend=np.maximum(0.,6.-np.abs(sole-pad))
    sole+=smooth((top-yp)/12.)*(np.maximum(0.,pad-sole)+blend**2/24.)
field[:,plantar,:]=sole
field=np.minimum(field,y+82.)
# Keep the largest component, exclude any sealed islands inside the torso.
parts,_=label(field>0)
main=np.argmax(np.bincount(parts.ravel())[1:])+1
closed=binary_fill_holes(parts==main)
field[closed & (field<0)]=.01
field[~closed & (field>0)]=-.01
v,f,_,_=marching_cubes(field,0.,spacing=(step,)*3,allow_degenerate=False)
v,f=simplify(np.ascontiguousarray(v,dtype=float),f.astype(np.int32),target_count=54000,agg=5)
v+=origin
# After simplification, seat the flat edges on the two pitch pivots.
# Allow 0.1 mm for quantisation outside the pivots. The sole clears the
# floor for up to 20 degrees of foot pitch about either contact edge.
heel,toe=-55.,160.
floor=v[:,1]<=-81.95
# Snap the last two vertices of each patch to form a short edge.
for pivot,tolerance in [(heel,1.5),(toe,2.2)]:
    v[floor & (np.abs(v[:,0]-pivot)<tolerance),0]=pivot
overhang=np.maximum(heel-v[:,0],v[:,0]-toe)
clearance=np.where(overhang>0.,overhang*np.tan(np.radians(20.))+.1,0.)
v[:,1]=np.maximum(v[:,1],-82.+clearance)
a,b,c=v[f].transpose(1,0,2)
cross=np.cross(b-a,c-a)
if np.sum(a*cross)<0:
    cross=-cross
    f=f[:,::-1]
norm=np.zeros_like(v)
for i in range(3):
    np.add.at(norm,f[:,i],cross)
norm/=np.maximum(1.e-9,np.linalg.norm(norm,axis=1,keepdims=True))
ao=np.zeros(len(v))
for r in (3.,7.):
    blur=gaussian_filter(closed.astype(np.float32),r*.72)
    ao+=map_coordinates(blur,((v-origin)/step+norm*r).T,order=1)
colour=np.clip(1.14-1.2*ao,.34,1.)
# Below the axilla the two arms are separate connected surfaces. Classify
# the actual mesh before form changes can bring the hands near the hips.
u=f.ravel()
w=np.roll(f,1,axis=1).ravel()
below=v[:,1]<1240.
keep=below[u]&below[w]
edges=coo_array((np.ones(keep.sum()),(u[keep],w[keep])),shape=(len(v),len(v)))
_,components=connected_components(edges,directed=False)
hands=below & (v[:,1]<900.) & (np.abs(v[:,2])>250.)
arms=np.unique(components[hands])
assert len(arms)==2
arm=np.isin(components,arms)
assert v[arm,1].min()>690. and np.abs(v[arm,2]).min()>155.
# Extend into the deltoids where the shader fades the swing to zero.
arm |= ~below & (v[:,1]<1360.) & (np.abs(v[:,2])>162.)
assert not np.any((v[u,2]*v[w,2]<=0.) & (v[u,1]<720.))
tag=np.where(arm,7,3)
records=np.empty((len(v),12),np.uint8)
records[:,:8]=np.column_stack((np.rint(v*10),tag)).astype('<i2').view('u1')
records[:,8:]=np.rint(np.column_stack((norm,colour))*127).astype('i1').view('u1')
# Check the actual packed contact geometry on each side, in tenths of mm.
px,py,pz=records[:,:8].copy().view('<i2')[:,:3].T
assert np.all(py+820 >= np.maximum(10*heel-px,px-10*toe)*np.tan(np.radians(20.)))
assert py.min()==-820 and py[(px>=0)&(px<=500)].min()>-750
for side in (-1,1):
    for pivot,depth in [(heel,72.),(toe,136.)]:
        edge=(py==-820)&(px==pivot*10)&(pz*side>0)
        span=pz[edge]*side
        assert span.size==2 and span.min()<=depth*10<=span.max()
        assert np.count_nonzero(edge[f].sum(axis=1)==2)==2
blob=struct.pack('<4I',1,len(v),len(f)*3,1)+records.tobytes()+f.astype('<u4').tobytes()
(folder/'heath-envelope.bin').write_bytes(blob)
print(len(v),'vertices',len(f),'triangles',len(blob),'bytes',sha256(blob).hexdigest())
