import json,soundfile as sf
B='/home/user/wt-diff-dl/bdl400/'; R=json.load(open(B+'ref.json'))
us=[r['id'] for r in R if sf.info(B+r['id']+'.wav').frames<=680*80]
used={l.strip().split(':')[-1] for l in open('/home/user/wt-diff-dl/gate/used-raw.txt')}
S={r['id']:r for r in R}
c=[i for i in us[204:-8]]; f=[i for i in c if i[4:] not in used]
print(len(us),len(c),len(f)); t=f[-20:]
for i in t: r=S[i]; print(i,sf.info(B+i+'.wav').duration,len(r['phones']),len(r['pauses']),r['text'])
