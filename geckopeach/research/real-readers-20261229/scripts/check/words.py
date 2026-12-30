"""Wrong words, clear and in noise; old and new form get the same noise and the same loudness (K filter, gated).
  python3 words.py <judge: small.en or parakeet> <our folder> <texts.json> <pairs.json> <out.json> <forms ...>
Noise: speech (white noise with the mean spectrum of real readers, -6 dB for each octave over 500 Hz) and street (-6 dB for each octave over 100 Hz). dB: loudness of the voice over the loudness of the noise."""
import importlib, json, os, sys, zlib, numpy as np, soundfile as sf; from multiprocessing import Pool; from scipy.signal import lfilter, resample_poly
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../../../tools'); ws = importlib.import_module('whisper-score'); FS = 48000
def kw(x): x = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x); return lfilter([1, -2, 1], [1, -1.99004745483398, .99007225036621], x)
def loud(x): y = kw(x) ** 2; b = y[:len(y) // 4800 * 4800].reshape(-1, 4800).mean(1); b = np.convolve(b, np.ones(4) / 4, 'valid'); b = b[b > 1e-7 * 1]; return 10 * np.log10(b[b > .1 * b.mean()].mean())
def noise(kind, n, seed):
    r = np.random.default_rng(seed); X = np.fft.rfft(r.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / FS); c = 500 if kind == 'speech' else 100; return np.fft.irfft(X * np.minimum(1, c / np.maximum(f, 1)) * (f > 60), n)
C = [('clear', 0), *[(k, s) for k in ('speech', 'street') for s in (5, 0, -5)]]; CP = [('clear', 0), ('speech', 5), ('speech', 0)]
def sound(f, k, s, i):
    x, _ = sf.read(f); x = np.r_[np.zeros(9600), x, np.zeros(9600)]; x = x * 10 ** ((-26 - loud(x)) / 20)
    if k != 'clear': n = noise(k, len(x), zlib.crc32(f'{i}{k}'.encode())); x = x + n * 10 ** ((-26 - s - loud(n)) / 20)
    return resample_poly(x, 1, 3).astype(np.float32)
def start(j):
    global M; import glob
    if j == 'parakeet':
        import sherpa_onnx; d = glob.glob(os.path.expanduser('~/.cache/huggingface/hub/models--csukuangfj--sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8/snapshots/*/'))[0]; R = sherpa_onnx.OfflineRecognizer.from_transducer(encoder=d + 'encoder.int8.onnx', decoder=d + 'decoder.int8.onnx', joiner=d + 'joiner.int8.onnx', tokens=d + 'tokens.txt', num_threads=1, model_type='nemo_transducer')
        def M(x): s = R.create_stream(); s.accept_waveform(16000, x); R.decode_stream(s); return s.result.text
    else:
        from faster_whisper import WhisperModel; W = WhisperModel(j, device='cpu', compute_type='int8', cpu_threads=1)
        def M(x): return ' '.join(s.text for s in W.transcribe(x, language='en', beam_size=5, condition_on_previous_text=False, temperature=0, max_new_tokens=48)[0])
def job(a): n, i, f, k, s = a; return n, i, k, s, M(sound(f, k, s, i))
if __name__ == '__main__':
    if os.environ.get('SHORT'): C = CP = [('clear', 0)] # small.en is slow in noise
    j, our, texts, pairs, out, *N = sys.argv[1:]; T = json.load(open(texts)); P = json.load(open(pairs)); J = [(n, i, f'{our}/{n}/{i}.wav', *c) for n in N for i in T for c in C] + [(n, 'w_' + w, f'{our}/{n}/w_{w}.wav', *c) for n in N for w in P['words'] for c in CP]
    R = {}; z = 0
    with Pool(int(os.environ.get('JOBS', 2)), start, (j,)) as p:
        for n, i, k, s, h in p.imap_unordered(job, J, chunksize=2):
            R.setdefault(n, {}).setdefault(f'{k} {s}', {})[i] = h; z += 1
            if z % 50 == 0: print(z, 'of', len(J), flush=True), json.dump(R, open(out + '.part', 'w'))
    json.dump(R, open(out, 'w'), indent=0)
