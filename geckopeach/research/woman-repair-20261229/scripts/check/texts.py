import sys,glob,json,re,pickle
R='/home/user/wt-woman3chk/geckopeach/research'; S='/tmp/claude-0/s/771556418488/scratchpad'
sys.path[:0]=[R+'/text-20261229/scripts','/home/user/wt-woman3chk/geckopeach/ci/rhythm']
from feat import loadpics
w=lambda t:re.sub(r"[^a-z0-9 ]","",t.lower().replace('-',' ')).split()
D={}
for f in glob.glob(S+'/woman2/pics/pics-*.xz'): D.update(loadpics(f))
pic={i:d['text'] for i,d in D.items() if i[0]!='h'}; pich={i:d['text'] for i,d in D.items() if i[0]=='h'}
say=pickle.load(open(S+'/womanmouth/say.pkl','rb')); held=pickle.load(open(S+'/womanmouth/held.pkl','rb'))
tr=pickle.load(open(S+'/womanmouth/train.pkl','rb')) if glob.glob(S+'/womanmouth/train.pkl') else None
print('picture',len(pic),len(pich),'mouth speech',len(say),'held',len(held), type(tr), list(next(iter(say.values())).keys()))
mt={i:d['text'] for i,d in say.items()}; print('mouth ids in picture ids',len(set(mt)&set(pic)),'held in',len(set(held)&set(mt)), 'same text',sum(mt[i]==pic.get(i) for i in mt))
dv=pickle.load(open(S+'/woman2/dev.pkl','rb')); dv=dv.get('D',dv); print('dev.pkl',len(dv),list(dv)[:25]); 
dev=json.load(open(R+'/text-20261229/scripts/dev.json')); print('dev.json',len(dev),list(dev)[:5])
T={}
def add(tag,p):
    for i,t in json.load(open(p)).items():
        for k,q in enumerate([t] if isinstance(t,str) else t): T[tag+i+'/'+str(k)]=q
add('dev ',R+'/text-20261229/scripts/dev.json');add('listen ',R+'/text-20261229/scripts/listen.json');add('live30 ',R+'/newlive-20261229/texts.json');add('hiss ',R+'/woman-repair-20261229/scripts/hiss-dev.json');add('n ',R+'/woman-repair-20261229/scripts/new-texts.json');add('o ',R+'/woman-repair-20261229/scripts/new-texts-2.json');add('chk ',S+'/womanchk/T.json');N=len(T);add('mine ','T.json');print(N,'+',len(T)-N,'test texts')
G=lambda t,n:{tuple(w(t)[k:k+n]) for k in range(len(w(t))-n+1)}
def common(A,B,n,name):
    g={}
    for i,t in A.items():
        for q in G(t,n): g.setdefault(q,[]).append(i)
    eq={tuple(w(t)):i for i,t in A.items()}; hit={(q,i) for i,t in B.items() for q in G(t,n) if q in g}; e=[i for i,t in B.items() if tuple(w(t)) in eq]
    print(name,n,'in a row:',len(hit),sorted(hit)[:8],'equal:',e[:8])
for n in (5,4):
    common(mt,T,n,'tests in mouth training'); common(pic,T,n,'tests in picture training')
import os
arc={}
for f in glob.glob('/home/user/wt-diff-dl/r3spk/*/ref/ref.json'):
    for r in json.load(open(f)):
        if 'text' in r: arc[r['wav']]=r['text']
print('arctic',len(arc)); common(arc,T,5,'tests in ARCTIC')
old={i:t for i,t in T.items() if not i.startswith('mine')}; common(old,{i:t for i,t in T.items() if i.startswith('mine')},5,'mine in old tests')
print('--- which test sets are in ARCTIC')
g={}
for i,t in arc.items():
    for q in G(t,5): g.setdefault(q,i)
from collections import Counter
print(Counter(i.split()[0] for i,t in T.items() for q in G(t,5) if q in g)); print([ (i,' '.join(q)) for i,t in T.items() for q in G(t,5) if q in g and not i.startswith('dev')])
