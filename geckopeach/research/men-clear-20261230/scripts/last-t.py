import json,sys,os; sys.path.insert(0,'/home/user/wt-men2/geckopeach/research/real-readers-20261229/scripts/check'); from score import words,rep
for f in ('tv-p.json','tv-s.json'):
    if not os.path.exists(f): continue
    R=json.load(open(f))
    for n in R:
        bad=[f"{i[2:]}>{' '.join(words(h)[4:5])}" for i,h in R[n]['clear 0'].items() if rep.get(i[2:],i[2:]) not in words(h)]; print(f,n,len(bad),bad)
