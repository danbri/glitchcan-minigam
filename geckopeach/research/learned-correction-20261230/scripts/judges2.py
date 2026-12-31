"""Two judges that no choice of the learned correction used: SCOREQ for synthetic speech (no reference) and DistillMOS, both ONNX.   python3 judges2.py <scores.json> <name>=<folder of apply.py> ...   (SCOREQ, DISTILL = files; HOWTO=norm|high|narrow: common preparation, floor at -35 dB, band 300 to 3400 Hz)
With HOWTO=high or narrow it gives UTMOS22 and NISQA-TTS in place of the two. The table: score.py <scores.json> table."""
import json, os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../../part-of-the-engine-20261230/scripts']
import numpy as np, soundfile as sf, onnxruntime as ort; import judges, norm as NM; from norm import norm; from harness.mos import level; from scipy.signal import firwin, fftconvolve
f, *names = sys.argv[1:]; J = json.load(open(f)) if os.path.exists(f) else {}; HOW = os.environ.get('HOWTO', 'norm'); SIGN = float(os.environ.get('SIGN', 1))
def ses(p): o = ort.SessionOptions(); o.intra_op_num_threads = 2; return ort.InferenceSession(p, o, providers=['CPUExecutionProvider'])
if HOW == 'norm' and SIGN > 0:
    SQ, DM = ses(os.environ['SCOREQ']), ses(os.environ['DISTILL']); SN = SQ.get_inputs()[0].name
    def scoreq(X): return [float(np.ravel(SQ.run(None, {SN: level(np.pad(x, (0, -len(x) % 320)))[None, None].astype(np.float32)})[0])[0]) for x in X]
    def distill(X):
        o = []
        for x in X: x = np.pad(level(x), (0, max(0, 122880 - len(x)))); v = len(x) - 122880; c = int(np.ceil(v / 16000)) + 1; o.append(float(np.mean(DM.run(None, {'wave': np.stack([x[int(t * v):int(t * v) + 122880] for t in np.linspace(0, 1, c)]).astype(np.float32)})[0])))
        return o
    M = dict(u=scoreq, q=distill)
else:
    M = dict(u=judges.Utmos(), q=judges.Nisqa())
    if HOW == 'high': NM.FLOOR = 10 ** (-35 / 20)
NAR = firwin(401, [300, 3400], pass_zero=False, fs=16000)
def ready(p, s):
    x = norm(sf.read(p)[0] * SIGN, 16000, s)
    if HOW == 'narrow': x = norm(fftconvolve(x, NAR, 'same'), 16000, s)
    return x
for a in names:
    name, d = a.split('=', 1); o = J.setdefault(name, {}); S = sorted(os.listdir(d))
    for i in sorted(x[:-4] for x in os.listdir(f'{d}/{S[0]}') if x.endswith('.wav')):
        if i in o: continue
        X = [ready(f'{d}/{s}/{i}.wav', int(s)) for s in S]; k = min(map(len, X)); X = [x[:k] for x in X]; o[i] = {m: [round(float(v), 4) for v in g(np.stack(X))] for m, g in M.items()}
    json.dump(J, open(f, 'w')); print(HOW, SIGN, name, *(f"{np.mean([np.mean(v[m]) for v in o.values()]):.3f}" for m in 'uq'), flush=True)
