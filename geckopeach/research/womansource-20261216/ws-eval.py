#!/usr/bin/env python3
"""Woman voice-source variants on the 150-sentence large set (Harvard lists 4, 7-20): render with this checkout's
engine and per-variant VOICES.woman fields, judge with the harness judges, report paired-bootstrap differences to
the variant 'M' (master settings). Same judges, augments, normalisation and bootstrap as tools/largeset-eval.py.

    python3 geckopeach/research/womansource-20261216/ws-eval.py render --work <dir>
    nice -n 15 python3 geckopeach/research/womansource-20261216/ws-eval.py judge --work <dir> --judge hubert-large --conds clean [--variants M,A]
    python3 geckopeach/research/womansource-20261216/ws-eval.py report
Variants: VARIANTS below. Transcripts: hyp-<judge>.json here (key variant|woman|sentence|condition).
Record: README.md here; method: the geckopeach skill, "Woman voice bar (four-judge rule)"."""
import argparse, importlib.util, json, os, subprocess, sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'geckopeach'))
from harness import text  # noqa: E402

spec = importlib.util.spec_from_file_location('lse', os.path.join(ROOT, 'geckopeach', 'tools', 'largeset-eval.py'))
lse = importlib.util.module_from_spec(spec); spec.loader.exec_module(lse)

# name -> VOICES.woman fields. M = the master settings when this was run (Rd 2.3, openR 0.2); F was adopted.
VARIANTS = {
    'M': {'Rd': 2.3, 'openR': 0.2},
    'P': {'Rd': 0.95, 'openR': 0.9},   # before 86eff23a's source change
    'A': {'openR': 0.9},               # Rd 2.3 alone
    'B': {'Rd': 0.95},                 # openR 0.2 alone
    'C': {'Rd': 1.6},                  # moderate Rd, openR 0.2
    'D': {'Rd': 1.3},                  # moderate Rd, openR 0.2
    'E': {'openR': 0.4},               # Rd 2.3, weaker interaction
    'F': {'Rd': 1.3, 'openR': 0.5},    # moderate Rd, weaker interaction
    # The same split on the engine where the cost was found (86eff23a, the source change itself; '@' = commit).
    # Each '<X>86' is compared with 'M86' in the report.
    'M86': {'@': '86eff23a'},
    'P86': {'@': '86eff23a', 'Rd': 0.95, 'openR': 0.9},
    'A86': {'@': '86eff23a', 'openR': 0.9},
    'B86': {'@': '86eff23a', 'Rd': 0.95},
}
VOICE = 'woman'

RENDER = r"""
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const [root, jobsPath] = process.argv.slice(2)
const R = await import(pathToFileURL(root + '/geckopeach/tools/render.mjs').href)
const A = await import(pathToFileURL(root + '/geckopeach/tools/analysis.mjs').href)
const V = await import(pathToFileURL(root + '/geckopeach/src/voices.js').href)
const { fields, voice, jobs } = JSON.parse(readFileSync(jobsPath, 'utf8'))
Object.assign(V.VOICES[voice], fields)
for (const j of jobs) {
  const r = R.renderText(j.text, voice, 48000)
  let pk = 1e-9
  for (const x of r.audio) pk = Math.max(pk, Math.abs(x))
  const a = new Float32Array(r.audio.length)
  for (let i = 0; i < a.length; i++) a[i] = (r.audio[i] * 0.7) / pk
  A.writeWav(j.out, a, 48000)
}
"""


def pack(out):
    """48 kHz WAV -> 16 kHz FLAC (what the judges read; the disk of the shared container was nearly full)."""
    import soundfile as sf
    for f in sorted(os.listdir(out)):
        if f.endswith('.wav'):
            p = os.path.join(out, f)
            sf.write(p[:-4] + '.flac', lse.read16k(p), 16000, subtype='PCM_16'); os.remove(p)


def render(work, names):
    S = lse.sentences()
    rp = os.path.join(work, 'ws.mjs'); open(rp, 'w').write(RENDER)
    head = subprocess.run(['git', '-C', ROOT, 'rev-parse', '--short', 'HEAD'], capture_output=True, text=True).stdout.strip()
    for n in names:
        out = os.path.join(work, 'wav', n)
        if os.path.exists(os.path.join(out, 'done')): continue
        os.makedirs(out, exist_ok=True)
        jobs = [{'text': s, 'out': os.path.join(out, '%s-%03d.wav' % (VOICE, i))} for i, s in enumerate(S)]
        jp = os.path.join(out, 'jobs.json')
        fields = {k: v for k, v in VARIANTS[n].items() if k != '@'}
        json.dump({'fields': fields, 'voice': VOICE, 'jobs': jobs}, open(jp, 'w'))
        src = ROOT
        if '@' in VARIANTS[n]:
            src = os.path.join(work, 'wt-' + VARIANTS[n]['@'])
            if not os.path.exists(src):  # only the engine's folders (a full worktree is 1.4 GB)
                os.makedirs(src)
                subprocess.run('git -C %s archive %s geckopeach/src geckopeach/tools geckopeach/data | tar -x -C %s'
                               % (ROOT, VARIANTS[n]['@'], src), shell=True, check=True)
        subprocess.run(['node', rp, src, jp], check=True)
        pack(out)
        open(os.path.join(out, 'done'), 'w').write(VARIANTS[n].get('@', head))
        print('rendered', n, VARIANTS[n], 'at', head, flush=True)


def judge(work, jn, conds, names):
    from harness import augment, judges
    cpath = os.path.join(HERE, 'hyp-%s.json' % jn)
    cache = json.load(open(cpath)) if os.path.exists(cpath) else {}
    j = judges.get(jn, threads=int(os.environ.get('GECKO_JUDGE_THREADS', '2')))
    S = lse.sentences(); n = 0
    for c in conds:
        for v in names:
            for i in range(len(S)):
                k = '%s|%s|%03d|%s' % (v, VOICE, i, c)
                if k in cache: continue
                x = lse.read16k(os.path.join(work, 'wav', v, '%s-%03d.flac' % (VOICE, i)))
                if c != 'clean': x = augment.apply(c, x, rng=i)
                cache[k] = j.transcribe(x); n += 1
                if n % 25 == 0:
                    json.dump(cache, open(cpath + '.tmp', 'w'), indent=0, sort_keys=True); os.replace(cpath + '.tmp', cpath)
                    print(jn, c, v, i, flush=True)
    json.dump(cache, open(cpath + '.tmp', 'w'), indent=0, sort_keys=True); os.replace(cpath + '.tmp', cpath)


def report():
    S = lse.sentences()
    B = np.random.default_rng(0).integers(0, len(S), size=(2000, len(S)))
    rows, diffs = [], []
    for f in sorted(os.listdir(HERE)):
        if not (f.startswith('hyp-') and f.endswith('.json')): continue
        jn = f[4:-5]; cache = json.load(open(os.path.join(HERE, f)))
        for c in sorted({k.split('|')[3] for k in cache}, key=lambda c: (c != 'clean', c)):
            ps = {n: lse.per_sentence(S, cache, n, VOICE, c) for n in VARIANTS}
            for n in VARIANTS:
                if ps[n] is None: continue
                e, w = ps[n]
                rows.append({'judge': jn, 'cond': c, 'variant': n, 'wer': round(float(100 * e.sum() / w.sum()), 2)})
                base = 'M' + n[1:]
                if n == base or ps.get(base) is None: continue
                (ea, w), eb = ps[base], e
                d = 100 * (eb.sum() - ea.sum()) / w.sum()
                se = float((100 * (eb[B].sum(1) - ea[B].sum(1)) / w[B].sum(1)).std(ddof=1))
                diffs.append({'judge': jn, 'cond': c, 'variant': n, 'diff': round(float(d), 2), 'se': round(se, 2),
                              'z': round(float(d / se), 2) if se else 0.0})
    json.dump({'variants': VARIANTS, 'cells': rows, 'diffs_vs_M': diffs}, open(os.path.join(HERE, 'results.json'), 'w'), indent=1)
    L = ['# Woman source variants, 150 large-set sentences', '', 'Corpus WER %; diff to M (master settings on this checkout; M86 for the 86eff23a rows) +- paired-bootstrap SE.', '',
         '| judge | cond | ' + ' | '.join('%s %s' % (n, json.dumps(VARIANTS[n])) for n in VARIANTS) + ' |', '|---|---|' + '---|' * len(VARIANTS)]
    for jn, c in sorted({(r['judge'], r['cond']) for r in rows}, key=lambda k: (k[1] != 'clean', k[0])):
        cell = []
        for n in VARIANTS:
            r = [x for x in rows if (x['judge'], x['cond'], x['variant']) == (jn, c, n)]
            d = [x for x in diffs if (x['judge'], x['cond'], x['variant']) == (jn, c, n)]
            cell.append('-' if not r else '%.1f' % r[0]['wer'] + (' (%+.2f +- %.2f)' % (d[0]['diff'], d[0]['se']) if d else ''))
        L.append('| %s | %s | ' % (jn, c) + ' | '.join(cell) + ' |')
    open(os.path.join(HERE, 'results.md'), 'w').write('\n'.join(L) + '\n'); print('\n'.join(L))


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('step', choices=['render', 'judge', 'report'])
    ap.add_argument('--work'); ap.add_argument('--judge', default='hubert-large'); ap.add_argument('--conds', default='clean')
    ap.add_argument('--variants', default=','.join(VARIANTS))
    a = ap.parse_args()
    names = a.variants.split(',')
    if a.step == 'render': render(a.work, names)
    elif a.step == 'judge': judge(a.work, a.judge, a.conds.split(','), names)
    else: report()
