import os; H = os.path.dirname(os.path.abspath(__file__))
import sys,glob,numpy as np,soundfile as sf; sys.path.insert(0,H+'/../../real-readers-20261229/scripts/check'); from words import loud
for d in sys.argv[1:]:
    L=[];P=[]
    for f in sorted(glob.glob(d+'/*.wav')): x,_=sf.read(f); L.append(loud(x)); P.append(20*np.log10(abs(x).max()))
    print('%-24s loud %.2f  peak %.2f  peak over loud mean %.1f max %.1f'%(d,np.mean(L),max(P),np.mean(np.array(P)-L),max(np.array(P)-L)))
