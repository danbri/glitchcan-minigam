"""Two recognisers more: Zipformer (GigaSpeech) and Moonshine base. The same cells and the same noise samples as ../../../clear-words-20261231/scripts/hear.py.   python3 more.py <noise.npz> <out.json> <all|zero> <name>=<folder> ...
out: name -> id -> cell -> [Zipformer, Moonshine]. MINUTES: stops after so many."""
import glob, json, os, sys, time, zlib, numpy as np, soundfile as sf; from scipy.signal import fftconvolve
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../../natural-20261222/ear/scripts'); from norm import norm, active, LEVEL
nz, out, much, *names = sys.argv[1:]; Z = np.load(nz); J = json.load(open(out)) if os.path.exists(out) else {}; end = time.time() + 60 * float(os.environ.get('MINUTES', 1e6)); K = ['many', 'white', 'pink', 'room']
CELLS = [(k, 0, 5 + (j + m) % 4) for j, k in enumerate(K) for m in (0, 1)] + ([] if much == 'zero' else [(k, q, 5 + (j + m) % 4) for q, m in ((-2, 2), (3, 3)) for j, k in enumerate(K)] + [('clear', 99, 5)])
src = open(H + '/../../../clear-words-20261231/scripts/hear.py').read(); a = src.index('def mix('); exec(src[a:src.index('for a in names')])  # the same mixing
import sherpa_onnx; hub = os.path.expanduser('~/.cache/huggingface/hub/models--'); z = glob.glob(hub + 'k2-fsa--sherpa-onnx-zipformer-gigaspeech-2023-12-12/snapshots/*/')[0]; m = glob.glob(hub + 'csukuangfj--sherpa-onnx-moonshine-base-en-int8/snapshots/*/')[0]
ZI = sherpa_onnx.OfflineRecognizer.from_transducer(encoder=glob.glob(z + 'encoder*.int8.onnx')[0], decoder=glob.glob(z + 'decoder*.onnx')[0], joiner=glob.glob(z + 'joiner*.int8.onnx')[0], tokens=z + 'tokens.txt', num_threads=2)
MO = sherpa_onnx.OfflineRecognizer.from_moonshine(preprocessor=m + 'preprocess.onnx', encoder=m + 'encode.int8.onnx', uncached_decoder=m + 'uncached_decode.int8.onnx', cached_decoder=m + 'cached_decode.int8.onnx', tokens=m + 'tokens.txt', num_threads=2)
def one(r, x): s = r.create_stream(); s.accept_waveform(16000, x); r.decode_stream(s); return s.result.text.strip()
for a in names:
    n, d = a.split('=', 1); o = J.setdefault(n, {}); t0 = time.time(); made = 0
    for i in sorted(os.path.basename(f)[:-4] for f in glob.glob(f'{d}/5/*.wav')):
        r = o.setdefault(i, {}); C = [c for c in CELLS if '%s_%g_%d' % c not in r]
        if not C: continue
        if time.time() > end: json.dump(J, open(out, 'w'), indent=0); print('time is over', n, i); sys.exit(3)
        X = {s: norm(*sf.read(f'{d}/{s}/{i}.wav'), 1) for s in {c[2] for c in C}}
        for c in C: r['%s_%g_%d' % c] = (lambda x: [one(ZI, x), one(MO, x)])(mix(X[c[2]], i, c)); made += 1
    json.dump(J, open(out, 'w'), indent=0, sort_keys=True); print(n, made, 'sounds, %.2f s for each' % ((time.time() - t0) / max(made, 1)), '|', next(iter(o.values())).get('clear_99_5'), flush=True)
