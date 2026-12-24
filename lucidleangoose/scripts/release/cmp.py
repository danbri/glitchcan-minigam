import sys,json,base64,io
from PIL import Image,ImageChops
import numpy as np
def load(f):
    d={}
    for l in open(f) if isinstance(f,str) else f:
        if l.startswith('["'):
            k,b=json.loads(l); d[k.split('/')[-1]]=np.asarray(Image.open(io.BytesIO(base64.b64decode(b))).convert('RGB')).astype(int)
    return d
import subprocess
T=10
def run(app,args):
    r=subprocess.run(['node',p+'eyes-num.mjs',app,p+'none']+args,capture_output=True,text=True,env={**__import__('os').environ,'HIDE':'1'})
    print(r.stdout[-300:]); return load(r.stderr.splitlines())
p='/tmp/claude-0/s/088318727467/scratchpad/livefoot/'
a=run(sys.argv[1],sys.argv[3:]); b=run(sys.argv[2],sys.argv[3:])
for k in a:
    d=np.abs(a[k]-b[k]).max(2); big=d>24; ys,xs=np.nonzero(big)
    e=big.copy()
    for ax in (0,1):
        e=e&np.roll(e,1,ax)&np.roll(e,-1,ax)
    print(k,a[k].shape,'mean %.3f'%d.mean(),'over 8: %.3f %%'%(100*(d>8).mean()),'over 24: %.3f %%'%(100*big.mean()),'places of 3 x 3 points or more:',int(e.sum()), 'box',(xs.min(),ys.min(),xs.max(),ys.max()) if len(xs) else None, 'first',[(int(x),int(y)) for y,x in list(zip(*np.nonzero(e)))[:6]])
