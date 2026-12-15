"""Judges: automatic speech recognisers of different architectures, behind one interface.

    from geckopeach.harness import judges
    j = judges.get('w2v2-base')                # loaded once per process (cached by name and threads)
    text = j.transcribe(audio)                  # audio: np.float32, 16 kHz, mono; returns plain text
    judges.JUDGES['w2v2-base'].licence           # metadata, no model load

Rules for every judge: CPU only; deterministic (no sampling, no dither, greedy or fixed beam search);
the input is peak-normalised to 0.9 and padded with 0.25 s of silence each side before decoding, so a judge
does not see the level (level effects reach a judge only through augments such as clipping or noise).
Threads: get(name, threads=N); default env GECKO_JUDGE_THREADS, else all cores.
Models download from huggingface.co on first use (huggingface_hub cache; set HF_HOME to move it, HF_TOKEN
to avoid the anonymous rate limit). No torch: CTC models run as ONNX (onnxruntime), transducers and
Moonshine through sherpa-onnx, Whisper through faster-whisper (CTranslate2).
Licences, sizes, speeds and WER: README.md in this folder."""
import os
import numpy as np

FS = 16000
PAD = np.zeros(4000, np.float32)


class Spec:
    def __init__(self, name, arch, family, repo, files, licence, size_mb, train, factory, note=''):
        self.name, self.arch, self.family, self.repo, self.files = name, arch, family, repo, files
        self.licence, self.size_mb, self.train, self.factory, self.note = licence, size_mb, train, factory, note


def _threads(threads):
    return int(threads or os.environ.get('GECKO_JUDGE_THREADS') or os.cpu_count() or 1)


def _fetch(repo, patterns, need):
    """Cached copy first (no network call: works offline and avoids the Hub's anonymous rate limit);
    download when a needed file is missing (a partial snapshot also counts as missing)."""
    from huggingface_hub import snapshot_download
    try:
        d = snapshot_download(repo, allow_patterns=patterns, local_files_only=True)
        if all(os.path.exists(os.path.join(d, f)) for f in need): return d
    except Exception:
        pass
    return snapshot_download(repo, allow_patterns=patterns)


class Judge:
    """Base class: subclasses implement _decode(prepared_audio) -> str."""
    spec = None

    def prepare(self, audio):
        x = np.asarray(audio, np.float32)
        if x.ndim > 1: x = x.mean(axis=1)
        x = np.nan_to_num(x)
        p = float(np.abs(x).max()) if x.size else 0.0
        if p > 0: x = x * (0.9 / p)
        return np.concatenate([PAD, x.astype(np.float32), PAD])

    def transcribe(self, audio):
        return ' '.join(self._decode(self.prepare(audio)).split())

    @property
    def name(self):
        return self.spec.name


class Whisper(Judge):
    def __init__(self, spec, threads):
        from faster_whisper import WhisperModel
        self.spec = spec
        self.model = WhisperModel(spec.repo, device='cpu', compute_type='int8', cpu_threads=threads)

    def _decode(self, x):
        import ctranslate2
        ctranslate2.set_random_seed(0)
        # temperature 0 only: no sampling fallback (it gave different text per run; geckopeach skill, Tuning).
        segs, _ = self.model.transcribe(x, language='en', beam_size=5, temperature=[0.0],
                                        condition_on_previous_text=False, without_timestamps=True,
                                        vad_filter=False)
        return ' '.join(s.text.strip() for s in segs)


class OnnxCTC(Judge):
    """wav2vec2 / HuBERT fine-tuned with CTC on LibriSpeech 960 h (transformers.js ONNX exports by Xenova,
    fp32). Do not use their model_quantized.onnx: on 6 LibriSpeech utterances it gave 27% (wav2vec2) and 30%
    (HuBERT) WER clean against 7% and 6% in fp32, and HuBERT int8 returned nothing under pink noise. Zero-mean unit-variance input, greedy CTC decode: argmax, collapse repeats, drop blank."""
    def __init__(self, spec, threads):
        import json, onnxruntime as ort
        self.spec = spec
        d = _fetch(spec.repo, spec.files, ['vocab.json', 'onnx/model.onnx'])
        so = ort.SessionOptions()
        so.intra_op_num_threads = threads; so.inter_op_num_threads = 1
        self.sess = ort.InferenceSession(os.path.join(d, 'onnx/model.onnx'), so,
                                         providers=['CPUExecutionProvider'])
        vocab = json.load(open(os.path.join(d, 'vocab.json')))
        self.itos = {i: s for s, i in vocab.items()}
        self.blank = vocab['<pad>']
        self.inputs = [i.name for i in self.sess.get_inputs()]

    def _decode(self, x):
        x = (x - x.mean()) / np.sqrt(x.var() + 1e-7)
        feed = {'input_values': x[None, :].astype(np.float32)}
        if 'attention_mask' in self.inputs: feed['attention_mask'] = np.ones((1, len(x)), np.int64)
        ids = self.sess.run(None, feed)[0][0].argmax(-1)
        out, prev = [], -1
        for i in ids:
            if i != prev and i != self.blank:
                out.append(self.itos.get(int(i), ''))
            prev = i
        s = ''.join(t for t in out if not t.startswith('<'))
        return s.replace('|', ' ')


SHERPA_FILES = {
    'zipformer': ['encoder-epoch-30-avg-1.int8.onnx', 'decoder-epoch-30-avg-1.int8.onnx', 'joiner-epoch-30-avg-1.int8.onnx'],
    'parakeet': ['encoder.int8.onnx', 'decoder.int8.onnx', 'joiner.int8.onnx'],
    'moonshine': ['preprocess.onnx', 'encode.int8.onnx', 'uncached_decode.int8.onnx', 'cached_decode.int8.onnx'],
}


class Sherpa(Judge):
    def __init__(self, spec, threads):
        import sherpa_onnx
        self.spec = spec
        kind = spec.arch
        d = _fetch(spec.repo, spec.files, ['tokens.txt'] + SHERPA_FILES[kind])
        p = lambda f: os.path.join(d, f)
        if kind == 'zipformer':
            self.rec = sherpa_onnx.OfflineRecognizer.from_transducer(
                encoder=p('encoder-epoch-30-avg-1.int8.onnx'), decoder=p('decoder-epoch-30-avg-1.int8.onnx'),
                joiner=p('joiner-epoch-30-avg-1.int8.onnx'), tokens=p('tokens.txt'), num_threads=threads,
                decoding_method='modified_beam_search', max_active_paths=4, dither=0.0)
        elif kind == 'parakeet':
            self.rec = sherpa_onnx.OfflineRecognizer.from_transducer(
                encoder=p('encoder.int8.onnx'), decoder=p('decoder.int8.onnx'), joiner=p('joiner.int8.onnx'),
                tokens=p('tokens.txt'), num_threads=threads, model_type='nemo_transducer',
                decoding_method='greedy_search', dither=0.0)
        elif kind == 'moonshine':
            self.rec = sherpa_onnx.OfflineRecognizer.from_moonshine(
                preprocessor=p('preprocess.onnx'), encoder=p('encode.int8.onnx'),
                uncached_decoder=p('uncached_decode.int8.onnx'), cached_decoder=p('cached_decode.int8.onnx'),
                tokens=p('tokens.txt'), num_threads=threads)
        else:
            raise ValueError(kind)

    def _decode(self, x):
        s = self.rec.create_stream()
        s.accept_waveform(FS, x)
        self.rec.decode_stream(s)
        return s.result.text


JUDGES = {s.name: s for s in [
    Spec('whisper-tiny', 'whisper', 'encoder-decoder (attention), 39M', 'tiny.en', None,
         'MIT (OpenAI weights; Systran/faster-whisper-tiny.en)', 75, '680k h web audio (weak labels)', Whisper,
         'fast smoke-test judge, weak'),
    Spec('whisper-base', 'whisper', 'encoder-decoder (attention), 74M', 'base.en', None,
         'MIT (OpenAI weights; CTranslate2 int8 conversion Systran/faster-whisper-base.en)', 142,
         '680k h web audio (weak labels)', Whisper),
    Spec('whisper-small', 'whisper', 'encoder-decoder (attention), 244M', 'small.en', None,
         'MIT (OpenAI weights; Systran/faster-whisper-small.en)', 464, '680k h web audio (weak labels)', Whisper),
    Spec('w2v2-base', 'ctc', 'wav2vec 2.0 base + CTC, 95M, fp32, characters, no LM', 'Xenova/wav2vec2-base-960h',
         ['*.json', 'onnx/model.onnx'], 'Apache-2.0 (facebook/wav2vec2-base-960h; ONNX by Xenova)', 378,
         'LibriSpeech 960 h (self-supervised pretraining on LibriSpeech)', OnnxCTC),
    Spec('hubert-large', 'ctc', 'HuBERT large + CTC, 316M, fp32, characters, no LM', 'Xenova/hubert-large-ls960-ft',
         ['*.json', 'onnx/model.onnx'], 'Apache-2.0 (facebook/hubert-large-ls960-ft; ONNX by Xenova)', 1262,
         'LibriSpeech 960 h (pretraining on Libri-Light 60k h)', OnnxCTC),
    Spec('zipformer-giga', 'zipformer', 'Zipformer transducer (RNN-T), ~70M, BPE 500, modified beam 4',
         'k2-fsa/sherpa-onnx-zipformer-gigaspeech-2023-12-12', ['*int8.onnx', 'tokens.txt'],
         'Apache-2.0 (icefall / k2-fsa)', 74, 'GigaSpeech XL 10k h (podcasts, YouTube, audiobooks)', Sherpa),
    Spec('parakeet-tdt', 'parakeet', 'FastConformer TDT transducer, 600M, greedy',
         'csukuangfj/sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8', ['*.onnx', 'tokens.txt'],
         'CC-BY-4.0 (NVIDIA parakeet-tdt-0.6b-v2; export Apache-2.0 sherpa-onnx)', 661,
         'Granary English, about 120k h', Sherpa),
    Spec('moonshine-base', 'moonshine', 'encoder-decoder (attention, RoPE), 61M, greedy',
         'csukuangfj/sherpa-onnx-moonshine-base-en-int8', ['*.onnx', 'tokens.txt'],
         'MIT (Useful Sensors)', 287, 'about 200k h English (public + pseudo-labelled web)', Sherpa),
]}

# Other names accepted by get() (the tuning harness and its examples use the faster-whisper model names).
ALIASES = {'whisper-base.en': 'whisper-base', 'whisper-small.en': 'whisper-small', 'whisper-tiny.en': 'whisper-tiny',
           'w2v2-ctc': 'w2v2-base', 'wav2vec2': 'w2v2-base', 'hubert': 'hubert-large', 'zipformer': 'zipformer-giga',
           'parakeet': 'parakeet-tdt', 'moonshine': 'moonshine-base'}

_cache = {}


def resolve(name):
    """Canonical judge name. Any other 'whisper-<model>' (e.g. whisper-medium.en) is a faster-whisper model."""
    name = ALIASES.get(name, name)
    if name not in JUDGES and name.startswith('whisper-'):
        m = name[len('whisper-'):]
        JUDGES[name] = Spec(name, 'whisper', 'encoder-decoder (attention)', m, None, 'MIT (OpenAI weights)', None,
                            '680k h web audio (weak labels)', Whisper, 'not calibrated')
    if name not in JUDGES:
        raise KeyError('unknown judge %r; known: %s' % (name, ', '.join(list(JUDGES) + list(ALIASES))))
    return name


def get(name, threads=None):
    """Return a loaded judge; one instance per (name, threads) per process."""
    t = _threads(threads)
    name = resolve(name)
    key = (name, t)
    if key not in _cache:
        spec = JUDGES[name]
        _cache[key] = spec.factory(spec, t)
    return _cache[key]


def names():
    return list(JUDGES)
