"""Kokoro reads the ARCTIC training sentences with OUR phones.   nice python3 kok.py <out folder> <voice file name> <number of sentences>
Writes <out>/<voice>/{ref.json, <id>.wav (16 kHz)} in the form that ../natural-20261222/ctrl/align.py reads; first phone times = Kokoro's own lengths (25 ms steps). Prints the time.
overrides(): the same graph with three more inputs (lengths, pitch, level in place of its own)."""
import sys, os, json, time, importlib.util, numpy as np, soundfile as sf, onnx, onnxruntime as ort
from onnx import helper, TensorProto
from scipy.signal import resample_poly
H = os.path.dirname(os.path.abspath(__file__)); sp = importlib.util.spec_from_file_location('kp', H + '/../../tools/kokoro-prosody.py'); K = importlib.util.module_from_spec(sp); sp.loader.exec_module(K)
G = '/home/user/wt-diff-dl/g4women/'; get = K.hf_hub_download; vocab = json.load(open(get(K.REPO, 'tokenizer.json')))['model']['vocab']
def order():
    """ids (without the speaker) that bdl and rms both read, train only, in the order of chance"""
    sl = json.load(open(G + '../r3spk/split.json')); A, B = [json.load(open(f'{G}{k}/feats.json')) for k in ('bdl', 'rms')]; today = json.load(open(G + '../meaning/today/gen-s0.json'))
    I = sorted(i[4:] for i in A if sl.get(i) == 'train' and 'rms-' + i[4:] in B and sl.get('rms-' + i[4:]) == 'train' and i in today and [p['p'] for p in A[i]['ph']] == [p['p'] for p in B['rms-' + i[4:]]['ph']]); assert max(I) <= 'b0450'; return [I[j] for j in np.random.default_rng(20261224).permutation(len(I))]
def phrases(f):
    o = [dict(words=[], end='.')]
    for w in f['w']:
        o[-1]['words'].append(dict(phones=[(p, max(s, 0)) for p, s in w['phones']]))
        if w['end']: o[-1]['end'] = w['end']; o.append(dict(words=[], end='.'))
    return [p for p in o if p['words']]
def session(over=False, threads=2):
    m = onnx.load(get(K.REPO, 'onnx/model.onnx')); g = m.graph
    for n in K.NODES: g.output.append(helper.make_empty_tensor_value_info(n))
    if over:
        for n, name in zip(K.NODES, ('dur_in', 'f0_in', 'n_in')):
            for x in g.node:
                for j, y in enumerate(x.input):
                    if y == n: x.input[j] = name
            g.input.append(helper.make_tensor_value_info(name, TensorProto.FLOAT, None))
    o = ort.SessionOptions(); o.intra_op_num_threads = threads; return ort.InferenceSession(m.SerializeToString(), o, providers=['CPUExecutionProvider'])
def feed(f, voice):
    toks, n = K.tokens_for(phrases(f), vocab); pk = np.fromfile(get(K.REPO, f'voices/{voice}.bin'), np.float32).reshape(-1, 1, 256); return toks, dict(input_ids=np.array([[t[0] for t in toks]]), style=pk[min(len(toks) - 3, len(pk) - 1)], speed=np.ones(1, np.float32))
def start(toks, dur):
    """[t0, t1] of each phone from the lengths of the tokens"""
    e = np.r_[0, np.cumsum(dur)] * K.FRAME; o = {}
    for j, (_, kind, k) in enumerate(toks):
        if kind in ('seg', 'stress'): a = o.get(k, (e[j], 0)); o[k] = (a[0], e[j + 1])
    return [o[k] for k in range(len(o))]
if __name__ == '__main__':
    out, voice, n = sys.argv[1], sys.argv[2], int(sys.argv[3]); O = f'{out}/{voice}'; os.makedirs(O, exist_ok=True); F = json.load(open(G + 'bdl/front.json')); s = session(); R = []; t0 = time.time(); sec = 0
    for i in order()[:n]:
        f = F['bdl-' + i]; toks, q = feed(f, voice); w, d, f0, N = s.run(None, q); w = np.asarray(w).reshape(-1); sec += len(w) / 24000; t = start(toks, np.asarray(d).reshape(-1)); P = [(p, w_['t']) for w_ in f['w'] for p, _ in w_['phones']]; assert len(P) == len(t), i
        x = resample_poly(w, 2, 3); sf.write(f'{O}/{i}.wav', x / np.abs(x).max() * .7, 16000, subtype='PCM_16'); np.savez(f'{O}/{i}.npz', dur=d, f0=f0, n=N)
        R.append(dict(id=i, text=f['text'], phones=[dict(p=p, t0=float(a), t1=float(b), word=w_) for (p, w_), (a, b) in zip(P, t)]))
    json.dump(R, open(O + '/ref.json', 'w')); print(voice, len(R), 'sentences', round(sec, 1), 's of sound in', round(time.time() - t0, 1), 's')
