import json; exec(open('/tmp/claude-0/s/771556418488/scratchpad/nl/drift.py').read().split('ids=')[0])
G=json.load(open('/tmp/claude-0/s/771556418488/scratchpad/nl/seg.json')); ids=sorted({k.split('-')[1] for k in G})
def P(k):
    e=E(sf.read(W+k+'.wav')[0]); return np.stack([e[int(max(0,(a+(b-a)*.25)*100-1.5)):int((a+(b-a)*.75)*100-1.5)+1].mean(0) for _,a,b in G[k]])
for v,xs in (('new',(.6,.7,.8,.9,1.15,1.3,1.45,1.6)),('today',(.7,1.3,1.6))):
    for x in xs:
        d=[];r=[];sh=[]
        for i in ids:
            a=P(f'{v}r1-{i}');b=P(f'{v}r{x}-{i}'); m=a>a.max()-40; d.append(np.abs((b-a)[m]).mean()); L=np.array([q[2]-q[1] for q in G[f'{v}r{x}-{i}']]); sh+=list(L); r.append(G[f'{v}r1-{i}'][-1][2]/G[f'{v}r{x}-{i}'][-1][2])
        print(v,x,'phone colour change %.2f dB; true speed %.2f; phones under 30 ms %.0f%%, median %.0f ms'%(np.mean(d),np.mean(r),100*np.mean(np.array(sh)<.03),1000*np.median(sh)))
