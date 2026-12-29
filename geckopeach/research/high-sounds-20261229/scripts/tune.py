"""The numbers `high.sounds` of a person: says the texts, measures each kind of sound at 7.5-9.5 and 9.5-11 kHz against the teacher in the same place, moves the numbers to the goal, again.
  python3 tune.py <name of the new form> <folder of the teacher (heart.py)> <forms.json> <form to start from> <texts.json> <rounds> <goals.json { sound: [dB, dB] less the teacher }>    work folder: here; ./data = folder with new-voice-away.json and .bin
-> <name>.json. A sound without a goal or with less than 5 examples stays; ZH as SH."""
import json,subprocess,sys,os,numpy as np
S=os.path.dirname(os.path.abspath(__file__))+'/'; sys.path.insert(0,S); import levels as L
from fit import weights
name,teach,bf,bn,texts,rounds=sys.argv[1:7]; G=json.load(open(sys.argv[7])) # targets {sound:[b7,b9]}
P=json.load(open(bf))[bn]; T=json.load(open(texts)); H={i:L.text(f'{teach}/{i}.wav',0.) for i in T}
MAP={'vowel':'V:'}; V=L.V
OPEN='M N NG L R W Y'.split()
def tab(H):
    ref=10*np.log10(np.concatenate([a for _,a,_ in H.values()]).mean()); return {i:[(p,on,10*np.log10(np.array(v[3:5])+1e-13)-ref) for p,on,v in O] for i,(O,_,_) in H.items()}
hh=tab(H)
import difflib
def key(p,on): return 'vowel' if p in V else 'open' if p in OPEN else 'T-' if p=='T' and not on else p
def less(a):
    G={}
    for i in a:
        for b in difflib.SequenceMatcher(None,[q[0] for q in hh[i]],[q[0] for q in a[i]],autojunk=False).get_matching_blocks():
            for z in range(b.size): p,on,v=a[i][b.b+z]; G.setdefault(key(p,on),[]).append(v-hh[i][b.a+z][2])
    return {k:(np.median(v,0),len(v)) for k,v in G.items()}
high=P.get('high') or {'from':weights(teach.rstrip('/')),'sounds':{}}; w=high['from']; LESS={k:list(v[2:]) for k,v in high['sounds'].items()}; so={k:np.array(v[:2],float) for k,v in high['sounds'].items()}
for r in range(int(rounds)+1):
    P['high']={'from':w,'sounds':{k:[round(float(x),1) for x in v]+LESS.get(k,[]) for k,v in so.items()}}; json.dump({name:P},open(name+'.json','w'))
    subprocess.run(['nice','node',S+'say.mjs',name+'.json','data',texts,'wt-'+name,"breath"],check=True,stdout=subprocess.DEVNULL)
    A=tab({i:L.text(f'wt-{name}/{name}/{i}.wav',.011) for i in T}); D=less(A); print(r,{k:(v[0].round(1).tolist(),so.get(k,np.zeros(2)).round(1).tolist()) for k,v in D.items() if k in G},flush=True)
    if r==int(rounds): break
    for k,(v,n) in D.items():
        if k in G and n>=5: so[k]=np.clip(so.get(k,np.zeros(2))+.9*(np.array(G[k])-v),-25,20)
    if 'SH' in so: so['ZH']=so['SH']; LESS['ZH']=LESS.get('SH',[])
