import pickle,json,numpy as np,pyarrow.parquet as pq
D=pickle.load(open('/home/user/wt-diff-dl/r3spk/data/bdl.pkl','rb')); R=pickle.load(open('/home/user/wt-diff-dl/r3spk/data/rms.pkl','rb'))
q=pq.read_table('/home/user/wt-diff-dl/data/bdl.parquet',columns=['file','text']); T={a.replace('.wav',''):b for a,b in zip(q['file'].to_pylist(),q['text'].to_pylist())}
c=lambda i:i[4:]<='b0148' and 'rms'+i[3:] in R and i in T
V=[i for i in D if c(i) and D[i]['split']=='V']; tr=[i for i in D if c(i) and D[i]['split']=='train']
rng=np.random.default_rng(1); tr=[tr[j] for j in rng.permutation(len(tr))[:230]]
print(len(V),len(tr),sum(D[i]['dur'] for i in V+tr)/60, R['rms'+V[0][3:]]['split'])
json.dump({i:T[i] for i in V+tr},open('texts.json','w')); d=D[V[0]]; print({k:getattr(v,'shape',type(v)) for k,v in d.items()}); print(T[V[0]],d['al'][:6],d['gci'][:5],d['vo'][:5])
