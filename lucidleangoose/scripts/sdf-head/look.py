"""Clay pictures of mesh (top) and analytic head (bottom), the same light: python3 scripts/sdf-head/look.py <target folder> <head.json> <picture> [width] [pose] [views]"""
import sys
from common import *
from field import Field
T = Target(sys.argv[1]); H = Field(sys.argv[2]); w = int(sys.argv[4]) if len(sys.argv) > 4 else 420; h = w * 5 // 4; pose = sys.argv[5] if len(sys.argv) > 5 else 'rest'; views = sys.argv[6].split(',') if len(sys.argv) > 6 else ['front', 'three-quarter', 'side']
p = T.pose(pose); n = normals(p, T.tri); rows = [[], []]; close = {'eye': dict(half=26, aim=(5, 0, 32)), 'mouth': dict(half=34, aim=(20, -76, 0)), 'nose': dict(half=34, aim=(30, -30, 0))}
for v in views:
    a, _, b = v.partition(':'); c = camera(a, **close.get(b, {})); d, N, _ = raster(p, n, T.tri, c, w, h); N = np.where((N @ c['fw'] > 0)[..., None], -N, N)
    for r, (d, N) in enumerate([(d, N), H.march(c, w, h, rays)]): d, N, on, A = eyes_over(d, N, c, T.eyes, .992); rows[r].append(clay(d, N, c, np.where(on[..., None], A, (.62, .45, .37))))
save(sys.argv[3], rows)
