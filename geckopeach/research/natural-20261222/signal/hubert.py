"""HuBERT base (facebook/hubert-base-ls960, Apache-2.0) in JAX, from the WavLM code of ../ear/scripts/wavlm.py. All layers, gradients to the wave.
  P = load(path);  C, H = apply(P, x [B, T], layers)     C = the 7 stages of the convolution part, each (B, frames, 512), 3.2 kHz to 50 Hz;  H = [layers + 1] of (B, frames, 768), 0 = input of the transformer
  python3 hubert.py <pytorch_model.bin> <model.onnx>     check against the ONNX export Xenova/hubert-base-ls960"""
import os, sys
os.environ.setdefault('XLA_FLAGS', '--xla_cpu_multi_thread_eigen=false intra_op_parallelism_threads=1'); os.environ.setdefault('OMP_NUM_THREADS', '1')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../ear/scripts')
import numpy as np, jax, jax.numpy as jnp
from wavlm import read_torch, gelu, ln, lin, conv, K, ST, nframes
def load(path, layers=12):
    w = {k.removeprefix('hubert.'): v for k, v in read_torch(path).items()}; g, v = w.pop('encoder.pos_conv_embed.conv.weight_g'), w.pop('encoder.pos_conv_embed.conv.weight_v'); w['pos.weight'] = v * g / np.sqrt((v ** 2).sum((0, 1), keepdims=True))
    drop = lambda k: 'masked_spec' in k or (k.startswith('encoder.layers.') and int(k.split('.')[2]) >= layers); return {k: jnp.asarray(v, jnp.float32) for k, v in w.items() if not drop(k) and v.dtype.kind == 'f'}
def convs(P, x, n=7):
    """x (B, T) -> the first n stages, (B, C, frames)"""
    h = x[:, None]; o = []
    for i, s in enumerate(ST[:n]):
        q = f'feature_extractor.conv_layers.{i}.'; h = conv(h, P[q + 'conv.weight'], s)
        if i == 0: m = h.mean(-1, keepdims=True); h = (h - m) / jnp.sqrt(((h - m) ** 2).mean(-1, keepdims=True) + 1e-5) * P[q + 'layer_norm.weight'][None, :, None] + P[q + 'layer_norm.bias'][None, :, None]
        h = gelu(h); o.append(h)
    return o
def apply(P, x, layers=12, stages=7):
    C = convs(P, x, stages if not layers else 7); T = lambda h: h.transpose(0, 2, 1)
    if not layers: return [T(h) for h in C], []
    h = lin(P, 'feature_projection.projection', ln(P, 'feature_projection.layer_norm', T(C[-1]))); B, n = h.shape[:2]
    c = conv(T(h), P['pos.weight'], 1, [(64, 64)], 16)[:, :, :-1] + P['encoder.pos_conv_embed.conv.bias'][:, None]; h = ln(P, 'encoder.layer_norm', h + T(gelu(c))); out = [h]
    for l in range(layers):
        q = f'encoder.layers.{l}.'; a = q + 'attention.'; sp = lambda k: lin(P, a + k, h).reshape(B, n, 12, 64).transpose(0, 2, 1, 3)
        A = jax.nn.softmax(sp('q_proj') @ sp('k_proj').transpose(0, 1, 3, 2) / 8, -1); r = lin(P, a + 'out_proj', (A @ sp('v_proj')).transpose(0, 2, 1, 3).reshape(B, n, 768))
        h = ln(P, q + 'layer_norm', h + r); h = ln(P, q + 'final_layer_norm', h + lin(P, q + 'feed_forward.output_dense', gelu(lin(P, q + 'feed_forward.intermediate_dense', h)))); out.append(h)
    return [T(h) for h in C], out
if __name__ == '__main__':
    import onnxruntime as ort
    x = np.random.default_rng(0).standard_normal(32000).astype(np.float32) * .05 * (1 + np.sin(np.arange(32000) / 900)); x = np.stack([x, x[::-1]]).astype(np.float32); P = load(sys.argv[1]); h = np.asarray(jax.jit(lambda P, x: apply(P, x)[1][-1])(P, x)); s = ort.InferenceSession(sys.argv[2]); o = s.run(None, {s.get_inputs()[0].name: x})[0]; print(h.shape, o.shape, 'max abs difference', abs(h - o).max(), 'rms', np.sqrt((o ** 2).mean()))
