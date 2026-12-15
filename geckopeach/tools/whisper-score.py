"""Open-vocabulary intelligibility score with Whisper (faster-whisper, CPU, int8), for checks and as a
reward function for an optimiser.

CLI. Input: a manifest.json as tools/intelligibility.mjs writes it (entries engine, list, word, file),
optionally with sentence entries {engine, kind: 'sentence', id, text, file} (tools/render-sentences.py).
Output, per engine: single-word accuracy (the whole hypothesis must be the word, after normalising case,
punctuation, apostrophes and digits to words; a short homophone table applies) and sentence WER
(total edits / total reference words), per degradation condition (tools/degrade.py). Prints tables;
writes JSON with every hypothesis.
  pip install --break-system-packages faster-whisper scipy
  python3 -I geckopeach/tools/whisper-score.py <dir> [--model base.en] [--jobs 4]
        [--conditions clean,phone,lp4k,pink10,babble10] [--word-conditions clean] [--out <dir>/whisper.json]

API (loads the model once per process; with jobs > 1 a pool of worker processes stays alive between calls):
  sys.path.insert(0, 'geckopeach/tools'); ws = importlib.import_module('whisper-score')
  wers = ws.score(['a.wav', 'b.wav'], ['The birch canoe ...', '...'], model='base.en', condition='clean', jobs=1)
  # -> list of per-item WER (edits / reference words; can exceed 1)
The model downloads from huggingface.co on first use (Systran/faster-whisper-<model>).
--model also takes any judge of geckopeach/harness/judges.py by name (parakeet-tdt, w2v2-base, zipformer, ...):
a second judge of another family on the same lists.
Method, runtimes and baseline numbers: the geckopeach skill, "Checks"."""
import argparse, json, os, re, sys, time
from math import gcd
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import degrade  # noqa: E402

ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TENS = 'x x twenty thirty forty fifty sixty seventy eighty ninety'.split()
# Accepted spellings for a target word (Whisper writes the more common homophone).
HOMOPHONES = {
    'two': {'to', 'too'}, 'four': {'for', 'fore'}, 'eight': {'ate'}, 'one': {'won'},
    'hayed': {'hade', 'haid'}, 'hoed': {'hode'}, 'gnat': {'nat'}, 'heard': {'herd'}, 'cast': {'caste'},
}

# Written forms Whisper uses for words a reference spells out (LibriSpeech writes MISTER).
ABBREV = {'mr': 'mister', 'mrs': 'missus', 'dr': 'doctor', 'ok': 'okay'}

def num2words(n):
    if n < 20: return ONES[n]
    if n < 100: return TENS[n // 10] + ('' if n % 10 == 0 else ' ' + ONES[n % 10])
    if n < 1000: return ONES[n // 100] + ' hundred' + ('' if n % 100 == 0 else ' ' + num2words(n % 100))
    return str(n)

def normalise(s):
    s = s.lower().replace('’', "'")
    s = s.replace("'", '')                            # who'd > whod, it's > its, man's > mans
    s = re.sub(r'(\d),(\d)', r'\1\2', s)
    s = re.sub(r'\d+', lambda m: ' ' + num2words(int(m.group())) + ' ', s)
    s = re.sub(r'[^a-z ]+', ' ', s)
    return [ABBREV.get(w, w) for w in s.split()]

def load16k(path):
    fs, x = wavfile.read(path)
    scale = 32768.0 if x.dtype == np.int16 else 2147483648.0 if x.dtype == np.int32 else 1.0
    x = x.astype(np.float32) / scale
    if x.ndim > 1: x = x.mean(axis=1)
    g = gcd(16000, fs)
    y = resample_poly(x, 16000 // g, fs // g).astype(np.float32)
    pad = np.zeros(4000, np.float32)                # 0.25 s of silence each side
    return np.concatenate([pad, y, pad])

def edits(ref, hyp):
    d = list(range(len(hyp) + 1))
    for i, r in enumerate(ref, 1):
        p, d[0] = d[0], i
        for j, h in enumerate(hyp, 1):
            p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (r != h))
    return d[len(hyp)]

def wer(ref, hyp):
    r = normalise(ref)
    return edits(r, normalise(hyp)) / max(1, len(r))

# ---- model, one per process ----
_model = None
def _load(model, threads):
    global _model
    if _model is None or _model[0] != model:
        from faster_whisper import WhisperModel
        _model = (model, WhisperModel(model, device='cpu', compute_type='int8', cpu_threads=threads))
    return _model[1]

def _harness_judge(model):
    return not re.match(r'^(tiny|base|small|medium|large)', model) and not model.startswith('distil')

def transcribe(path, condition='clean', model='base.en', threads=0):
    if _harness_judge(model):
        sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
        from geckopeach.harness import judges
        return judges.get(model, threads=threads or None).transcribe(degrade.apply(load16k(path), condition)[4000:-4000])
    m = _load(model, threads or os.cpu_count() or 4)
    # temperature 0 only: deterministic, and no slow sampling fallback on a bad clip.
    segs, _ = m.transcribe(degrade.apply(load16k(path), condition), language='en', beam_size=5,
                           temperature=0.0, condition_on_previous_text=False, without_timestamps=True)
    return ' '.join(s.text.strip() for s in segs).strip()

def _work(args):
    return transcribe(*args)

_pool = None
def _pool_for(model, jobs):
    global _pool
    if _pool is None or _pool[0] != (model, jobs):
        import multiprocessing as mp
        if _pool: _pool[1].terminate()
        threads = max(1, (os.cpu_count() or 4) // jobs)
        _pool = ((model, jobs), mp.get_context('fork').Pool(jobs, initializer=_load, initargs=(model, threads)))
    return _pool[1]

def transcribe_many(paths, conditions, model='base.en', jobs=1):
    args = [(p, c, model) for p, c in zip(paths, conditions)]
    if jobs <= 1: return [_work(x) for x in args]
    return _pool_for(model, jobs).map(_work, args, chunksize=1)

def score(wav_paths, refs, model='base.en', condition='clean', jobs=1):
    """Reward-function API: per-item WER of each WAV against its reference text."""
    hyps = transcribe_many(wav_paths, [condition] * len(wav_paths), model, jobs)
    return [wer(r, h) for r, h in zip(refs, hyps)]

# ---- CLI ----
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('dir')
    ap.add_argument('--model', default='base.en')
    ap.add_argument('--jobs', type=int, default=1)
    ap.add_argument('--conditions', default='clean', help='for sentences, comma separated: ' + ','.join(degrade.CONDITIONS))
    ap.add_argument('--word-conditions', default='clean')
    ap.add_argument('--out')
    a = ap.parse_args()
    if _harness_judge(a.model): a.jobs = 1          # a harness judge uses all its threads in one process
    man = json.load(open(os.path.join(a.dir, 'manifest.json')))
    tasks = []
    for m in man:
        conds = a.conditions if m.get('kind') == 'sentence' else a.word_conditions
        for c in conds.split(','):
            if c: tasks.append((m, c))
    t0 = time.time()
    if a.jobs > 1: _pool_for(a.model, a.jobs)
    elif not _harness_judge(a.model): _load(a.model, os.cpu_count() or 4)
    t1 = time.time()
    hyps = transcribe_many([m['file'] for m, _ in tasks], [c for _, c in tasks], a.model, a.jobs)
    secs = time.time() - t1
    rows = []
    for (m, c), hyp in zip(tasks, hyps):
        h = normalise(hyp)
        if m.get('kind') == 'sentence':
            ref = normalise(m['text'])
            rows.append({'engine': m['engine'], 'cond': c, 'kind': 'sentence', 'id': m['id'], 'ref': m['text'],
                         'hyp': hyp, 'edits': edits(ref, h), 'words': len(ref)})
        else:
            w = normalise(m['word'])[0]
            ok = h == [w] or (len(h) == 1 and h[0] in HOMOPHONES.get(w, ()))
            rows.append({'engine': m['engine'], 'cond': c, 'kind': 'word', 'list': m['list'], 'ref': m['word'],
                         'hyp': hyp, 'ok': bool(ok), 'contains': w in h})
    lists = list(dict.fromkeys(r['list'] for r in rows if r['kind'] == 'word'))
    engines = list(dict.fromkeys(r['engine'] for r in rows))
    conds = list(dict.fromkeys(c for _, c in tasks))
    by = {}
    for c in conds:
        by[c] = {}
        for e in engines:
            ws_ = [r for r in rows if r['engine'] == e and r['cond'] == c and r['kind'] == 'word']
            ss = [r for r in rows if r['engine'] == e and r['cond'] == c and r['kind'] == 'sentence']
            s = {}
            if ws_:
                s['words'] = {'ok': sum(r['ok'] for r in ws_), 'n': len(ws_), 'acc': sum(r['ok'] for r in ws_) / len(ws_),
                              'contains': sum(r['contains'] for r in ws_) / len(ws_),
                              'lists': {l: [sum(r['ok'] for r in ws_ if r['list'] == l), sum(r['list'] == l for r in ws_)] for l in lists}}
            if ss:
                s['sentences'] = {'n': len(ss), 'edits': sum(r['edits'] for r in ss), 'words': sum(r['words'] for r in ss),
                                  'wer': sum(r['edits'] for r in ss) / sum(r['words'] for r in ss)}
            if s: by[c][e] = s
    nsent = sum(1 for r in rows if r['kind'] == 'sentence')
    lines = [('Judge %s (harness/judges.py, CPU, %d jobs)' if _harness_judge(a.model) else 'Whisper %s (faster-whisper int8, CPU, %d jobs)') % (a.model, a.jobs)
             + ': %d clips in %.0f s (+%.0f s load), %.2f s per clip' % ( len(rows), secs, t1 - t0, secs / max(1, len(rows)))]
    if 'clean' in by and any('words' in s for s in by['clean'].values()):
        lines.append('words, clean'.ljust(15) + ''.join(l.rjust(8) for l in lists) + '   all')
        for e, s in by['clean'].items():
            if 'words' in s:
                lines.append(e.ljust(15) + ''.join(('%d/%d' % tuple(s['words']['lists'][l])).rjust(8) for l in lists)
                             + ('%5.0f%%' % (100 * s['words']['acc'])))
    if nsent:
        lines.append('sentence WER'.ljust(15) + ''.join(c.rjust(9) for c in conds))
        for e in engines:
            if any('sentences' in by[c].get(e, {}) for c in conds):
                lines.append(e.ljust(15) + ''.join((('%8.0f%%' % (100 * by[c][e]['sentences']['wer'])) if 'sentences' in by[c].get(e, {}) else '        -') for c in conds))
    table = '\n'.join(lines)
    print(table)
    for e in engines:
        bad = ['%s>%s' % (r['ref'], '_'.join(normalise(r['hyp'])) or '?') for r in rows
               if r['engine'] == e and r['kind'] == 'word' and r['cond'] == 'clean' and not r['ok']]
        if bad: print(e, 'misses:', ' '.join(bad))
    out = a.out or os.path.join(a.dir, 'whisper.json')
    json.dump({'model': a.model, 'backend': 'faster-whisper int8 CPU', 'jobs': a.jobs, 'seconds': round(secs),
               'seconds_per_clip': round(secs / max(1, len(rows)), 3), 'date': time.strftime('%Y-%m-%d'),
               'table': table, 'summary': by.get('clean', {}), 'conditions': by, 'rows': rows}, open(out, 'w'), indent=1)
    print('wrote', out)

if __name__ == '__main__':
    main()
