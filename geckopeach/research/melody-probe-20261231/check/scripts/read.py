"""My own reading of RoBERTa base (frozen; text only): for each word of a table the mean of its pieces, layers 4, 7, 10 and 12, then the 384 strongest directions.
  python3 -I read.py <model.onnx> <tokenizer> <out folder> <mode> <name=table.json> ...
mode: s = the sentence alone; w = the sentence with the text round it, before and after (same chapter and reader, windows of up to 380 pieces, each sentence once, near the middle); x = the sentence with its words in another order
PART=.5: only these readers of the learning tables (name tr..) are read; the others get zeros."""
import os, sys, json, time, zlib, numpy as np, onnx, onnxruntime as ort
from tokenizers import Tokenizer
model, tok, out, mode, *tabs = sys.argv[1:]; K = 384; L = (3, 6, 9, 11); MAX = 380; PART = float(os.environ.get('PART', 1))
m = onnx.load(model); g = m.graph; N = [f'/roberta/encoder/layer.{i}/output/LayerNorm/Add_1_output_0' for i in L]; del g.output[:]; g.output.extend([onnx.helper.make_tensor_value_info(n, onnx.TensorProto.FLOAT, None) for n in N]); o = ort.SessionOptions(); o.intra_op_num_threads = int(os.environ.get('NT', 3)); o.enable_cpu_mem_arena = False; S = ort.InferenceSession(m.SerializeToString(), o, providers=['CPUExecutionProvider']); del m, g
T = Tokenizer.from_file(tok); T.no_padding(); T.no_truncation()
def pieces(w):
    """words -> pieces without the two end marks, and for each piece its word"""
    e = T.encode(' '.join(w), add_special_tokens=False); a = np.cumsum([0] + [len(x) + 1 for x in w]); return e.ids, [int(np.searchsorted(a, max(u, v - 1), 'right') - 1) for u, v in e.offsets]
def jobs(Q):
    """list of (ids, word row of each piece or -1)"""
    first = np.cumsum([0] + [len(q['words']) for q in Q]); W = [[a + b for a, b in zip(q['words'], q['ends'])] for q in Q]; J = []
    if mode != 'w':
        for j, w in enumerate(W):
            p = np.random.default_rng(zlib.crc32((Q[j]['id'] + str(Q[j]['z'])).encode()) + 1).permutation(len(w)) if mode == 'x' else np.arange(len(w)); ids, of = pieces([w[i] for i in p]); J.append((ids[:510], (first[j] + p[np.array(of)])[:510]))
        return J
    C = {}
    for j, q in enumerate(Q): a = q['id'].split('_'); C.setdefault((a[0], a[1]), []).append(((int(a[2]), int(a[3]), q['z']), j))
    for v in C.values():
        v = [j for _, j in sorted(v)]; P = [pieces(W[j]) for j in v]; n = [len(p[0]) for p in P]; k = 0
        while k < len(v): # a block of sentences that gets its outputs here, then text before and after it
            b = k + 1; s = n[k]
            while b < len(v) and s + n[b] <= 190: s += n[b]; b += 1
            lo, hi = k, b
            while True:
                go = False
                if lo > 0 and s + n[lo - 1] <= MAX: lo -= 1; s += n[lo]; go = True
                if hi < len(v) and s + n[hi] <= MAX: s += n[hi]; hi += 1; go = True
                if not go: break
            ids = sum((P[i][0] for i in range(lo, hi)), []); of = np.concatenate([(first[v[i]] + np.array(P[i][1])) if k <= i < b else np.full(n[i], -1) for i in range(lo, hi)]); J.append((ids[:510], of[:510])); k = b
    return J
def run(Q, use, basis):
    J = [j for j in jobs(Q) if use is None or use[max(j[1])]]; nw = sum(len(q['words']) for q in Q); D = K if basis else 768 * len(L); Y = np.zeros((nw, D), np.float32); c = np.zeros(nw); order = np.argsort([len(j[0]) for j in J]); k = 0
    while k < len(order):
        n = len(J[order[min(len(order) - 1, k + 31)]][0]) + 2; B = order[k:k + max(1, 2600 // n)]; k += len(B); n = max(len(J[j][0]) for j in B) + 2; I = np.ones((len(B), n), np.int64); A = np.zeros_like(I)
        for z, j in enumerate(B): t = J[j][0]; I[z, :len(t) + 2] = [0, *t, 2]; A[z, :len(t) + 2] = 1
        H = np.concatenate(S.run(None, dict(input_ids=I, attention_mask=A)), 2)
        for z, j in enumerate(B):
            of = J[j][1]; h = H[z, 1:len(of) + 1]; h = h if basis is None else ((h - basis['m']) / basis['s']) @ basis['V']; q = of >= 0; np.add.at(Y, of[q], h[q]); np.add.at(c, of[q], 1)
    return Y / np.maximum(c, 1)[:, None], c
for a in tabs:
    n, p = a.split('='); Q = json.load(open(p))['sentences']; f = f'{out}/basis.npz'; dst = f'{out}/M{mode}-{n}.npy'; t = time.time()
    if os.path.exists(dst): continue
    if not os.path.exists(f): # directions from 1,500 sentences of the learning readers
        k = np.random.default_rng(3).permutation(len(Q))[:1500]; X, _ = run([Q[i] for i in k], None, None); mu, sd = X.mean(0), X.std(0) + 1e-6; e, V = np.linalg.eigh(np.cov(((X - mu) / sd).T)); e, V = e[::-1], V[:, ::-1]; print('kept', e[:K].sum() / e.sum(), e[:192].sum() / e.sum()); np.savez(f, m=mu, s=sd, V=(V[:, :K] / e[:K] ** .25).astype(np.float32))
    B = dict(np.load(f)); use = None
    if PART < 1 and n.startswith('tr'): w = np.concatenate([[q['reader']] * len(q['words']) for q in Q]); use = np.array([zlib.crc32(r.encode()) % 1000 < 1000 * PART for r in w])
    Y, c = run(Q, use, B); np.save(dst, Y.astype(np.float16)); print(mode, n, len(Q), 'sentences; words without an output', int((c == 0).sum()), '%.0f s' % (time.time() - t), flush=True)
