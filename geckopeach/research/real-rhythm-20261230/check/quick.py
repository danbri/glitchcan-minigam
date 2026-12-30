import sys,numpy as np; from ft import load
for F,lab in((['../ts.jsonl'],'LibriTTS test'),(['../ta.jsonl'],'ARCTIC'),(['../d.jsonl'],'LibriTTS dev'),(['pick.pkl'],'short, questions, lists')):
    X=[x for f in F for x in load(f)]; R={}
    for x in X: R.setdefault(x['reader'],[]).append(x)
    def sp(L): return np.median([len(x['dur'])/(x['b'][-1,1]-x['b'][0,0]-x['quiet'][x['quiet']>=.1].sum()) for x in L])
    def sx(L): return 'F' if np.nanmedian(np.concatenate([x['v'][:,2] for x in L]))>12*np.log2(1.55) else 'M'
    for g,w in(('F','woman'),('M','man')):
        a=[sp(L) for n,L in R.items() if '-' not in n and sx(L)==g and len(L)>=5]
        if not a: continue
        ids={x['id'] for n,L in R.items() if '-' not in n and sx(L)==g for x in L}
        print(lab,w,len(a),'readers, sounds for 1 s: lowest %.1f 25 %.1f middle %.1f 75 %.1f highest %.1f |'%(min(a),*np.quantile(a,[.25,.5,.75]),max(a)),'  '.join('%s %.1f'%(n,sp([x for x in L if x['id'] in ids])) for n,L in R.items() if n.startswith(w+'-')))
