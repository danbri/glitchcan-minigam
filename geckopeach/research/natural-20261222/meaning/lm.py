"""What two open language models say about each word.   python3 lm.py <front.json>[,<front.json>...] <out.pkl> [--ids split:train,V]
front.json: {id: {text, w: [{t}]}} (../pros/front.mjs). out: {sentence without the speaker, or id: dict(w words, gpt, ent, bert (nats, one value a word), v [words, 3 layers, 768])}
gpt: -ln p(word | the words before it); ent: entropy of GPT-2 before the word; bert: -ln p(word | all other words), all pieces of the word hidden. Vectors: mean of the pieces, layers 4, 8, 12 of BERT."""
import sys, json, pickle, os, numpy as np, onnx, onnxruntime as ort
from tokenizers import Tokenizer
L = '/home/user/wt-diff-dl/meaning/lm/'; LAY = (3, 7, 11)
so = ort.SessionOptions(); so.intra_op_num_threads = 2
def sessions():
    g = ort.InferenceSession(L + 'gpt2/decoder_model.onnx', so); p = L + 'bert/layers.onnx'
    if not os.path.exists(p):
        m = onnx.load(L + 'bert/model.onnx'); m.graph.output.extend([onnx.helper.make_tensor_value_info(f'/bert/encoder/layer.{k}/output/LayerNorm/Add_1_output_0', 1, None) for k in LAY]); onnx.save(m, p)
    return g, Tokenizer.from_file(L + 'gpt2/tokenizer.json'), ort.InferenceSession(p, so), Tokenizer.from_file(L + 'bert/tokenizer.json')
def lse(x): m = x.max(-1, keepdims=True); return x - m - np.log(np.exp(x - m).sum(-1, keepdims=True))
def spans(text, words):
    o = []; a = 0; low = text.lower()
    for w in words:
        k = low.find(w.lower(), a)
        if k < 0: raise ValueError((text, w))
        o.append((k, k + len(w))); a = k + len(w)
    return o
def look(S, text, words):
    g, tg, b, tb = S; sp = spans(text, words); own = lambda off: [next((k for k, (a, z) in enumerate(sp) if x < z and y > a and y > x), -1) for x, y in off]
    e = tg.encode(text); ids = np.array([[50256] + e.ids]); lp = lse(g.run(['logits'], dict(input_ids=ids, attention_mask=np.ones_like(ids)))[0][0].astype(np.float64)); H = -(np.exp(lp) * lp).sum(-1); W = np.array(own(e.offsets)); n = len(words); s = np.zeros(n); h = np.zeros(n)
    for j, k in enumerate(W):
        if k >= 0: s[k] -= lp[j, e.ids[j]]; h[k] = h[k] or H[j]
    e = tb.encode(text); tok = np.array(e.ids); W = np.array(own(e.offsets)); m = np.array([[1] * len(tok)] * (n + 1)); I = np.stack([tok] + [np.where(W == k, 103, tok) for k in range(n)]); o = b.run(None, dict(input_ids=I, attention_mask=m, token_type_ids=m * 0)); q = lse(o[0].astype(np.float64)); bs = np.array([-q[k + 1, np.where(W == k)[0], tok[W == k]].sum() for k in range(n)])
    return dict(w=words, gpt=s.astype(np.float32), ent=h.astype(np.float32), bert=bs.astype(np.float32), v=np.stack([[v[0][W == k].mean(0) for v in o[1:]] for k in range(n)]).astype(np.float32))
if __name__ == '__main__':
    S = sessions(); o = {}
    for p in sys.argv[1].split(','):
        for i, f in json.load(open(p)).items():
            k = i[4:] if i[:4] in ('bdl-', 'rms-', 'slt-', 'clb-') else i
            if k in o: continue
            try: o[k] = look(S, f['text'], [w['t'] for w in f['w']])
            except ValueError as e: print('not found', e, flush=True); o[k] = look(S, ' '.join(w['t'] for w in f['w']), [w['t'] for w in f['w']])
            if len(o) % 200 == 0: print(len(o), flush=True)
    pickle.dump(o, open(sys.argv[2], 'wb')); print(len(o), 'sentences', sum(len(v['w']) for v in o.values()), 'words'); k = list(o)[3]; print([(w, round(float(a), 1), round(float(b), 1), round(float(c), 1)) for w, a, b, c in zip(o[k]['w'], o[k]['gpt'], o[k]['bert'], o[k]['ent'])])
