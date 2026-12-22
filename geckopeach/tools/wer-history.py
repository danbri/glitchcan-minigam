#!/usr/bin/env python3
"""WER history: the word error rate of the man and woman voices at each engine commit, on one fixed test, with the
other engines of the bench (eSpeak NG, CHIMERA, the formant and hybrid backends, real speech) as reference lines.

Run from the repository root:
    nice -n 15 python3 geckopeach/tools/wer-history.py --work <dir> --chimera <chimera-binary>   # render, judge, write
    python3 geckopeach/tools/wer-history.py --work <dir> --json-only                            # JSON from the CSV only
Incremental: rows already in the CSV are kept and not judged again; renders and transcripts already in --work are
reused (<work>/hyp.json caches transcripts). To add a point: append (sha, label) to COMMITS and run again. A full run
from nothing is about 40 minutes on 4 shared cores, most of it Whisper; one new commit about 5 minutes.

Steps:
  1. For each commit in COMMITS: `git worktree add --detach <work>/wt/<sha> <sha>`, render the 30 held-out Harvard
     sentences (harness/sentences.py HELDOUT + HELDOUT2, as on master) with that commit's own
     tools/render.mjs renderText() at 48 kHz, voices man and woman (a voice the commit lacks is skipped), then
     `git worktree remove`. Every commit back to the first build has renderText(text, voice, fs).
  2. References on the same 30 sentences (REFS): eSpeak NG (en-us for the man, en-us+f3 for the woman); CHIMERA
     male and female (MIT, github.com/jamesondh/chimera-vocal-synth, the bench's engine; --chimera <binary>); the
     formant and hybrid backends of this checkout (man, as on the bench; id carries the engine commit). LibriSpeech
     dev-clean utterances 0-9 (hf-internal-testing/librispeech_asr_dummy, CC BY 4.0, other texts) as the
     real-speech level, marked "different sentences".
  3. Judges from harness/judges.py: Parakeet-TDT 0.6B v2 and Whisper small.en (faster-whisper int8, beam 5,
     temperature 0, seeded, condition_on_previous_text False). Audio resampled 48 kHz -> 16 kHz first.
     Corpus WER with harness/text.py (normalise, edits) for every point.
  4. Sample clips for the page (one per commit and voice, one per reference): sentence SAMPLE, encoded as the bench
     encodes (tools/bench-build.py mp3: mono 24 kHz, -20 LUFS, 48 kb/s) to geckopeach/bench/history/.
  5. Writes docs/geckopeach-wer-history-20261215.csv and geckopeach/wer-history.json. The chart module
     geckopeach/wer-chart.js (D3, vendored in geckopeach/vendor/) draws the JSON on the hub
     https://danbri.github.io/glitchcan-minigam/geckopeach/ and on
     https://danbri.github.io/glitchcan-minigam/geckopeach/wer-history.html
Best-sentence clips of the current engine: tools/showcase.py (uses the same --work cache). Naturalness (predicted MOS)
of the same renders: tools/naturalness.py (same --work; writes the "naturalness" key of the JSON, kept here).
Record and table: docs/geckopeach-20261215.md, "WER history". Method notes: the geckopeach skill, "Pages".
"""
import argparse, csv, importlib.util, json, os, subprocess, sys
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
    ('dcbfb533', 'woman voice bar'),
    ('ecb614bb', 'knob search'),
    ('8c2faeed', 'fricatives, glides'),
    ('86eff23a', 'voice source'),
    ('cffbff89', 'tube losses'),
    ('4b91b2a5', 'consonants 2'),
    ('8ef5cd56', 'yielding walls'),
    ('b1c2e909', '/w/ release'),
    ('d6aa7cb4', 'woman source 2'),
    ('1884bd2f', 'weak forms'),
    ('aae99bb0', 'coda, /l/'),
    ('1a10f377', 'nose losses'),
    ('7558f788', 'velum in nasal+stop'),
    ('24d1e5b4', 'woman onset effort'),
    ('02056feb', 'aspirated VOT before r l w'),
    ('aadaa687', 'shorter tense vowels (woman, girl)'),
    ('5f6e4ef8', 'lateral channel for /l/'),
    ('4df6126e', 'function-word /I/ (man, woman)'),
    ('3746839c', 'earlier accent peak (man, woman, girl)'),
    ('7f37b09a', 'soft onset of a phrase-initial "a" (all voices)'),
    ('249b278e', 'soft onset on every vowel-initial word after silence (man, boy)'),
    ('58fd54c5', 'lower last accent of a phrase (girl)'),
    ('027f627f', 'shorter /d n/ before a medial "a" (man, boy, girl)'),
    ('a6a3cb92', 'shorter consonants before a medial "a" (woman, boy)'),
    ('531835ab', 'mouth opens on time, tongue body for /t d n s z/ (man)'),
    ('d9f3f98c', 'joint step of about 350 values (man)'),
    ('a80a33c1', 'mouth opens on time, tongue body for /t d n s z/ (woman)'),
    ('c0f335f9', 'joint step of about 350 values (woman, boy, girl)'),
]
SAMPLE = 0  # index in SENTS of the sentence every sample clip says
HISTORY = os.path.join(ROOT, 'geckopeach', 'bench', 'history')
ENGINE_PATHS = ['geckopeach/src', 'geckopeach/data', 'geckopeach/tools/render.mjs']


def engine_sha():
    """Short sha of the last commit that changed the engine in this checkout (src, data, render.mjs)."""
    return sh('git', '-C', ROOT, 'log', '-1', '--format=%h', '--abbrev=8', '--', *ENGINE_PATHS).strip()


# Reference systems (render dir under <work>/wav, voice, name, kind, note). Same 30 sentences unless 'different'.
def refs_table():
    e = engine_sha()
    return [
        ('espeak', 'man', 'eSpeak NG en-us', 'espeak', 'eSpeak NG 1.51, voice en-us'),
        ('espeak', 'woman', 'eSpeak NG en-us+f3', 'espeak', 'eSpeak NG 1.51, voice en-us+f3'),
        ('chimera', 'man', 'CHIMERA male', 'chimera', 'CHIMERA (MIT), chimera render text ... male'),
        ('chimera', 'woman', 'CHIMERA female', 'chimera', 'CHIMERA (MIT), chimera render text ... female'),
        ('formant-' + e, 'man', 'Geckopeach formant backend', 'formant',
         'Klatt formant backend on the same score, engine ' + e),
        ('hybrid-' + e, 'man', 'Geckopeach hybrid backend', 'hybrid',
         'tube voice + Klatt frication, engine ' + e),
    ]


def bench_mp3():
    """The bench's encoder (tools/bench-build.py mp3), one copy."""
    spec = importlib.util.spec_from_file_location('bench_build', os.path.join(os.path.dirname(__file__), 'bench-build.py'))
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    return m.mp3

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
  const r = j.backend ? R.renderText(j.text, j.voice, 48000, { backend: j.backend }) : R.renderText(j.text, j.voice, 48000)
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


def render_refs(work, chimera=None):
    rpath = os.path.join(work, 'r.mjs')
    open(rpath, 'w').write(RENDERER)
    for rid, v, name, kind, _ in refs_table():
        out = os.path.join(work, 'wav', rid)
        os.makedirs(out, exist_ok=True)
        todo = [(i, s, os.path.join(out, '%s-%02d.wav' % (v, i))) for i, s in enumerate(SENTS)]
        todo = [t for t in todo if not os.path.exists(t[2])]
        if not todo: continue
        if kind == 'espeak':
            for i, s, p in todo: sh('espeak-ng', '-v', 'en-us' if v == 'man' else 'en-us+f3', '-w', p, s)
        elif kind == 'chimera':
            if not chimera: print('no --chimera: skip', rid, v); continue
            for i, s, p in todo: sh(chimera, 'render', 'text', p[:-4], s, 'male' if v == 'man' else 'female')
        else:  # formant / hybrid backend of this checkout
            jp = os.path.join(out, 'jobs-%s.json' % v)
            json.dump([{'text': s, 'voice': v, 'backend': kind, 'out': p} for i, s, p in todo], open(jp, 'w'))
            sh('node', rpath, ROOT, jp)
        print('rendered', rid, v, len(todo), flush=True)


def transcripts(work, sysdir, voice, jn, j, cache, cpath):
    """Cached transcripts of the 30 sentences of one system and voice; None if a render is missing."""
    hyps = []
    for i, s in enumerate(SENTS):
        p = os.path.join(work, 'wav', sysdir, '%s-%02d.wav' % (voice, i))
        if not os.path.exists(p): return None
        k = jn + '|' + p
        if k not in cache:
            cache[k] = j.transcribe(read_wav(p))
            json.dump(cache, open(cpath, 'w'))
        hyps.append(cache[k])
    return hyps


def load_cache(work):
    cpath = os.path.join(work, 'hyp.json')
    return (json.load(open(cpath)) if os.path.exists(cpath) else {}), cpath


def judge_all(work):
    rows = list(csv.DictReader(open(CSV))) if os.path.exists(CSV) else []
    have = {(r['commit'], r['voice'], r['judge']) for r in rows}
    cache, cpath = load_cache(work)
    systems = [(sha, label, commit_time(sha), v) for sha, label in COMMITS for v in ('man', 'woman')]
    systems += [(rid, name, '', v) for rid, v, name, _, _ in refs_table()]
    for jn in JUDGES:
        todo = [s for s in systems if (s[0], s[3], jn) not in have]
        need_ls = ('librispeech', 'mixed', jn) not in have
        if not todo and not need_ls: continue
        j = judges.get(jn, threads=int(os.environ.get('GECKO_JUDGE_THREADS', '3')))
        for sha, label, t, v in todo:
            hyps = transcripts(work, sha, v, jn, j, cache, cpath)
            if hyps is None: continue
            w = 100 * text.corpus_wer(SENTS, hyps)
            rows.append({'commit': sha, 'label': label, 'time': t, 'voice': v, 'judge': jn, 'wer': round(w, 1)})
            print(jn, sha, label, v, '%.1f' % w, flush=True)
        if need_ls:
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


def samples(work):
    """One sample clip (sentence SAMPLE) per commit and voice and per reference, bench encoding, bench/history/."""
    mp3 = bench_mp3()
    os.makedirs(HISTORY, exist_ok=True)
    ids = [(sha, v) for sha, _ in COMMITS for v in ('man', 'woman')] + [(r[0], r[1]) for r in refs_table()]
    for sid, v in ids:
        src = os.path.join(work, 'wav', sid, '%s-%02d.wav' % (v, SAMPLE))
        dst = os.path.join(HISTORY, '%s-%s.mp3' % (sid, v))
        if os.path.exists(src) and not os.path.exists(dst): mp3(src, dst)
    dst = os.path.join(HISTORY, 'librispeech.mp3')
    if not os.path.exists(dst):
        try:
            import soundfile as sf
            x, t = librispeech()[0]
            tmp = os.path.join(work, 'librispeech-0.wav'); sf.write(tmp, x, 16000); mp3(tmp, dst)
            json.dump({'text': t}, open(os.path.join(HISTORY, 'librispeech.json'), 'w'))
        except Exception as e:
            print('librispeech sample skipped:', e)


def sample_path(sid, v):
    rel = 'bench/history/%s-%s.mp3' % (sid, v)
    return rel if os.path.exists(os.path.join(ROOT, 'geckopeach', rel)) else None


def write_json():
    """geckopeach/wer-history.json for the chart module geckopeach/wer-chart.js (rows from the CSV)."""
    rows = list(csv.DictReader(open(CSV)))
    subj = {sha: sh('git', '-C', ROOT, 'show', '-s', '--format=%s', sha).strip() for sha, _ in COMMITS}
    commits = [{'sha': sha, 'label': label, 'time': commit_time(sha), 'subject': subj[sha],
                'samples': {v: sample_path(sha, v) for v in ('man', 'woman') if sample_path(sha, v)}}
               for sha, label in COMMITS]
    pts = [{'commit': r['commit'], 'voice': r['voice'], 'judge': r['judge'], 'wer': float(r['wer'])}
           for r in rows if r['commit'] in subj]
    meta = {(rid, v): (name, kind, note) for rid, v, name, kind, note in refs_table()}
    ls_text = ''
    lj = os.path.join(HISTORY, 'librispeech.json')
    if os.path.exists(lj): ls_text = json.load(open(lj))['text']
    refs = []
    for r in rows:
        if r['commit'] in subj: continue
        if r['commit'] == 'librispeech':
            refs.append({'engine': 'librispeech', 'name': 'real speech', 'kind': 'real', 'voice': 'mixed',
                         'judge': r['judge'], 'wer': float(r['wer']), 'sentences': 'different',
                         'note': 'LibriSpeech dev-clean utterances 0-9 (CC BY 4.0), other texts: a level, not the same test',
                         'sample': 'bench/history/librispeech.mp3' if ls_text else None, 'sample_text': ls_text.capitalize()})
            continue
        m = meta.get((r['commit'], r['voice']))
        if not m: continue  # a reference of an older engine (formant-<sha>): superseded by the current one
        name, kind, note = m
        refs.append({'engine': r['commit'], 'name': name, 'kind': kind, 'voice': r['voice'], 'judge': r['judge'],
                     'wer': float(r['wer']), 'sentences': 'same', 'note': note,
                     'sample': sample_path(r['commit'], r['voice']), 'sample_text': SENTS[SAMPLE]})
    doc = {'title': 'geckopeach word error rate by engine commit',
           'test': '30 held-out Harvard sentences (harness/sentences.py HELDOUT + HELDOUT2), clean, 48 kHz '
                   'renders resampled to 16 kHz; corpus WER, harness/text.py normalisation',
           'judges': {'parakeet-tdt': 'Parakeet-TDT 0.6B v2 (int8, sherpa-onnx)',
                      'whisper-small': 'Whisper small.en (faster-whisper int8, beam 5, temperature 0, seeded)'},
           'sample_text': SENTS[SAMPLE],
           'tool': 'geckopeach/tools/wer-history.py', 'commits': commits, 'points': pts, 'references': refs}
    if os.path.exists(JSON_OUT):  # the naturalness part is written by tools/naturalness.py: keep it
        old = json.load(open(JSON_OUT))
        if 'naturalness' in old: doc['naturalness'] = old['naturalness']
    with open(JSON_OUT, 'w') as f:
        json.dump(doc, f, indent=1)
    print(JSON_OUT)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--work', required=True)
    ap.add_argument('--chimera', help='CHIMERA CLI binary (cargo build --release -p chimera-cli)')
    ap.add_argument('--json-only', action='store_true')
    a = ap.parse_args()
    if not a.json_only:
        render_commits(a.work)
        render_refs(a.work, a.chimera)
        judge_all(a.work)
        samples(a.work)
    write_json()
