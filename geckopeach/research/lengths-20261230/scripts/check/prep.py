"""Independent check with borders set by people. Texts and forms.   CHK=<work folder> python3 prep.py
<work folder>/timit/timit = the open sample of TIMIT, unpacked: https://raw.githubusercontent.com/nltk/nltk_data/gh-pages/packages/corpora/timit.zip (CC BY-NC-SA: this machine only).
Then, with say.mjs (part "plan"): <work>/plan/<woman8 woman9 man8 man9>/ with the frozen numbers of section 11; <work>/plan0/<woman9 man9>/ with life {} in new-voice-lengths.json (in the tables: woman90, man90);
<work>/plan/<woman9n0 ... man9n9>/ = form 9 with ten other names for `chance` (only for k3n.py)."""
import json,re,glob,os
B=os.environ['CHK']; T={}; W={}
for d in sorted(glob.glob(B+'/timit/timit/dr*')):
    s=d.split('/')[-1].split('-')[1]
    for f in sorted(glob.glob(d+'/*.txt')):
        i=os.path.basename(f)[:-4]; t=open(f).read().split(None,2)[2].strip(); T[i]=t; W.setdefault(i,[]).append(s)
json.dump(T,open(B+'/texts.json','w')); print(len(T),sum(map(len,W.values())))
F=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/../forms.json')); K={k:F[k] for k in('woman8','woman9','man8','man9','lower8','lower9')}
for g in('woman','man'): K[g+'9same']={k:v for k,v in F[g+'9'].items() if k!='chance'}
json.dump(K,open(B+'/forms.json','w'))
