"""[Copy from branch wip/geckopeach-loss, 25b45651.] Cached evaluation of knob settings by CTC loss and UTMOS22 (docs/geckopeach-loss-20261221.md).
Runner(shard, judges).eval(knobs, sentence, measures) -> {measure: value}; measures: '<ctc judge>|<cond>' (loss, nats per
character; the greedy text is kept too), 'utmos22', and '<asr judge>|<cond>|hyp' for the harness recognisers.
A render is keyed by its fingerprint (worker.mjs: score events + every render-time constant), so a knob that leaves a
sentence unchanged costs one plan() and no judge. Cache: <WORK>/cache-<shard>.jsonl, one line per new value; every shard's
file is read at the start. One process = one CPU thread (node renders while python waits)."""
import glob, hashlib, json, os, subprocess, sys
import numpy as np
from scipy.signal import resample_poly

HERE = os.path.dirname(os.path.abspath(__file__))
GP = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, os.path.join(GP, 'tools')); sys.path.insert(0, GP)
import onnxruntime as _ort  # noqa: E402
_IS = _ort.InferenceSession
def _session(*a, **k):  # no memory arena: it grows with every clip length (3 GB for hubert-large)
    for o in list(a) + list(k.values()):
        if isinstance(o, _ort.SessionOptions): o.enable_cpu_mem_arena = False; o.enable_mem_pattern = False
    return _IS(*a, **k)
_ort.InferenceSession = _session
import ctcloss  # noqa: E402
from harness import augment, judges, mos  # noqa: E402

WORK = os.environ.get('LOSS_WORK', '/tmp/claude-0/s/771556418488/scratchpad/geometry/loss')
CTC = ('w2v2-base', 'hubert-large')


class Runner:
    def __init__(self, shard='0', voice='man'):
        self.shard, self.voice, self.models = shard, voice, {}
        self.cache = {}
        for f in glob.glob(os.path.join(WORK, 'cache-*.jsonl')):
            for l in open(f):
                try: r = json.loads(l)
                except ValueError: continue
                self.cache[r['k']] = r['v']
        self.log = open(os.path.join(WORK, 'cache-%s.jsonl' % shard), 'a')
        self.p = subprocess.Popen(['node', os.path.join(HERE, 'worker.mjs')], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
        self.tmp = '/dev/shm/loss-%s-%d.f32' % (shard, os.getpid())
        self.new = 0

    def ask(self, **j):
        self.p.stdin.write(json.dumps({'voice': self.voice, **j}) + '\n'); self.p.stdin.flush()
        r = json.loads(self.p.stdout.readline())
        if 'error' in r: raise RuntimeError(r['error'])
        return r

    def put(self, k, v):
        self.cache[k] = v; self.log.write(json.dumps({'k': k, 'v': v}) + '\n'); self.log.flush()

    def model(self, m):
        if m not in self.models:
            self.models[m] = ctcloss.Loss(m, 1) if m in CTC else mos.get('utmos22', threads=1) if m == 'utmos22' else judges.get(m, threads=1)
        return self.models[m]

    def fp(self, knobs, text, seed=7):
        return self.ask(cmd='plan', knobs=knobs, text=text, seed=seed)['fp']

    def audio(self, knobs, text, seed=7):
        r = self.ask(cmd='render', knobs=knobs, text=text, seed=seed, out=self.tmp)
        x = np.fromfile(self.tmp, np.float32); os.unlink(self.tmp)
        if not r['finite']: raise RuntimeError('not finite')
        return resample_poly(x, 1, 3).astype(np.float32)

    def eval(self, knobs, text, measures, seed=7):
        f = self.fp(knobs, text, seed)
        miss = [m for m in measures if f + '|' + m not in self.cache]
        if miss:
            self.new += 1
            x = self.audio(knobs, text, seed)
            h = 'a' + hashlib.sha1(x.tobytes()).hexdigest()[:20]  # another setting with the same samples: no judge
            for m in list(miss):
                if h + '|' + m in self.cache: self.put(f + '|' + m, self.cache[h + '|' + m]); miss.remove(m)
            for m in miss:
                p = m.split('|')
                if m == 'utmos22': v = round(self.model(m).score(x), 5)
                elif p[0] in CTC and len(p) == 2:
                    r = self.model(p[0]).loss(x, text, p[1]); v = [round(r['loss'], 6), r['hyp']]
                else: v = self.model(p[0]).transcribe(augment.apply(p[1], x, rng=0))
                self.put(f + '|' + m, v); self.put(h + '|' + m, v)
        return f, {m: self.cache[f + '|' + m] for m in measures}
