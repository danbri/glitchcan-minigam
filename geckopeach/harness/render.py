"""Render workers and the render cache for the tuning harness.
A pool of long-lived node processes (geckopeach/tools/render-batch.mjs, one JSON job per line) renders
(knobs, text, voice) to 48 kHz WAV files in a cache directory. The cache key is a hash of the knobs, text,
voice and the engine id (a hash of the engine's source files, so a dirty tree or a Docker copy without .git
still gets a correct key); the git commit is recorded beside it for people. Writes are atomic (rename), so
shards on a shared file system can share one cache.
Usage: geckopeach/harness/README.md."""
import glob, hashlib, json, os, queue, subprocess, threading, uuid
from math import gcd
import numpy as np

from .config import REPO, TOOLS

ENGINE_FILES = ['geckopeach/src/*.js', 'geckopeach/tools/render.mjs', 'geckopeach/tools/render-batch.mjs',
                'geckopeach/tools/knobs.mjs', 'geckopeach/tools/analysis.mjs', 'geckopeach/data/*.json',
                'geckopeach/data/cmudict.txt']


def engine_id():
    h = hashlib.sha256()
    for pat in ENGINE_FILES:
        for p in sorted(glob.glob(os.path.join(REPO, pat))):
            if os.path.basename(p).startswith('knobs-'):
                continue  # tuned knob files are outputs, not engine
            h.update(os.path.relpath(p, REPO).encode()); h.update(open(p, 'rb').read())
    return h.hexdigest()[:16]


def git_sha():
    try:
        return subprocess.run(['git', '-C', REPO, 'rev-parse', 'HEAD'], capture_output=True, text=True,
                              check=True).stdout.strip()
    except Exception:
        return None


def knob_hash(knobs):
    return hashlib.sha256(json.dumps({k: round(float(v), 9) if isinstance(v, (int, float)) and not isinstance(v, bool) else v for k, v in sorted(knobs.items())}).encode()).hexdigest()[:16]


def cache_key(knobs, text, voice, eng):
    s = json.dumps([knob_hash(knobs), text, voice, eng])
    return hashlib.sha256(s.encode()).hexdigest()[:24]


def load16k(path):
    from scipy.io import wavfile
    from scipy.signal import resample_poly
    fs, x = wavfile.read(path)
    scale = 32768.0 if x.dtype == np.int16 else 2147483648.0 if x.dtype == np.int32 else 1.0
    x = x.astype(np.float32) / scale
    if x.ndim > 1:
        x = x.mean(axis=1)
    g = gcd(16000, fs)
    return resample_poly(x, 16000 // g, fs // g).astype(np.float32)


class RenderPool:
    """n long-lived render-batch.mjs workers; render() fills the cache and returns paths."""

    def __init__(self, n, cache_dir, eng=None):
        self.eng = eng or engine_id()
        self.dir = os.path.join(os.path.expanduser(cache_dir), self.eng)
        os.makedirs(self.dir, exist_ok=True)
        self.n = n
        self.procs = None
        self.stats = {'hits': 0, 'renders': 0, 'render_ms': 0}

    def _start(self):
        if self.procs is None:
            self.procs = [subprocess.Popen(['node', os.path.join(TOOLS, 'render-batch.mjs')], stdin=subprocess.PIPE,
                                           stdout=subprocess.PIPE, text=True, bufsize=1) for _ in range(self.n)]

    def path(self, knobs, text, voice):
        return os.path.join(self.dir, cache_key(knobs, text, voice, self.eng) + '.wav')

    def render(self, items):
        """items: list of (knobs, text, voice). Returns the list of WAV paths (rendered if not cached)."""
        paths = [self.path(*it) for it in items]
        todo = {}
        for it, p in zip(items, paths):
            if os.path.exists(p):
                self.stats['hits'] += 1
            else:
                todo[p] = it
        if todo:
            self._start()
            q = queue.Queue()
            for p, it in todo.items():
                q.put((p, it))
            errors = []

            def work(proc):
                while True:
                    try:
                        p, (knobs, text, voice) = q.get_nowait()
                    except queue.Empty:
                        return
                    tmp = f'{p}.{uuid.uuid4().hex[:8]}.tmp.wav'
                    proc.stdin.write(json.dumps({'knobs': knobs, 'items': [{'text': text, 'voice': voice, 'out': tmp}]}) + '\n')
                    proc.stdin.flush()
                    r = json.loads(proc.stdout.readline())
                    if r.get('ok'):
                        os.replace(tmp, p)
                        self.stats['renders'] += 1; self.stats['render_ms'] += r['ms']
                    else:
                        errors.append(r)
            ts = [threading.Thread(target=work, args=(p,)) for p in self.procs]
            [t.start() for t in ts]; [t.join() for t in ts]
            if errors:
                raise RuntimeError(f'render failed: {errors[0]}')
        return paths

    def close(self):
        for p in self.procs or []:
            p.stdin.close(); p.wait()
        self.procs = None
