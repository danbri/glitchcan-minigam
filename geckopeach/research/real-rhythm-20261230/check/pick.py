"""Short sentences, questions and lists of LibriTTS dev.clean and test.clean as numbers (repair/collect.py one()).  python3 pick.py <out.pkl> <texts.json>"""
import io,json,os,pickle,re,subprocess,sys,time
R='/home/user/wt-rhythm2chk/geckopeach/research/real-rhythm-20261230/repair'; sys.path.insert(0,R)
import pyarrow.parquet as pq; from multiprocessing import Pool; from collect import one
AUX=set('is are was were am do does did have has had can could will would shall should may might must'.split()); WH=set('who what where when why how which whom whose'.split())
W=r"[A-Za-z']+(?: [A-Za-z']+){0,2}"; LIST=re.compile(rf"(?:{W}, ){{2,}}(?:and|or) {W}")
def kind(t):
    t=t.strip(); w=re.findall(r"[A-Za-z']+",t); n=len(w)
    if n<2 or n>30 or any(c.isdigit() for c in t) or t.upper()==t: return None
    if len(re.findall(r'[.?!;:]',t[:-1].rstrip('"')))or re.search(r'["\[\]()]|--',t): return None
    if t[-1]=='?' and n<=16: return 'yesno' if w[0].lower() in AUX else 'wh' if w[0].lower() in WH else None
    if t[-1]=='.' and LIST.search(t): return 'list'
    if t[-1]=='.' and n<=7 : return 'short'
if __name__=='__main__':
    out,tx=sys.argv[1:]; tmp=os.path.dirname(out)+'/now.parquet'; A=[]; K={}; t0=time.time()
    for part,n in (('test.clean',4),('dev.clean',3)):
        for k in range(n):
            subprocess.run(['curl','-sfL','--retry','5','--retry-delay','20','-o',tmp,f'https://huggingface.co/datasets/mythicinfinity/libritts/resolve/main/data/{part}/{part}-{k:05d}-of-{n:05d}.parquet'],check=True)
            q=pq.ParquetFile(tmp); J=[]; c={}
            for g in range(q.num_row_groups):
                r=q.read_row_group(g); I=r['id'].to_pylist(); T=r['text_normalized'].to_pylist(); S=r['speaker_id'].to_pylist()
                for j,(i,t,s) in enumerate(zip(I,T,S)):
                    d=kind(t)
                    if not d or c.get((s,d),0)>=(6 if d=='short' else 12): continue
                    c[s,d]=c.get((s,d),0)+1; K[i]=[d,part,s,t]; J.append((i,s,t,r['audio'][j].as_py()['bytes']))
            P=json.loads(subprocess.run(['node',R+'/say.mjs'],input=json.dumps({i:t for i,_,t,_ in J}),capture_output=True,text=True,check=True).stdout)
            with Pool(2) as p: a=[x for x in p.imap(one,[(i,s,t,P[i],b) for i,s,t,b in J if P.get(i)],chunksize=4) if x]
            A+=a; os.remove(tmp); print(part,k,len(J),len(a),round(time.time()-t0),flush=True)
    pickle.dump(A,open(out,'wb')); json.dump(K,open(tx,'w')); from collections import Counter; print(Counter((v[0],v[1]) for v in K.values()))
