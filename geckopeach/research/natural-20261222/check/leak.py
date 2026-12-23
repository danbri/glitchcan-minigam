import json,glob,re,os,base64
W='/home/user/wt-diff-dl/'; R='/home/user/wt-chk/geckopeach/'
te=open(W+'t20.txt').read().split(); va=open(R+'research/natural-20261222/pros/data/v20.txt').read().split()
ref={r['id']:r['text'] for r in json.load(open(W+'bdl400/ref.json'))}
print('T20',len(te),'V',len(va),'overlap',set(te)&set(va),'max id',max(ref), 'b>0148:',[i for i in ref if i.startswith('bdl-b') and i>'bdl-b0148'])
T={}
for f in sorted(glob.glob(W+'ctrl/run/*/log.json')):
    d=json.load(open(f)); 
    if 'train' not in d: print(f,'no list',d.keys() if isinstance(d,dict) else ''); continue
    t=set(d['train']); T[f.split('/')[-2]]=t; a=d['args']
    print(f.split('/')[-2],len(t),'T20 in train',len(t&set(te)),'V in train',len(t&set(va)),'val==V',set(d['val'])==set(va),'start',a.get('start'),'>b0148',sum(i.startswith('bdl-b') and i>'bdl-b0148' for i in t))
p=json.load(open(R+'data/prosody-man.json')); L=p['bank']['len']; print('bank sentences',len(L),'syl',sum(L))
F=json.load(open(W+'pros/feats.json')); I=[i for i in F if i not in te and i not in va]; print('expected',len(I),[len(F[i]['syl']) for i in I]==L)
import pickle
J=pickle.load(open(W+'pros/jit.pkl','rb')); ji={i for i,_ in J}; print('jit sentences',len(ji),'T20',len(ji&set(te)),'V',len(ji&set(va)))
# texts near
n=lambda s:re.sub("[^a-z' ]",' ',s.lower()).split()
tr=[i for i in ref if i not in te and i not in va]
def grams(w,k): return {tuple(w[i:i+k]) for i in range(len(w)-k+1)}
def near(name,texts):
    g={i:grams(n(ref[i]),4) for i in tr}; exact={' '.join(n(ref[i])) for i in tr}
    ex=[t for t in texts if ' '.join(n(t)) in exact]; hit=[(t,ref[i]) for t in texts for i in tr if grams(n(t),4)&g[i]]
    print(name,len(texts),'exact',ex,'shared 4-grams',hit)
near('T20',[ref[i] for i in te]); near('V',[ref[i] for i in va])
J={}
for k in 'dne':
    d=json.load(open(R+f'research/natural-20261222/join/texts-{k}.json')); J[k]=d; tx=[v['text'] if isinstance(v,dict) else v for v in (d.values() if isinstance(d,dict) else d)]
    print(k,str(d)[:200]); near('set '+k,tx)
