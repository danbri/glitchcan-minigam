"""Words in clear speech and in noise at 0 dB (each sound has the same loudness first), four recognisers; after questions2-20261231/check/scripts/hear.py.   python3 hear.py <noise.npz,noise.npz> <out.json> <texts.json> <out of say.mjs> <form,form>"""
import glob, json, os, sys, zlib, numpy as np, soundfile as sf, sherpa_onnx, ctranslate2; from faster_whisper import WhisperModel; from faster_whisper.tokenizer import Tokenizer
nz, out, texts, d, forms = sys.argv[1:]; Z = {k: v for f in nz.split(',') for k, v in np.load(f).items()}; T = json.load(open(texts)); J = json.load(open(out)) if os.path.exists(out) else {}; h = lambda m: glob.glob(os.path.expanduser(f'~/.cache/huggingface/hub/{m}/snapshots/*/'))[0]
w = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=1); p = h('models--csukuangfj--sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8'); z = h('models--k2-fsa--sherpa-onnx-zipformer-gigaspeech-2023-12-12'); m = h('models--csukuangfj--sherpa-onnx-moonshine-base-en-int8'); O = sherpa_onnx.OfflineRecognizer
S = [O.from_transducer(encoder=p + 'encoder.int8.onnx', decoder=p + 'decoder.int8.onnx', joiner=p + 'joiner.int8.onnx', tokens=p + 'tokens.txt', num_threads=1, model_type='nemo_transducer'), O.from_transducer(encoder=z + 'encoder-epoch-30-avg-1.int8.onnx', decoder=z + 'decoder-epoch-30-avg-1.int8.onnx', joiner=z + 'joiner-epoch-30-avg-1.int8.onnx', tokens=z + 'tokens.txt', num_threads=1),
     O.from_moonshine(preprocessor=m + 'preprocess.onnx', encoder=m + 'encode.int8.onnx', uncached_decoder=m + 'uncached_decode.int8.onnx', cached_decoder=m + 'cached_decode.int8.onnx', tokens=m + 'tokens.txt', num_threads=1)]
tk = Tokenizer(w.hf_tokenizer, False); prompt = [tk.sot, tk.no_timestamps]
def whisper(X, n=600): F = np.stack([(lambda f: np.pad(f, ((0, 0), (0, max(0, n - f.shape[1]))))[:, :n])(w.feature_extractor(np.r_[x, np.zeros(max(0, 160 * n - len(x)), np.float32)])) for x in X]); r = w.model.generate(ctranslate2.StorageView.from_array(np.ascontiguousarray(F.astype(np.float32))), [prompt] * len(X), beam_size=5, max_length=48, suppress_blank=True, suppress_tokens=[-1]); return [tk.decode([t for t in q.sequences_ids[0] if t < tk.eot]).strip() for q in r]
def sherpa(r, X): q = [r.create_stream() for _ in X]; [s.accept_waveform(16000, x) for s, x in zip(q, X)]; r.decode_streams(q); return [s.result.text.strip() for s in q]
power = lambda x: np.mean(x[np.convolve(x ** 2, np.ones(800) / 800, 'same') > np.convolve(x ** 2, np.ones(800) / 800, 'same').max() / 300] ** 2) ** .5
CELLS = [(k, 5 + n % 2) for n, k in enumerate(Z)] + [('clear', 5), ('clear', 6)]; FIRST = os.environ.get('FIRST', '').split(',') # only these texts
for a in forms.split(','):
    o = J.setdefault(a, {})
    for i in T:
        if i in o or FIRST != [''] and i not in FIRST: continue
        X = []
        for k, e in CELLS:
            x = sf.read(f'{d}/{a}/{e}/{i}.wav')[0].astype(np.float32); y = np.r_[np.zeros(4800), x / power(x), np.zeros(4800)]
            if k != 'clear': at = zlib.crc32(f'{i} {k} {e}'.encode()) % (len(Z[k]) - len(y)); y = y + Z[k][at:at + len(y)]
            X.append((.06 * y).astype(np.float32))
        A = [whisper(X), *(sherpa(s, X) for s in S)]; o[i] = {f'{k}_{e}': [b[j] for b in A] for j, (k, e) in enumerate(CELLS)}
        json.dump(J, open(out, 'w'), indent=0)
    print(a, len(o), flush=True)
