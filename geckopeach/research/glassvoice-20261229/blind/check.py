"""Checks the MP3 files of the page as they are: words by two recognisers, band, silence, largest step between samples, pitch.   python3 check.py -> check.json"""
import glob, json, os, re, numpy as np, soundfile as sf, sherpa_onnx, parselmouth
from faster_whisper import WhisperModel
from scipy.signal import resample_poly, welch
H = os.path.dirname(os.path.abspath(__file__)) + '/'; G = H + '../../../glass/clips/'; C = json.load(open(H + 'clips.json')); P = json.load(open(H + 'pick.json')); out = {}
d = glob.glob('/root/.cache/huggingface/hub/models--csukuangfj--sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8/snapshots/*/')[0]; g = lambda s: [d + f for f in os.listdir(d) if f.startswith(s) and f.endswith('.onnx')][0]
R = sherpa_onnx.OfflineRecognizer.from_transducer(encoder=g('enc'), decoder=g('dec'), joiner=g('join'), tokens=d + 'tokens.txt', num_threads=2, model_type='nemo_transducer'); W = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=2)
plain = lambda t: re.sub(r"[^a-z' ]", '', t.lower().replace('-', ' ').replace('avour', 'avor')).split(); db = lambda x: float(10 * np.log10(np.mean(np.square(x)) + 1e-14))
for f, c in sorted(C.items(), key=lambda q: 'HKPFOSB'.index(q[1]['id'][0])):
    x, fs = sf.read(G + f); y = resample_poly(x, 1, 3).astype(np.float32); s = R.create_stream(); s.accept_waveform(16000, y); R.decode_stream(s); w = ' '.join(q.text for q in W.transcribe(y, beam_size=5, temperature=0)[0]).strip()
    F, p = welch(x, fs, nperseg=4096); band = lambda a, b: float(10 * np.log10(p[(F >= a) & (F < b)].sum() / p.sum() + 1e-14)); v = parselmouth.Sound(x, fs).to_pitch(pitch_floor=60, pitch_ceiling=400).selected_array['frequency']; v = v[v > 0]
    same = lambda t: 'all' if plain(t) == plain(P[c['id']]['text']) else t
    out[c['id']] = dict(file=f, parakeet=same(s.result.text.strip()), whisper=same(w), over_11500_dB=round(band(11500, 24000), 1), from_7500_to_11000_dB=round(band(7500, 11000), 1), before=round(db(x[:int(.25 * fs)]), 1), after=round(db(x[-int(.25 * fs):]), 1), step=round(float(np.abs(np.diff(x)).max()), 3), pitch_Hz=round(float(np.median(v))))
    print(c['id'], *out[c['id']].values(), sep=' | ', flush=True)
json.dump(out, open(H + 'check.json', 'w'), indent=1)
