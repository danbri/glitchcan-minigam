"""The three judges in groups of sounds of equal length (n, samples), 16 kHz, already prepared.
UTMOS22: ONNX, 8-bit weights in the MatMul (FLOAT=1: the full weights). NISQA-TTS: the network of where-lost-20261230/scripts/nisqa.py as ONNX. Near frame: WavLM layer 6, distance to the nearest frame of 79 readers x 100.
Environment: NISQA = nisqa_tts.tar, REF = ref.npz of where-lost score.py, WORK = folder for the two ONNX files."""
import os, sys; os.environ.setdefault('XLA_FLAGS', '--xla_cpu_multi_thread_eigen=true intra_op_parallelism_threads=2'); os.environ['JAX_PLATFORMS'] = 'cpu'; H = os.path.dirname(os.path.abspath(__file__)); G = H + '/../../..'; sys.path[:0] = [G, H + '/../../where-lost-20261230/scripts', H + '/../../natural-20261222/ear/scripts', H + '/../../natural-20261222/signal']
import numpy as np, librosa, onnx, onnxruntime as ort; from onnx import helper as h, numpy_helper as nh, TensorProto as TP
from harness.mos import _fetch, level; from norm import pink, frames_db, LEVEL, FLOOR
WORK = os.environ['WORK']
def session(f): so = ort.SessionOptions(); so.intra_op_num_threads = 2; return ort.InferenceSession(f, so, providers=['CPUExecutionProvider'])
def pieces(X, n): return [X[k:k + n] for k in range(0, len(X), n)]
class Utmos:
    def __init__(s):
        p = os.path.join(_fetch('OpenVoiceOS-Model-Exports/utmos-onnx', ['utmos22_strong.onnx']), 'utmos22_strong.onnx'); q = WORK + '/utmos-int8.onnx'
        if not os.environ.get('FLOAT') and not os.path.exists(q): from onnxruntime.quantization import quantize_dynamic, QuantType; quantize_dynamic(p, q, weight_type=QuantType.QInt8, op_types_to_quantize=['MatMul'])
        s.s = session(p if os.environ.get('FLOAT') else q)
    def __call__(s, X, n=4): return np.concatenate([s.s.run(None, {'wave': np.stack([level(x) for x in p])})[0].ravel() for p in pieces(X, n)])
def nisqa_onnx(path, out):
    from nisqa import weights; P = {k: np.asarray(v) for k, v in weights(path).items()}; N, I = [], []; m = 'cnn.model.'
    def con(n, v): I.append(nh.from_array(np.asarray(v), n)); return n
    def node(op, i, o, **a): N.append(h.make_node(op, i, [o] if isinstance(o, str) else o, **a)); return o
    def conv(k, x):
        w = P[f'{m}conv{k}.weight']; b = f'{m}bn{k}.'; y = node('Conv', [x, con(f'w{k}', w), con(f'b{k}', P[f'{m}conv{k}.bias'])], f'c{k}', auto_pad='SAME_UPPER', kernel_shape=list(w.shape[2:]))
        return node('Relu', [node('BatchNormalization', [y, con(f's{k}', P[b + 'weight']), con(f'o{k}', P[b + 'bias']), con(f'm{k}', P[b + 'running_mean']), con(f'v{k}', P[b + 'running_var'])], f'n{k}', epsilon=1e-5)], f'r{k}')
    pool = lambda x, o, p=0: node('MaxPool', [x], o, kernel_shape=[2, 2], strides=[2, 2], pads=[0, p, 0, p])
    x = pool(conv(1, 'x'), 'p1', 1); x = pool(conv(2, x), 'p2'); x = pool(conv(4, conv(3, x)), 'p3'); x = node('Flatten', [conv(6, conv(5, x))], 'fl'); x = node('Gemm', [x, con('fw', P[m + 'fc_out.weight'].T), con('fb', P[m + 'fc_out.bias'])], 'fc'); x = node('Reshape', [x, 'shape'], 'seq'); t = 'time_dependency.model.lstm.'
    def gate(q, e): v = P[t + q + '_l0' + e]; i, f, g, o = np.split(v, 4); return np.concatenate([i, o, f, g])
    Wt, R = (np.stack([gate(q, e) for e in ('', '_reverse')]) for q in ('weight_ih', 'weight_hh')); B = np.stack([np.concatenate([gate('bias_ih', e), gate('bias_hh', e)]) for e in ('', '_reverse')])
    node('LSTM', [x, con('W', Wt), con('R', R), con('B', B)], ['', 'yh'], hidden_size=128, direction='bidirectional'); x = node('Transpose', ['yh'], 'tr', perm=[1, 0, 2]); x = node('Flatten', [x], 'f2'); node('Gemm', [x, con('ow', P['pool.model.linear.weight'].T), con('ob', P['pool.model.linear.bias'])], 'mos')
    g = h.make_graph(N, 'nisqa', [h.make_tensor_value_info('x', TP.FLOAT, ['n', 1, 48, 15]), h.make_tensor_value_info('shape', TP.INT64, [3])], [h.make_tensor_value_info('mos', TP.FLOAT, ['b', 1])], I); onnx.save(h.make_model(g, opset_imports=[h.make_opsetid('', 13)], ir_version=8), out)
class Nisqa:
    def __init__(s):
        f = WORK + '/nisqa.onnx'
        if not os.path.exists(f): nisqa_onnx(os.environ['NISQA'], f)
        s.s = session(f)
    def __call__(s, X, n=8):
        o = []
        for p in pieces(X, n):
            p = np.stack([np.asarray(x, np.float64) / np.sqrt((np.asarray(x, np.float64) ** 2).mean()) * .05 for x in p]).astype(np.float32); S = librosa.feature.melspectrogram(y=p, sr=16000, n_fft=4096, hop_length=160, win_length=320, window='hann', center=True, pad_mode='reflect', power=1., n_mels=48, fmin=0., fmax=8000, htk=False, norm='slaney')
            L = np.stack([librosa.amplitude_to_db(v, ref=1., amin=1e-4, top_db=80.) for v in S]); T = L.shape[2] - 14; i = np.arange(15) + np.arange(T)[:, None]; V = L[:, :, i].transpose(2, 0, 1, 3).reshape(-1, 1, 48, 15); o.append(s.s.run(None, {'x': V.astype(np.float32), 'shape': np.array([T, len(p), -1])})[0].ravel())
        return np.concatenate(o)
class Near:
    def __init__(s):
        import jax, jax.numpy as jnp, wavlm; from huggingface_hub import hf_hub_download; jax.config.update('jax_compilation_cache_dir', os.path.expanduser('~/.cache/geckopeach-ear-jax')); s.W = wavlm.load(hf_hub_download('microsoft/wavlm-base-plus', 'pytorch_model.bin')); Z = np.load(os.environ['REF']); B = jnp.asarray(Z['wavlm6b']); bb = (B ** 2).sum(1); m, V = jnp.asarray(Z['wavlm6m']), jnp.asarray(Z['wavlm6V']); s.nf = wavlm.nframes
        def one(W, y): x = (wavlm.apply(W, y, 6)[6] - m) @ V; return jnp.sqrt(jnp.maximum(((x ** 2).sum(1)[:, None] + bb[None] - 2 * x @ B.T).min(1), 0))
        s.f = jax.jit(jax.vmap(one, (None, 0)))
    def __call__(s, X, like, n=8):
        """like: the sound that says which frames are speech"""
        N = len(like); M = (N + 15999) // 16000 * 16000; k = s.nf(N); e = frames_db(like, 320); e = e[np.minimum(np.arange(k), len(e) - 1)]; on = e > np.percentile(e, 95) - 25; tail = pink(max(M - N, 64), N)[:M - N] * LEVEL * FLOOR; o = []
        for p in pieces(X, n): p = np.stack([np.r_[x, tail] for x in p]).astype(np.float32); c = len(p); o.append(100 * np.asarray(s.f(s.W, np.pad(p, ((0, n - c), (0, 0)), mode='edge')))[:c, :k][:, on].mean(1))
        return np.concatenate(o)
if __name__ == '__main__': # test: NISQA here against the JAX network
    import soundfile as sf, time, nisqa; from norm import norm; F = sorted(os.listdir(sys.argv[1]))[:4]; X = [norm(sf.read(sys.argv[1] + '/' + f)[0], 16000, 1) for f in F]; k = min(map(len, X)); X = [x[:k] for x in X]; Q = nisqa.Nisqa(os.environ['NISQA']); print([round(Q(x.astype(float) / np.sqrt((x.astype(float) ** 2).mean()) * .05), 4) for x in X]); q, u, n = Nisqa(), Utmos(), Near(); print(q(X).round(4)); X = X * 4
    for f in (q, u, lambda X: n(X, X[0])): f(X); t = time.time(); r = f(X); print(r[:4].round(3), 'time for one sound of %.1f s: %.3f s' % (k / 16000, (time.time() - t) / len(X)), flush=True)
