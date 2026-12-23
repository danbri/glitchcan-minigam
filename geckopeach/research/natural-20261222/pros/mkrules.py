import json
F=json.load(open('front.json'));o={}
L,E=.0475,.0575
for i,r in F.items():
    if 'gci' not in r: continue
    s=L-r['phones'][0]['t0']; P=[dict(p=q['p'],t0=round(q['t0']+s,4),t1=round(q['t1']+s,4)) for q in r['phones']]; dur=P[-1]['t1']+E
    g=[round(v+s,6) for v in r['gci'] if -.02<v+s<dur+.02]
    o[i]=dict(text=r['text'],phones=P,gci=g,dur=round(dur,4),same=r['same'])
json.dump(o,open('rules.json','w')); print(max(v['dur'] for v in o.values()),[i for i in o if not o[i]['same']], o['bdl-b0148']['phones'][:3], F['bdl-b0148']['phones'][:3])
