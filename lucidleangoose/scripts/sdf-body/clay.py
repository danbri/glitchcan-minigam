"""Clay of the body, one colour, for the check of the form: python3 scripts/sdf-body/clay.py <shapes.json> <head.json> <out.png> <height> <views> [hair 0 or 1]. A study: pictures stay local until the coordinator has seen them."""
import sys; import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import look; from look import *
B=Body(json.load(open(sys.argv[1])),sys.argv[2],0,int(sys.argv[6]) if len(sys.argv)>6 else 0); H=int(sys.argv[4]); row=[]
e=json.load(open(sys.argv[2]))['eyes']; eyes=[(B.M[:3,:3]@(np.array(ORIGIN)+[0,0,s*e['at']])+B.M[:3,3],e['r']) for s in (1,-1)]
for v in sys.argv[5].split(','):
    name,*z=v.split(':'); a=[float(q) for q in z]; half=a[0] if a else 940; aim=(a[3] if len(a)>3 else 0,a[1] if len(a)>1 else 900,a[2] if len(a)>2 else 0); cam=camera(name,far=5000,half=half,aim=aim); W=int(H*(.42 if not a else .8))
    D,N,m=B.march(cam,W,H); A=np.where(m[...,None]==3,(.34,.31,.28),(.60,.55,.50)); D,N,on,E=eyes_over(D,N,cam,eyes,.992); row.append(clay(D,N,cam,np.where(on[...,None],E.mean(-1,keepdims=True)*(1,.95,.88),A)))
save(sys.argv[3],[row])
