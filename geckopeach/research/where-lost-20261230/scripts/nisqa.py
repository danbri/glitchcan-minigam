"""NISQA-TTS (Mittag and Moeller 2020, weights CC BY-NC-SA 4.0: only to measure) in JAX. A convolution network and an LSTM on a mel picture; it learned from ratings of synthetic speech.
  N = Nisqa(path of nisqa_tts.tar); N(x at 16 kHz) -> 1 to 5"""
import argparse, collections, importlib, io, pickle, zipfile, numpy as np, jax, jax.numpy as jnp, librosa
def weights(path):
    z = zipfile.ZipFile(path); root = z.namelist()[0].split('/')[0]
    class U(pickle.Unpickler):
        def find_class(s, m, n):
            if n == '_rebuild_tensor_v2': return lambda st, off, size, stride, *a: st[off:off + (int(np.prod(size)) if size else 1)].reshape(size)
            if (m, n) == ('collections', 'OrderedDict'): return collections.OrderedDict
            if m == 'torch' and n.endswith('Storage'): return n
            if (m, n) == ('argparse', 'Namespace'): return argparse.Namespace
            raise ValueError(m + '.' + n)
        def persistent_load(s, p): return np.frombuffer(z.read(f'{root}/data/{p[2]}'), {'FloatStorage': np.float32, 'LongStorage': np.int64}[p[1]])
    return {k: jnp.asarray(v) for k, v in U(io.BytesIO(z.read(root + '/data.pkl'))).load()['model_state_dict'].items()}
class Nisqa:
    def __init__(s, path): s.P = weights(path); s.f = jax.jit(s.net)
    def net(s, x, n):
        P = s.P; m = 'cnn.model.'; x = x[:, None]
        def conv(k, x): y = jax.lax.conv_general_dilated(x, P[f'{m}conv{k}.weight'], (1, 1), 'SAME', dimension_numbers=('NCHW', 'OIHW', 'NCHW')) + P[f'{m}conv{k}.bias'][:, None, None]; b = f'{m}bn{k}.'; v = lambda q: P[b + q][:, None, None]; return jax.nn.relu((y - v('running_mean')) / jnp.sqrt(v('running_var') + 1e-5) * v('weight') + v('bias'))
        def pool(x, p=0): return jax.lax.reduce_window(x, -jnp.inf, jax.lax.max, (1, 1, 2, 2), (1, 1, 2, 2), ((0, 0), (0, 0), (0, 0), (p, p)))
        x = pool(conv(1, x), 1); x = pool(conv(2, x)); x = pool(conv(4, conv(3, x))); x = conv(6, conv(5, x)); x = x.reshape(len(x), -1) @ P[m + 'fc_out.weight'].T + P[m + 'fc_out.bias']; t = 'time_dependency.model.lstm.'; on = jnp.arange(len(x)) < n
        def lstm(e, back):
            w = lambda q: P[t + q + '_l0' + e]
            def step(c, v):
                x, on = v; h, q = c; z = w('weight_ih') @ x + w('bias_ih') + w('weight_hh') @ h + w('bias_hh'); i, f, g, o = jnp.split(z, 4); q1 = jax.nn.sigmoid(f) * q + jax.nn.sigmoid(i) * jnp.tanh(g); h1 = jax.nn.sigmoid(o) * jnp.tanh(q1); return (jnp.where(on, h1, h), jnp.where(on, q1, q)), 0
            return jax.lax.scan(step, (jnp.zeros(128), jnp.zeros(128)), (x, on), reverse=back)[0][0]
        return (P['pool.model.linear.weight'] @ jnp.concatenate([lstm('', False), lstm('_reverse', True)]) + P['pool.model.linear.bias'])[0]
    def __call__(s, x):
        S = librosa.feature.melspectrogram(y=np.asarray(x, np.float32), sr=16000, n_fft=4096, hop_length=160, win_length=320, window='hann', center=True, pad_mode='reflect', power=1., n_mels=48, fmin=0., fmax=8000, htk=False, norm='slaney'); L = librosa.amplitude_to_db(S, ref=1., amin=1e-4, top_db=80.); n = L.shape[1] - 14; N = (n + 199) // 200 * 200; L = np.pad(L, ((0, 0), (0, N - n))); i = np.arange(15) + np.arange(N)[:, None]; return float(s.f(jnp.asarray(L.T[i].transpose(0, 2, 1)), n))
