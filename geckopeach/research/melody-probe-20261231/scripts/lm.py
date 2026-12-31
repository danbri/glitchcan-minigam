"""Outputs of a frozen language model for each word of a table (text only, no learning).
  python3 -I lm.py <S|M|L> <model.onnx> <tokenizer.json> <out folder> <mode> <name=table.json> ...
mode: s = the sentence alone; x = the same with its words in another order (each word gets the output at its new place); c = with the sentences before (same chapter, up to 100 words)
-> <out>/<model>-<mode>-<name>.npy, one row for each word, float16: layers after PCA (basis from the first table, kept in <out>/<model>-pca.npz); for M also <out>/T-<name>.npy, the fixed word vector without context."""
import json, os, sys, time, zlib, numpy as np, onnx, onnxruntime as ort
from tokenizers import Tokenizer
name, model, tok, out, mode, *tabs = sys.argv[1:]; K = int(os.environ.get('K', 192)); N = int(os.environ.get('N', 0))
LAYERS = dict(S=['/encoder/layer.2/output/LayerNorm/Add_1_output_0', '/encoder/layer.4/output/LayerNorm/Add_1_output_0', 'last_hidden_state'], M=[f'/roberta/encoder/layer.{i}/output/LayerNorm/Add_1_output_0' for i in (5, 8, 11)], L=[f'/model/layers.{i}/Add_1_output_0' for i in (11, 17)] + ['/model/final_norm/Mul_output_0'])[name]
m = onnx.load(model); g = m.graph
if name == 'M': LAYERS = LAYERS + [next(n.output[0] for n in g.node if n.op_type == 'Gather' and 'word_embeddings' in n.name)]
del g.output[:]; g.output.extend([onnx.helper.make_tensor_value_info(n, onnx.TensorProto.FLOAT, None) for n in LAYERS]); o = ort.SessionOptions(); o.intra_op_num_threads = int(os.environ.get('NT', 4)); s = ort.InferenceSession(m.SerializeToString() if name != 'L' else (onnx.save(m, out + '/tmp.onnx'), out + '/tmp.onnx')[1], o, providers=['CPUExecutionProvider']); del m
if name == 'L': os.remove(out + '/tmp.onnx')
T = Tokenizer.from_file(tok); T.no_padding(); T.no_truncation(); need = [i.name for i in s.get_inputs()]
def texts(S):
    """for each sentence: words to read, which of them are ours (place of our word i)"""
    R = []; last = {}
    for q in S:
        w = [a + e for a, e in zip(q['words'], q['ends'])]; at = np.arange(len(w)); r, c, p = q['id'].split('_')[:3]
        if mode == 'x': k = np.random.default_rng(zlib.crc32(q['id'].encode()) + q['z']).permutation(len(w)); w, at = [w[i] for i in k], np.argsort(k)
        if mode == 'c': L = last.get((r, c), []); L2 = L[-100:]; last[r, c] = L + w; at = at + len(L2); w = L2 + w
        R.append((w, at))
    return R
def run(R):
    """list of arrays words x dims (concatenated layers)"""
    E = [T.encode(' '.join(w)) for w, _ in R]; P = []
    for (w, at), e in zip(R, E): # place of each word in the text -> its tokens
        a = np.cumsum([0] + [len(x) + 1 for x in w]); of = np.array([np.searchsorted(a, (u + v) / 2, 'right') - 1 if v > u else -1 for u, v in e.offsets]); P.append(of)
    F = [None] * len(R); order = np.argsort([len(e.ids) for e in E]); k = 0; t0 = time.time()
    while k < len(order):
        n = len(E[order[min(len(order) - 1, k + 15)]].ids); J = order[k:k + max(1, 1500 // max(8, n))]; k += len(J); n = max(len(E[j].ids) for j in J); ids = np.zeros((len(J), n), np.int64); att = ids.copy()
        for z, j in enumerate(J): ids[z, :len(E[j].ids)] = E[j].ids; att[z, :len(E[j].ids)] = 1
        if name == 'M': ids[att == 0] = 1
        feed = dict(input_ids=ids, attention_mask=att); feed.update({q: ids * 0 for q in need if q == 'token_type_ids'}); H = np.concatenate(s.run(None, feed), 2)
        for z, j in enumerate(J): at = R[j][1]; F[j] = np.stack([H[z, :len(P[j])][P[j] == i].mean(0) if (P[j] == i).any() else H[z, 0] for i in at]).astype(np.float32); F[j] = F[j] if basis is None else (((F[j][:, :D] - basis['m']) / basis['s']) @ basis['V'], F[j][:, D:])
    return F
D = None; basis = None; f = f'{out}/{name}-pca.npz'
for a in tabs:
    n, p = a.split('='); S = json.load(open(p))['sentences']; R = texts(S); dst = f'{out}/{name}-{mode}-{n}.npy'
    if N: R = R[:N]
    if os.path.exists(dst): continue
    if basis is None:
        if not os.path.exists(f):
            i = np.random.default_rng(0).permutation(len(R))[:1500]; X = np.concatenate(run([R[j] for j in i])); D = X.shape[1] - (768 if name == 'M' else 0); mu, sd = X[:, :D].mean(0), X[:, :D].std(0) + 1e-6; U, v, V = np.linalg.svd((X[:, :D] - mu) / sd, full_matrices=False); B = dict(m=mu, s=sd, V=V[:K].T / (v[:K] / len(X) ** .5) ** .5, D=D) # half whitened
            if name == 'M': W = X[:, D:]; w0, w1 = W.mean(0), W.std(0) + 1e-6; _, u, Q = np.linalg.svd((W - w0) / w1, full_matrices=False); B.update(tm=w0, ts=w1, TV=Q[:K].T / (u[:K] / len(X) ** .5) ** .5)
            np.savez(f, **B); print('PCA', X.shape, 'kept', (v[:K] ** 2).sum() / (v ** 2).sum())
        basis = dict(np.load(f)); D = int(basis['D'])
    t = time.time(); F = run(R); np.save(dst, np.concatenate([v[0] for v in F]).astype(np.float16))
    if name == 'M' and mode == 's': W = np.concatenate([v[1] for v in F]); np.save(f'{out}/T-s-{n}.npy', (((W - basis['tm']) / basis['ts']) @ basis['TV']).astype(np.float16))
    print(name, mode, n, len(R), 'sentences', '%.0f s' % (time.time() - t), flush=True)
