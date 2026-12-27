"""Cells that turn over: the rule of src/engine/characters/cell-mend.js with numbers only, after the join of join-check.py. For each pose: cells turned over and the deepest point out of the skin, before and after; the same for the shader when join-gpu.mjs wrote its corners (GPU=1).
python3 scripts/layers/mend-check.py <folder of the body> <folder with corners> <pose ...>; the corners: muscles-posed.mjs with CORNERS=1. JOINED=0: without the join."""
import os, sys
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'join-check.py')).read().split("for pose in sys.argv")[0])
def worst(q, s, base, sign): return (sign*size(q)/base).min(1)
def turn(A,n=12): # nearest turn of a matrix, by quaternion steps (no decomposition); start: frame of the two longest edges
    q=np.tile([0.,0,0,1],(len(A),1))
    a=A[:,0]/np.maximum(np.linalg.norm(A[:,0],axis=1),1e-9)[:,None]; b=A[:,1]-a*(a*A[:,1]).sum(1)[:,None]; b/=np.maximum(np.linalg.norm(b,axis=1),1e-9)[:,None]; R=np.stack([a,b,np.cross(a,b)],1)
    for _ in range(n):
        w=sum(np.cross(R[:,k],A[:,k]) for k in range(3))/(abs(sum((R[:,k]*A[:,k]).sum(1) for k in range(3)))+1e-6)[:,None]; t=np.linalg.norm(w,axis=1); u=w/np.maximum(t,1e-9)[:,None]; c=np.cos(t)[:,None]; z=np.sin(t)[:,None]
        R=np.stack([R[:,k]*c+np.cross(u,R[:,k])*z+u*(u*R[:,k]).sum(1)[:,None]*(1-c) for k in range(3)],1)
    return R
def mend(q,s,base,sign,n,low=.15,mixing=.5):
    q=q.copy(); r=rest[s][one]; rc=r-r.mean(1,keepdims=True); G=np.linalg.pinv(rc)
    for it in range(n):
        b=np.where(worst(q,s,base,sign)<low)[0]
        if not len(b): break
        p=q[one[b]]; m=p.mean(1,keepdims=True); A=np.einsum('nij,njk->nik',G[b],p-m); T=turn(A); B=mixing*T+(1-mixing)*A
        d=np.linalg.det(B); B=np.where((d<.12)[:,None,None],T,B); goal=m+rc[b]@B
        add=np.zeros_like(q); w=np.zeros(len(q)); np.add.at(add,one[b],goal-p); np.add.at(w,one[b],1); k=w>0; q[k]+=add[k]/w[k][:,None]
    return q
for pose in sys.argv[3:]:
    body = Body(json.load(open(O + '/%s.json' % pose)), None, 0)
    for s in (0, 1):
        load = lambda what: 1000*raw('%s-%s%d.f32' % (pose, what, s), np.float32).reshape(-1, 4)[:, :3].astype(float); c = load('corners'); held = (rest[s][:, 1] > 100) & (rest[s][:, 1] < 1420) & ((abs(rest[s][:, 2]) < 170) | (rest[s][:, 1] > 870)); z = size(rest[s]); sign = np.sign(np.median(z)); base = abs(z); r = points(rest[s]); ok = (r[:, 1] > 100) & (r[:, 1] < 1410) & ((abs(r[:, 2]) < 170) | (r[:, 1] > 885)); j = c.copy()
        if os.environ.get('JOINED', '1') == '1': j[held] = pull(body, c[held], deep[s][held]); j = middles(body, j, s, held); m = j-c; l = np.linalg.norm(m, axis=1); j = c+m*(np.minimum(l, MOST)/np.maximum(l, 1e-9))[:, None]
        show = lambda q: '%3d turned, %5.1f mm out' % (int((worst(q, s, base, sign) < .02).sum()), body(points(q)[ok])[0].max()); print('%-9s %s before %s; after %s%s' % (pose, ('right', 'left ')[s], show(j), show(mend(j, s, base, sign, 8)), '; shader ' + show(load('gpu')) if os.environ.get('GPU') else ''), flush=True)
