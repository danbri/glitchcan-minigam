"""What two recognisers hear in fixed noises.   python3 hear.py <noise.npz> <out.json> <all|zero> <name>=<folder of say.mjs with <noise>/<id>.wav> ...
Cells: clear; <kind>_<dB>_<noise of the engine>, kinds many white pink room. zero: only the 8 cells at 0 dB. The same samples of noise for the same sentence and cell in each form. out: name -> id -> cell -> [Whisper small.en, Parakeet TDT 0.6B v2]. What is there is not made again. MINUTES: stops after so many. CELLS=many_0_5,pink_0_6,clear_99_5: other cells."""
import glob, json, os, sys, time, zlib, numpy as np, soundfile as sf; from scipy.signal import fftconvolve
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../natural-20261222/ear/scripts'); from norm import norm, active, LEVEL
nz, out, much, *names = sys.argv[1:]; Z = np.load(nz); J = json.load(open(out)) if os.path.exists(out) else {}; end = time.time() + 60 * float(os.environ.get('MINUTES', 1e6)); K = ['many', 'white', 'pink', 'room']
CELLS = [(k, 0, 5 + (j + m) % 4) for j, k in enumerate(K) for m in (0, 1)] + ([] if much == 'zero' else [(k, q, 5 + (j + m) % 4) for q, m in ((-2, 2), (3, 3)) for j, k in enumerate(K)] + [('clear', 99, 5)])
if 'CELLS' in os.environ: CELLS = [(k, int(q), int(s)) for k, q, s in (c.split('_') for c in os.environ['CELLS'].split(','))]
from faster_whisper import WhisperModel; from faster_whisper.tokenizer import Tokenizer; import ctranslate2, sherpa_onnx
w = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=2); tk = Tokenizer(w.hf_tokenizer, False); prompt = [tk.sot, tk.no_timestamps]
h = glob.glob(os.path.expanduser('~/.cache/huggingface/hub/models--csukuangfj--sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8/snapshots/*/'))[0]
p = sherpa_onnx.OfflineRecognizer.from_transducer(encoder=h + 'encoder.int8.onnx', decoder=h + 'decoder.int8.onnx', joiner=h + 'joiner.int8.onnx', tokens=h + 'tokens.txt', num_threads=2, model_type='nemo_transducer')
T = 1000  # Whisper looks at 10 s, not 30: 7 times faster, and no sentence is longer than 7 s
def whisper(X):
    assert max(map(len, X)) < 160 * T - 16000; F = np.stack([(lambda f: np.pad(f, ((0, 0), (0, max(0, T - f.shape[1]))))[:, :T])(w.feature_extractor(np.r_[x, np.zeros(160 * T - len(x), np.float32)])) for x in X]); r = w.model.generate(ctranslate2.StorageView.from_array(np.ascontiguousarray(F.astype(np.float32))), [prompt] * len(X), beam_size=5, max_length=48, suppress_blank=True, suppress_tokens=[-1]); return [tk.decode([t for t in q.sequences_ids[0] if t < tk.eot]).strip() for q in r]
def parakeet(X):
    S = [p.create_stream() for _ in X]; [s.accept_waveform(16000, x) for s, x in zip(S, X)]; p.decode_streams(S); return [s.result.text.strip() for s in S]
def mix(x, i, c):
    k, q, _ = c
    if k == 'clear': return x
    x = x.astype(float)
    if k == 'room': x = fftconvolve(x, Z['echo']); x *= LEVEL / active(x)[1]
    n = Z['speech' if k == 'room' else k]; at = zlib.crc32(f'{i} {c}'.encode()) % (len(n) - 20 * 16000); return (.4 * (x + LEVEL * 10 ** (-q / 20) * n[at:at + len(x)])).astype(np.float32)
for a in names:
    n, d = a.split('=', 1); o = J.setdefault(n, {}); t0 = time.time(); made = 0; tw = 0.
    for i in sorted(os.path.basename(f)[:-4] for f in glob.glob(f'{d}/5/*.wav')):
        r = o.setdefault(i, {}); C = [c for c in CELLS if '%s_%g_%d' % c not in r]
        if not C: continue
        if time.time() > end: json.dump(J, open(out, 'w'), indent=0); print('time is over', n, i); sys.exit(3)
        V = {s: norm(*sf.read(f'{d}/{s}/{i}.wav'), 1) for s in {c[2] for c in C}}; X = [mix(V[c[2]], i, c) for c in C]; t1 = time.time(); A = sum((whisper(X[m:m + 8]) for m in range(0, len(X), 8)), []); tw += time.time() - t1; B = parakeet(X); made += len(X)
        for c, u, v in zip(C, A, B): r['%s_%g_%d' % c] = [u, v]
    json.dump(J, open(out, 'w'), indent=0, sort_keys=True); print(n, made, 'sounds, %.2f s for each, Whisper %.2f' % ((time.time() - t0) / max(made, 1), tw / max(made, 1)), flush=True)
