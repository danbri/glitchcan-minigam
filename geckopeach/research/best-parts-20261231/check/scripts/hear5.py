"""What five recognisers hear in the new noises of noise.py.   python3 hear5.py <noise3.npz> <out.json> <name>=<folder with <noise>/<id>.wav> ...        out: name -> id -> cell -> [Whisper small.en, Parakeet, Zipformer, Moonshine, HuBERT with CTC]
Cells: <kind>_<noise of the engine>, 0 dB, each kind with two noises of the engine; HuBERT hears nothing at 0 dB (98 % wrong), so it is in the noise only with HUBERT_TOO=1 and never in the table. clear. The same piece of noise for the same sentence and cell in each form. What is there is not made again. KINDS, LEVEL_DB: others. MINUTES: stops after so many.
python3 hear5.py table <out.json> <texts.json> <form-base,form-base,...>      wrong words, %, and paired differences (standard error over the texts)"""
import glob, json, os, re, sys, time, zlib, numpy as np; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../../../natural-20261222/ear/scripts', H + '/../../../clear-words-20261231/scripts']
NAMES = ['Whisper', 'Parakeet', 'Zipformer', 'Moonshine', 'HuBERT']
if sys.argv[1] == 'table':
    from words import clean, align; J, T, pairs = json.load(open(sys.argv[2])), json.load(open(sys.argv[3])), [p.split('-') for p in sys.argv[4].split(',')]; forms = list(dict.fromkeys(b for p in pairs for b in p[::-1])); ids = [i for i in T if all(i in J[n] for n in forms)]; C = sorted(set.intersection(*[set(J[n][i]) for n in forms for i in ids])); w = np.array([len(clean(T[i])) for i in ids])
    def join(t, h):  # two words that a recogniser writes as one are not wrong
        n, m = len(t), len(h); D = np.full((n + 1, m + 1), 99); D[:, 0] = range(n + 1); D[0] = range(m + 1)
        for i in range(1, n + 1):
            for j in range(1, m + 1): D[i, j] = min(D[i - 1, j - 1] + (t[i - 1] != h[j - 1]), D[i - 1, j] + 1, D[i, j - 1] + 1, D[i - 2, j - 1] if i > 1 and t[i - 2] + t[i - 1] == h[j - 1] else 99, D[i - 1, j - 2] if j > 1 and h[j - 2] + h[j - 1] == t[i - 1] else 99)
        return min(D[n, m], n)
    R = {n: np.array([[[join(clean(T[i]), clean(h or '')) for h in J[n][i][c]] for c in C] for i in ids], float) for n in forms}; noisy = [k for k, c in enumerate(C) if c != 'clear']; A = range(4)
    Q = [('noise, four', noisy, A), ('two new', noisy, (2, 3))] + [(NAMES[r], noisy, (r,)) for r in A] + [(k, [j for j in noisy if C[j].startswith(k)], A) for k in dict.fromkeys(c.split('_')[0] for c in C if c != 'clear')] + [('clear', [C.index('clear')], A)] * ('clear' in C)
    P = lambda n, k, r: R[n][:, k][:, :, list(r)].mean((1, 2)); print(len(ids), 'texts,', w.sum(), 'words,', len(noisy), 'cells\n| form | ' + ' | '.join(q[0] for q in Q) + ' |\n|---|' + '---|' * len(Q))
    for n in forms: print(f'| {n} | ' + ' | '.join('%.1f' % (100 * P(n, k, r).sum() / w.sum()) for _, k, r in Q) + ' |')
    for a, b in pairs: print(f'| {a} - {b} | ' + ' | '.join('%+.1f (%.1f)' % (100 * d.sum() / w.sum(), 100 * d.std(ddof=1) / len(d) ** .5 / w.mean()) for d in (P(a, k, r) - P(b, k, r) for _, k, r in Q)) + ' |')
    sys.exit()
import soundfile as sf, onnxruntime as ort, sherpa_onnx, ctranslate2; from norm import norm, LEVEL; from faster_whisper import WhisperModel; from faster_whisper.tokenizer import Tokenizer
nz, out, *names = sys.argv[1:]; Z = np.load(nz); J = json.load(open(out)) if os.path.exists(out) else {}; end = time.time() + 60 * float(os.environ.get('MINUTES', 28)); KINDS = os.environ.get('KINDS', 'crowd,shape,beat,white').split(','); DB = float(os.environ.get('LEVEL_DB', 0)); HUB = 'HUBERT_TOO' in os.environ; h = lambda m: glob.glob(os.path.expanduser(f'~/.cache/huggingface/hub/{m}/snapshots/*/'))[0]
w = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=2); tk = Tokenizer(w.hf_tokenizer, False); prompt = [tk.sot, tk.no_timestamps]; T = 1000
def whisper(X): F = np.stack([(lambda f: np.pad(f, ((0, 0), (0, max(0, T - f.shape[1]))))[:, :T])(w.feature_extractor(np.r_[x, np.zeros(160 * T - len(x), np.float32)])) for x in X]); r = w.model.generate(ctranslate2.StorageView.from_array(np.ascontiguousarray(F.astype(np.float32))), [prompt] * len(X), beam_size=5, max_length=48, suppress_blank=True, suppress_tokens=[-1]); return [tk.decode([t for t in q.sequences_ids[0] if t < tk.eot]).strip() for q in r]
p = h('models--csukuangfj--sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8'); z = h('models--k2-fsa--sherpa-onnx-zipformer-gigaspeech-2023-12-12'); m = h('models--csukuangfj--sherpa-onnx-moonshine-base-en-int8'); O = sherpa_onnx.OfflineRecognizer
S = [O.from_transducer(encoder=p + 'encoder.int8.onnx', decoder=p + 'decoder.int8.onnx', joiner=p + 'joiner.int8.onnx', tokens=p + 'tokens.txt', num_threads=2, model_type='nemo_transducer'), O.from_transducer(encoder=z + 'encoder-epoch-30-avg-1.int8.onnx', decoder=z + 'decoder-epoch-30-avg-1.int8.onnx', joiner=z + 'joiner-epoch-30-avg-1.int8.onnx', tokens=z + 'tokens.txt', num_threads=2),
     O.from_moonshine(preprocessor=m + 'preprocess.onnx', encoder=m + 'encode.int8.onnx', uncached_decoder=m + 'uncached_decode.int8.onnx', cached_decoder=m + 'cached_decode.int8.onnx', tokens=m + 'tokens.txt', num_threads=2)]
def sherpa(r, X): q = [r.create_stream() for _ in X]; [s.accept_waveform(16000, x) for s, x in zip(q, X)]; r.decode_streams(q); return [s.result.text.strip() for s in q]
o_ = ort.SessionOptions(); o_.intra_op_num_threads = 2; B = ort.InferenceSession(h('models--Xenova--hubert-large-ls960-ft') + 'onnx/model_quantized.onnx', o_, providers=['CPUExecutionProvider']); V = '<pad> <s> </s> <unk> | E T A O N I H S R D L U M W C F G Y P B V K \' X J Q Z'.split()
def hubert(x): x = (x - x.mean()) / (x.std() + 1e-7); y = B.run(None, {B.get_inputs()[0].name: x[None].astype(np.float32)})[0][0].argmax(-1); return ''.join(V[k] for k, q in zip(y, [-1, *y[:-1]]) if k != q and k > 3).replace('|', ' ').strip()
def mix(x, i, c):
    if c == 'clear': return x
    n = Z[c.split('_')[0]]; at = zlib.crc32(f'{i} {c} check'.encode()) % (len(n) - 20 * 16000); return (.4 * (x + LEVEL * 10 ** (-DB / 20) * n[at:at + len(x)])).astype(np.float32)
for a in names:
    n, d = a.split('=', 1); o = J.setdefault(n, {}); N = sorted((s for s in os.listdir(d) if s.isdigit()), key=int); t0 = time.time(); made = 0; CELLS = [f'{k}_{N[(j + m_) % len(N)]}' for j, k in enumerate(KINDS) for m_ in (0, 1)] + ['clear']
    for i in sorted(f[:-4] for f in os.listdir(f'{d}/{N[0]}') if f.endswith('.wav')):
        r = o.setdefault(i, {}); c_ = [c for c in CELLS if c not in r]
        if not c_: continue
        if time.time() > end: json.dump(J, open(out, 'w'), indent=0); print('time is over', n, i); sys.exit(3)
        K = {s: norm(*sf.read(f'{d}/{s}/{i}.wav'), 1) for s in N}; X = [mix(K[N[0] if c == 'clear' else c.split('_')[1]], i, c) for c in c_]; A = [sum((whisper(X[k:k + 8]) for k in range(0, len(X), 8)), []), *(sherpa(s, X) for s in S), [hubert(x) if HUB or c == 'clear' else None for x, c in zip(X, c_)]]; made += len(X)
        for k, c in enumerate(c_): r[c] = [a_[k] for a_ in A]
    json.dump(J, open(out, 'w'), indent=0, sort_keys=True); print(n, made, 'sounds, %.2f s for each |' % ((time.time() - t0) / max(made, 1)), next(iter(o.values())).get('clear'), flush=True)
