"""Existing open measures on <work>/norm.   judges.py <repo> <work dir> <judge> [threads] [glob of systems]  -> <work>/score/<judge>.json {"system/id": {name: value}}, seconds per second in the log.
Only the 24 sentences that the faults have, and 12 of them for the faults and cheats. Judges: utmos dnsmos (harness/mos.py), scoreq (synthetic, no reference), aes (Audiobox aesthetics, int8), aasist (ASVspoof 2019), dfv2 (wav2vec2 deepfake classifier)"""
import glob, json, os, sys, time
import numpy as np, onnxruntime as ort, soundfile as sf
R, W, J = sys.argv[1:4]; th = int(sys.argv[4]) if len(sys.argv) > 4 else 1; sys.path.insert(0, R + '/geckopeach')
def sess(p): o = ort.SessionOptions(); o.intra_op_num_threads = th; o.inter_op_num_threads = 1; return ort.InferenceSession(p, o, providers=['CPUExecutionProvider'])
if J in ('utmos', 'dnsmos'):
    from harness import mos; m = mos.get('utmos22' if J == 'utmos' else 'dnsmos-ovrl', th); f = lambda x: {k: float(v) for k, v in (m.scores(mos.level(x)) if J == 'dnsmos' else {'utmos22': m.score(x)}).items()}
elif J == 'scoreq': s = sess(W + '/m/scoreq-syn.onnx'); n = s.get_inputs()[0].name; f = lambda x: {'scoreq': float(np.ravel(s.run(None, {n: x[None, None]})[0])[0])}
elif J == 'aes': s = sess(W + '/m/audiobox-aesthetics-onnx-aes.int8.onnx'); f = lambda x: dict(zip(('aes-CE', 'aes-CU', 'aes-PC', 'aes-PQ'), (s.run(None, {'wav': x[None, None]})[0][0] * [1.93029, 1.75669, 1.86637, 1.51466] + [5.06865, 5.73633, 3.18591, 6.57505]).tolist()))
elif J == 'dfv2': s = sess(W + '/m/dfv2.onnx'); n = s.get_inputs()[0].name; f = lambda x: {'dfv2': float(np.diff(s.run(None, {n: ((x - x.mean()) / x.std())[None]})[0][0])[0])}
elif J == 'aasist':
    s = sess(W + '/m/aasist.onnx'); n = s.get_inputs()[0].name
    def f(x): x = np.tile(x, 64600 // len(x) + 1)[:64600]; o = [np.ravel(v) for v in s.run(None, {n: x[None]})]; return {'aasist': float(o[-1][-1])}
p = f'{W}/score/{J}.json'; os.makedirs(W + '/score', exist_ok=True); D = json.load(open(p)) if os.path.exists(p) else {}; t = time.process_time(); d = 0; k = 0
S = [x['id'] for x in json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/../sentences.json'))]; SUB = set(sorted(S[1::5] + S[3::5])[:24]) | {'%02d' % k for k in range(24)}; HALF = set(sorted(SUB)[24::2])
G = sys.argv[5] if len(sys.argv) > 5 else ''   # for example 'swap-*': all clips of these systems only
for w in sorted(glob.glob(W + '/norm/' + (G or '*') + '/*.wav')):
    q = '/'.join(w.split('/')[-2:])[:-4]
    if q in D or not G and ('swap-' in q or 'fresh-' in q or q.split('/')[1] not in (HALF if '+' in q else SUB)): continue
    x, _ = sf.read(w, dtype='float32'); D[q] = f(x); d += len(x) / 16000; k += 1
    if k % 50 == 0: json.dump(D, open(p, 'w')); print(J, k, 'CPU s per s of speech', round((time.process_time() - t) / d, 3), flush=True)
json.dump(D, open(p, 'w')); print(J, 'done', len(D), 'CPU s per s of speech', round((time.process_time() - t) / max(d, 1), 3), flush=True)
