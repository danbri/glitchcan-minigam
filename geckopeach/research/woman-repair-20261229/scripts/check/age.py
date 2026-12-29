import sys,glob,json,numpy as np,soundfile as sf,jax,jax.numpy as jnp
from safetensors.numpy import load_file
from scipy.signal import resample_poly
W=load_file('ag/model.safetensors');g=lambda k:jnp.asarray(W[k]);P='wav2vec2.'
def ln(x,k):m=x.mean(-1,keepdims=True);v=((x-m)**2).mean(-1,keepdims=True);return (x-m)/jnp.sqrt(v+1e-5)*g(k+'.weight')+g(k+'.bias')
def lin(x,k):return x@g(k+'.weight').T+g(k+'.bias')
gelu=lambda x:jax.nn.gelu(x,approximate=False)
def conv(x,w,b,s,pad,gr=1):return jax.lax.conv_general_dilated(x[None],w,(s,),[(pad,pad)],feature_group_count=gr,dimension_numbers=('NCH','OIH','NCH'))[0]+b[:,None]
v=g(P+'encoder.pos_conv_embed.conv.weight_v');wg=g(P+'encoder.pos_conv_embed.conv.weight_g');PW=v/jnp.sqrt((v**2).sum((0,1),keepdims=True))*wg
@jax.jit
def net(x):
    x=(x-x.mean())/jnp.sqrt(x.var()+1e-7);h=x[None]
    for i,s in enumerate([5,2,2,2,2,2,2]):
        k=P+f'feature_extractor.conv_layers.{i}.';h=conv(h,g(k+'conv.weight'),g(k+'conv.bias'),s,0);h=gelu(ln(h.T,k+'layer_norm').T)
    h=lin(ln(h.T,P+'feature_projection.layer_norm'),P+'feature_projection.projection')
    h=h+gelu(conv(h.T,PW,g(P+'encoder.pos_conv_embed.conv.bias'),1,64,16)[:,:-1]).T;n=h.shape[0]
    for i in range(6):
        k=P+f'encoder.layers.{i}.';a=ln(h,k+'layer_norm');q,kk,vv=[lin(a,k+f'attention.{c}_proj').reshape(n,16,64).transpose(1,0,2) for c in 'qkv'];w=jax.nn.softmax(q@kk.transpose(0,2,1)/8,-1);h=h+lin((w@vv).transpose(1,0,2).reshape(n,1024),k+'attention.out_proj')
        a=ln(h,k+'final_layer_norm');h=h+lin(gelu(lin(a,k+'feed_forward.intermediate_dense')),k+'feed_forward.output_dense')
    h=ln(h,P+'encoder.layer_norm').mean(0);hd=lambda n:lin(jnp.tanh(lin(h,n+'.dense')),n+'.out_proj');return hd('age')[0]*100,jax.nn.softmax(hd('gender'))
print('zeros (README: age 0.308, max 0.986):',*[np.round(np.array(q),3) for q in net(jnp.zeros(16000))])
O={}
for d in sys.argv[2:]:
    a,s=[],[]
    fs_=sorted(glob.glob(d+'/*.wav'))
    # texts in groups of about 6 s would be better for age; here each clip alone, cut or padded to 4 s so that one compiled shape is used
    for f in fs_:
        x,fs=sf.read(f);x=x.mean(1) if x.ndim>1 else x;x=resample_poly(x,16000//8000,fs//8000) if fs!=16000 else x;m=int(16000*4)
        x=np.tile(x,int(np.ceil(m/len(x))))[:m] if len(x)<m else x[:m];p,q=net(jnp.asarray(x,jnp.float32));a.append(float(p));s.append(np.array(q))
    s=np.array(s);O[d]=dict(age=round(float(np.mean(a)),1),se=round(float(np.std(a)/len(a)**.5),1),low_high=np.percentile(a,[10,90]).round(1).tolist(),female_male_child=s.mean(0).round(3).tolist(),n=len(a),over02=[round(float((s[:,2]>.2).mean()),2)]);print(d.split('/')[-1],O[d],flush=True)
json.dump(O,open(sys.argv[1],'w'),indent=1)
