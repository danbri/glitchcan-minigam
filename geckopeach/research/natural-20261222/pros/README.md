# Timing and pitch from text for the man (started 2026-12-23, 09:24 UTC)

Branch `wip/geckopeach-prosody4`. The network voice `n400` (../ctrl/README.md) took the phone times and the closure instants (pitch) from the recording. Here both come from the text.
One man (CMU ARCTIC `bdl`). `ear` x 100: 0 = real speech, 100 = our live voices, lower is better.

## Rules, written before any result (09:27 UTC)

1. **Sentences.** Test: T20 (`../../controller-20261223/t20.txt`). Choice of all settings: V (the 20 held-out sentences of the controller record). Training of the timing and pitch model: the other aligned sentences to b0148, all lengths. No sentence after b0148 is used, heard or scored. T20 is scored one time for the baseline and one time for the final model.
2. **Baseline** ("present rules"): phone times of `plan()` for the man from the text, and the closure instants that the live engine really makes (its pitch contour, wander and jitter, seed 7). All goes into `n400`, the same renderer, the same noise key.
3. **Same renderer for all conditions.** `n400` at the recorded times is rendered again with it, so that a difference comes only from times and pitch.
4. **Adoption.** On T20, paired by sentence, the new times and pitch must be better than the baseline in `ear` by more than 2 SE, and the word errors (Whisper base.en and small.en, mean of the two) must not be higher than those of the baseline.
   In addition: the pitch movement (SD and p5-p95 range in semitones of the voiced pitch, mean of the T20 sentences) must be inside the range of the recordings: between the 10th and the 90th percentile of the means of random groups of 20 training sentences is the strict form; between the 10th and 90th percentile of single sentences is the weak form. Both are given. The strict form decides.
5. **Spread of the durations**: SD of log duration for each phone class, and the SD of what the text does not explain, against the recordings. A report, not a gate.
6. **Voice periods**: perturbation of the periods (jitter, slower flutter) is measured in the recordings with a method that has a resolution better than one sample, and the model must give the same statistics by the same measurement.

## Results

### 1. Baseline (09:52 UTC) [measured, T20, n = 20]

| `n400` voice with | `ear` | near6 | near9 | fault7 | utmos | words wrong (base / small) |
|---|---|---|---|---|---|---|
| **times and pitch of our rules, from the text** | **90 +- 4** | 65 | 90 | 90 | 118 | 5.0 % / 3.0 % |
| times and pitch of the recording | 81 +- 4 | 53 | 67 | 66 | 138 | 6.4 % / 4.0 % |
| live man | 105 +- 4 | 106 | 125 | 84 | 104 | 8.9 % / 5.9 % |
| recording | -1 +- 2 | 27 | 44 | -44 | -33 | 3.0 % / 3.0 % |

- Loss when the times and the pitch of the recording are away: **9.4 +- 3.4** (paired). The network voice from the text alone is already 14.5 +- 3.9 better than the live man.
- Our rules speak much more slowly: 80.0 s of speech for the 20 sentences, the man needs 49.9 s. Their pitch moves less: SD 1.9 semitones (man 3.0), range 5.8 (man 9.3).
- UTMOS22 likes the rules more than the recorded times (-21 +- 6). The other three parts like the recorded times more.

**Note to rule 4 (10:06 UTC, before any score of the new model on T20).** The pitch movement is measured in the SOUND (YIN of `epochs.py`), the same for recordings and for our voice (`pitchsd.py`).
The closure instants of `epochs.py` are not a fair measure: in the recordings 16 % of the steps from one period to the next are over 10 % because of picking errors (section 3), and this makes the SD too large.

**Rule for the choice on V (10:19 UTC; `ear` of the first variants was known, their word errors and pitch movement were not):** among the variants with SD AND range of the pitch in the sound inside the strict range (SD 2.33 to 2.57, range 7.03 to 7.87 semitones: 200 training recordings),
take the one with the lowest `ear` on V whose word errors are not higher than those of the present rules by more than 2 SE. If two are within 1 paired SE, take the one with more of the real deviations.

### 2. First variants on V (10:19 UTC) [measured, n = 20; V chooses, so these numbers are a little too good]

The model gives the usual length and pitch; the real deviations of the bank are added with a scale: `[length, pitch]`.

| times and pitch | `ear` | near6 | near9 | fault7 | utmos |
|---|---|---|---|---|---|
| present rules | 92 +- 4 | 64 | 90 | 96 | 118 |
| of the recording | 85 +- 6 | 51 | 69 | 76 | 145 |
| model, no deviations [0, 0] | **68 +- 6** | 42 | 58 | 71 | 101 |
| [0, 1] | 71 +- 6 | 45 | 60 | 78 | 102 |
| [0, 1.4] | 74 +- 6 | 47 | 61 | 80 | 107 |
| [1, 0] | 79 +- 5 | 47 | 70 | 74 | 125 |
| [1, 1], two seeds | 81 +- 6, 86 +- 5 | 51 | 73 | 79 | 122 |
| [1, 1], 1.2 x slower | 87 +- 6 | 53 | 76 | 90 | 130 |

- The average pitch is too flat (SD 1.7 semitones; recordings 2.45), as expected. Real pitch deviations cost only 3 points.
- Real deviations of the LENGTHS cost 11 points, and the recorded times themselves are worse than the usual times. Probable reason (inferred): when the man made a phone very short he also said it carelessly, and the network does this too.
- Slower speech does not help.

### 3. The voice periods (10:05 UTC) [measured]

**a. The closure instants of the recordings had errors.** `epochs.py` picks a peak for each period. In V 16 % of the steps between neighbouring periods are over 10 %, but the period measured by cross-correlation of the sound (resolution better than one sample; correlation 0.98 with the true periods on 20 sounds with known instants) shows that this is mostly picking error.
`jitter.py refine()` moves the instants so that they agree with the measured periods: 9 % of the steps are then over 10 %, the median step falls from 2.2 % to 1.6 %. With them the same network voice improves on V: UTMOS22 -4.7 +- 1.9, `ear` -1.1 +- 0.6 (n = 20, paired).
**The controller training uses the unrefined instants.** `refine()` can clean them (not tested in a training).

**b. The real irregularity is a wander, not white noise.** 144 training sentences, 23,512 periods, rest after a local parabola over 11 periods:

| | median size | 90 % | autocorrelation at 1, 2, 3, 4, 5 periods | first period of a voiced part | last |
|---|---|---|---|---|---|
| recordings | 0.42 % | 1.66 % | 0.02 -0.26 -0.33 -0.12 0.15 | 1.80 % | 1.08 % |
| present rules (white jitter) | 0.22 % | 0.55 % | -0.02 -0.19 -0.25 -0.16 0.05 | 0.26 % | 0.26 % |
| **new pulse times** | 0.51 % | 1.76 % | 0.02 -0.33 -0.33 -0.10 0.16 | 0.83 % | 1.07 % |

A pure random walk gives 0.06 -0.36 -0.39 -0.14 0.18; pure white noise gives -0.29 -0.21 -0.14. So the model is a wander with a step for each period (1.1 %, it keeps 74 % from period to period), a little white noise (0.15 %), more at the start and at the end of a voiced part, and a different size in each voiced part.
Fitted by `irrfit.py` with the same measure on both sides. Rest: the first period of a voiced part is still too regular (0.83 % against 1.80 %).

**c. In the sound** (V, the same measure on recordings and on our sounds, `jsnd.py`): the mouth movement adds its own irregularity. The first setting gave a median of 0.66 % in the sound, the recordings have 0.47 %. The wander was made smaller (step 0.8 %, white 0.11 %; `data/irr.json`) so that the SOUND agrees:
median 0.55 % (0.47), 90 % 1.87 % (1.81), autocorrelation 0.08 -0.35 -0.38 -0.13 0.15 (0.00 -0.23 -0.33 -0.16 0.14), end of a voiced part 1.09 % (1.11); start 0.94 % (2.21, still too regular). No irregularity at all: 0.23 %. Our rules: 0.23 %. Cost of the irregularity in `ear`: +1.9 +- 1.2 (`p1` against `p1i0`).

### 4. The choice on V (10:52 UTC) [measured, n = 20]

`gain` stretches the usual pitch round its mean of the sentence. Deviations `[length, pitch]` as before. Pitch in the sound: SD / range in semitones; strict range 2.33 to 2.57 / 7.03 to 7.87.

| variant | `ear` | words wrong, mean of the two (minus rules) | SD / range |
|---|---|---|---|
| present rules | 92.3 | 1.6 % | 1.86 / 5.97 |
| [0, 0] | 67.9 | 2.4 % (+0.7 +- 0.8) | 1.68 / 5.55 |
| [0, 0], gain 1.4 | 65.1 | 4.2 % (+2.8 +- 1.4) | 2.26 / 7.40 |
| [0, 0], gain 1.55 | 63.8 | 3.2 % (+1.7 +- 1.3) | 2.48 / 8.02 |
| [0, 0.3], gain 1.45 | 65.8 | 2.9 % (+1.4 +- 1.3) | 2.32 / 7.82 |
| [0.3, 0.3], gain 1.45 | 65.8 | 3.7 % (+2.1 +- 1.0) | 2.35 / 7.76 |
| [0.3, 0.4], gain 1.45 | 64.7 | 5.0 % (+3.2 +- 1.6) | 2.35 / 7.79 |
| [0.4, 0.6], gain 1.4 | 65.9 | 5.3 % (+3.7 +- 1.7) | 2.35 / 7.78 |
| [0, 0.7], gain 1.35, two seeds | 69.2, 67.0 | 3.7 %, 3.9 % (+2.0 +- 0.9, +2.4 +- 1.3) | 2.36 / 7.82, 2.21 / 7.24 |
| **[0, 0.6], gain 1.42, period irregularity set in the sound** | **66.7** | **2.6 % (+0.9 +- 0.8)** | **2.37 / 7.82** |
| [0, 0.3], gain 1.45, the same irregularity | 65.5 | 2.6 % (+0.9 +- 0.8) | 2.32 / 7.70 |

**Chosen by the rule (10:55 UTC, before T20): [0, 0.6], gain 1.42.** It is inside the strict range, its word errors are not more than 2 SE over the rules, and it is within 1 SE of the best. Real deviations of the length are not used: they cost words (3.7 to 7 % wrong).
Frozen: `geckopeach/data/prosody-man.json`.

### 5. MAIN TEST: times and pitch from the text alone (10:58 UTC) [measured, T20, n = 20, one run]

| `n400` voice with | `ear` | near6 | near9 | fault7 | utmos | words wrong (base / small) |
|---|---|---|---|---|---|---|
| **new times and pitch, from the text** | **65 +- 4** | 43 | 58 | 68 | 90 | 5.0 % / 2.0 % |
| present rules, from the text | 90 +- 4 | 65 | 90 | 90 | 118 | 5.0 % / 3.0 % |
| times and pitch of the recording | 81 +- 4 | 53 | 67 | 66 | 138 | 6.4 % / 4.0 % |
| live man | 105 +- 4 | 106 | 125 | 84 | 104 | 8.9 % / 5.9 % |
| recording | -1 +- 2 | 27 | 44 | -44 | -33 | 3.0 % / 3.0 % |

Paired: against the present rules **-25.6 +- 2.8** (20 of 20 sentences better); against the recorded times and pitch -16.2 +- 1.8 (19 of 20); against the live man -40.1 +- 4.1 (20 of 20).
Words against the rules -0.6 +- 0.9 points; against the live man -3.7 +- 2.0.

**Rule 4:**
- `ear` better by more than 2 SE: **PASSED** (9 SE). Word errors not higher: **PASSED** (3.5 % against 4.0 %).
- Pitch movement in the sound: SD 2.67, range 8.65 semitones. Not flat (rules 1.96 / 6.21). But the strict range is 2.33 to 2.57 / 7.03 to 7.87, so **the strict form is NOT met: the pitch moves a little too much.** The weak form (1.96 to 2.96 / 5.65 to 9.15) is met.
  The recordings of the same 20 sentences have 2.64 +- 0.12 / 8.00 +- 0.49 and are also outside the strict range: these sentences are livelier than the mean. I did not change the setting after this result.
- By the text of the rule the model is thus not fully adopted. My proposal: use it; the strict range was meant against a flat voice.

**Gate of the milestone** (`score.py`): FAIL, but only fault7 is over its limit (+1.13 +- 0.06 over the recording; limit 0.86). UTMOS22 is now under its limit (+1.23 +- 0.06; limit 1.36), near6 and near9 also.

**Lengths** (T20): speech 54.2 s (man 49.9, rules 80.0). SD of ln length: vowels 0.65 (man 0.75, rules 0.45), stops 0.45 (0.60, 0.26), hiss sounds 0.41 (0.63, 0.37), sonorants 0.28 (0.46, 0.20). So the spread is between the rules and the man. Pauses: 2 (man 5, rules 9).

To hear: `clips/from-text-1.mp3` (the first four sentences of T20, no selection): live man; network with the present rules; **network with the new times and pitch**; recording. No person has listened.

**What the result does not say.** `ear` likes usual speech: our usual lengths are better for it than the man's real ones. A person can hear this as too regular. One man, read sentences of 1.8 to 3.3 s; no test on long texts, questions or lists of words.

### 6. How it works

- `src/prosody.js` (plain JavaScript, no library; about 20 ms for a sentence) and `data/prosody-man.json` (136 kB, 93 kB compressed). Test: `node geckopeach/tools/prosody-test.mjs` (largest difference from Python 4e-6).
- Training: 574 sentences (not T20, not V, not after b0148): 19,240 phones, 7,522 syllables. The same JavaScript makes the features for the training, so the two cannot differ.
- Three networks (tanh, 8 to 48 hidden values, mean of 2 or 3): pause after a word (log loss 0.111, constant 0.153); length of a phone (R2 0.66 on sentences not seen, ln scale); four pitch values for a syllable (R2 0.40 0.48 0.41 0.25).
- Bank: 7,522 real syllables with the part of the pitch that the network does not explain. For a new text a cheapest path through the bank finds real pieces with the same stress, place in the phrase and word type. The text decides the choice, so the same text always sounds the same; `seed` gives another reading.
- The network voice is an argument (`say.py --net`), so a newer controller can take the place of `n400`.

    node feats.mjs front.json breaks.json feats.json; python3 pdata.py; python3 train.py prosody-man.json      # training (scratch folder; first front.mjs, mkbreaks.py, jit2.py, irrfit.py)
    node gen.mjs prosody-man.json front.json ids.txt pros.json; python3 say.py pros.json <folder>              # speak

Repeated training gives the same file, value for value (11:02 UTC).
