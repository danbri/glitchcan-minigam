#!/usr/bin/env python3
"""Best sentences: the held-out sentences the current engine gets fully right on BOTH judges, per voice, as small clips
for https://danbri.github.io/glitchcan-minigam/geckopeach/history.html#best (until 2026-12-24 on the hub page).

Run from the repository root, after an engine change (a few minutes; transcripts are cached):
    nice -n 15 python3 geckopeach/tools/showcase.py --work <dir>
<dir> is the same work directory as tools/wer-history.py: renders <dir>/wav/<sha>/ and transcripts <dir>/hyp.json are
shared, so a commit that wer-history.py has scored is not rendered or judged again.

Steps: engine commit = the last commit that changed geckopeach/src, data or tools/render.mjs (wer-history.engine_sha);
render the 30 held-out Harvard sentences (wer-history.SENTS) for man and woman with this checkout if <dir> lacks them;
judge with wer-history.JUDGES (Parakeet-TDT 0.6B v2, Whisper small.en); keep a sentence when, after harness/text.py
normalisation, both transcripts equal the text (0 word errors); encode the kept ones as the bench encodes
(tools/bench-build.py mp3) to geckopeach/bench/showcase/<voice>-NN.mp3 and write geckopeach/bench/showcase/showcase.json.
Old clips in that folder are replaced. Notes: the geckopeach skill, "Pages".
"""
import argparse, importlib.util, json, os, subprocess, datetime

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('wer_history', os.path.join(HERE, 'wer-history.py'))
wh = importlib.util.module_from_spec(spec); spec.loader.exec_module(wh)
OUT = os.path.join(wh.ROOT, 'geckopeach', 'bench', 'showcase')


def render_here(work, sha):
    out = os.path.join(work, 'wav', sha)
    if os.path.exists(os.path.join(out, 'done')): return
    os.makedirs(out, exist_ok=True)
    rpath = os.path.join(work, 'r.mjs')
    open(rpath, 'w').write(wh.RENDERER)
    jobs = [{'text': s, 'voice': v, 'out': os.path.join(out, '%s-%02d.wav' % (v, i))}
            for v in ('man', 'woman') for i, s in enumerate(wh.SENTS)]
    jp = os.path.join(out, 'jobs.json')
    json.dump(jobs, open(jp, 'w'))
    subprocess.run(['node', rpath, wh.ROOT, jp], check=True, capture_output=True)
    open(os.path.join(out, 'done'), 'w').write('ok')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--work', required=True)
    a = ap.parse_args()
    sha = wh.engine_sha()
    render_here(a.work, sha)
    cache, cpath = wh.load_cache(a.work)
    hyps = {}
    for jn in wh.JUDGES:
        j = None
        for v in ('man', 'woman'):
            # judge only when a transcript is missing (judges load slowly)
            if all((jn + '|' + os.path.join(a.work, 'wav', sha, '%s-%02d.wav' % (v, i))) in cache for i in range(len(wh.SENTS))):
                j_ = None
            else:
                j = j or wh.judges.get(jn, threads=int(os.environ.get('GECKO_JUDGE_THREADS', '3')))
                j_ = j
            hyps[jn, v] = wh.transcripts(a.work, sha, v, jn, j_, cache, cpath)
    mp3 = wh.bench_mp3()
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT):
        if f.endswith('.mp3'): os.remove(os.path.join(OUT, f))
    doc = {'engine': sha, 'date': datetime.date.today().isoformat(),
           'rule': 'fully right on both judges: 0 word errors after harness/text.py normalisation',
           'judges': wh.JUDGES, 'test': '30 held-out Harvard sentences (harness/sentences.py HELDOUT + HELDOUT2)',
           'tool': 'geckopeach/tools/showcase.py', 'voices': {}}
    for v in ('man', 'woman'):
        best = []
        for i, s in enumerate(wh.SENTS):
            ref = wh.text.normalise(s)
            if all(wh.text.edits(ref, wh.text.normalise(hyps[jn, v][i])) == 0 for jn in wh.JUDGES):
                rel = '%s-%02d.mp3' % (v, i)
                mp3(os.path.join(a.work, 'wav', sha, '%s-%02d.wav' % (v, i)), os.path.join(OUT, rel))
                best.append({'i': i, 'text': s, 'src': 'bench/showcase/' + rel})
        doc['voices'][v] = {'n': len(wh.SENTS), 'right': len(best), 'sentences': best}
        print(v, '%d of %d fully right on both judges' % (len(best), len(wh.SENTS)))
    json.dump(doc, open(os.path.join(OUT, 'showcase.json'), 'w'), indent=1)


if __name__ == '__main__':
    main()
