# faults in the free texts, judged from judge.txt (old and new forms mixed in one list); two-form words added by hand
import json,random
S='/tmp/claude-0/s/771556418488/scratchpad/wordschk'
W=set(map(int,'''7 8 9 10 11 17 19 26 29 31 35 36 37 44 48 50 52 57 65 67 69 73 74 77 80 88 99 103 106 112 118 120 122 125 127 142 149 152 153 156 157 159 160 161 166 170 171 172 177 178 181 184 194 196 198 201 207 208 209 217 230 235 236 240 249 252 257 258 259 261 268 270 273 276 279 286 289 292 298 299 315 316 321 326 336 338 341 345 346 355 367 369 382 383 386 396 397 401 402 406 415 425 429 430 436 445 447 449 450 452 453 461 469 485 492 500 509 510 512 513 517 528 533 540 390 546 548 549 552 556 567 569 572 573 578 584 587 593 600 603 608 610 614 616 621 622 624 625 627 630 634 644 648 656 659 660 662'''.split()))
J=json.load(open(S+'/judge.json')); T=json.load(open(S+'/c-texts.json')); n=[sum(len(p['words']) for p in r) for r in json.load(open(S+'/c-new.json'))]
F={v:{} for v in('old','new')}; L={'old':[],'new':[]}
for k,(w,s,x) in enumerate(J):
    if k in W:
        for v,i in x: F[v][i]=F[v].get(i,0)+1; L[v].append((i,w,s))
for v,i,w in [('new',1017,'ever read'),('old',1548,''),('new',1999,'')][:1]: F[v][i]=F[v].get(i,0)+1; L[v].append((i,w,''))
for i,t in enumerate(T[:3000]):
    if 'I read the book in my second year' in t:
        for v in F: F[v][i]=F[v].get(i,0)+1; L[v].append((i,'both',''))
random.seed(1)
for name,I in (('tatoeba',range(3000)),('news',range(3000,3250)),('books',range(3800,4050))):
    I=list(I); m=sum(n[i] for i in I); r={v:sum(F[v].get(i,0) for i in I) for v in F}
    b=[]
    for _ in range(500):
        z=[random.choice(I) for _ in I]; b.append(1000*sum(F['new'].get(i,0)-F['old'].get(i,0) for i in z)/sum(n[i] for i in z))
    a=sum(b)/500; se=(sum((x-a)**2 for x in b)/500)**.5
    print(name,len(I),'sentences',m,'words; wrong old',r['old'],'%.1f'%(1000*r['old']/m),'new',r['new'],'%.1f'%(1000*r['new']/m),'diff %.1f (%.1f)'%(1000*(r['new']-r['old'])/m,se))
o={(i,w) for i,w,_ in L['old']}
print('NEW form wrong:'); [print('  ',i,w,s.replace('0','').replace(' ','.'),'' if (i,w) in o else '<- old was right') for i,w,s in sorted(L['new'])]
