# whose sound: three speaker recognisers; bdl, man 3 (22 readings of ours), slt
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from lib import *
import sherpa_onnx
X={k:sherpa_onnx.SpeakerEmbeddingExtractor(sherpa_onnx.SpeakerEmbeddingExtractorConfig(model=W+f'r3spk/spkrec/{m}.onnx',num_threads=2)) for k,m in dict(resnet='wespeaker_en_voxceleb_resnet34_LM',titanet='nemo_en_titanet_small',eres2net='3dspeaker_speech_eres2net_sv_en_voxceleb_16k').items()}
def vec(x):
    y=resample_poly(finish(x),1,3); y=(y/np.sqrt((y**2).mean())*.06).astype(np.float32); o=[]
    for e in X.values(): s=e.create_stream(); s.accept_waveform(16000,y); s.input_finished(); v=np.array(e.compute(s)); o.append(v/np.linalg.norm(v))
    return o
U=lambda V:[(lambda m:m/np.linalg.norm(m))(np.mean([v[j] for v in V],0)) for j in range(3)]
used={v.get('id') for v in P.values()}
rec=[i for i in ('bdl-b0017','bdl-b0019','bdl-b0027','bdl-b0048','bdl-b0070','bdl-b0107','bdl-b0141','bdl-b0147')]
M=dict(bdl=U([vec(raw('bdl',i)) for i in rec]),man3=U([vec(wav(W+f'which/ours/{i}.wav')) for i in rec]),slt=U([vec(raw('slt',i)) for i in rec]),rms=U([vec(raw('rms',i)) for i in rec]))
for k in P:
    v=vec(mp3(k)); print('%-4s'%k,'  '.join(n+' '+' '.join('%.2f'%(v[j]@m[j]) for j in range(3)) for n,m in M.items()),flush=True)
