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

- **Most of the gap is in the acoustics, not in frame-level control.** With the speaker's own timing and f0, and
  vowel and sonorant shapes fitted frame by frame to his spectrum (condition son), the four-judge mean WER is 17.5 %.
  The recording gets 2.0 %. The engine from text with its own prosody (A) gets 14.5 %.
- The fit closes 19 % of the gap between B (real timing and f0, rule control, 21.1 %) and the recording:
  -3.6 +- 2.9 points (1.2 SE, so not proven). It closes none of the gap between A and the recording (son is
  +3.1 +- 3.3 worse than A).
- A closer spectral fit makes the speech WORSE. Log-mel distance to the recording falls from 10.45 dB (B) to 8.03
  (son), 7.76 (son2), 7.07 (full) and 6.84 dB (full2), but WER rises 17.5, 19.5, 23.8, 28.1 % and UTMOS22 falls
  3.22, 3.07, 2.92, 2.76. A fit of the articulators in the consonants (art: no frication or aspiration dims) is as bad
  as the full fit (25.6 %): it is the articulator moves in closures and constrictions that destroy the cues.
- The fit itself works: on a target that the engine can make (its own render), it goes from 7.6 to 2.9 dB (vowels
  2.3 dB; the noise floor is 1.25 dB). On the recording it stops at 6 to 7 dB in vowels, and four iterations in place
  of two gain only 0.2 to 0.3 dB more. So about 6 dB of spectral difference in vowels, spread over all bands, is out of
  reach of this control space (the 4-mode shape model, the tube and the LF source together).
- Real timing hurts this planner: B is 6.6 +- 3.3 points worse than A, and the recorded f0 costs 2.8 +- 1.2 points
  over the rule pitch at the same timing (Bt 18.3 %). The engine is tuned to its own slow rate (3.5 syllables/s
  against bdl's 4.7); at the real rate its gestures undershoot. This is the opposite of the 2026-12-15 ceiling test
  (an earlier engine, Whisper base.en only), where B was better than A.
- Classes that still fail after the fit (son, share of words missed over all 8 judge cells): words with /l r/ 24.0 %
  (A 16.2 %, recording 3.2 %), with /b d g/ 21.1 % (A 16.6 %), with voiceless fricatives 16.9 %, nasals 15.1 %. Short
  function words ("and", "a", "to", "the") are the most missed words in every fitted render. Because the fit reached
  /l r/ spectra (7.0 dB, as close as the vowels) and the words still fail, /l r/ are an acoustic limit of the 1D tube
  (the skill already says "/l/ and /r/ approximate").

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
| art | as full, but without the frication and aspiration dimensions (articulators, velum, Rd, effort only) |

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

| condition | parakeet-tdt clean | parakeet-tdt phone | whisper-small.en clean | whisper-small.en phone | moonshine-base clean | moonshine-base phone | hubert-large clean | hubert-large phone | four-judge mean | UTMOS22 |
|---|---|---|---|---|---|---|---|---|---|---|
| rec | 1.1 (-6.9 ± 3.1) | 1.9 (-11.1 ± 4.1) | 0.8 (-19.5 ± 3.9) | 1.5 (-26.0 ± 4.7) | 1.5 (-30.9 ± 4.9) | 2.7 (-35.9 ± 4.3) | 3.1 (-9.5 ± 2.6) | 3.1 (-13.4 ± 3.3) | 2.0 | 4.36 |
| A | 5.0 (-3.1 ± 3.3) | 5.0 (-8.0 ± 4.5) | 9.9 (-10.3 ± 4.5) | 13.4 (-14.1 ± 5.3) | 21.8 (-10.7 ± 5.2) | 26.0 (-12.6 ± 4.4) | 17.6 (+5.0 ± 4.0) | 17.2 (+0.8 ± 3.8) | 14.5 | 3.41 |
| Bt | 6.1 (-1.9 ± 1.1) | 7.6 (-5.3 ± 3.1) | 16.0 (-4.2 ± 2.8) | 22.1 (-5.3 ± 2.9) | 27.5 (-5.0 ± 3.6) | 34.4 (-4.2 ± 2.3) | 16.4 (+3.8 ± 2.2) | 16.4 (+0.0 ± 2.8) | 18.3 | 3.33 |
| B | 8.0 | 13.0 | 20.2 | 27.5 | 32.4 | 38.5 | 12.6 | 16.4 | 21.1 | 3.18 |
| son | 7.3 (-0.8 ± 3.5) | 9.2 (-3.8 ± 4.4) | 12.2 (-8.0 ± 4.5) | 21.8 (-5.7 ± 4.7) | 26.0 (-6.5 ± 4.8) | 29.4 (-9.2 ± 4.5) | 15.6 (+3.1 ± 3.0) | 18.7 (+2.3 ± 4.4) | 17.5 | 3.22 |
| son2 | 9.2 (+1.1 ± 3.8) | 8.4 (-4.6 ± 4.2) | 17.9 (-2.3 ± 4.9) | 22.1 (-5.3 ± 4.3) | 26.0 (-6.5 ± 4.8) | 28.2 (-10.3 ± 4.7) | 20.2 (+7.6 ± 3.1) | 23.7 (+7.3 ± 3.9) | 19.5 | 3.07 |
| art | 11.1 (+3.1 ± 2.0) | 17.9 (+5.0 ± 4.6) | 25.6 (+5.3 ± 4.9) | 25.6 (-1.9 ± 6.0) | 33.2 (+0.8 ± 4.9) | 38.5 (+0.0 ± 5.3) | 26.0 (+13.4 ± 4.6) | 26.7 (+10.3 ± 5.4) | 25.6 | 2.99 |
| full | 11.8 (+3.8 ± 2.8) | 17.2 (+4.2 ± 4.9) | 26.7 (+6.5 ± 4.8) | 24.8 (-2.7 ± 5.9) | 29.4 (-3.1 ± 5.6) | 29.8 (-8.8 ± 5.2) | 22.9 (+10.3 ± 4.1) | 27.9 (+11.5 ± 5.0) | 23.8 | 2.92 |
| full2 | 16.8 (+8.8 ± 3.0) | 21.4 (+8.4 ± 4.7) | 19.1 (-1.1 ± 4.0) | 27.1 (-0.4 ± 5.6) | 36.3 (+3.8 ± 4.9) | 40.1 (+1.5 ± 5.0) | 30.5 (+17.9 ± 4.7) | 34.0 (+17.6 ± 5.0) | 28.1 | 2.76 |

Four-judge mean change and UTMOS22 change, paired bootstrap SE over sentences:

| condition | mean WER vs B | mean WER vs A | UTMOS22 vs B |
|---|---|---|---|
| A | -6.63 +- 3.29 | 0 | +0.228 +- 0.043 |
| Bt | -2.77 +- 1.20 | +3.86 +- 2.61 | +0.145 +- 0.028 |
| son | -3.58 +- 2.93 | +3.05 +- 3.26 | +0.042 +- 0.041 |
| son2 | -1.62 +- 2.79 | +5.01 +- 3.49 | -0.109 +- 0.039 |
| art | +4.48 +- 3.24 | +11.12 +- 4.25 | -0.191 +- 0.047 |
| full | +2.72 +- 3.36 | +9.35 +- 4.44 | -0.257 +- 0.050 |
| full2 | +7.06 +- 3.15 | +13.69 +- 4.09 | -0.421 +- 0.048 |

Log-mel distance to the recording (dB, RMS over the 40 bands, frame by frame on the recording's clock; mean over the
frames of each phone class; A is not on the recording's clock, so it is not in this table):

| condition | all | vowel | liquid | glide | nasal | vstop | ustop | vfric | ufric | affr |
|---|---|---|---|---|---|---|---|---|---|---|
| B | 10.45 | 9.74 | 10.84 | 10.55 | 9.28 | 10.43 | 11.61 | 11.43 | 11.52 | 12.9 |
| son | 8.03 | 6.6 | 7.04 | 7.16 | 6.32 | 9.27 | 10.32 | 10.51 | 10.69 | 11.84 |
| son2 | 7.76 | 6.25 | 6.65 | 6.81 | 6.01 | 9.19 | 10.17 | 10.38 | 10.53 | 11.83 |
| art | 7.12 | 6.13 | 6.73 | 6.78 | 6.43 | 7.84 | 9.18 | 7.93 | 8.43 | 8.78 |
| full | 7.07 | 6.09 | 6.61 | 6.97 | 6.43 | 8.08 | 9.03 | 7.99 | 8.06 | 9.33 |
| full2 | 6.84 | 5.93 | 6.43 | 6.79 | 6.12 | 7.64 | 8.77 | 7.64 | 7.88 | 8.91 |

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

| condition | liquid | glide | nasal | vstop | ustop | vfric | ufric | affr | all |
|---|---|---|---|---|---|---|---|---|---|
| rec | 3.2 | 4.7 | 1.9 | 1.5 | 2.9 | 2.1 | 2.4 | 0.0 | 1.6 |
| A | 16.2 | 8.3 | 15.8 | 16.6 | 16.4 | 12.9 | 16.6 | 19.2 | 12.7 |
| Bt | 23.5 | 8.9 | 18.1 | 20.9 | 16.4 | 14.2 | 17.5 | 22.1 | 15.2 |
| B | 25.9 | 10.9 | 20.7 | 22.6 | 20.6 | 15.8 | 20.3 | 32.7 | 17.5 |
| son | 24.0 | 8.3 | 15.1 | 21.1 | 15.5 | 11.0 | 16.9 | 16.3 | 14.7 |
| son2 | 24.3 | 12.5 | 17.6 | 20.7 | 18.8 | 12.9 | 17.7 | 15.4 | 16.2 |
| art | 29.6 | 20.8 | 23.9 | 25.4 | 24.5 | 14.0 | 25.5 | 34.6 | 21.8 |
| full | 26.2 | 15.1 | 19.6 | 24.4 | 22.0 | 13.8 | 23.0 | 33.7 | 19.9 |
| full2 | 29.9 | 28.6 | 24.9 | 31.2 | 27.8 | 16.0 | 23.9 | 30.8 | 24.2 |
| words x cells | 680 | 192 | 728 | 536 | 800 | 520 | 656 | 104 | 2096 |

Most missed words (count over 8 judge cells): rec: whittemore 8, steels 6, etc 4 (names; the judges write
"Whitmore", "Steele"). A: and 12, gregson 11, a 10, whittemore 8, shoved 8. son: and 22, gregson 13, phil 9,
whittemore 8, em 8, a 8, clubbed 8. full: the 21, to 17, gregson 13, a 11.

## 5. What the numbers say

1. **Prosody first.** At the recorded timing the engine loses 6.6 points against its own timing (A 14.5 %, B 21.1 %),
   and UTMOS22 falls 0.23 +- 0.04. The planner's durations, gesture leads and articulator speeds are tuned to its slow
   rate; squeezed into bdl's timing, targets are not reached. A text-to-control model that copies real timing will lose
   unless the articulator dynamics change with it. The recorded f0 also costs (Bt to B +2.8 +- 1.2), maybe because
   YIN's track bridges unvoiced gaps and has small octave and creak errors that the rule contour does not have.
2. **Frame-level control gives little.** The best fit (son) is 3.6 +- 2.9 points better than B, 19 % of B's gap to the
   recording, and UTMOS22 +0.04 +- 0.04. Both are under 2 SE on 25 sentences. Relative to A, the fit closes nothing.
3. **The log-mel optimum is not the intelligibility optimum.** Every step that lowers the spectral distance after son
   raises WER and lowers UTMOS22 (son2 -0.11, art -0.19, full -0.26, full2 -0.42 +- 0.05 against B). The stronger fits
   have larger and rougher corrections (mean knot-to-knot change 0.16 steps for son, 0.25 for full2; mean size 0.41 and
   0.79 steps; velum corrections double). HuBERT, the judge with no language model, punishes them most (+10 to
   +18 points). So the fit buys spectral match with control noise, extra nasality and weaker closures.
4. **Acoustic limit, measured.** The self-test shows the optimiser can find a reachable control (2.3 dB in vowels).
   Against the real voice it stops at 6.1 to 6.6 dB in vowels and 8 to 11 dB in obstruents, and more effort barely
   moves it. The residual is spread over all four band groups (vowels, full fit: 6.7, 6.2, 7.6, 6.7 dB for <1 kHz,
   1-2.5 kHz, 2.5-4.5 kHz, >4.5 kHz), so it is not only the upper spectrum: it includes the harmonic structure and
   source (the 25 ms window resolves bdl's harmonics below 1 kHz), formant bandwidths and the shape model's reach.
5. **What "acoustics" includes here.** The control space is the engine's: 4 cosine modes plus tip, body and lip
   constrictions, Rd, effort, aspiration, frication. diffTLM reaches 5.3 % WER with a tube driven by a free area per
   section (32 sections) from a neural encoder, so a 1D tube can be intelligible. This experiment does not separate
   the shape model from the tube and source. The next test that does: the same fit with a free (smoothed) area per
   section in place of the 4-mode model, and a source fit (open quotient, tilt, aspiration spectrum). Done on 2026-12-20:
   docs/geckopeach-freearea-20261220.md (the floor here was mostly the fit; the shape model costs about 1 dB, above
   2.5 kHz; the source nothing measurable).
6. **Decision.** Do not build a text-to-control model that imitates frame-level log-mel fits: the fitted tracks are
   worse than the rules. Work on (a) the shape model and source (the 6 dB residual), (b) the /l r/ acoustics and the
   voiced stops, (c) articulator speed at natural rate. If a learned control model is built, train it with an
   intelligibility loss (an ASR or phone-posterior loss), not a spectral one.

## 6. Clips (64 kb/s MP3, engine renders only; the recordings are not published here)

Each sentence has four renders of the man voice: A (from text, rule timing), B (bdl's timing and f0, rule control),
son (B plus the vowel and sonorant fit), full (B plus the full fit). Mean WER over the 8 judge cells in brackets.

| sentence | A | B (before) | son (after) | full |
|---|---|---|---|---|
| a0002 "Not at this particular case, Tom, apologized Whittemore." | [A](https://danbri.github.io/glitchcan-minigam/geckopeach/research/copysynth-20261220/clips/bdl-a0002-A.mp3) (52 %) | [B](https://danbri.github.io/glitchcan-minigam/geckopeach/research/copysynth-20261220/clips/bdl-a0002-B.mp3) (55 %) | [son](https://danbri.github.io/glitchcan-minigam/geckopeach/research/copysynth-20261220/clips/bdl-a0002-son.mp3) (25 %) | [full](https://danbri.github.io/glitchcan-minigam/geckopeach/research/copysynth-20261220/clips/bdl-a0002-full.mp3) (23 %) |
| a0010 "I'm playing a single hand in what looks like a losing game." | [A](https://danbri.github.io/glitchcan-minigam/geckopeach/research/copysynth-20261220/clips/bdl-a0010-A.mp3) (21 %) | [B](https://danbri.github.io/glitchcan-minigam/geckopeach/research/copysynth-20261220/clips/bdl-a0010-B.mp3) (30 %) | [son](https://danbri.github.io/glitchcan-minigam/geckopeach/research/copysynth-20261220/clips/bdl-a0010-son.mp3) (5 %) | [full](https://danbri.github.io/glitchcan-minigam/geckopeach/research/copysynth-20261220/clips/bdl-a0010-full.mp3) (6 %) |
| a0024 "It was my reports from the north which chiefly induced people to buy." | [A](https://danbri.github.io/glitchcan-minigam/geckopeach/research/copysynth-20261220/clips/bdl-a0024-A.mp3) (7 %) | [B](https://danbri.github.io/glitchcan-minigam/geckopeach/research/copysynth-20261220/clips/bdl-a0024-B.mp3) (41 %) | [son](https://danbri.github.io/glitchcan-minigam/geckopeach/research/copysynth-20261220/clips/bdl-a0024-son.mp3) (6 %) | [full](https://danbri.github.io/glitchcan-minigam/geckopeach/research/copysynth-20261220/clips/bdl-a0024-full.mp3) (22 %) |
| a0025 "I was about to do this when cooler judgment prevailed." (the full fit fails) | [A](https://danbri.github.io/glitchcan-minigam/geckopeach/research/copysynth-20261220/clips/bdl-a0025-A.mp3) (3 %) | [B](https://danbri.github.io/glitchcan-minigam/geckopeach/research/copysynth-20261220/clips/bdl-a0025-B.mp3) (5 %) | [son](https://danbri.github.io/glitchcan-minigam/geckopeach/research/copysynth-20261220/clips/bdl-a0025-son.mp3) (13 %) | [full](https://danbri.github.io/glitchcan-minigam/geckopeach/research/copysynth-20261220/clips/bdl-a0025-full.mp3) (46 %) |

The clips were chosen to show the effect, so they are better than the average (per sentence, son is better than B in
13 of 25 sentences, worse in 11, the same in 1).

## 7. Fitted control tracks (training data)

- `research/copysynth-20261220/tracks-son.json`, `tracks-full.json`: per sentence, every 20 ms, the engine's
  articulator state (q0-q3, lipAp, lipLen, tipPlace, tipDeg, bodyPlace, bodyDeg, velum), the smoothed source values
  (voicing, effort, aspiration, abduct, fricGain, Rd, lung), f0 and the frication centre, with the phone list and
  times. Made by `copysynth.mjs export`.
- `research/copysynth-20261220/fit-son.json`, `fit-full.json` (and son2, full2): the fitted corrections per knot
  relative to the planner's B score. They reproduce the renders only with the planner at master `26fd8c4f`; use the
  tracks for training.

## 8. Limits of this experiment

- 25 sentences, 262 words: the SE of a four-judge mean difference is about 3 points. The son gain is 1.2 SE.
- One speaker (bdl), the man voice only.
- Phone times from PocketSphinx with a 30 ms minimum, no hand check. Wrong boundaries move the planner's gestures.
- The fit only adds offsets to the planner's score every 20 ms. It cannot add, remove or move a gesture, and the
  consonant timing inside a segment (closure, burst, VOT) stays the planner's. A 20 ms knot is coarse for bursts.
- Greedy left-to-right fit with a 100 ms horizon; no second pass. The loss is log-mel only (no phase, no harmonic
  model, no perceptual weighting).
- The judges have language models (except HuBERT); ARCTIC sentences are ordinary English, so context helps every
  condition equally, but names (Whittemore, Gregson, Steels) cost even the recording 1 to 3 points.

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
