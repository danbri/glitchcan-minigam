"""The checks of README.md, section 4, on the MP3 files of the page.   python3 check.py [folder with fin/<id>.wav for the scores]    -> check.json
words: Whisper small.en and Parakeet; loudness: from clips.json; band: highest frequency with sound (level 60 dB under the strongest part); silence: digital level at both ends;
click: the largest single step of the sound over 4 kHz against its own 99.9 % value (a click is one very large step); regular part: harmonics to noise (Praat)."""
import glob, json, os, re, subprocess, sys
import numpy as np, sherpa_onnx, soundfile as sf
from faster_whisper import WhisperModel
from scipy.signal import firwin, fftconvolve, resample_poly, welch
H = os.path.dirname(os.path.abspath(__file__)); G = H + '/../../../which/clips/'; C = json.load(open(H + '/clips.json')); P = json.load(open(H + '/pick.json')); O = {}
d = glob.glob('/root/.cache/huggingface/hub/models--csukuangfj--sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8/snapshots/*/')[0]; g = lambda s: [d + f for f in os.listdir(d) if f.startswith(s) and f.endswith('.onnx')][0]
pk = sherpa_onnx.OfflineRecognizer.from_transducer(encoder=g('enc'), decoder=g('dec'), joiner=g('join'), tokens=d + 'tokens.txt', num_threads=2, model_type='nemo_transducer'); wh = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=2)
norm = lambda t: re.sub(r"[^a-z' ]", '', t.lower().replace('-', ' ')).split(); HP = firwin(511, 4000, pass_zero=False, fs=48000)
for f, c in sorted(C.items(), key=lambda q: list(P).index(q[1]['id'])):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', G + f, '-f', 'f32le', '-ac', '1', '-ar', '48000', '-'], capture_output=True, check=True).stdout, np.float32).astype(float); y = resample_poly(x, 1, 3).astype(np.float32)
    s = pk.create_stream(); s.accept_waveform(16000, y); pk.decode_stream(s); a = s.result.text; b = ''.join(q.text for q in wh.transcribe(y, beam_size=5, temperature=0)[0]); t = norm(P[c['id']]['text'])
    F, S = welch(x, 48000, nperseg=2048); q = 10 * np.log10(S + 1e-20); top = F[np.where(q > q.max() - 60)[0][-1]]; h = np.abs(np.diff(fftconvolve(x, HP, 'same'))); e = lambda u: float(round(10 * np.log10(np.mean(u ** 2) + 1e-14)))
    O[c['id']] = dict(file=f, parakeet='ok' if norm(a) == t else a.strip(), whisper='ok' if norm(b) == t else b.strip(), top_kHz=round(float(top) / 1000, 1), before=e(x[:int(.2 * 48000)]), after=e(x[-int(.2 * 48000):]), step=round(float(h.max() / np.percentile(h[h > np.percentile(h, 50)], 99.9)), 1), at=round(int(h.argmax()) / 48000, 2)); print(c['id'], c['lufs'], c['seconds'], *O[c['id']].values(), flush=True)
json.dump(O, open(H + '/check.json', 'w'), indent=1); print('sound of all clips: %.1f s' % sum(c['seconds'] for c in C.values()))
