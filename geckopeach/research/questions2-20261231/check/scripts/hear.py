"""F of ../../check.md: words in noise.   python3 hear.py <noise.npz> <out.json> <texts.json> <folder of say.mjs> <group letters> <person,person>
fixed_<noise>_<dB>: the noise has a fixed loudness: so many dB under the usual sentence of the LIVE person (middle over the statements of 4 words or more; the same amplification for new, live and older). same_<noise>_0: each sound has the same loudness first. Four recognisers, as hear5.py of ../../../best-parts-20261231/check/scripts. Noise 3 of the engine for the even, 4 for the odd texts."""
import glob, json, os, sys, time, zlib, numpy as np, soundfile as sf, sherpa_onnx; H = os.path.dirname(os.path.abspath(__file__)); import ctranslate2; from faster_whisper import WhisperModel; from faster_whisper.tokenizer import Tokenizer
nz, out, texts, d, groups, persons = sys.argv[1:]; Z = np.load(nz); T = json.load(open(texts)); J = json.load(open(out)) if os.path.exists(out) else {}; h = lambda m: glob.glob(os.path.expanduser(f'~/.cache/huggingface/hub/{m}/snapshots/*/'))[0]
w = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=1); p = h('models--csukuangfj--sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8'); z = h('models--k2-fsa--sherpa-onnx-zipformer-gigaspeech-2023-12-12'); m = h('models--csukuangfj--sherpa-onnx-moonshine-base-en-int8'); O = sherpa_onnx.OfflineRecognizer
S = [O.from_transducer(encoder=p + 'encoder.int8.onnx', decoder=p + 'decoder.int8.onnx', joiner=p + 'joiner.int8.onnx', tokens=p + 'tokens.txt', num_threads=1, model_type='nemo_transducer'), O.from_transducer(encoder=z + 'encoder-epoch-30-avg-1.int8.onnx', decoder=z + 'decoder-epoch-30-avg-1.int8.onnx', joiner=z + 'joiner-epoch-30-avg-1.int8.onnx', tokens=z + 'tokens.txt', num_threads=1),
     O.from_moonshine(preprocessor=m + 'preprocess.onnx', encoder=m + 'encode.int8.onnx', uncached_decoder=m + 'uncached_decode.int8.onnx', cached_decoder=m + 'cached_decode.int8.onnx', tokens=m + 'tokens.txt', num_threads=1)]
tk = Tokenizer(w.hf_tokenizer, False); prompt = [tk.sot, tk.no_timestamps]  # as hear5.py, with a window of 5 s
def whisper(X, n=500): F = np.stack([(lambda f: np.pad(f, ((0, 0), (0, max(0, n - f.shape[1]))))[:, :n])(w.feature_extractor(np.r_[x, np.zeros(max(0, 160 * n - len(x)), np.float32)])) for x in X]); r = w.model.generate(ctranslate2.StorageView.from_array(np.ascontiguousarray(F.astype(np.float32))), [prompt] * len(X), beam_size=5, max_length=32, suppress_blank=True, suppress_tokens=[-1]); return [tk.decode([t for t in q.sequences_ids[0] if t < tk.eot]).strip() for q in r]
def sherpa(r, X): q = [r.create_stream() for _ in X]; [s.accept_waveform(16000, x) for s, x in zip(q, X)]; r.decode_streams(q); return [s.result.text.strip() for s in q]
power = lambda x: np.mean(x[np.convolve(x ** 2, np.ones(800) / 800, 'same') > np.convolve(x ** 2, np.ones(800) / 800, 'same').max() / 300] ** 2) ** .5
CELLS = [('fixed', k, s) for k in Z for s in (0, 6)] + [('same', k, 0) for k in Z] + [('clear', '', 0)]; LIVE = dict(w='womanask', m='manask')
raw = lambda p, i: b''.join(open(f'{d}/{p}/{k}/{i}.wav', 'rb').read() for k in (3, 4)); changed = lambda i: any(raw(q, i) != raw(LIVE[q[0]], i) for q in persons.split(','))  # only texts that differ for one of the persons
for a in sorted(persons.split(','), key=lambda p: p not in LIVE.values()):
    base = np.median([power(sf.read(f'{d}/{LIVE[a[0]]}/3/{i}.wav')[0]) for i in T if i[0] == 's' and len(T[i].split()) > 3]); o = J.setdefault(a, {}); t0 = time.time()
    for n, i in enumerate(T):
        if i[0] not in groups or i in o or not changed(i): continue
        if a != LIVE[a[0]] and raw(a, i) == raw(LIVE[a[0]], i): o[i] = J[LIVE[a[0]]][i]; continue
        x = sf.read(f'{d}/{a}/{3 + n % 2}/{i}.wav')[0].astype(np.float32); X = []
        for c, k, s in CELLS:
            y = x / (base if c != 'same' else power(x)); y = np.r_[np.zeros(4800), y, np.zeros(4800)]
            if c != 'clear': at = zlib.crc32(f'{i} {k} {s}'.encode()) % (len(Z[k]) - len(y)); y = y + 10 ** (-s / 20) * Z[k][at:at + len(y)]
            X.append((.06 * y).astype(np.float32))
        A = [whisper(X), *(sherpa(s, X) for s in S)]; o[i] = {'_'.join(map(str, c)).strip('_'): [b[j] for b in A] for j, c in enumerate(CELLS)}
        json.dump(J, open(out, 'w'), indent=0)
    print(a, len(o), 'texts %.0f s' % (time.time() - t0), flush=True)
