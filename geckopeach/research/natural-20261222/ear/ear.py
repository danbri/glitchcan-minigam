#!/usr/bin/env python3
"""Score a folder of WAV files: how far is each clip from real speech?   0 = real recordings, 1 = the live Geckopeach voices of 2026-12-22. Lower is better.

    nice -n 10 python3 ear.py <folder or files ...> [--no-utmos] [--json out.json] [--raw] [--ref nobdl]

Four parts, each on the same scale, and `ear` = their mean:
  near6, near9  mean distance of each 20 ms frame to its nearest frame of seven real speakers, in WavLM base+ layers 6 and 9 (no training)
  fault7        a linear detector of real speech with one fault, on layer 7 (it never saw a TTS voice)
  utmos         5 - UTMOS22 (harness/mos.py)
Every clip first gets the same band (70 to 7200 Hz), level and noise floor (scripts/norm.py). Do not score CMU ARCTIC bdl rms aew clb slt ljm lnh: they are in the reference.
With --ref nobdl the reference and the detector do not hold bdl (ear-ref-nobdl.npz, scripts/makeref_nobdl.py): use it for each clip that copies bdl. Do not compare its numbers with the default numbers.
Needs: numpy scipy soundfile jax onnxruntime huggingface_hub; downloads WavLM base+ (378 MB, CC BY-SA 3.0) and UTMOS22 (411 MB, MIT) on first use.
As a training signal (WavLM parts only):  P, R = models(); y, m = pad(norm(x, fs));  loss, g = jax.value_and_grad(lambda y: parts(P, R, y, m).mean())(y)
Never use it alone: it does not check the words, and a free waveform can cheat it. Measurements and limits: README.md."""
import argparse, glob, json, os, sys, time
os.environ.setdefault('XLA_FLAGS', '--xla_cpu_multi_thread_eigen=false intra_op_parallelism_threads=1')
import numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/scripts'); sys.path.insert(0, H + '/../../..')
import jax, jax.numpy as jnp, wavlm
from norm import norm, pink, frames_db, LEVEL, FLOOR
jax.config.update('jax_compilation_cache_dir', os.path.expanduser('~/.cache/geckopeach-ear-jax')); jax.config.update('jax_persistent_cache_min_compile_time_secs', 1)
SCALE = json.load(open(H + '/ear-scale.json')) if os.path.exists(H + '/ear-scale.json') else {k: [0, 1] for k in ('near6', 'near9', 'fault7', 'utmos')}
def scale(ref=''): return json.load(open(H + f'/ear-scale{"-" * bool(ref)}{ref}.json'))
def models(ref=''):
    from huggingface_hub import hf_hub_download
    z = np.load(H + f'/ear-ref{"-" * bool(ref)}{ref}.npz'); R = {k: jnp.asarray(z[k], jnp.float32) for k in z}
    for l in (6, 9): R[f'b{l}'] = R[f'b{l}'] * R[f's{l}']
    return wavlm.load(os.environ.get('WAVLM') or hf_hub_download('microsoft/wavlm-base-plus', 'pytorch_model.bin')), R
def raw(P, R, y, mask):
    """[near6, near9, fault7] of a prepared 16 kHz wave; mask [frames]: 1 = speech. Differentiable."""
    h = wavlm.apply(P, y, 9); w = mask / mask.sum(); o = []
    for l in (6, 9):
        x = (h[l] - R[f'm{l}']) @ R[f'V{l}']; b = R[f'b{l}']; d = (x ** 2).sum(1)[:, None] + (b ** 2).sum(1)[None] - 2 * x @ b.T; o.append((jnp.sqrt(jnp.maximum(d.min(1), 1e-6)) * w).sum())
    m = (h[7] * w[:, None]).sum(0); s = jnp.sqrt((((h[7] - m) ** 2) * w[:, None]).sum(0) + 1e-8); o.append(jnp.concatenate([m, s]) @ R['w'] + R['b']); return jnp.stack(o)
def pad(x):
    n = len(x); m = (n + 7999) // 8000 * 8000; y = np.concatenate([x, pink(m - n, n) * LEVEL * FLOOR]) if m > n else x; k, K = wavlm.nframes(n), wavlm.nframes(m)
    e = frames_db(y, 320); e = e[np.minimum(np.arange(K), len(e) - 1)]; return y.astype(np.float32), ((e > np.percentile(e[:k], 95) - 25) & (np.arange(K) < k)).astype(np.float32)
def parts(P, R, y, mask):
    """The three parts on the scale 0 = real, 1 = our live voices of 2026-12-22. Differentiable in y."""
    c = jnp.asarray([SCALE[k] for k in ('near6', 'near9', 'fault7')]); return (raw(P, R, y, mask) - c[:, 0]) / (c[:, 1] - c[:, 0])
def main():
    a = argparse.ArgumentParser(); a.add_argument('files', nargs='+'); a.add_argument('--no-utmos', action='store_true'); a.add_argument('--json'); a.add_argument('--raw', action='store_true'); a.add_argument('--ref', default='', choices=['', 'nobdl']); a = a.parse_args(); SCALE = scale(a.ref) if a.ref else globals()['SCALE']
    import soundfile as sf
    F = [f for p in a.files for f in (sorted(glob.glob(p + '/**/*.wav', recursive=True)) if os.path.isdir(p) else [p])]; P, R = models(a.ref); run = jax.jit(raw); ut = None
    if not a.no_utmos:
        from harness import mos; ut = mos.get('utmos22', 1)
    out = {}; dur = 0; t = time.process_time()
    for f in F:
        x, fs = sf.read(f); x = norm(x, fs, 1); y, m = pad(x); v = dict(zip(('near6', 'near9', 'fault7'), map(float, run(P, R, y, m)))); dur += len(x) / 16000
        if ut: v['utmos'] = 5 - float(ut.score(x))
        if not a.raw: v = {k: (q - SCALE[k][0]) / (SCALE[k][1] - SCALE[k][0]) for k, q in v.items()}; v = {'ear': float(np.mean(list(v.values()))), **v}
        out[f] = v
    if a.json: json.dump(out, open(a.json, 'w'), indent=0)
    D = {}
    for f, v in out.items(): D.setdefault(os.path.dirname(f), []).append(list(v.values()))
    K = list(next(iter(out.values()))); print('%-40s %4s ' % ('folder (mean +- SE)', 'n') + ' '.join('%14s' % k for k in K))
    for d, v in sorted(D.items(), key=lambda q: np.mean(q[1], 0)[0]): v = np.array(v); print('%-40s %4d ' % (d[-40:], len(v)) + ' '.join('%6.2f +- %4.2f' % (m, s) for m, s in zip(v.mean(0), v.std(0, ddof=1) / len(v) ** .5 if len(v) > 1 else 0 * v[0])))
    if len(F) <= 60: [print('%6.2f  %s' % (v[K[0]], f)) for f, v in sorted(out.items(), key=lambda q: q[1][K[0]])]
    print('%.0f s of speech, %.2f CPU s for each second (with loading)' % (dur, (time.process_time() - t) / dur), file=sys.stderr)
if __name__ == '__main__': main()
