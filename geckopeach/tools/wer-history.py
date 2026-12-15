#!/usr/bin/env python3
"""WER history: the word error rate of the man and woman voices at each engine commit, on one fixed test.

Run from the repository root (about 40 minutes on 4 shared cores, most of it Whisper):
    nice -n 15 python3 geckopeach/tools/wer-history.py --work /tmp/werhist            # render, judge, write
    python3 geckopeach/tools/wer-history.py --work /tmp/werhist --json-only           # JSON from the CSV only
To add a point: append (sha, label) to COMMITS and run again; renders and transcripts already in --work are reused
(<work>/hyp.json caches transcripts), so only the new commit is rendered and judged.

Steps:
  1. For each commit in COMMITS: `git worktree add --detach <work>/wt/<sha> <sha>`, render the 30 held-out Harvard
     sentences (harness/sentences.py HELDOUT + HELDOUT2, as on master) with that commit's own
     tools/render.mjs renderText() at 48 kHz, voices man and woman (a voice the commit lacks is skipped), then
     `git worktree remove`. Every commit back to the first build has renderText(text, voice, fs).
  2. eSpeak NG (en-us for the man, en-us+f3 for the woman) on the same sentences; LibriSpeech dev-clean
     utterances 0-9 (hf-internal-testing/librispeech_asr_dummy, other texts) as the real-speech level.
  3. Judges from harness/judges.py: Parakeet-TDT 0.6B v2 and Whisper small.en (faster-whisper int8, beam 5,
     temperature 0, seeded, condition_on_previous_text False). Audio resampled 48 kHz -> 16 kHz first.
     Corpus WER with harness/text.py (normalise, edits) for every point.
  4. Writes docs/geckopeach-wer-history-20261215.csv and geckopeach/wer-history.json; the page
     geckopeach/wer-history.html (D3, vendored in geckopeach/vendor/) draws the JSON in the browser:
     https://danbri.github.io/glitchcan-minigam/geckopeach/wer-history.html
Record and table: docs/geckopeach-20261215.md, "WER history". Method notes: the geckopeach skill.
"""
import argparse, csv, json, os, subprocess, sys, wave
from math import gcd

import numpy as np
from scipy.signal import resample_poly

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'geckopeach'))
from harness import judges, text  # noqa: E402
from harness.sentences import HELDOUT, HELDOUT2  # noqa: E402

SENTS = HELDOUT + HELDOUT2
CSV = os.path.join(ROOT, 'docs', 'geckopeach-wer-history-20261215.csv')
JSON_OUT = os.path.join(ROOT, 'geckopeach', 'wer-history.json')
JUDGES = ['parakeet-tdt', 'whisper-small']

# Commits that change engine output and that docs/geckopeach-20261215.md records with a WER change.
COMMITS = [
    ('b3782b98', 'first build'),
    ('d6db8b9e', 'consonants v1'),
    ('9e37108e', 'vowels move'),
    ('9e074375', 'front end'),
    ('e1c119ca', 'tube acoustics'),
    ('1775e954', 'obstruent noise'),
    ('00d92469', 'prominence'),
    ('90d70148', 'onsets'),
    ('97a2690e', '/h/'),
    ('f3923211', 'transitions'),
    ('906026c9', 'woman voice'),
    ('4cb0e2b3', 'vowel timing'),
    ('1dacc7d7', 'vowel retrain'),
    ('d284a2ec', 'affricates'),
    ('caaaffec', 'stressed vowels'),
    ('00770818', 'stops'),
]

RENDERER = r"""
// Render a JSON job list with one commit's own engine: node r.mjs <worktree> <jobs.json>
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const [wt, jobsPath] = process.argv.slice(2)
const R = await import(pathToFileURL(wt + '/geckopeach/tools/render.mjs').href)
const A = await import(pathToFileURL(wt + '/geckopeach/tools/analysis.mjs').href)
const V = await import(pathToFileURL(wt + '/geckopeach/src/voices.js').href)
for (const j of JSON.parse(readFileSync(jobsPath, 'utf8'))) {
  if (!V.VOICES[j.voice]) { console.log('skip ' + j.voice); continue }
  const r = R.renderText(j.text, j.voice, 48000)
  let pk = 1e-9
  for (const x of r.audio) pk = Math.max(pk, Math.abs(x))
  const a = new Float32Array(r.audio.length)
  for (let i = 0; i < a.length; i++) a[i] = (r.audio[i] * 0.7) / pk
  A.writeWav(j.out, a, 48000)
}
"""


def sh(*a, **k):
    return subprocess.run(a, check=True, capture_output=True, text=True, **k).stdout


def read_wav(p):
    import soundfile as sf
    x, fs = sf.read(p, dtype='float32')
    if x.ndim > 1: x = x.mean(axis=1)
    if fs != 16000:
        g = gcd(fs, 16000)
        x = resample_poly(x, 16000 // g, fs // g).astype(np.float32)
    return x


def commit_time(sha):
    return sh('git', '-C', ROOT, 'show', '-s', '--format=%cI', sha).strip()


def render_commits(work):
    os.makedirs(os.path.join(work, 'wt'), exist_ok=True)
    rpath = os.path.join(work, 'r.mjs')
    open(rpath, 'w').write(RENDERER)
    for sha, label in COMMITS:
        out = os.path.join(work, 'wav', sha)
        if os.path.exists(os.path.join(out, 'done')): continue
        os.makedirs(out, exist_ok=True)
        wt = os.path.join(work, 'wt', sha)
        if not os.path.exists(wt): sh('git', '-C', ROOT, 'worktree', 'add', '--detach', wt, sha)
        jobs = [{'text': s, 'voice': v, 'out': os.path.join(out, '%s-%02d.wav' % (v, i))}
                for v in ('man', 'woman') for i, s in enumerate(SENTS)]
        jp = os.path.join(out, 'jobs.json')
        json.dump(jobs, open(jp, 'w'))
        print(sha, label, sh('node', rpath, wt, jp).strip()[:60], flush=True)
        sh('git', '-C', ROOT, 'worktree', 'remove', '--force', wt)
        open(os.path.join(out, 'done'), 'w').write('ok')


def render_espeak(work):
    out = os.path.join(work, 'wav', 'espeak')
    os.makedirs(out, exist_ok=True)
    for v, ev in (('man', 'en-us'), ('woman', 'en-us+f3')):
        for i, s in enumerate(SENTS):
            p = os.path.join(out, '%s-%02d.wav' % (v, i))
            if not os.path.exists(p): sh('espeak-ng', '-v', ev, '-w', p, s)


def librispeech():
    import io, soundfile as sf
    from datasets import Audio, load_dataset
    ds = load_dataset('hf-internal-testing/librispeech_asr_dummy', 'clean', split='validation')
    ds = ds.cast_column('audio', Audio(decode=False))  # decode with soundfile: no torchcodec needed
    out = []
    for i in range(10):
        a = ds[i]['audio']
        x, fs = sf.read(io.BytesIO(a['bytes']) if a.get('bytes') else a['path'], dtype='float32')
        if fs != 16000: x = resample_poly(x, 16000 // gcd(fs, 16000), fs // gcd(fs, 16000)).astype(np.float32)
        out.append((x, ds[i]['text']))
    return out


def judge_all(work):
    rows = []
    cpath = os.path.join(work, 'hyp.json')  # transcript cache: a re-run with new commits judges only those
    cache = json.load(open(cpath)) if os.path.exists(cpath) else {}
    systems = [(sha, label, commit_time(sha)) for sha, label in COMMITS] + [('espeak', 'eSpeak NG', '')]
    for jn in JUDGES:
        j = judges.get(jn, threads=int(os.environ.get('GECKO_JUDGE_THREADS', '3')))
        for sha, label, t in systems:
            for v in ('man', 'woman'):
                refs, hyps = [], []
                for i, s in enumerate(SENTS):
                    p = os.path.join(work, 'wav', sha, '%s-%02d.wav' % (v, i))
                    if not os.path.exists(p): break
                    k = jn + '|' + p
                    if k not in cache:
                        cache[k] = j.transcribe(read_wav(p))
                        json.dump(cache, open(cpath, 'w'))
                    refs.append(s); hyps.append(cache[k])
                if len(refs) < len(SENTS): continue
                w = 100 * text.corpus_wer(refs, hyps)
                rows.append({'commit': sha, 'label': label, 'time': t, 'voice': v, 'judge': jn, 'wer': round(w, 1)})
                print(jn, sha, label, v, '%.1f' % w, flush=True)
        try:
            ls = librispeech()
            refs = [r for _, r in ls]; hyps = [j.transcribe(x) for x, _ in ls]
            rows.append({'commit': 'librispeech', 'label': 'real speech (LibriSpeech 10, other texts)',
                         'time': '', 'voice': 'mixed', 'judge': jn, 'wer': round(100 * text.corpus_wer(refs, hyps), 1)})
        except Exception as e:  # dataset missing offline: no real-speech line
            print('librispeech skipped:', e)
    with open(CSV, 'w', newline='') as f:
        wr = csv.DictWriter(f, fieldnames=['commit', 'label', 'time', 'voice', 'judge', 'wer'])
        wr.writeheader(); wr.writerows(rows)


def write_json():
    """geckopeach/wer-history.json for the D3 page geckopeach/wer-history.html (rows from the CSV)."""
    rows = list(csv.DictReader(open(CSV)))
    subj = {sha: sh('git', '-C', ROOT, 'show', '-s', '--format=%s', sha).strip() for sha, _ in COMMITS}
    commits = [{'sha': sha, 'label': label, 'time': commit_time(sha), 'subject': subj[sha]} for sha, label in COMMITS]
    pts = [{'commit': r['commit'], 'voice': r['voice'], 'judge': r['judge'], 'wer': float(r['wer'])}
           for r in rows if r['commit'] in subj]
    refs = [{'name': r['label'] if r['commit'] != 'espeak' else
             'eSpeak NG ' + ('en-us' if r['voice'] == 'man' else 'en-us+f3'),
             'kind': r['commit'], 'voice': r['voice'], 'judge': r['judge'], 'wer': float(r['wer'])}
            for r in rows if r['commit'] not in subj]
    doc = {'title': 'geckopeach word error rate by engine commit',
           'test': '30 held-out Harvard sentences (harness/sentences.py HELDOUT + HELDOUT2), clean, 48 kHz '
                   'renders resampled to 16 kHz; corpus WER, harness/text.py normalisation',
           'judges': {'parakeet-tdt': 'Parakeet-TDT 0.6B v2 (int8, sherpa-onnx)',
                      'whisper-small': 'Whisper small.en (faster-whisper int8, beam 5, temperature 0, seeded)'},
           'tool': 'geckopeach/tools/wer-history.py', 'commits': commits, 'points': pts, 'references': refs}
    with open(JSON_OUT, 'w') as f:
        json.dump(doc, f, indent=1)
    print(JSON_OUT)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--work', required=True)
    ap.add_argument('--json-only', action='store_true')
    a = ap.parse_args()
    if not a.json_only:
        render_commits(a.work)
        render_espeak(a.work)
        judge_all(a.work)
    write_json()
