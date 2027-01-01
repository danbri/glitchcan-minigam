"""Are the repaired words heard? Three speech recognisers write each sentence (clear sound).   python3 hear.py <folder of say.mjs> <texts.json> <changed.json> <out.json>"""
import glob, json, os, re, sys, numpy as np, soundfile as sf, sherpa_onnx
from faster_whisper import WhisperModel
d, texts, changed, out = sys.argv[1:]; T, C = json.load(open(texts)), json.load(open(changed))
h = lambda m: glob.glob(os.path.expanduser(f'~/.cache/huggingface/hub/{m}/snapshots/*/'))[0]
w = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=2); p = h('models--csukuangfj--sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8'); z = h('models--k2-fsa--sherpa-onnx-zipformer-gigaspeech-2023-12-12'); O = sherpa_onnx.OfflineRecognizer
P = O.from_transducer(encoder=p + 'encoder.int8.onnx', decoder=p + 'decoder.int8.onnx', joiner=p + 'joiner.int8.onnx', tokens=p + 'tokens.txt', num_threads=2, model_type='nemo_transducer')
Z = O.from_transducer(encoder=z + 'encoder-epoch-30-avg-1.int8.onnx', decoder=z + 'decoder-epoch-30-avg-1.int8.onnx', joiner=z + 'joiner-epoch-30-avg-1.int8.onnx', tokens=z + 'tokens.txt', num_threads=2)
def sherpa(r, x): s = r.create_stream(); s.accept_waveform(16000, x); r.decode_stream(s); return s.result.text
EAR = {'whisper small.en': lambda x: ' '.join(s.text for s in w.transcribe(x, language='en', beam_size=5, condition_on_previous_text=False, temperature=0)[0]), 'parakeet 0.6b v2': lambda x: sherpa(P, x), 'zipformer gigaspeech': lambda x: sherpa(Z, x)}
R = json.load(open(out)) if os.path.exists(out) else {}
for v in ('old', 'new'):
    for who in sorted(os.listdir(f'{d}/{v}')):
        for i in T:
            k = f'{v} {who} {i}'
            if k in R: continue
            x = sf.read(f'{d}/{v}/{who}/{i}.wav')[0].astype(np.float32); x = np.r_[np.zeros(6400, np.float32), .06 * x / np.mean(x[np.abs(x) > .01] ** 2) ** .5, np.zeros(6400, np.float32)].astype(np.float32)
            R[k] = {n: f(x) for n, f in EAR.items()}
        json.dump(R, open(out, 'w'), indent=0)
