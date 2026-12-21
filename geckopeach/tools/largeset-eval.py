#!/usr/bin/env python3
"""Large-set WER check: score several engine commits on 150 Harvard sentences that tuning never used, with the
harness judges, and give the paired-bootstrap SE of each difference between consecutive engines.

Run from the repository root (each step is resumable; renders and transcripts are cached):
    python3 geckopeach/tools/largeset-eval.py render --work <dir>                     # git worktree per commit, 48 kHz WAVs
    nice -n 15 python3 geckopeach/tools/largeset-eval.py judge --work <dir> --judge parakeet-tdt [--conds clean,tel]
    nice -n 15 python3 geckopeach/tools/largeset-eval.py judge --work <dir> --judge whisper-small   # one process per judge
    python3 geckopeach/tools/largeset-eval.py report                                  # results.json + results.md
Other sentence sets (flag --set, default largeset = the behaviour above): --set fresh = the 150 Harvard sentences of
lists 21-35 (research/freshset-20261221/sentences.json, held out since 2026-12-21), --set arctic = 100 CMU ARCTIC
prompts (research/freshset-20261221/arctic.json). Their transcripts and results go to research/freshset-20261221/
largeset-eval-<set>/. --engines sha:label,sha:label and --voices man,woman,boy,girl replace ENGINES and VOICES.
    python3 geckopeach/tools/largeset-eval.py render --set fresh --engines 1350af8e:base,07f5adfa:master --voices man,woman,boy,girl --work <dir>
Sentences: geckopeach/research/largeset-20261216/sentences.json (Harvard lists 4 and 7-20; lists 1-3, 5 and the
part of list 6 in harness/sentences.py are used for tuning or as held-out sets). Engines: ENGINES below, rendered
with each commit's own tools/render.mjs renderText() (the RENDERER of tools/wer-history.py), peak 0.7, resampled
48 -> 16 kHz. Transcripts: OUT/hyp-<judge>.json (key engine|voice|sentence|condition), committed so that a restart
does not judge again. Condition 'tel' is harness/augment.py 'tel' with rng = sentence index.
Statistics: corpus WER (harness/text.py edits / reference words); paired bootstrap over sentences, 2000 draws, seed 0,
of the corpus-WER difference. Record: geckopeach/research/largeset-20261216/README.md; method: the geckopeach skill,
"Woman voice bar (four-judge rule)" and the measurement notes."""
import argparse, importlib.util, json, os, subprocess, sys
from math import gcd

import numpy as np
from scipy.signal import resample_poly

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'geckopeach'))
from harness import text  # noqa: E402

OUT = os.path.join(ROOT, 'geckopeach', 'research', 'largeset-20261216')
ENGINES = [('8c2faeed', 'fricatives, glides'), ('86eff23a', 'voice source'), ('cffbff89', 'tube losses'),
           ('0c86691e', 'consonants')]
STEPS = list(zip(ENGINES, ENGINES[1:])) + [(ENGINES[0], (ENGINES[-1][0], 'net: %s -> %s' % (ENGINES[0][0], ENGINES[-1][0])))]
VOICES = ('man', 'woman')


SENTENCES = os.path.join(OUT, 'sentences.json')
SET_LABEL = 'Harvard sentences, lists 4 and 7-20'
SETS = {'fresh': ('freshset-20261221/sentences.json', 'freshset-20261221/largeset-eval-fresh', 'Harvard sentences, lists 21-35'),
        'arctic': ('freshset-20261221/arctic.json', 'freshset-20261221/largeset-eval-arctic', 'CMU ARCTIC prompts')}


def use_set(name, engines=None, voices=None):
    """Point the module at another sentence set (--set) and engine/voice lists; the default keeps the 2026-12-16 check."""
    global OUT, SENTENCES, SET_LABEL, ENGINES, STEPS, VOICES
    if name != 'largeset':
        f, o, SET_LABEL = SETS[name]
        SENTENCES = os.path.join(ROOT, 'geckopeach', 'research', f)
        OUT = os.path.join(ROOT, 'geckopeach', 'research', o)
        os.makedirs(OUT, exist_ok=True)
    if engines:
        ENGINES = [tuple(e.split(':', 1)) if ':' in e else (e, e) for e in engines.split(',')]
        STEPS = list(zip(ENGINES, ENGINES[1:])) + [(ENGINES[0], (ENGINES[-1][0], 'net: %s -> %s' % (ENGINES[0][0], ENGINES[-1][0])))]
    if voices: VOICES = tuple(voices.split(','))


def sentences():
    return [s['text'] if isinstance(s, dict) else s for s in json.load(open(SENTENCES))]


def renderer():
    spec = importlib.util.spec_from_file_location('werh', os.path.join(ROOT, 'geckopeach', 'tools', 'wer-history.py'))
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    return m.RENDERER


def sh(*a):
    return subprocess.run(a, check=True, capture_output=True, text=True).stdout


def render(work):
    S = sentences()
    rpath = os.path.join(work, 'r.mjs')
    os.makedirs(os.path.join(work, 'wt'), exist_ok=True)
    open(rpath, 'w').write(renderer())
    for sha, label in ENGINES:
        out = os.path.join(work, 'wav', sha)
        if os.path.exists(os.path.join(out, 'done')): continue
        os.makedirs(out, exist_ok=True)
        wt = os.path.join(work, 'wt', sha)
        if not os.path.exists(wt): sh('git', '-C', ROOT, 'worktree', 'add', '--detach', wt, sha)
        jobs = [{'text': s, 'voice': v, 'out': os.path.join(out, '%s-%03d.wav' % (v, i))}
                for v in VOICES for i, s in enumerate(S) if not os.path.exists(os.path.join(out, '%s-%03d.wav' % (v, i)))]
        jp = os.path.join(out, 'jobs.json')
        json.dump(jobs, open(jp, 'w'))
        sh('node', rpath, wt, jp)
        sh('git', '-C', ROOT, 'worktree', 'remove', '--force', wt)
        open(os.path.join(out, 'done'), 'w').write('ok')
        print('rendered', sha, label, len(jobs), flush=True)


def read16k(p):
    import soundfile as sf
    x, fs = sf.read(p, dtype='float32')
    if x.ndim > 1: x = x.mean(axis=1)
    if fs != 16000:
        g = gcd(fs, 16000)
        x = resample_poly(x, 16000 // g, fs // g).astype(np.float32)
    return x


def judge(work, jn, conds):
    from harness import augment, judges
    S = sentences()
    cpath = os.path.join(OUT, 'hyp-%s.json' % jn)
    cache = json.load(open(cpath)) if os.path.exists(cpath) else {}
    j = judges.get(jn, threads=int(os.environ.get('GECKO_JUDGE_THREADS', '2')))
    n = 0
    for c in conds:
        for sha, _ in ENGINES:
            for v in VOICES:
                for i in range(len(S)):
                    k = '%s|%s|%03d|%s' % (sha, v, i, c)
                    if k in cache: continue
                    x = read16k(os.path.join(work, 'wav', sha, '%s-%03d.wav' % (v, i)))
                    if c != 'clean': x = augment.apply(c, x, rng=i)
                    cache[k] = j.transcribe(x)
                    n += 1
                    if n % 25 == 0:
                        json.dump(cache, open(cpath + '.tmp', 'w'), indent=0, sort_keys=True); os.replace(cpath + '.tmp', cpath)
                        print(jn, c, sha, v, i, flush=True)
    json.dump(cache, open(cpath + '.tmp', 'w'), indent=0, sort_keys=True); os.replace(cpath + '.tmp', cpath)


def per_sentence(S, cache, sha, v, c):
    """(edits, ref words) per sentence, or None if a transcript is missing."""
    e, w = [], []
    for i, s in enumerate(S):
        k = '%s|%s|%03d|%s' % (sha, v, i, c)
        if k not in cache: return None
        r = text.normalise(s)
        e.append(text.edits(r, text.normalise(cache[k]))); w.append(len(r))
    return np.array(e, float), np.array(w, float)


def report():
    S = sentences()
    rng = np.random.default_rng(0)
    B = rng.integers(0, len(S), size=(2000, len(S)))  # same draws for every cell (common sentence resamples)
    cells, diffs = [], []
    for f in sorted(os.listdir(OUT)):
        if not (f.startswith('hyp-') and f.endswith('.json')): continue
        jn = f[4:-5]
        cache = json.load(open(os.path.join(OUT, f)))
        conds = sorted({k.split('|')[3] for k in cache}, key=lambda c: (c != 'clean', c))
        for c in conds:
            for v in VOICES:
                ps = {sha: per_sentence(S, cache, sha, v, c) for sha, _ in ENGINES}
                for sha, label in ENGINES:
                    if ps[sha] is None: continue
                    e, w = ps[sha]
                    cells.append({'judge': jn, 'cond': c, 'voice': v, 'engine': sha, 'label': label,
                                  'wer': round(float(100 * e.sum() / w.sum()), 2), 'n': len(S)})
                for (a, la), (b, lb) in STEPS:
                    if ps[a] is None or ps[b] is None: continue
                    (ea, w), (eb, _) = ps[a], ps[b]
                    d = 100 * (eb.sum() - ea.sum()) / w.sum()
                    bd = 100 * (eb[B].sum(1) - ea[B].sum(1)) / w[B].sum(1)
                    se = float(bd.std(ddof=1))
                    diffs.append({'judge': jn, 'cond': c, 'voice': v, 'from': a, 'to': b, 'change': lb,
                                  'diff': round(float(d), 2), 'se': round(se, 2), 'z': round(float(d / se), 2) if se else 0.0,
                                  'worse_sent': int((eb > ea).sum()), 'better_sent': int((eb < ea).sum())})
    desc = ('sentences.json (Harvard lists 4, 7-20; %d sentences)' % len(S) if SENTENCES == os.path.join(OUT, 'sentences.json')
            else '%s (%s; %d sentences)' % (os.path.relpath(SENTENCES, ROOT), SET_LABEL, len(S)))
    res = {'sentences': desc, 'engines': ENGINES,
           'bootstrap': '2000 sentence resamples, seed 0, corpus-WER difference', 'cells': cells, 'diffs': diffs}
    # mean change over judges x conditions per voice and step (the four-judge rule's mean)
    summ = []
    for v in VOICES:
        for (a, _), (b, lb) in STEPS:
            ds = [d for d in diffs if d['voice'] == v and d['from'] == a and d['to'] == b]
            if not ds: continue
            summ.append({'voice': v, 'change': lb, 'cells': len(ds), 'mean_diff': round(float(np.mean([d['diff'] for d in ds])), 2),
                         'worst_z': max(d['z'] for d in ds), 'cells_worse_2se': sum(d['z'] > 2 for d in ds),
                         'cells_better_2se': sum(d['z'] < -2 for d in ds)})
    res['summary'] = summ
    json.dump(res, open(os.path.join(OUT, 'results.json'), 'w'), indent=1)
    L = ['# Large-set WER (%d %s)' % (len(S), SET_LABEL), '',
         'Corpus WER in %. Engines: ' + ', '.join('%s (%s)' % e for e in ENGINES) + '.', '',
         '| judge | condition | voice | ' + ' | '.join(l for _, l in ENGINES) + ' |', '|---|---|---|' + '---|' * len(ENGINES)]
    keys = sorted({(c['judge'], c['cond'], c['voice']) for c in cells}, key=lambda k: (k[1] != 'clean', k[1], k[2], k[0]))
    for jn, c, v in keys:
        row = {x['engine']: x['wer'] for x in cells if (x['judge'], x['cond'], x['voice']) == (jn, c, v)}
        L.append('| %s | %s | %s | ' % (jn, c, v) + ' | '.join('%.1f' % row[s] if s in row else '-' for s, _ in ENGINES) + ' |')
    L += ['', 'Differences between consecutive engines (points of WER, paired-bootstrap SE over sentences; z = diff / SE;',
          'sentences worse / better):', '',
          '| judge | condition | voice | change | diff | SE | z | worse / better |', '|---|---|---|---|---|---|---|---|']
    for d in sorted(diffs, key=lambda d: (d['voice'], [x[1][1] for x in STEPS].index(d['change']), d['cond'] != 'clean', d['cond'], d['judge'])):
        L.append('| %s | %s | %s | %s | %+.2f | %.2f | %+.1f | %d / %d |' % (d['judge'], d['cond'], d['voice'], d['change'],
                 d['diff'], d['se'], d['z'], d['worse_sent'], d['better_sent']))
    L += ['', '| voice | change | cells | mean diff | worst z | cells worse by > 2 SE | cells better by > 2 SE |',
          '|---|---|---|---|---|---|---|']
    for s in summ:
        L.append('| %s | %s | %d | %+.2f | %+.1f | %d | %d |' % (s['voice'], s['change'], s['cells'], s['mean_diff'],
                 s['worst_z'], s['cells_worse_2se'], s['cells_better_2se']))
    open(os.path.join(OUT, 'results.md'), 'w').write('\n'.join(L) + '\n')
    print('\n'.join(L))


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('step', choices=['render', 'judge', 'report'])
    ap.add_argument('--work', default=None)
    ap.add_argument('--judge', default='parakeet-tdt')
    ap.add_argument('--conds', default='clean,tel')
    ap.add_argument('--set', default='largeset', choices=['largeset', 'fresh', 'arctic'])
    ap.add_argument('--engines', default=None, help='sha:label,sha:label (default: ENGINES)')
    ap.add_argument('--voices', default=None, help='man,woman,... (default: man,woman)')
    a = ap.parse_args()
    use_set(a.set, a.engines, a.voices)
    if a.step == 'render': render(a.work)
    elif a.step == 'judge': judge(a.work, a.judge, a.conds.split(','))
    else: report()
