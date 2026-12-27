#!/usr/bin/env python3
"""Three judges of another family than WavLM and UTMOS22 (wav2vec 2.0), without torch. README.md says which ones pass.
  python3 judges.py <out.json> <name=folder> ...          a higher value = more natural
  pro      DNSMOS Pro trained on BVCC (ratings of synthetic speech): a small CNN on a log spectrogram. MIT, https://github.com/fcumlin/DNSMOSPro
  distill  DistillMOS (Microsoft): CNN + transformer on a complex spectrogram; its teacher was XLS-R. MIT, https://github.com/microsoft/Distill-MOS
  clap     LAION CLAP (HTSAT on log-mel, sound and text pairs, no ratings): the text pairs of PAIRS, the method of PAM. Apache-2.0, https://huggingface.co/Xenova/larger_clap_general"""
import os; os.environ.setdefault('XLA_FLAGS', '--xla_cpu_multi_thread_eigen=false intra_op_parallelism_threads=1'); os.environ.setdefault('OMP_NUM_THREADS', '1'); os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
import sys, glob, json, zipfile, pickle, subprocess, numpy as np, soundfile as sf
from collections import OrderedDict
from scipy.signal import resample_poly
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../../..', H + '/../../natural-20261222/ear/scripts']
CACHE = os.environ.get('JUDGES', os.path.expanduser('~/.cache/geckopeach/judges2'))
URL = dict(pro='https://raw.githubusercontent.com/fcumlin/DNSMOSPro/HEAD/runs/BVCC/model_best.pt', distill='https://raw.githubusercontent.com/microsoft/Distill-MOS/HEAD/distillmos/weights/distill_mos_v7.pt')
def get(n):
    p = f'{CACHE}/{n}.pt'; os.makedirs(CACHE, exist_ok=True)
    if not os.path.exists(p): subprocess.check_call(['curl', '-sSfL', '-o', p, URL[n]])
    return p
class Node: pass
def script(path):
    """the modules of a TorchScript file as plain objects (data only: no code of the file runs)"""
    z = zipfile.ZipFile(path); root = next(n for n in z.namelist() if n.endswith('/data.pkl'))[:-8]
    class U(pickle.Unpickler):
        def find_class(self, m, n):
            if m.startswith('__torch__'): return type(n, (Node,), {})
            if n in ('_rebuild_tensor_v2',): return lambda st, off, size, stride, *a: np.lib.stride_tricks.as_strided(st[off:], size, [s * st.itemsize for s in stride]).copy()
            if (m, n) == ('collections', 'OrderedDict'): return OrderedDict
            if m == 'torch' and n.endswith('Storage'): return n
            if m == 'torch.jit._pickle': return lambda v, *a: v
            raise pickle.UnpicklingError(f'{m}.{n}')
        def persistent_load(self, p): return np.frombuffer(z.read(f'{root}data/{p[2]}'), {'FloatStorage': np.float32, 'LongStorage': np.int64}[p[1]])
    return U(z.open(root + 'data.pkl')).load()
import jax, jax.numpy as jnp
def conv2(x, w, b, s, p): return jax.lax.conv_general_dilated(x, w, s, p, dimension_numbers=('NCHW', 'OIHW', 'NCHW')) + b[None, :, None, None]
class Pro:
    def __init__(self): self.m = script(get('pro'))
    def run(self, m, x):
        k = type(m).__name__
        if k == 'Sequential':
            for i in sorted((q for q in m.__dict__ if q.isdigit()), key=int): x = self.run(getattr(m, i), x)
            return x
        if k == 'Conv2d': return conv2(x, m.weight, m.bias, (1, 1), ((1, 1), (1, 1)))
        if k == 'BatchNorm2d': f = lambda v: jnp.asarray(v)[None, :, None, None]; return (x - f(m.running_mean)) / jnp.sqrt(f(m.running_var) + 1e-5) * f(m.weight) + f(m.bias)
        if k == 'ReLU': return jnp.maximum(x, 0)
        if k == 'Dropout': return x
        if k == 'MaxPool2d': return jax.lax.reduce_window(x, -jnp.inf, jax.lax.max, (1, 1, 3, 3), (1, 1, 3, 3), 'VALID')
        if k == 'Linear': return x @ m.weight.T + m.bias
        raise ValueError(k)
    def score(self, x):
        n = 320; x = np.pad(x, n // 2); w = np.hanning(n + 1)[:-1]; f = np.stack([x[i:i + n] * w for i in range(0, len(x) - n + 1, 160)]); s = np.log10(np.clip(np.abs(np.fft.rfft(f, axis=1)), 1e-7, 1e7)).astype(np.float32)
        e = self.run(self.m._encoder.encoder, jnp.asarray(s)[None, None]).max((2, 3)); return float(self.run(self.m._head.head, e)[0, 0]) * 2 + 3
class Distill:
    def __init__(self):
        from wavlm import read_torch
        self.P = {k: jnp.asarray(v) for k, v in read_torch(get('distill'))['model'].items() if v.dtype.kind == 'f'}; self.f = jax.jit(self.net)
    def net(self, P, x):
        x = x / (jnp.abs(x).max() + 1e-8); x = jnp.pad(x, 80, mode='reflect'); n = (len(x) - 320) // 160 + 1; F = jnp.fft.rfft(x[jnp.arange(n)[:, None] * 160 + jnp.arange(320)] * jnp.asarray(np.hanning(321)[:-1]), axis=1)
        X = jnp.stack([F.real, F.imag]).transpose(0, 2, 1); m = jnp.maximum(jnp.sqrt((X ** 2).sum(0)), 1e-12); h = (m ** .3 * X / m)[None]   # [1, 2, 161, time]
        for i in range(6): h = conv2(h, P[f'cnn.cnn.{2 * i}.weight'], P[f'cnn.cnn.{2 * i}.bias'], (2 if i else 1, 2 if i == 5 else 1), ((0, 0), (1, 1))); h = jnp.where(h > 0, h, .1 * h)
        h = h[0].reshape(-1, h.shape[-1]).T; q = 'transformer_pool_attn.'; bn = lambda k, x: (x - P[q + k + '.running_mean']) / jnp.sqrt(P[q + k + '.running_var'] + 1e-5) * P[q + k + '.weight'] + P[q + k + '.bias']; L = lambda k, x: x @ P[q + k + '.weight'].T + P[q + k + '.bias']
        ln = lambda k, x: (x - x.mean(-1, keepdims=True)) / jnp.sqrt(x.var(-1, keepdims=True) + 1e-5) * P[q + k + '.weight'] + P[q + k + '.bias']; h = L('transformer.linear_proj', bn('transformer.norm', bn('norm_input', h))) + P[q + 'transformer.position_encoding.pe'][0, :h.shape[0]]
        for i in range(7):   # post-norm layers, 8 heads
            k = f'transformer.transformer_encoder.layers.{i}.'; Q, K, V = jnp.split(h @ P[q + k + 'self_attn.in_proj_weight'].T + P[q + k + 'self_attn.in_proj_bias'], 3, -1); s = lambda v: v.reshape(len(h), 8, 25).transpose(1, 0, 2); a = jax.nn.softmax(s(Q) @ s(K).transpose(0, 2, 1) / 5., -1) @ s(V)
            h = ln(k + 'norm1', h + L(k + 'self_attn.out_proj', a.transpose(1, 0, 2).reshape(len(h), 200))); h = ln(k + 'norm2', h + L(k + 'linear2', jnp.maximum(L(k + 'linear1', h), 0)))
        h = bn('norm_trans', h); a = jax.nn.softmax(L('pool.linear2', jnp.maximum(L('pool.linear1', h), 0)), 0); return 1 + 4 * jax.nn.sigmoid(L('pool.linear3', (a * h).sum(0)))[0]
    def score(self, x):
        N = 122880; o = max(0, len(x) - N); x = np.pad(x, (0, max(0, N - len(x)))); k = int(np.ceil(o / 16000)) + 1; return float(np.mean([self.f(self.P, jnp.asarray(x[int(c * o):int(c * o) + N], jnp.float32)) for c in np.linspace(0, 1, k)]))
PAIRS = [('a recording of a real person speaking naturally', 'a robotic synthetic computer voice speaking'), ('natural human speech', 'monotone robot speech'), ('the voice of a man or a woman talking', 'the voice of a dalek, a machine voice'), ('clear natural speech', 'buzzy, metallic, distorted speech')]
class Clap:
    def __init__(self):
        import onnxruntime as ort; from huggingface_hub import hf_hub_download as g; from transformers import AutoTokenizer; r = 'Xenova/larger_clap_general'; so = ort.SessionOptions(); so.intra_op_num_threads = so.inter_op_num_threads = 1; S = lambda f: ort.InferenceSession(g(r, 'onnx/' + f), so, providers=['CPUExecutionProvider'])
        self.a = S('audio_model_quantized.onnx'); t = S('text_model_quantized.onnx'); k = AutoTokenizer.from_pretrained(r); T = []
        for p in PAIRS:
            for s in p: q = k(s, return_tensors='np'); v = t.run(None, {i.name: q[i.name].astype(np.int64) for i in t.get_inputs()})[0][0]; T.append(v / np.linalg.norm(v))
        self.T = np.array(T); self.c = json.load(open(g(r, 'preprocessor_config.json')))
        import librosa; self.fb = librosa.filters.mel(sr=48000, n_fft=1024, n_mels=64, fmin=50, fmax=14000, htk=False, norm='slaney')
    def score(self, x):
        x = resample_poly(x, 3, 1); N = 480000; x = np.tile(x, max(1, N // len(x)))[:N]; x = np.pad(x, (0, N - len(x))); x = np.pad(x, 512, mode='reflect'); w = np.hanning(1025)[:-1]; f = np.stack([x[i:i + 1024] * w for i in range(0, len(x) - 1023, 480)]); m = 10 * np.log10(np.maximum(np.abs(np.fft.rfft(f, axis=1)) ** 2 @ self.fb.T, 1e-10)).astype(np.float32)
        v = self.a.run(None, {self.a.get_inputs()[0].name: m[None, None]})[0][0]; s = self.T @ (v / np.linalg.norm(v)); return float(np.mean(s[::2] - s[1::2]) * 100)
ALL = dict(pro=Pro, distill=Distill, clap=Clap)
if __name__ == '__main__':
    from harness.mos import level; J = {k: ALL[k]() for k in os.environ.get('ONLY', 'pro,distill,clap').split(',')}; o = json.load(open(sys.argv[1])) if os.path.exists(sys.argv[1]) else {}
    for a in sys.argv[2:]:
        n, d = a.split('='); q = o.setdefault(n, {})
        for f in sorted(glob.glob(d + '/*.wav')):
            i = os.path.basename(f)[:-4]; k = [z for z in J if z not in q.get(i, {})]
            if not k: continue
            x, fs = sf.read(f); x = x if x.ndim < 2 else x.mean(1); g = np.gcd(fs, 16000); x = level(resample_poly(x, 16000 // g, fs // g) if fs != 16000 else x); q.setdefault(i, {}).update({z: J[z].score(np.asarray(x, np.float64)) for z in k})
        v = np.array([list(r[z] for z in J) for r in q.values()]); print('%-14s n %2d ' % (n, len(v)), '  '.join('%s %.2f +- %.2f' % (z, m, s) for z, m, s in zip(J, v.mean(0), v.std(0, ddof=1) / len(v) ** .5)), flush=True); json.dump(o, open(sys.argv[1], 'w'))
