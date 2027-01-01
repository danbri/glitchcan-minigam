from fe import *
import re
L=[[x.strip() for x in l.split('|')] for l in open('/home/user/wt-words-chk/geckopeach/research/words-20270101/check/must-pass.txt') if l[0]!='#']
n=lambda s:re.sub(r'\bIH\b','AH',re.sub('[02]','',s))
o,w=front([x[0] for x in L],'old'),front([x[0] for x in L],'new'); c=[0,0]
for (t,k,r),a,b in zip(L,o,w):
    g=[]
    for j,v in enumerate((a,b)):
        p=[q for y,q in flat(v) if y.lower()==k.lower()]; ok=bool(p) and n(p[-1])==n(r); c[j]+=ok; g.append('ok' if ok else 'WRONG '+(p[-1] if p else '(letters)'))
    print(t,'|',*g,sep='  ')
print(len(L),'right: old',c[0],'new',c[1])
