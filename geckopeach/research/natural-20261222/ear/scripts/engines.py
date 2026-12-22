"""engines.py <repo> <work dir>: eSpeak NG, Kokoro-82M (4 voices, our phones) and Kitten TTS nano 0.2 on sentences.json -> <work>/raw/<system>/<id>.wav"""
import importlib.util, json, os, re, subprocess, sys
import numpy as np, onnxruntime as ort, soundfile as sf
from huggingface_hub import hf_hub_download as get
R, W = sys.argv[1:3]; H = os.path.dirname(os.path.abspath(__file__)); S = json.load(open(H + '/../sentences.json')); T = [s['text'] for s in S]
def put(n, i, x, fs): os.makedirs(f'{W}/raw/{n}', exist_ok=True); x = np.asarray(x).reshape(-1); sf.write(f'{W}/raw/{n}/{i}.wav', x / max(1e-9, abs(x).max()) * .7, fs)
def es(): 
    for n, v in (('espeak-m', 'en-us'), ('espeak-f', 'en-us+f3')):
        os.makedirs(f'{W}/raw/{n}', exist_ok=True)
        for s in S: subprocess.run(['espeak-ng', '-v', v, '-w', f'{W}/raw/{n}/{s["id"]}.wav', s['text']], check=True)
def kok():
    sp = importlib.util.spec_from_file_location('kp', R + '/geckopeach/tools/kokoro-prosody.py'); k = importlib.util.module_from_spec(sp); sp.loader.exec_module(k)
    json.dump(T, open(W + '/t.json', 'w'))
    phr = json.loads(subprocess.check_output(['node', R + '/geckopeach/tools/prosody-transfer.mjs', 'phones', W + '/t.json']))['phrases']
    vocab = json.load(open(get(k.REPO, 'tokenizer.json')))['model']['vocab']; o = ort.SessionOptions(); o.intra_op_num_threads = 1; s1 = ort.InferenceSession(get(k.REPO, 'onnx/model.onnx'), o)
    for v in ('am_michael', 'am_fenrir', 'af_bella', 'af_heart'):
        pack = np.fromfile(get(k.REPO, f'voices/{v}.bin'), dtype=np.float32).reshape(-1, 1, 256)
        for s, p in zip(S, phr):
            t, _ = k.tokens_for(p, vocab)
            put('kokoro-' + v, s['id'], s1.run(['waveform'], {'input_ids': np.array([[q[0] for q in t]], dtype=np.int64), 'style': pack[min(len(t) - 3, len(pack) - 1)], 'speed': np.array([1.], dtype=np.float32)})[0], 24000)
def kit():
    sym = '$;:,.!?¡¿—…"«»"" ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzɑɐɒæɓʙβɔɕçɗɖðʤəɘɚɛɜɝɞɟʄɡɠɢʛɦɧħɥʜɨɪʝɭɬɫɮʟɱɯɰŋɳɲɴøɵɸθœɶʘɹɺɾɻʀʁɽʂʃʈʧʉʊʋⱱʌɣɤʍχʎʏʑʐʒʔʡʕʢǀǁǂǃˈˌːˑʼʴʰʱʲʷˠˤ˞↓↑→↗↘\'̩\'ᵻ'
    ix = {c: i for i, c in enumerate(sym)}; rp = 'KittenML/kitten-tts-nano-0.2'
    vo = np.load(get(rp, 'voices.npz')); o = ort.SessionOptions(); o.intra_op_num_threads = 1; m = ort.InferenceSession(get(rp, 'kitten_tts_nano_v0_2.onnx'), o)
    for v in ('expr-voice-2-m', 'expr-voice-2-f'):
        st = vo[v]
        for s in S:
            p = ' '.join(l.strip() for l in subprocess.check_output(['espeak-ng', '-q', '--ipa', '-v', 'en-us', s['text']], text=True).splitlines()) + '.'
            ids = [0] + [ix[c] for c in ' '.join(re.findall(r'\w+|[^\w\s]', p)) if c in ix] + [0]
            y = m.run(None, {'input_ids': np.array([ids], dtype=np.int64), 'style': st[:1] if st.shape[0] == 1 else st[min(len(s['text']), len(st) - 1)][None], 'speed': np.array([1.], dtype=np.float32)})[0]
            put('kitten-' + v[-1], s['id'], y, 24000)
for f in (es, kit, kok):
    if len(sys.argv) < 4 or f.__name__ in sys.argv[3]: f(); print(f.__name__, flush=True)
