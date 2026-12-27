import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from lib import *
src=dict(R1=raw('bdl','bdl-b0136'),R2=raw('bdl','bdl-b0145'),OH1=wav(S+'oh/bdl-b0127.wav'),OH2=wav(S+'oh/bdl-b0142.wav'),OO1=wav(S+'oo/0143/bdl-b0143.wav'),OO2=wav(S+'oo/0132/bdl-b0132.wav'),K1=wav(S+'k/bdl-b0133.wav'),K2=wav(S+'k/bdl-b0061.wav'))
for k in ('HH1','HH2'): src[k]=raw('bdl',P[k]['id'])
import io,pyarrow.parquet as pq
for k in ('P1','P2'):
    want=P[k]['text']
    for f in sorted(glob.glob('/root/.cache/huggingface/hub/datasets--MikhailT--hifi-tts/snapshots/*/data/*.parquet')):
        t=pq.read_table(f,columns=[c for c in pq.read_schema(f).names if c!='audio']).to_pylist(); h=[j for j,r in enumerate(t) if want in (r.get('text_normalized'),r.get('text_no_preprocessing'),r.get('text')) ]
        if h: r=t[h[0]]; print(k,{a:r[a] for a in r if a!='audio'},len(h)); x,fs=sf.read(io.BytesIO(pq.read_table(f,columns=['audio']).slice(h[0],1).to_pylist()[0]['audio']['bytes'])); from math import gcd; g=gcd(fs,48000); src[k]=resample_poly(x,48000//g,fs//g); break
E2={}
for k in sorted(src):
    c=mp3(k); y=finish(src[k]); s=align(c,y); a=c[max(0,s):]; b=y[max(0,-s):]; n=min(len(a),len(b)); a,b=a[:n],b[:n]; g=(a@b)/(b@b); r=a-g*b; q=float(np.corrcoef(a,b)[0,1])
    # against each other sentence of the set: is it the nearest?
    print('%-4s shift %6d samples  correlation %.4f  rest %.1f dB  mel distance %.2f dB  length %.2f / %.2f s'%(k,s,q,10*np.log10((r@r)/(a@a)),md(c,y),len(c)/48000,len(y)/48000),flush=True)
