"""Tune Geckopeach knobs for intelligibility: Whisper word error rate on Harvard sentences,
clean and degraded (telephone band, pink noise; 10 dB SNR gave about 100% WER for every setting, so no signal), maximised by a group-relative evolution strategy (no backpropagation).
Each generation samples a group of knob settings around the current mean (antithetic pairs),
scores all of them on the same minibatch, turns scores into group-relative advantages
(score minus group mean, over group std: the GRPO baseline), and moves the mean along the
advantage-weighted perturbations.

Needs: pip install faster-whisper scipy; node. Knobs: the *_KNOBS objects the engine exports
(list them: node geckopeach/tools/render-batch.mjs --list).
Usage:
  python3 -I geckopeach/tools/tune.py --out RUN [--gens 40] [--group 8] [--batch 6] [--voice man]
        [--knobs CONS_KNOBS.fricGain,CONS_KNOBS.sHz | --knobs CONS_KNOBS]   # tune a subset (prefix match)
        [--sigma-decay 0.98] [--heldout-every 5] [--init knobs.json]
  python3 -I geckopeach/tools/tune.py --out RUN --eval [knobs.json] [--sets train,heldout,heldout2]
Options: --sigma-decay multiplies sigma after every generation (floor --sigma-min). --heldout-every N
scores the current mean on the held-out list every N generations (log record 'heldout'). The mean
candidate (unperturbed mu) is scored in every group but is not part of the advantage; best.json keeps
the lowest-scoring mean so far, but on a 6-sentence minibatch that is noisy: always re-check with --eval.
The judge keeps faster-whisper's temperature fallback (greedy first; sampled at 0.2..1.0 when the greedy
text fails the compression or log-prob test) and sets CTranslate2's random seed to 0 before each decode,
so the same WAV always gives the same text. Unseeded, 3 of 28 identical WAVs got different transcripts.
Temperature 0 alone is repeatable but keeps repetition loops ("love you, love you, ...": WER 2.2 on a set).
--eval writes eval.json (per sentence and condition WER) into --out, for paired comparisons
(python3 -I geckopeach/tools/tune.py --compare A/eval.json B/eval.json: mean paired difference and its
standard error over sentences).
Method and results: the geckopeach skill, "Tuning".
"""
import argparse, json, os, random, re, subprocess, sys, threading, time, queue
from math import gcd
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly, butter, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__))

# IEEE 1969 Harvard sentences. Lists 1-2 train, list 3 held out.
TRAIN = [
    "The birch canoe slid on the smooth planks.", "Glue the sheet to the dark blue background.",
    "It's easy to tell the depth of a well.", "These days a chicken leg is a rare dish.",
    "Rice is often served in round bowls.", "The juice of lemons makes fine punch.",
    "The box was thrown beside the parked truck.", "The hogs were fed chopped corn and garbage.",
    "Four hours of steady work faced us.", "A large size in stockings is hard to sell.",
    "The boy was there when the sun rose.", "A rod is used to catch pink salmon.",
    "The source of the huge river is the clear spring.", "Kick the ball straight and follow through.",
    "Help the woman get back to her feet.", "A pot of tea helps to pass the evening.",
    "Smoky fires lack flame and heat.", "The soft cushion broke the man's fall.",
    "The salt breeze came across from the sea.", "The girl at the booth sold fifty bonds.",
]
HELDOUT = [
    "The small pup gnawed a hole in the sock.", "The fish twisted and turned on the bent hook.",
    "Press the pants and sew a button on the vest.", "The swan dive was far short of perfect.",
    "The beauty of the view stunned the young boy.", "Two blue fish swam in the tank.",
    "Her purse was full of useless trash.", "The colt reared and threw the tall rider.",
    "It snowed, rained, and hailed the same morning.", "Read verse out loud for pleasure.",
]

# Lists 4-5: a second held-out set, never used while tuning or choosing between runs' checkpoints
# (--eval --sets heldout2). Added 2026-12-15 because 10 held-out sentences gave a paired SE of about 0.09 WER.
HELDOUT2 = [
    "A king ruled the state in the early days.", "The ship was torn apart on the sharp reef.",
    "Sickness kept him home the third week.", "The wide road shimmered in the hot sun.",
    "The lazy cow lay in the cool grass.", "Lift the square stone over the fence.",
    "The rope will bind the seven books at once.", "Hop over the fence and plunge in.",
    "The friendly gang left the drug store.", "Mesh wire keeps chicks inside.",
    "The frosty air passed through the coat.", "The crooked maze failed to fool the mouse.",
    "Adding fast leaves us in a tight spot.", "The show was a flop from the very start.",
    "A saw is a tool used for making boards.", "The wagon moved on well oiled wheels.",
    "March the soldiers past the next hill.", "A cup of sugar makes sweet fudge.",
    "Place a rosebush near the porch steps.", "Both lost their lives in the raging storm.",
]

NUM = {'0': 'zero', '1': 'one', '2': 'two', '3': 'three', '4': 'four', '5': 'five', '6': 'six',
       '7': 'seven', '8': 'eight', '9': 'nine', '10': 'ten', '50': 'fifty'}


def words(s):
    s = s.lower().replace("'", '')
    toks = re.findall(r"[a-z]+|\d+", s)
    return [NUM.get(t, t) for t in toks]


def wer(ref, hyp):
    r, h = words(ref), words(hyp)
    d = list(range(len(h) + 1))
    for i in range(1, len(r) + 1):
        prev, d[0] = d[0], i
        for j in range(1, len(h) + 1):
            cur = min(d[j] + 1, d[j - 1] + 1, prev + (r[i - 1] != h[j - 1]))
            prev, d[j] = d[j], cur
    return d[len(h)] / max(1, len(r))


# Degradations, applied to 16 kHz float audio.
def _sos(kind, f):
    return butter(4, f, btype=kind, fs=16000, output='sos')

SOS_TEL = _sos('bandpass', [300, 3400])
SOS_LP4 = _sos('lowpass', 4000)


def degrade(x, cond, rng):
    if cond == 'clean':
        return x
    if cond == 'tel':
        return sosfilt(SOS_TEL, x).astype(np.float32)
    if cond == 'lp4k':
        return sosfilt(SOS_LP4, x).astype(np.float32)
    if cond.startswith('noise'):  # pink noise, noiseNN = NN dB SNR
        n = rng.standard_normal(len(x) + 1)
        f = np.fft.rfft(n); f[1:] /= np.sqrt(np.arange(1, len(f))); n = np.fft.irfft(f, len(n))[:len(x)]
        p = np.mean(x[np.abs(x) > 0.01 * np.max(np.abs(x))] ** 2) if np.any(x) else 1
        n *= np.sqrt(p / 10 ** (int(cond[5:]) / 10) / np.mean(n ** 2))
        return (x + n).astype(np.float32)
    raise ValueError(cond)


def load16k(path):
    fs, x = wavfile.read(path)
    x = x.astype(np.float32) / 32768
    g = gcd(fs, 16000)
    return resample_poly(x, 16000 // g, fs // g).astype(np.float32)


class Renderers:
    """A pool of long-lived node render workers (tools/render-batch.mjs)."""
    def __init__(self, n):
        self.procs = [subprocess.Popen(['node', os.path.join(HERE, 'render-batch.mjs')], stdin=subprocess.PIPE,
                                       stdout=subprocess.PIPE, text=True, bufsize=1) for _ in range(n)]

    def run(self, jobs):
        q = queue.Queue()
        for j in jobs:
            q.put(j)
        errors = []

        def work(p):
            while True:
                try:
                    j = q.get_nowait()
                except queue.Empty:
                    return
                p.stdin.write(json.dumps(j) + '\n'); p.stdin.flush()
                r = json.loads(p.stdout.readline())
                if not r.get('ok'):
                    errors.append(r)
        ts = [threading.Thread(target=work, args=(p,)) for p in self.procs]
        [t.start() for t in ts]; [t.join() for t in ts]
        if errors:
            raise RuntimeError(errors[0])


class Judge:
    def __init__(self, model='base.en', threads=4):
        from faster_whisper import WhisperModel
        self.m = WhisperModel(model, device='cpu', compute_type='int8', cpu_threads=threads)

    def text(self, audio):
        import ctranslate2
        ctranslate2.set_random_seed(0)
        segs, _ = self.m.transcribe(audio, beam_size=1, language='en', condition_on_previous_text=False,
                                    without_timestamps=True)
        return ' '.join(s.text for s in segs).strip()


def knob_spec():
    out = subprocess.run(['node', os.path.join(HERE, 'render-batch.mjs'), '--list'], capture_output=True, text=True, check=True)
    spec = json.loads(out.stdout)
    # render-batch.mjs --list names ranges 'CONS_KNOB.x' (from CONS_KNOB_RANGES) and defaults 'CONS_KNOBS.x'.
    ranges = {}
    for n, r in spec['ranges'].items():
        t, k = n.split('.')
        ranges[(t if t.endswith('S') else t + 'S') + '.' + k] = r
    spec['ranges'] = ranges
    names = [n for n in ranges if n in spec['defaults']]
    return names, spec['defaults'], spec['ranges']


def to_knobs(z, names, ranges):
    return {n: float(ranges[n][0] + np.clip(z[i], 0, 1) * (ranges[n][1] - ranges[n][0])) for i, n in enumerate(names)}


def evaluate(cands, sents, conds, voice, rend, judge, tmp, rng):
    """Mean WER per candidate over sentences x conditions, and the transcripts."""
    jobs = []
    for ci, k in enumerate(cands):  # one job per sentence, so a single candidate still uses every worker
        jobs += [{'knobs': k, 'items': [{'text': s, 'voice': voice, 'out': os.path.join(tmp, f'c{ci}-s{si}.wav')}]}
                 for si, s in enumerate(sents)]
    rend.run(jobs)
    res = []
    for ci in range(len(cands)):
        ws, hyps = [], []
        for si, s in enumerate(sents):
            a = load16k(os.path.join(tmp, f'c{ci}-s{si}.wav'))
            for c in conds:
                h = judge.text(degrade(a, c, np.random.default_rng(si)))
                ws.append(wer(s, h)); hyps.append((c, s, h))
        res.append((float(np.mean(ws)), hyps))
    return res


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', required=True)
    ap.add_argument('--gens', type=int, default=40)
    ap.add_argument('--group', type=int, default=8)
    ap.add_argument('--batch', type=int, default=6)
    ap.add_argument('--sigma', type=float, default=0.12)
    ap.add_argument('--lr', type=float, default=0.25)
    ap.add_argument('--voice', default='man')
    ap.add_argument('--conds', default='clean,tel,noise20')
    ap.add_argument('--model', default='base.en')
    ap.add_argument('--workers', type=int, default=3)
    ap.add_argument('--init', help='knobs.json to start from')
    ap.add_argument('--eval', nargs='?', const='', default=None, help='evaluate knobs.json (or defaults) on all sentences')
    ap.add_argument('--seed', type=int, default=1)
    ap.add_argument('--knobs', help='comma list of knob names or prefixes to tune (default all)')
    ap.add_argument('--sigma-decay', type=float, default=1.0)
    ap.add_argument('--sigma-min', type=float, default=0.03)
    ap.add_argument('--heldout-every', type=int, default=0)
    ap.add_argument('--sets', default='train,heldout', help='--eval sets: train, heldout, heldout2')
    ap.add_argument('--compare', nargs=2, help='two eval.json files: paired WER difference per set')
    a = ap.parse_args()
    if a.compare:
        A, B = (json.load(open(f)) for f in a.compare)
        for label in A:
            if label not in B:
                continue
            ka = {(r['cond'], r['sent']): r['wer'] for r in A[label]}
            kb = {(r['cond'], r['sent']): r['wer'] for r in B[label]}
            for c in sorted({k[0] for k in ka}):
                d = np.array([kb[k] - ka[k] for k in ka if k[0] == c and k in kb])
                print(f'{label:8s} {c:6s} n={len(d):2d}  A {np.mean([ka[k] for k in ka if k[0]==c]):.3f}'
                      f'  B-A {d.mean():+.3f} +- {d.std(ddof=1)/np.sqrt(len(d)):.3f} (se)')
        return
    os.makedirs(a.out, exist_ok=True)
    tmp = os.path.join(a.out, 'wav'); os.makedirs(tmp, exist_ok=True)
    conds = a.conds.split(',')
    rng = np.random.default_rng(a.seed); random.seed(a.seed)
    names, defaults, ranges = knob_spec()
    if a.knobs:
        pre = a.knobs.split(',')
        names = [n for n in names if any(n == p or n.startswith(p + '.') or n.split('.')[-1] == p for p in pre)]
    rend = Renderers(a.workers)
    judge = Judge(a.model)

    def norm(k):
        return np.array([(k.get(n, defaults[n]) - ranges[n][0]) / (ranges[n][1] - ranges[n][0]) for n in names], float)

    start = json.load(open(a.init)) if a.init else {}
    if a.eval is not None:
        k = json.load(open(a.eval)) if a.eval else start
        rows = {}
        SETS = {'train': TRAIN, 'heldout': HELDOUT, 'heldout2': HELDOUT2}
        for label in a.sets.split(','):
            sents = SETS[label]
            t = time.time()
            (m, hyps), = evaluate([k], sents, conds, a.voice, rend, judge, tmp, rng)
            per = {c: float(np.mean([wer(s, h) for cc, s, h in hyps if cc == c])) for c in conds}
            print(json.dumps({'set': label, 'wer': round(m, 4), 'per_cond': per, 'secs': round(time.time() - t, 1)}), flush=True)
            rows[label] = [{'cond': c, 'sent': s, 'hyp': h, 'wer': wer(s, h)} for c, s, h in hyps]
            for c, s, h in hyps:
                if c == 'clean':
                    print('   ', s, '->', h)
        json.dump(rows, open(os.path.join(a.out, 'eval.json'), 'w'), indent=1)
        return

    if not names:
        sys.exit('no knobs exported by the engine (render-batch.mjs --list is empty)')
    base = {n: start.get(n, defaults[n]) for n in defaults}

    def full(z):
        return {**base, **to_knobs(z, names, ranges)}
    mu = np.clip(norm(start), 0, 1)
    sigma = a.sigma
    d = len(names)
    best = (9.0, None)
    log = open(os.path.join(a.out, 'log.jsonl'), 'a')
    print(f'{d} knobs, group {a.group}, batch {a.batch}, conds {conds}: {names}', flush=True)
    for g in range(a.gens):
        t = time.time()
        sents = random.sample(TRAIN, a.batch)
        eps = rng.standard_normal((a.group // 2, d))
        eps = np.concatenate([eps, -eps])
        zs = [mu] + [np.clip(mu + sigma * e, 0, 1) for e in eps]
        res = evaluate([full(z) for z in zs], sents, conds, a.voice, rend, judge, tmp, rng)
        w = np.array([r[0] for r in res])
        r = -w[1:]
        adv = (r - r.mean()) / (r.std() + 1e-6)
        mu = np.clip(mu + a.lr * (adv[:, None] * eps).mean(0), 0, 1)
        if w[0] < best[0]:
            best = (float(w[0]), full(zs[0]))
        i = int(np.argmin(w))
        rec = {'gen': g, 'mean_wer': float(w[0]), 'group_mean': float(w[1:].mean()), 'group_best': float(w[i]),
               'sigma': round(sigma, 4), 'secs': round(time.time() - t, 1), 'mu': full(mu)}
        sigma = max(a.sigma_min, sigma * a.sigma_decay)
        if a.heldout_every and (g + 1) % a.heldout_every == 0:
            (hw, _), = evaluate([full(mu)], HELDOUT, conds, a.voice, rend, judge, tmp, rng)
            rec['heldout'] = hw
            print(f'        held-out WER of mean {hw:.3f}', flush=True)
        log.write(json.dumps(rec) + '\n'); log.flush()
        print(f"gen {g:3d}  mean-knobs WER {w[0]:.3f}  group {w[1:].mean():.3f}  best {w[i]:.3f}  {rec['secs']}s", flush=True)
        json.dump(full(mu), open(os.path.join(a.out, 'mu.json'), 'w'), indent=1)
        json.dump(best[1], open(os.path.join(a.out, 'best.json'), 'w'), indent=1)


if __name__ == '__main__':
    main()
