"""Only the lengths, pitch and level of Kokoro, no sound: the cost of labels for a student.   nice python3 labels.py <out folder> <voice> <number>"""
import sys, os, time, json, numpy as np, onnx, onnxruntime as ort
from kok import *
from onnx.utils import Extractor
out, voice, n = sys.argv[1], sys.argv[2], int(sys.argv[3]); O = f'{out}/{voice}-labels'; os.makedirs(O, exist_ok=True); p = out + '/prosody.onnx'
if not os.path.exists(p):
    m = onnx.load(get(K.REPO, 'onnx/model.onnx')); g = m.graph; need = set(K.NODES); keep = []  # walk back from the three outputs
    for x in reversed(g.node):
        if need & set(x.output): keep.append(x); need |= set(x.input)
    keep = keep[::-1]; ini = [i for i in g.initializer if i.name in need]; g2 = helper.make_graph(keep, 'prosody', [i for i in g.input if i.name in need], [helper.make_empty_tensor_value_info(k) for k in K.NODES], ini); m2 = helper.make_model(g2, opset_imports=m.opset_import, ir_version=m.ir_version); onnx.save(m2, p); print('values in the weights: %.1f million; file %.0f MB' % (sum(int(np.prod(i.dims)) for i in ini) / 1e6, os.path.getsize(p) / 1e6))
o = ort.SessionOptions(); o.intra_op_num_threads = 1; s = ort.InferenceSession(p, o, providers=['CPUExecutionProvider']); F = json.load(open(G + 'bdl/front.json')); t0 = time.time(); sec = 0
for i in order()[:n]: toks, q = feed(F['bdl-' + i], voice); d, f0, N = s.run(None, q); np.savez(f'{O}/{i}.npz', dur=d, f0=f0, n=N, t=np.array(start(toks, np.asarray(d).reshape(-1)))); sec += float(np.sum(d)) * K.FRAME
print(voice, n, 'sentences', round(sec), 's of speech in', round(time.time() - t0, 1), 's, one thread')
