"""Kokoro-82M opened: exact lengths, pitch and energy for any text, and its sound made from other lengths, pitch and energy.
  python3 kok.py labels <texts.json {id: text}> <out.json> [--voice am_michael] [--threads 1]     labels for each of OUR phones, no sound (section 2 of README.md says what each field is)
  python3 kok.py check                                                                          the opened model against the whole one
In Python: K = Kokoro(); u = K.units(phrases) ; dur, f0, n = K.front(u) ; y = K.sound(u, dur, f0, n) ; f0, n = K.melody(u, dur)
Model: hexgrad/Kokoro-82M v1.0 (Apache-2.0), ONNX copy of onnx-community, full precision. The parts are cut out of its graph one time and kept in WORK (not in the repository).
Three cuts: /encoder/Clip_output_0 = whole steps of 25 ms for each symbol; F0_proj and N_proj = pitch (Hz) and energy (ln of the norm of the mel spectrum) for each 12.5 ms."""
import json, os, subprocess, sys, time
import numpy as np
W = '/home/user/wt-diff-dl/kokoro/'; H = os.path.dirname(os.path.abspath(__file__)); REPO = 'onnx-community/Kokoro-82M-v1.0-ONNX'
DUR, F0, EN = '/encoder/Clip_output_0', '/encoder/F0_proj/Conv_output_0', '/encoder/N_proj/Conv_output_0'; STEP = .025; HALF = .0125
SPLIT = dict(front=(['input_ids', 'style', 'speed'], [DUR, F0, EN]), melody=(['input_ids', 'style', DUR], [F0, EN]), back=(['input_ids', 'style', DUR, F0, EN], ['waveform']))
# ARPAbet -> the symbols of Kokoro (US English). AH and ER depend on the stress. AX and DX come only from our planner.
VOWEL = dict(AA='ɑ', AE='æ', AO='ɔ', AW='W', AY='I', EH='ɛ', EY='A', IH='ɪ', IY='i', OW='O', OY='Y', UH='ʊ', UW='u', AX='ə')
CONS = dict(B='b', CH='ʧ', D='d', DH='ð', DX='ɾ', F='f', G='ɡ', HH='h', JH='ʤ', K='k', L='l', M='m', N='n', NG='ŋ', P='p', R='ɹ', S='s', SH='ʃ', T='t', TH='θ', V='v', W='w', Y='j', Z='z', ZH='ʒ')
V16 = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW AX'.split())
FUNC = json.load(open(H + '/function-stress.json'))['stress']  # our front end gives each function word full stress; Kokoro never saw this in its training
def symbols(p, st):
    if p == 'AH': return ['ʌ'] if st > 0 else ['ə']
    if p == 'ER': return ['ɜ', 'ɹ'] if st > 0 else ['ə', 'ɹ']
    return [VOWEL[p]] if p in VOWEL else [CONS[p]]
def cut():
    import onnx; from huggingface_hub import hf_hub_download as get
    os.makedirs(W + 'onnx', exist_ok=True); m = onnx.load(get(REPO, 'onnx/model.onnx')); have = {v.name for v in list(m.graph.value_info) + list(m.graph.output) + list(m.graph.input)}
    for n in (DUR, F0, EN):
        if n not in have: m.graph.value_info.append(onnx.helper.make_tensor_value_info(n, 1, [1, None] if n == DUR else [1, 1, None]))
    e = onnx.utils.Extractor(m)
    for k, (i, o) in SPLIT.items(): onnx.save(e.extract_model(i, o), W + f'onnx/{k}.onnx')
class Kokoro:
    def __init__(self, voice='am_michael', threads=1):
        from huggingface_hub import hf_hub_download as get; import onnxruntime as ort
        if not os.path.exists(W + 'onnx/back.onnx'): cut()
        self.vocab = json.load(open(get(REPO, 'tokenizer.json')))['model']['vocab']; self.inv = {v: k for k, v in self.vocab.items()}; self.pack = np.fromfile(get(REPO, f'voices/{voice}.bin'), dtype=np.float32).reshape(-1, 1, 256); self.S = {}; self.ort = ort; self.threads = threads; self.get = get
    def run(self, k, **x):
        if k not in self.S:
            o = self.ort.SessionOptions(); o.intra_op_num_threads = self.threads; o.inter_op_num_threads = 1; self.S[k] = self.ort.InferenceSession(self.get(REPO, 'onnx/model.onnx') if k == 'whole' else W + f'onnx/{k}.onnx', o, providers=['CPUExecutionProvider'])
        return self.S[k].run(None, x)
    def units(self, phrases):
        """phrases of textToPhrases -> list of (symbol id, kind, our phone). kinds: pad, phone, stress (before the vowel of this phone), space (after this phone), mark (after this phone)"""
        u = [(0, 'pad', -1)]; k = 0
        for a, ph in enumerate(phrases):
            for b, w in enumerate(ph['words']):
                if b: u.append((self.vocab[' '], 'space', k - 1))
                fs = FUNC.get(w['text'].lower()) if w['func'] else None; fs = fs and fs[b == len(ph['words']) - 1]
                for p, st in w['phones']:
                    orig = -1 if st is None else st
                    st = -1 if st is None else st if fs is None or st <= 0 else fs
                    if p in V16 and st > 0: u.append((self.vocab['ˈ' if st == 1 else 'ˌ'], 'stress', k))
                    u += [(self.vocab[s], 'phone', k) for s in symbols(p, orig)]; k += 1
            u.append((self.vocab[ph['end'] if ph['end'] in self.vocab else '.'], 'mark', k - 1))
            if a < len(phrases) - 1: u.append((self.vocab[' '], 'mark', k - 1))
        return u + [(0, 'pad', -1)]
    def text(self, u): return ''.join(self.inv[q[0]] if q[0] else '' for q in u)
    def base(self, u): return dict(input_ids=np.array([[q[0] for q in u]], np.int64), style=self.pack[min(len(u) - 3, len(self.pack) - 1)])
    def front(self, u, speed=1.): d, f, n = self.run('front', **self.base(u), speed=np.array([speed], np.float32)); return d.reshape(-1).astype(int), f.reshape(-1), n.reshape(-1)
    def melody(self, u, dur): f, n = self.run('melody', **self.base(u), **{DUR: np.asarray(dur, np.float32)[None]}); return f.reshape(-1), n.reshape(-1)
    def sound(self, u, dur, f, n): return self.run('back', **self.base(u), **{DUR: np.asarray(dur, np.float32)[None], F0: np.asarray(f, np.float32)[None, None], EN: np.asarray(n, np.float32)[None, None]})[0].reshape(-1)
def phrases(texts, src=H + '/../../../src/'):
    """our front end: the words of a text as the page speaks them (spoken.js, g2p.js)"""
    return json.loads(subprocess.run(['node', H + '/phrases.mjs'], input=json.dumps(texts), capture_output=True, text=True, check=True).stdout)
if __name__ == '__main__':
    K = Kokoro(threads=int(sys.argv[sys.argv.index('--threads') + 1]) if '--threads' in sys.argv else 1, voice=sys.argv[sys.argv.index('--voice') + 1] if '--voice' in sys.argv else 'am_michael')
    if sys.argv[1] == 'check':
        for i, p in phrases(json.load(open(H + '/sentences.json'))).items():
            u = K.units(p); d, f, n = K.front(u); a = K.run('whole', **K.base(u), speed=np.array([1.], np.float32))[0].reshape(-1); b = K.sound(u, d, f, n); f2, n2 = K.melody(u, d); print(i, K.text(u)); print('   steps', d.sum(), 'sound', len(a), len(a) / d.sum(), 'largest difference: sound %.2g of %.2g' % (np.abs(a - b).max(), np.abs(a).max()), 'pitch %.2g energy %.2g' % (np.abs(f - f2).max(), np.abs(n - n2).max()))
    else:
        from labels import label; T = json.load(open(sys.argv[2])); t = time.time(); P = phrases(T); a = time.time(); o = {}
        for i, p in P.items(): u = K.units(p); o[i] = label(u, p, *K.front(u)); o[i]['text'] = T[i]
        s = sum(q['steps'] for q in o.values()) * STEP; json.dump(o, open(sys.argv[3], 'w')); print(len(o), 'texts, %.0f s of speech; words to phones %.2f s, labels %.2f s = %.0f times real time' % (s, a - t, time.time() - a, s / (time.time() - a)))
