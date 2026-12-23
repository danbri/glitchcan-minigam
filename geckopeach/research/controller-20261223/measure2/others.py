"""Kokoro (two men, two women) and eSpeak NG on the T20 texts, for the known order.  python3 others.py <work folder>"""
import importlib.util, json, os, subprocess, sys, numpy as np, onnxruntime as ort, soundfile as sf
from huggingface_hub import hf_hub_download as get
H=os.path.dirname(os.path.abspath(__file__));R=H+"/../../../..";W=sys.argv[1];os.makedirs(W+"/tmp",exist_ok=True);T20=[l[4:].strip() for l in open(R+'/geckopeach/research/controller-20261223/t20.txt')];X=json.load(open(R+'/geckopeach/research/controller-20261223/measure2/arctic-texts.json'));T=[X[i] for i in T20]
def put(n,i,x,fs): os.makedirs(f'{W}/sys/{n}',exist_ok=True); x=np.asarray(x).reshape(-1); sf.write(f'{W}/sys/{n}/bdl-{i}.wav',x/max(1e-9,abs(x).max())*.7,fs)
for i,t in zip(T20,T):
    for n,v in (('espeak','en-us'),('espeak-f','en-us+f3')): os.makedirs(f'{W}/sys/{n}',exist_ok=True); subprocess.run(['espeak-ng','-v',v,'-w',f'{W}/sys/{n}/bdl-{i}.wav',t],check=True)
sp=importlib.util.spec_from_file_location('kp',R+'/geckopeach/tools/kokoro-prosody.py');k=importlib.util.module_from_spec(sp);sp.loader.exec_module(k);json.dump(T,open(W+'/tmp/t.json','w'))
phr=json.loads(subprocess.check_output(['node',R+'/geckopeach/tools/prosody-transfer.mjs','phones',W+'/tmp/t.json']))['phrases']
vocab=json.load(open(get(k.REPO,'tokenizer.json')))['model']['vocab'];o=ort.SessionOptions();o.intra_op_num_threads=1;s1=ort.InferenceSession(get(k.REPO,'onnx/model.onnx'),o)
for v in ('am_michael','am_fenrir','af_bella','af_heart'):
    pack=np.fromfile(get(k.REPO,f'voices/{v}.bin'),dtype=np.float32).reshape(-1,1,256)
    for i,p in zip(T20,phr):
        t,_=k.tokens_for(p,vocab);put('kokoro-'+v[3:],i,s1.run(['waveform'],{'input_ids':np.array([[q[0] for q in t]],dtype=np.int64),'style':pack[min(len(t)-3,len(pack)-1)],'speed':np.array([1.],dtype=np.float32)})[0],24000)
    print(v,flush=True)
