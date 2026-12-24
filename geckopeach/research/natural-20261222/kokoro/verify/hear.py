"""V3: words of the 35 MP3 files by two recognisers that the first worker did not use (Moonshine base, wav2vec2 without a word model), and Parakeet again.   python3 hear.py"""
import glob, json, os, re, subprocess, numpy as np, sherpa_onnx as so, onnxruntime as ort
from huggingface_hub import hf_hub_download as get
H = os.path.dirname(os.path.abspath(__file__)); T = json.load(open(H + '/../sentences.json')); C = os.path.expanduser('~/.cache/huggingface/hub/'); m = glob.glob(C + 'models--csukuangfj--sherpa-onnx-moonshine-base-en-int8/snapshots/*/')[0]; p = glob.glob(C + 'models--csukuangfj--sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8/snapshots/*/')[0]
R = dict(moonshine=so.OfflineRecognizer.from_moonshine(preprocessor=m + 'preprocess.onnx', encoder=m + 'encode.int8.onnx', uncached_decoder=m + 'uncached_decode.int8.onnx', cached_decoder=m + 'cached_decode.int8.onnx', tokens=m + 'tokens.txt', num_threads=2), parakeet=so.OfflineRecognizer.from_transducer(encoder=p + 'encoder.int8.onnx', decoder=p + 'decoder.int8.onnx', joiner=p + 'joiner.int8.onnx', tokens=p + 'tokens.txt', num_threads=2, model_type='nemo_transducer'))
W2 = ort.InferenceSession(get('Xenova/wav2vec2-base-960h', 'onnx/model.onnx'), providers=['CPUExecutionProvider']); V = {v: k for k, v in json.load(open(get('Xenova/wav2vec2-base-960h', 'vocab.json'))).items()}
def read(f): return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'], capture_output=True, check=True).stdout, np.float32)
W = lambda s: re.findall(r"[a-z']+", s.lower().replace('neighbor', 'neighbour'))
def err(a, b):
    d = np.arange(len(b) + 1)
    for i, x in enumerate(a, 1):
        q = d.copy(); d[0] = i
        for j, y in enumerate(b, 1): d[j] = min(q[j] + 1, d[j - 1] + 1, q[j - 1] + (x != y))
    return int(d[-1])
N = {}
for i, t in T.items():
    for k in 'abcde':
        x = read(f'{H}/../clips/{i}-{k}.mp3')
        for n in ('moonshine', 'parakeet', 'wav2vec2 letters'):
            if n in R: s = R[n].create_stream(); s.accept_waveform(16000, x); R[n].decode_stream(s); h = s.result.text
            else: l = W2.run(None, {W2.get_inputs()[0].name: ((x - x.mean()) / x.std())[None]})[0][0].argmax(1); h = ''.join(V[z] for q, z in zip(np.r_[-1, l[:-1]], l) if z != q and z).replace('|', ' ')
            e = err(W(t), W(h)); N[n, k] = N.get((n, k), 0) + e
            if e and n in R: print(i, k, n, h)
for n in ('moonshine', 'parakeet', 'wav2vec2 letters'): print(n, 'wrong of', sum(len(W(t)) for t in T.values()), {k: N[n, k] for k in 'abcde'})
