"""eSpeak NG (en-us) and Kokoro-82M (int8, am_michael, with our phones) on the 100 sentences of the confirm run, judged as run-h46.py does.
  python3 refs.py <release3 scripts dir> <work dir>       rows: <work dir>/rows-refs.jsonl, the format of rows-h46"""
import importlib.util, json, os, subprocess, sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly
from math import gcd
sys.dont_write_bytecode = True
H = os.path.dirname(os.path.abspath(__file__)); GP = os.path.abspath(os.path.join(H, '..', '..')); W = sys.argv[2]
sys.path.insert(0, sys.argv[1]); os.environ['R3_WORK'] = W
import lossrun
from harness import augment
T = [x['text'] for x in json.load(open(os.path.join(H, 'sentences.json')))]
def to16(fs, x):
    x = x.astype(np.float32) / (32768 if x.dtype == np.int16 else 1); g = gcd(fs, 16000)
    return resample_poly(x, 16000 // g, fs // g).astype(np.float32)
def espeak():
    for i, t in enumerate(T):
        p = os.path.join(W, 'e%d.wav' % i); subprocess.run(['espeak-ng', '-v', 'en-us', '-w', p, t], check=True); yield to16(*wavfile.read(p)); os.unlink(p)
def kokoro():
    s = importlib.util.spec_from_file_location('kp', os.path.join(GP, 'tools', 'kokoro-prosody.py')); k = importlib.util.module_from_spec(s); s.loader.exec_module(k)
    f = os.path.join(W, 'texts.json'); json.dump(T, open(f, 'w'))
    phr = json.loads(subprocess.check_output(['node', os.path.join(GP, 'tools', 'prosody-transfer.mjs'), 'phones', f]))['phrases']
    vocab = json.load(open(k.hf_hub_download(k.REPO, 'tokenizer.json')))['model']['vocab']; S = k.session(1)
    pack = np.fromfile(k.hf_hub_download(k.REPO, 'voices/%s.bin' % k.VOICE_FILES['man']), dtype=np.float32).reshape(-1, 1, 256)
    for p in phr:
        toks, _ = k.tokens_for(p, vocab)
        w = S.run(['waveform'], {'input_ids': np.array([[t[0] for t in toks]], dtype=np.int64), 'style': pack[min(len(toks) - 3, len(pack) - 1)], 'speed': np.array([1.0], dtype=np.float32)})[0]
        yield to16(24000, np.asarray(w).reshape(-1))
# One judge in memory at a time (all four need about 4 GB); a judge waits until 3.5 GB are free. Transcripts are kept per judge, so a run can stop.
import gc, time
from harness import judges, mos
A = {}
for name, gen in (('espeak', espeak), ('kokoro', kokoro)):
    for i, x in enumerate(gen()): A[name, i] = x
    print('rendered', name, flush=True)
def free(): return next(int(l.split()[1]) for l in open('/proc/meminfo') if l.startswith('MemAvailable')) / 1e6
M = {k: {} for k in A}
for j in ('utmos22', 'parakeet-tdt', 'moonshine-base', 'whisper-small', 'hubert-large'):
    f = os.path.join(W, 'ref-%s.json' % j); done = json.load(open(f)) if os.path.exists(f) else None
    if done is None:
        while free() < 3.5: time.sleep(20)
        J = mos.get('utmos22', threads=1) if j == 'utmos22' else judges.JUDGES[j].factory(judges.JUDGES[j], 1); done = {}
        for (n, i), x in A.items():
            done['%s %d' % (n, i)] = {'utmos22': round(J.score(x), 5)} if j == 'utmos22' else {
                ('%s|%s' if j == 'hubert-large' else '%s|%s|hyp') % (j, c): J.transcribe(augment.apply(c, x, rng=0)) for c in ('clean', 'tel')}
        json.dump(done, open(f, 'w')); del J; gc.collect(); print('judged', j, flush=True)
    for (n, i) in A: M[n, i].update(done['%s %d' % (n, i)])
with open(os.path.join(W, 'rows-refs.jsonl'), 'w') as out:
    for (n, i), m in M.items(): out.write(json.dumps({'v': 'man', 'n': n, 's': 'h46', 'i': i, 'seed': 7, 'm': m}) + '\n')
