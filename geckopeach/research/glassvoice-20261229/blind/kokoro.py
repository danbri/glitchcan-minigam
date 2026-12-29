"""Kokoro-82M (Apache 2.0), voice am_michael, speed 1.0, with the sounds of our dictionary, as in real.html.   python3 kokoro.py <texts.json {id: text}> <out folder>
TOOLS = folder with kokoro-prosody.py and prosody-transfer.mjs (default geckopeach/tools)"""
import importlib.util, json, os, subprocess, sys, tempfile
import numpy as np, onnxruntime as ort, soundfile as sf
from huggingface_hub import hf_hub_download as get
R = os.environ.get('TOOLS', os.path.dirname(os.path.abspath(__file__)) + '/../../../tools') + '/'; T = json.load(open(sys.argv[1])); os.makedirs(sys.argv[2], exist_ok=True)
sp = importlib.util.spec_from_file_location('kp', R + 'kokoro-prosody.py'); k = importlib.util.module_from_spec(sp); sp.loader.exec_module(k)
with tempfile.NamedTemporaryFile('w', suffix='.json') as f:
    json.dump(list(T.values()), f); f.flush(); P = json.loads(subprocess.check_output(['node', R + 'prosody-transfer.mjs', 'phones', f.name]))['phrases']
assert len(P) == len(T), 'one phrase for each text'
vocab = json.load(open(get(k.REPO, 'tokenizer.json')))['model']['vocab']; o = ort.SessionOptions(); o.intra_op_num_threads = 2; s = ort.InferenceSession(get(k.REPO, 'onnx/model.onnx'), o); pack = np.fromfile(get(k.REPO, 'voices/am_michael.bin'), dtype=np.float32).reshape(-1, 1, 256)
for n, p in zip(T, P):
    t, _ = k.tokens_for(p, vocab); y = s.run(['waveform'], {'input_ids': np.array([[q[0] for q in t]], dtype=np.int64), 'style': pack[min(len(t) - 3, len(pack) - 1)], 'speed': np.array([1.], dtype=np.float32)})[0].reshape(-1); sf.write(f'{sys.argv[2]}/{n}.wav', y, 24000, 'FLOAT'); print(n, round(len(y) / 24000, 2), 's')
