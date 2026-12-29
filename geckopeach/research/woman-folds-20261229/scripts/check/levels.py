"""Loudness (K filter) and peak of each consonant against the vowels of its text: slt and clb from their recordings, af_heart, and our forms.
  python3 levels.py <folder with heart/ away/ air/> <work folder>"""
import sys,json,glob,os,numpy as np,soundfile as sf
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import single as S
A,C=sys.argv[1],sys.argv[2]+'/'
G={}
def add(n,O):
    for o in O:
        G.setdefault(o[0]+('-' if o[1] else ''),{}).setdefault(n,[]).append(o[2:4])
for s in('slt','clb'):
    D='/home/user/wt-diff-dl/r3spk/'+s;os.makedirs(C+'ref/'+s,exist_ok=True)
    for r in json.load(open(D+'/ref/ref.json'))[3::9]:
        f=C+'ref/'+s+'/'+r['wav']
        if not os.path.exists(f): os.symlink(D+'/wav/'+r['wav'],f)
        json.dump(r['phones'],open(f[:-3]+'json','w')); add(s,S.text(f,0.))
for n in('heart','away','air'):
    for f in sorted(glob.glob(A+'/'+n+'/*.wav')): add(n,S.text(f,0. if n=='heart' else .011))
print('loudness against the vowels of the text, middle (peak)')
for k in 'DH V T T- P P- K K- D D- B S F TH SH HH M N L W'.split(): print('%-3s'%k,' | '.join('%s %6.1f (%5.1f) n%4d'%(n,*np.median(np.array(v),0),len(v)) for n,v in G.get(k,{}).items()))
