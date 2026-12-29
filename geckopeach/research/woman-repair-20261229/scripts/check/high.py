# the fixed filter `hiss` of a data file, g dB more over 7.2 kHz (smooth, 6.7 to 7.7 kHz): python3 hf.py in.json out.json g
import json,sys,numpy as np
i,o,g=sys.argv[1:];d=json.load(open(i));F=np.linspace(0,8000,801);x=np.log10(1+F/700)/np.log10(1+8000/700);B=np.stack([np.cos(np.pi*j*x) for j in range(24)],1)
w=np.clip((F-6700)/1000,0,1);w=w*w*(3-2*w);c=np.array(d['voice']['colours']['hiss'],float);y=B[:,:len(c)]@c+float(g)/8.686*w
d['voice']['colours']['hiss']=[round(float(v),4) for v in np.linalg.lstsq(np.vstack([B,1e-2*np.eye(24)]),np.r_[y,np.zeros(24)],rcond=None)[0]];json.dump(d,open(o,'w'),separators=(',',':'))
