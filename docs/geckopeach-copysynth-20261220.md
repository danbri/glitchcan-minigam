# Geckopeach: copy synthesis against CMU ARCTIC bdl (2026-12-20)

Question: is the remaining intelligibility gap of the man voice in the CONTROL (what the planner sends to the tract)
or in the ACOUSTICS (what the tube and the source can make)?

Method: copy synthesis (analysis by synthesis). For 25 CMU ARCTIC bdl sentences, take the speaker's phone times and
f0, and fit the engine's controls frame by frame so that the engine's log-mel spectrum matches the recording. Then
render the fitted control through the real engine (`src/tract-core.js`, man voice) and judge it with the four judges
and UTMOS22.

Tools (new; nothing in `geckopeach/src/` changed, the four voices render byte-identical):
- https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/tools/copysynth.mjs (fit, render, export, dist)
- https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/tools/copysynth-score.py (score, table, words)
- reference data: https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/tools/ceiling-ref.py and
  conditions A, Bt, B: https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/tools/ceiling.mjs
- results: https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/copysynth-20261220

## 1. Short answer

RESULTS_SHORT

## 2. Data

- CMU ARCTIC `bdl` (US man), Hugging Face `MikhailT/cmu-arctic`, 16 kHz (dataset card: MIT; the CMU release has a
  BSD-style free licence). The audio is not committed.
- 25 sentences: the first 25 in file order (a0001 to a0029) with 6 or more words and every word in the lexicon;
  262 words, 82 s of speech. List and alignments: `research/copysynth-20261220/ref.json`.
- Phone times: PocketSphinx forced alignment with the planner's own pronunciations (`ceiling-ref.py`), so the
  aligned phone list is the planner's segment list. f0: YIN, 10 ms hop. No hand check of the alignment.
- Per-frame energy and voicing are not given to the engine as separate tracks: the fit gets them from the log-mel
  match (effort, Rd, aspiration and frication are fitted dimensions).

## 3. Conditions

| condition | what the engine gets |
|---|---|
| rec | the recording itself |
| A | Geckopeach from text: `plan()` on the original text, unchanged (master `26fd8c4f`) |
| Bt | the planner's score moved onto the recorded phone times (piecewise linear), rule pitch moved with it |
| B | as Bt, and the recorded f0 every 10 ms in place of the rule pitch |
| son | B, plus a fitted correction every 20 ms in vowels and sonorants (L R W Y M N NG); the planner's consonants unchanged |
| full | B, plus a fitted correction every 20 ms in every non-silent segment, frication and aspiration included |
| son2, full2 | as son and full, with a stronger fit (4 Gauss-Newton iterations, prior 0.1, smoothness 0.5) |

The correction (15 numbers per knot, `DIMS` in copysynth.mjs): offsets on the articulator targets (4 shape modes,
lip aperture and length, tongue tip place and degree, tongue body place and degree, velum), an Rd offset, a log factor
on effort, a log factor on frication gain, an aspiration offset. Each is held within 2.5 steps of the rule score.

Fit, per knot, left to right (a receding horizon): the engine state at the knot is copied into a second engine, a
candidate is rendered for 100 ms with its value held over that window, and the loss is the squared log-mel difference
(40 bands, 60-7600 Hz, 25 ms window, 10 ms hop, per-band mean removed, floor 60 dB under the peak) to the recording
over the window, plus a prior towards the rule score (0.5 per step squared) and a smoothness term towards the last
knot (1.0). Optimiser: Levenberg-Marquardt on forward-difference Jacobians, 2 iterations, warm start from the last
knot. Cost: 40 to 100 s per sentence on one core (5,000 to 6,000 window renders).

Judges: Parakeet-TDT 0.6B v2, Whisper small.en, Moonshine base, HuBERT large; clean and telephone band (`phone`,
300-3400 Hz); UTMOS22 on the clean audio (`geckopeach/harness`). Corpus WER over the 262 words; SE is a paired
bootstrap over sentences.

## 4. Results

WER, %, 25 sentences, 262 words. In brackets: the change against B (real timing and f0, rule control), with its paired
bootstrap SE. Transcripts: `research/copysynth-20261220/hyp-*.json`; table against A: `table-vs-A.md`.

TABLE_B

Log-mel distance to the recording (dB, RMS over the 40 bands, frame by frame on the recording's clock; mean over the
frames of each phone class; A is not on the recording's clock, so it is not in this table):

TABLE_DIST

Self-test of the fit (can it find a control that the engine CAN make?). Target: the engine's own `full` renders of 4
sentences (a0001, a0008, a0016, a0024); start: B. Two renders of the same score with different noise seeds are 1.25 dB
apart (the floor).

| | all | vowel | ufric | ustop | nasal |
|---|---|---|---|---|---|
| B to target | 7.61 | 7.33 | 9.05 | 6.63 | 6.74 |
| fit to target | 2.90 | 2.31 | 4.32 | 2.72 | 2.17 |

Per band, vowels (RMS dB; <1 kHz, 1-2.5 kHz, 2.5-4.5 kHz, >4.5 kHz): against the recording B 10.0 / 11.0 / 11.9 /
10.7, son 7.3 / 6.9 / 8.5 / 7.9, full 6.7 / 6.2 / 7.6 / 6.7; in the self-test full 2.1 / 2.9 / 3.0 / 3.0. The residual
against the recording is spread over all bands, not only the upper spectrum.

Word misses per phone class (all judges and conditions; a word counts for each class it contains; `words.json`):

TABLE_WORDS

## 5. What the numbers say

ANALYSIS

## 6. Clips (64 kb/s MP3, engine renders only; the recordings are not published here)

CLIPS

## 7. Fitted control tracks (training data)

- `research/copysynth-20261220/tracks-son.json`, `tracks-full.json`: per sentence, every 20 ms, the engine's
  articulator state (q0-q3, lipAp, lipLen, tipPlace, tipDeg, bodyPlace, bodyDeg, velum), the smoothed source values
  (voicing, effort, aspiration, abduct, fricGain, Rd, lung), f0 and the frication centre, with the phone list and
  times. Made by `copysynth.mjs export`.
- `research/copysynth-20261220/fit-son.json`, `fit-full.json` (and son2, full2): the fitted corrections per knot
  relative to the planner's B score. They reproduce the renders only with the planner at master `26fd8c4f`; use the
  tracks for training.

## 8. Limits of this experiment

LIMITS

## 9. How to run again

    python3 -I geckopeach/tools/ceiling-ref.py <bdl.parquet> <dir> --n 25
    for c in A Bt B; do node geckopeach/tools/ceiling.mjs render <dir> $c; done
    nice -n 10 node geckopeach/tools/copysynth.mjs fit <dir> <i> son|full [--tag t --iters n --prior w --smooth w]
    node geckopeach/tools/copysynth.mjs render <dir> son        # reads <dir>/fit-son-<i>.json
    python3 -I geckopeach/tools/copysynth-score.py score <dir> rec,A,Bt,B,son,full --threads 2
    python3 -I geckopeach/tools/copysynth-score.py table <dir> rec,A,Bt,B,son,full --base B
    python3 -I geckopeach/tools/copysynth-score.py words <dir> rec,A,Bt,B,son,full
    node geckopeach/tools/copysynth.mjs dist <dir> B,son,full <out.json>
    node geckopeach/tools/copysynth.mjs export <dir> son <tracks.json>

Wall time on 4 shared cores: reference data 20 s; one fit pass over 25 sentences 20 to 40 min with 2 to 3 processes;
scoring 6 conditions about 40 min.
