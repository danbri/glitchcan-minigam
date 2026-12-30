import json,os,sys
C='/tmp/claude-0/s/771556418488/scratchpad/realread/chk/';R='/tmp/claude-0/s/771556418488/scratchpad/rhythm2/'
W=json.load(open(C+'who.json'));PH=json.load(open(R+'phr.json'));J=[];O=dict(F='airhigh',M='presenthigh');N=dict(F='airreal',M='presentreal')
def tm(g,i,ours=None): return dict(ours=(f'{C}our/{ours or O[g]}/{i}',.011),kok=(f'{R}kok/{g}/{i}',0.))
def ok(t): return {k:v for k,v in t.items() if os.path.exists(v[0]+'.wav')}
for s,w in W.items():
    g=w['sex']
    for i in PH:
        f=f'{C}rd/{s}/{i}.'+('wav' if s[0]=='l' else 'flac')
        if os.path.exists(f): J.append((s,i,f,ok(tm(g,i)) if s[0]=='l' or w['accent'] in ('American','Canadian') else {},None))
for g in 'FM':
    for i in PH:
        f=f'{C}our/{N[g]}/{i}'
        if os.path.exists(f+'.wav'): J.append(('our'+g,i,f+'.wav',ok(tm(g,i,O['M' if g=='F' else 'F'])),[dict(p=q['p'],t0=q['t0']+.011,t1=q['t1']+.011) for q in json.load(open(f+'.json'))]))
        f=f'{R}kok/{g}/{i}'
        if os.path.exists(f+'.json'): t=ok(tm(g,i)); t.pop('kok',None); J.append(('kok'+g,i,f+'.wav',t,[dict(p=q['p'],t0=q['t0'],t1=q['t1']) for q in json.load(open(f+'.json'))]))
if len(sys.argv)>2: J=[j for j in J if j[1] in('s09','s02') and j[0] in ('ourF','ourM','p361','p294','kokF','kokM')]
for i in PH:
    f=f'{R}esp/{i}.wav'
    if i[0]=='s' and os.path.exists(f): J.append(('espeak',i,f,{},None)); 
json.dump(J,open(sys.argv[1],'w'));print(len(J))
