"""WavLM base+ (Microsoft, CC BY-SA 3.0) in JAX: all layers, and gradients to the waveform. No torch is necessary.
    P = load(path of pytorch_model.bin);  h = apply(P, wave [T], layers=12)  -> [13, frames, 768]  (0 = input of the transformer, k = output of layer k)
Checked against the ONNX export Xenova/wavlm-base-plus: see check()."""
import os, pickle, sys, zipfile
import numpy as np, jax, jax.numpy as jnp
from collections import OrderedDict
def read_torch(path):
    z = zipfile.ZipFile(path); names = z.namelist(); root = next(n for n in names if n.endswith('data.pkl'))[:-8]
    class U(pickle.Unpickler):
        def find_class(self, m, n):
            if (m, n) == ('torch._utils', '_rebuild_tensor_v2'): return lambda st, off, size, stride, *a: np.lib.stride_tricks.as_strided(st[off:], size, [s * st.itemsize for s in stride]).copy()
            if (m, n) == ('collections', 'OrderedDict'): return OrderedDict
            if m == 'torch' and n.endswith('Storage'): return n
            raise pickle.UnpicklingError(f'{m}.{n}')
        def persistent_load(self, p): return np.frombuffer(z.read(f'{root}data/{p[2]}'), {'FloatStorage': np.float32, 'HalfStorage': np.float16, 'LongStorage': np.int64}[p[1]])
    return U(z.open(root + 'data.pkl')).load()
def load(path):
    w = read_torch(path); w = {k.removeprefix('wavlm.'): v for k, v in w.items()}
    g, v = w.pop('encoder.pos_conv_embed.conv.weight_g'), w.pop('encoder.pos_conv_embed.conv.weight_v'); w['pos.weight'] = v * g / np.sqrt((v ** 2).sum((0, 1), keepdims=True))
    return {k: jnp.asarray(v, jnp.float32) for k, v in w.items() if 'masked_spec' not in k and v.dtype.kind == 'f'}
gelu = lambda x: jax.nn.gelu(x, approximate=False)
def ln(P, k, x, eps=1e-5): m = x.mean(-1, keepdims=True); return (x - m) / jnp.sqrt(((x - m) ** 2).mean(-1, keepdims=True) + eps) * P[k + '.weight'] + P[k + '.bias']
def lin(P, k, x): return x @ P[k + '.weight'].T + P[k + '.bias']
def bucket(n, nb=320, md=800):
    r = np.arange(n)[None] - np.arange(n)[:, None]; nb //= 2; b = (r > 0) * nb; r = np.abs(r); e = nb // 2
    big = np.minimum(e + np.log(np.maximum(r, 1) / e) / np.log(md / e) * (nb - e), nb - 1).astype(int); return b + np.where(r < e, r, big)
def conv(x, w, s, pad='VALID', groups=1): return jax.lax.conv_general_dilated(x, w, (s,), pad, dimension_numbers=('NCH', 'OIH', 'NCH'), feature_group_count=groups)
K = (10, 3, 3, 3, 3, 2, 2); ST = (5, 2, 2, 2, 2, 2, 2)
def nframes(n):
    for k, s in zip(K, ST): n = (n - k) // s + 1
    return n
def apply(P, x, layers=12):
    h = x[None, None]
    for i, s in enumerate(ST):
        q = f'feature_extractor.conv_layers.{i}.'; h = conv(h, P[q + 'conv.weight'], s)
        if i == 0: m = h.mean(-1, keepdims=True); h = (h - m) / jnp.sqrt(((h - m) ** 2).mean(-1, keepdims=True) + 1e-5) * P[q + 'layer_norm.weight'][None, :, None] + P[q + 'layer_norm.bias'][None, :, None]
        h = gelu(h)
    h = lin(P, 'feature_projection.projection', ln(P, 'feature_projection.layer_norm', h[0].T)); n = h.shape[0]
    c = conv(h.T[None], P['pos.weight'], 1, [(64, 64)], 16)[0, :, :-1] + P['encoder.pos_conv_embed.conv.bias'][:, None]; h = ln(P, 'encoder.layer_norm', h + gelu(c).T)
    B = P['encoder.layers.0.attention.rel_attn_embed.weight'][bucket(n)].transpose(2, 0, 1); out = [h]
    for l in range(layers):
        q = f'encoder.layers.{l}.'; a = q + 'attention.'; sp = lambda k: lin(P, a + k, h).reshape(n, 12, 64).transpose(1, 0, 2)
        g = lin(P, a + 'gru_rel_pos_linear', h.reshape(n, 12, 64).transpose(1, 0, 2)).reshape(12, n, 2, 4).sum(-1); g = jax.nn.sigmoid(g)
        gate = g[..., :1] * (g[..., 1:] * P[a + 'gru_rel_pos_const'].reshape(12, 1, 1) - 1) + 2
        A = jax.nn.softmax(sp('q_proj') @ sp('k_proj').transpose(0, 2, 1) / 8 + gate * B, -1); r = lin(P, a + 'out_proj', (A @ sp('v_proj')).transpose(1, 0, 2).reshape(n, 768))
        h = ln(P, q + 'layer_norm', h + r); h = ln(P, q + 'final_layer_norm', h + lin(P, q + 'feed_forward.output_dense', gelu(lin(P, q + 'feed_forward.intermediate_dense', h)))); out.append(h)
    return jnp.stack(out)
def check(path, onnx):
    import onnxruntime as ort
    x = np.random.default_rng(0).standard_normal(32000).astype(np.float32) * .05 * (1 + np.sin(np.arange(32000) / 900)); x = x.astype(np.float32); P = load(path); h = np.asarray(jax.jit(apply)(P, x))
    s = ort.InferenceSession(onnx); o = s.run(None, {s.get_inputs()[0].name: x[None]})[0][0]; print(h.shape, o.shape, 'max abs difference', abs(h[-1] - o).max(), 'rms', np.sqrt((o ** 2).mean()))
if __name__ == '__main__': check(*sys.argv[1:3])
