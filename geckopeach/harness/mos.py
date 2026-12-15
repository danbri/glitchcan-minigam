"""Naturalness judges: automatic MOS predictors (no reference signal), behind one interface.

    from geckopeach.harness import mos
    m = mos.get('utmos22')                 # loaded once per process (cached by model and threads)
    m.score(audio)                         # audio: np.float32, 16 kHz, mono -> predicted MOS, 1 (bad) .. 5 (excellent)
    mos.get('dnsmos-sig').score(audio)     # the DNSMOS names share one model load
    mos.PREDICTORS['utmos22'].licence      # metadata, no model load

Two designs, so an optimiser does not fit one predictor:
  utmos22     UTMOS22 strong learner (VoiceMOS Challenge 2022 winner, main track): wav2vec 2.0 SSL features +
              BLSTM + listener/domain embeddings; trained on BVCC ratings of TTS and VC systems. Naturalness of
              synthetic speech is what it was trained to rate. ONNX export of tarepan/SpeechMOS utmos22_strong.
  dnsmos-*    DNSMOS (Microsoft DNS Challenge): small CNNs on spectrogram features, trained on ITU-T P.808 / P.835
              crowd ratings of noisy and noise-suppressed real speech. dnsmos-sig (P.835 speech signal: distortion
              of the voice itself), dnsmos-ovrl (P.835 overall), dnsmos-bak (P.835 background), dnsmos-p808
              (P.808 overall). Not trained on TTS: a second opinion on "does this sound like a clean human
              recording", and blind to some synthetic faults (see README).
Rules: CPU only, deterministic (ONNX, no dropout, no sampling). Input is set to an active speech level of
-26 dBFS (samples above -40 dB of the peak; peak limited to 0.99) so level does not move the score.
DNSMOS runs, as upstream dnsmos_local.py, on 9.01 s windows (shorter clips repeated to fill one window).
Models download from huggingface.co on first use (huggingface_hub cache; HF_HOME, HF_TOKEN as judges.py).
Threads: get(name, threads=N); default env GECKO_JUDGE_THREADS, else 1.
Licences, sources, checks and scores: README.md in this folder, "Naturalness judges (MOS)"."""
import os
import numpy as np

FS = 16000
LEVEL_DB = -26.0


class Spec:
    def __init__(self, name, model, output, arch, repo, files, licence, size_mb, train, source, note=''):
        self.name, self.model, self.output, self.arch, self.repo, self.files = name, model, output, arch, repo, files
        self.licence, self.size_mb, self.train, self.source, self.note = licence, size_mb, train, source, note


def level(x, db=LEVEL_DB):
    """Active speech level to db dBFS (power of samples above -40 dB of the peak), peak limited to 0.99."""
    x = np.nan_to_num(np.asarray(x, np.float32))
    if x.ndim > 1: x = x.mean(axis=1)
    pk = float(np.abs(x).max()) if x.size else 0.0
    if pk <= 0: return x
    act = x[np.abs(x) > pk * 0.01]
    rms = float(np.sqrt(np.mean(act.astype(np.float64) ** 2))) if act.size else pk
    g = 10 ** (db / 20) / max(rms, 1e-9)
    g = min(g, 0.99 / pk)
    return (x * g).astype(np.float32)


def _fetch(repo, files):
    from huggingface_hub import snapshot_download
    try:
        d = snapshot_download(repo, allow_patterns=files, local_files_only=True)
        if all(os.path.exists(os.path.join(d, f)) for f in files): return d
    except Exception:
        pass
    return snapshot_download(repo, allow_patterns=files)


def _session(path, threads):
    import onnxruntime as ort
    so = ort.SessionOptions()
    so.intra_op_num_threads = threads; so.inter_op_num_threads = 1
    return ort.InferenceSession(path, so, providers=['CPUExecutionProvider'])


class UTMOS:
    """utmos22_strong.onnx: input 'wave' (1, T) 16 kHz raw; output 'mos' (1,), already on the 1-5 scale.
    One clip per call (the graph has no padding mask, so batches of unequal length would be wrong)."""
    def __init__(self, threads):
        d = _fetch('OpenVoiceOS-Model-Exports/utmos-onnx', ['utmos22_strong.onnx'])
        self.sess = _session(os.path.join(d, 'utmos22_strong.onnx'), threads)

    def scores(self, x):
        return {'utmos22': float(self.sess.run(None, {'wave': x[None, :]})[0][0])}


class DNSMOS:
    """sig_bak_ovr.onnx (P.835, raw 9.01 s window) and model_v8.onnx (P.808, 120-band log-mel), with the
    upstream polynomial mapping (non-personalised) of DNS-Challenge DNSMOS/dnsmos_local.py."""
    WIN = int(9.01 * FS)
    P_SIG = np.poly1d([-0.08397278, 1.22083953, 0.0052439])
    P_BAK = np.poly1d([-0.13166888, 1.60915514, -0.39604546])
    P_OVR = np.poly1d([-0.06766283, 1.11546468, 0.04602535])

    def __init__(self, threads):
        d = _fetch('OpenVoiceOS-Model-Exports/dnsmos-onnx', ['sig_bak_ovr.onnx', 'model_v8.onnx'])
        self.p835 = _session(os.path.join(d, 'sig_bak_ovr.onnx'), threads)
        self.p808 = _session(os.path.join(d, 'model_v8.onnx'), threads)

    @staticmethod
    def _mel(seg):
        import librosa
        m = librosa.feature.melspectrogram(y=seg, sr=FS, n_fft=321, hop_length=160, n_mels=120)
        return ((librosa.power_to_db(m, ref=np.max) + 40) / 40).T

    def scores(self, x):
        a = x
        while len(a) < self.WIN: a = np.concatenate([a, a])
        hops = int(np.floor(len(a) / FS) - 9.01) + 1
        acc = []
        for h in range(hops):
            seg = a[h * FS: h * FS + self.WIN]
            if len(seg) < self.WIN: continue
            sig, bak, ovr = self.p835.run(None, {'input_1': seg[None, :].astype(np.float32)})[0][0]
            p808 = self.p808.run(None, {'input_1': self._mel(seg[:-160]).astype(np.float32)[None]})[0][0][0]
            acc.append([self.P_SIG(sig), self.P_BAK(bak), self.P_OVR(ovr), p808])
        s, b, o, p = np.mean(acc, axis=0)
        return {'dnsmos-sig': float(s), 'dnsmos-bak': float(b), 'dnsmos-ovrl': float(o), 'dnsmos-p808': float(p)}


_UT = ('UTMOS22 strong (SSL wav2vec 2.0 + BLSTM + listener embedding), ONNX opset 17',
       'OpenVoiceOS-Model-Exports/utmos-onnx', ['utmos22_strong.onnx'],
       'MIT (sarulab-speech/UTMOS22 -> tarepan/SpeechMOS -> ONNX export by OpenVoiceOS)', 411,
       'BVCC (VoiceMOS 2022 main track): MOS of TTS/VC samples from Blizzard, VCC and ESPnet systems')
_DN = ('DNSMOS P.835 + P.808 (CNNs on waveform / log-mel), ONNX', 'OpenVoiceOS-Model-Exports/dnsmos-onnx',
       ['sig_bak_ovr.onnx', 'model_v8.onnx'], 'MIT (microsoft/DNS-Challenge LICENSE-CODE; files byte-identical, '
       'sha256 checked 2026-12-15)', 1.4, 'P.808 / P.835 crowd ratings of noisy and noise-suppressed real speech')

PREDICTORS = {s.name: s for s in [
    Spec('utmos22', 'utmos', 'naturalness MOS of TTS/VC speech', *_UT, source=UTMOS),
    Spec('dnsmos-sig', 'dnsmos', 'P.835 SIG: distortion of the speech signal', *_DN, source=DNSMOS),
    Spec('dnsmos-ovrl', 'dnsmos', 'P.835 OVRL: overall quality', *_DN, source=DNSMOS),
    Spec('dnsmos-bak', 'dnsmos', 'P.835 BAK: background noise (not a voice measure)', *_DN, source=DNSMOS),
    Spec('dnsmos-p808', 'dnsmos', 'P.808 overall MOS', *_DN, source=DNSMOS),
]}
ALIASES = {'utmos': 'utmos22', 'dnsmos': 'dnsmos-ovrl'}

_models = {}


def resolve(name):
    name = ALIASES.get(name, name)
    if name not in PREDICTORS:
        raise KeyError('unknown MOS predictor %r; known: %s' % (name, ', '.join(list(PREDICTORS) + list(ALIASES))))
    return name


def is_mos(name):
    """True if name is a MOS predictor (used by the harness to route a judge name)."""
    try:
        resolve(name); return True
    except KeyError:
        return False


class Predictor:
    def __init__(self, name, model):
        self.name, self.model, self.spec = name, model, PREDICTORS[name]

    def score(self, audio):
        return self.model.scores(level(audio))[self.name]

    def scores(self, audio):
        """Every output of the underlying model (DNSMOS: sig, bak, ovrl, p808) from one pass."""
        return self.model.scores(level(audio))


def get(name, threads=None):
    """Return a loaded predictor; one model per (model, threads) per process."""
    name = resolve(name)
    t = int(threads or os.environ.get('GECKO_JUDGE_THREADS') or 1)
    spec = PREDICTORS[name]
    key = (spec.model, t)
    if key not in _models:
        _models[key] = spec.source(t)
    return Predictor(name, _models[key])


def names():
    return list(PREDICTORS)
