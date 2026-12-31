"""A third recogniser: HuBERT large with CTC, greedy, no model of the language. The same cells and the same noise samples as ../../../clear-words-20261231/scripts/hear.py.   python3 ctc.py <noise.npz> <out.json> <all|zero> <name>=<folder> ...
out: name -> id -> cell -> [text]. MINUTES: stops after so many."""
import glob, json, os, sys, time, zlib, numpy as np, soundfile as sf, onnxruntime as ort; from scipy.signal import fftconvolve
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../../natural-20261222/ear/scripts'); from norm import norm, active, LEVEL
nz, out, much, *names = sys.argv[1:]; Z = np.load(nz); J = json.load(open(out)) if os.path.exists(out) else {}; end = time.time() + 60 * float(os.environ.get('MINUTES', 1e6)); K = ['many', 'white', 'pink', 'room']
CELLS = [(k, 0, 5 + (j + m) % 4) for j, k in enumerate(K) for m in (0, 1)] + ([] if much == 'zero' else [(k, q, 5 + (j + m) % 4) for q, m in ((-2, 2), (3, 3)) for j, k in enumerate(K)] + [('clear', 99, 5)])
src = open(H + '/../../../clear-words-20261231/scripts/hear.py').read(); a = src.index('def mix('); exec(src[a:src.index('for a in names')])  # the same mixing
d = glob.glob(os.path.expanduser('~/.cache/huggingface/hub/models--Xenova--hubert-large-ls960-ft/snapshots/*/'))[0]; o_ = ort.SessionOptions(); o_.intra_op_num_threads = 2; S = ort.InferenceSession(d + 'onnx/model_quantized.onnx', o_, providers=['CPUExecutionProvider']); V = '<pad> <s> </s> <unk> | E T A O N I H S R D L U M W C F G Y P B V K \' X J Q Z'.split()
def read(x): x = (x - x.mean()) / (x.std() + 1e-7); y = S.run(None, {S.get_inputs()[0].name: x[None].astype(np.float32)})[0][0].argmax(-1); return ''.join(V[k] for k, p in zip(y, [-1, *y[:-1]]) if k != p and k > 3).replace('|', ' ').strip()
for a in names:
    n, d = a.split('=', 1); o = J.setdefault(n, {}); t0 = time.time(); made = 0
    for i in sorted(os.path.basename(f)[:-4] for f in glob.glob(f'{d}/5/*.wav')):
        r = o.setdefault(i, {}); C = [c for c in CELLS if '%s_%g_%d' % c not in r]
        if not C: continue
        if time.time() > end: json.dump(J, open(out, 'w'), indent=0); print('time is over', n, i); sys.exit(3)
        X = {s: norm(*sf.read(f'{d}/{s}/{i}.wav'), 1) for s in {c[2] for c in C}}
        for c in C: r['%s_%g_%d' % c] = [read(mix(X[c[2]], i, c))]; made += 1
    json.dump(J, open(out, 'w'), indent=0, sort_keys=True); print(n, made, 'sounds, %.2f s for each' % ((time.time() - t0) / max(made, 1)), '|', next(iter(o.values())).get('clear_99_5'), flush=True)
