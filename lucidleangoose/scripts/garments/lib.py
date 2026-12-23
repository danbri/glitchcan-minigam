"""Shared by the garment scripts. Run them in a work folder (not in the repository) that holds mesh.json and rest.json."""
import sys, json, copy, os, numpy as np
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../sdf-body'))
from look import Body
def load(f):
    D=json.load(open(f)); 
    def only(limbs): 
        d=copy.deepcopy(D); [l.update(box=[[[9e3]*3,[9.1e3]*3]]*2) for l in d['limbs'] if l['n'] not in limbs]; return Body(d,None,wear=0)
    names=[l['n'] for l in D['limbs']]
    return D, Body(D,None,wear=0), only([n for n in names if n=='leg' or n=='foot']), names
NAMES={1:'skin',2:'shirt',3:'trousers',4:'belt',5:'shoes'}
def mesh(): 
    m=json.load(open('mesh.json')); 
    for k,c in (('pos',3),('nor',3),('bone',6),('wt',6)): m[k]=np.array(m[k]).reshape(-1,c)
    for k in ('part','arm','flesh','hem'): m[k]=np.array(m[k])
    m['tri']=np.array(m['index']).reshape(-1,3); return m
