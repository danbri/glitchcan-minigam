"""Whisper WER per front-end swap condition, for the WAVs that tools/frontend-audit.mjs --render writes.
  python3 -I geckopeach/tools/frontend-score.py <outdir> [--model base.en] [--conds clean,tel] [--seed 0] [--temp0]
tune.py's Judge keeps faster-whisper's temperature fallback (0.2 ... 1.0, SAMPLED when a greedy result fails the
compression or log-probability test), so the same WAV can get a different transcript on another run.
--seed N: set CTranslate2's random seed before each file (same scale as tune.py, and repeatable).
--temp0: temperature 0 only (repeatable, but repetition loops are kept: WER above 1 on some sentences).
wer_*_cap1 caps each sentence at 1.0. Measured 2026-12-15: geckopeach skill, "Front end".
Prints one JSON line per condition and degradation, then the clean transcripts. Reuses wer(), Judge and degrade()
from tools/tune.py, so the numbers are on the tuner's scale. Results: docs/geckopeach-control-model-20261215.md.
"""
import argparse, importlib.util, json, os, sys
import numpy as np

sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location('tune', os.path.join(HERE, 'tune.py'))
tune = importlib.util.module_from_spec(_s)
_s.loader.exec_module(tune)

ap = argparse.ArgumentParser()
ap.add_argument('dir')
ap.add_argument('--model', default='base.en')
ap.add_argument('--conds', default='clean')
ap.add_argument('--temp0', action='store_true')
ap.add_argument('--seed', type=int, default=None)
a = ap.parse_args()
man = json.load(open(os.path.join(a.dir, 'manifest.json')))
judge = tune.Judge(a.model)
if a.temp0:
    def _text(audio, m=judge.m):
        segs, _ = m.transcribe(audio, beam_size=1, language='en', condition_on_previous_text=False,
                               without_timestamps=True, temperature=0.0)
        return ' '.join(s.text for s in segs).strip()
    judge.text = _text
rows = {}
for m in man:
    x = tune.load16k(m['file'])
    if a.seed is not None:
        import ctranslate2
        ctranslate2.set_random_seed(a.seed)
    for c in a.conds.split(','):
        h = judge.text(tune.degrade(x, c, np.random.default_rng(0)))
        rows.setdefault((m['cond'], c), []).append((m['set'], m['text'], h, tune.wer(m['text'], h)))
for (cond, c), r in rows.items():
    out = {'cond': cond, 'degrade': c, 'wer_all': round(float(np.mean([w for *_, w in r])), 4)}
    for st in ('train', 'heldout'):
        out['wer_' + st] = round(float(np.mean([w for s, _, _, w in r if s == st])), 4)
    out['wer_all_cap1'] = round(float(np.mean([min(1.0, w) for *_, w in r])), 4)
    print(json.dumps(out), flush=True)
for (cond, c), r in rows.items():
    if c == 'clean':
        for s, t, h, w in r:
            print(f'{cond:13s} {w:.2f}  {t} -> {h}')
