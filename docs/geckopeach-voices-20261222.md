# Geckopeach: own values for the woman, boy and girl (2026-12-22)

Question: the man voice got one joint step of about 350 values and lost a quarter of its word errors. Does that step help the
other voices, and does each voice gain more from a step of its own?

- Data, settings, scripts, clips: https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/voices-20261222
- Before this work: the repair "G" of each voice, https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-release3-20261221.md
- Method of the map and the step: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-loss-20261221.md
- The page: https://danbri.github.io/glitchcan-minigam/geckopeach/

+- is one standard error (SE) of a paired bootstrap over the sentences. "Word errors" is the word error rate in %.

## 1. Short answer

1. **Yes to both questions.** The step of the man, applied as factors, gives each other voice about -5.5 points on 105 screen sentences (two judges), with no fit to
   that voice. A small step of its own gives about -3 to -4 points more on 84 other screen sentences.
2. **Confirmed on 70 unused sentences** (four judges, clean and telephone, two noise seeds), word errors of the old voice, the repaired voice G and the new voice:
   woman 21.2, 16.3, **11.7 %**; boy 29.2, 20.8, **15.4 %**; girl 30.3, 23.9, **16.3 %**. New against G: -4.62 +- 0.82, -5.40 +- 0.91, -7.62 +- 1.05 points.
   Clean speech alone: -4.42 +- 0.83, -4.59 +- 1.01, -4.68 +- 1.09. The rule was fixed before the run. All three are ADOPTED and in the page.
3. UTMOS22 against G: +0.142 +- 0.019, +0.179 +- 0.021, +0.149 +- 0.023. It was a small part of the target of the fit.
4. No person listened. All judges are machines.
5. **A fault that the judges did not see (found 2026-12-22, 14:05 UTC): the hiss sounds are much too loud** in all four voices. See section 8. REPAIRED for the man, boy and girl (docs/geckopeach-hiss-20261222.md) and for the woman (docs/geckopeach-pulse-20261222.md).

## 2. Does the step of the man transfer?

Correction after the check: 70 of these 105 sentences were in the design or the line search of the man's step, so the sizes below are a little optimistic. On the
others (28 to 34 with complete scores): woman -4.9 +- 1.7, boy -4.7 +- 1.3, girl -3.7 +- 1.7 points. The direction is the same.

Test: 105 screen sentences ("check" set of the release work), noise seed 7, two judges with the CTC loss (w2v2-base, hubert-large).
Each voice starts from its own repair G. The changes of the man (his voice after the step against his repaired voice) are applied as factors, or as
differences where a value is zero or negative. A rule that is off in a voice stays off. The pitch and Rd change as factors (pitch +3.3 %, Rd +1.9 %);
the tract length and all ACOUSTIC values are left out.

- a: consonants, gestures, places (161 to 165 knobs). b: timing and vowel rules (about 97). c: source, pitch, effort (about 32). d: vowel shapes (60).

Change against G. Loss: nats per character x 1000, 0.6 clean + 0.4 telephone, mean of the two judges. Word errors: points, the same two judges.

| voice | part | loss | word errors | clean | telephone | UTMOS22 |
|---|---|---|---|---|---|---|
| woman | G (level) | 376 | 26.7 | 23.8 | 29.6 | 3.605 |
| woman | old voice | +108 +- 19 | +3.5 +- 1.0 | +3.9 +- 1.1 | +3.1 +- 1.4 | -0.075 +- 0.018 |
| woman | a | -34 +- 9 | -2.1 +- 0.6 | -2.6 +- 0.8 | -1.6 +- 0.9 | +0.040 +- 0.011 |
| woman | b | -3 +- 11 | +0.4 +- 0.7 | -0.3 +- 0.7 | +1.1 +- 1.0 | -0.003 +- 0.011 |
| woman | c | -2 +- 9 | -0.6 +- 0.7 | -0.9 +- 0.7 | -0.3 +- 1.0 | +0.016 +- 0.010 |
| woman | d | -45 +- 12 | -2.1 +- 0.8 | -2.3 +- 0.9 | -2.0 +- 1.0 | +0.031 +- 0.009 |
| woman | **all (a to d)** | -86 +- 16 | -5.4 +- 1.0 | -5.6 +- 1.2 | -5.1 +- 1.3 | +0.078 +- 0.017 |
| boy | G (level) | 443 | 31.2 | 27.3 | 35.1 | 3.228 |
| boy | old voice | +169 +- 25 | +5.8 +- 1.2 | +5.2 +- 1.4 | +6.4 +- 1.5 | -0.023 +- 0.020 |
| boy | a | -22 +- 10 | -1.8 +- 0.6 | -1.8 +- 0.7 | -1.8 +- 0.8 | +0.067 +- 0.016 |
| boy | b | +6 +- 9 | +0.1 +- 0.6 | +1.1 +- 0.8 | -0.8 +- 0.8 | +0.021 +- 0.017 |
| boy | c | +20 +- 8 | +0.6 +- 0.6 | +0.6 +- 0.6 | +0.6 +- 0.8 | +0.027 +- 0.015 |
| boy | d | -45 +- 9 | -2.6 +- 0.7 | -3.4 +- 0.7 | -1.9 +- 1.1 | +0.044 +- 0.012 |
| boy | **all (a to d)** | -83 +- 15 | -5.4 +- 0.9 | -4.7 +- 1.0 | -6.0 +- 1.1 | +0.172 +- 0.020 |
| girl | G (level) | 519 | 34.8 | 29.4 | 40.1 | 3.286 |
| girl | old voice | +125 +- 25 | +3.6 +- 1.2 | +2.4 +- 1.3 | +4.7 +- 1.4 | -0.037 +- 0.021 |
| girl | a | -44 +- 12 | -3.1 +- 0.6 | -3.0 +- 0.8 | -3.1 +- 1.0 | +0.025 +- 0.018 |
| girl | b | -17 +- 10 | -1.6 +- 0.8 | -1.5 +- 0.9 | -1.7 +- 1.1 | -0.008 +- 0.014 |
| girl | c | -11 +- 9 | -1.2 +- 0.6 | -1.4 +- 0.8 | -0.9 +- 0.8 | -0.036 +- 0.015 |
| girl | d | -52 +- 10 | -3.4 +- 0.8 | -3.6 +- 0.9 | -3.3 +- 1.1 | +0.034 +- 0.011 |
| girl | **all (a to d)** | -107 +- 15 | -5.8 +- 0.9 | -5.7 +- 1.1 | -5.9 +- 1.3 | +0.063 +- 0.019 |

Measured:

- **The step transfers to all three voices**, and the parts add. The complete step is the best setting for each voice.
- **The gain comes from the vowel shapes (d) and the consonants (a)**, as for the man. Timing (b) and source (c) give nothing that this test can
  see for all voices (girl: b and c about -1.4 points each, 2 SE; boy: c alone makes the loss worse, +20 +- 8).
- The old voices against G on these sentences: woman 30.2 to 26.7 %, boy 37.0 to 31.2 %, girl 38.3 to 34.8 % (two judges).

Inferred: a large part of the step is not a property of the man's tract. It corrects common faults of the rules and of the vowel shapes.

## 3. The own step of each voice

Start: G plus the complete step of the man.

- **Design.** Each render moves all knobs by +0.4 or -0.4 step at the same time (random signs), in pairs of opposite sign. 120 screen
  sentences x 8 rounds x 2 = 1920 renders for each voice, w2v2-base loss (clean and telephone) and UTMOS22. Two noise seeds (7 and 8), one for each pair.
  359, 350 and 352 knobs. ACOUSTIC values and the tract length are not in the design.
- **Regression.** For each word, as in the loss record. Three changes, tested on the man's old design or on sentences outside the fit:
  1. The change of a word is cut at +-2 nats. The held-out z-score of the man's design goes from 5.8 to 7.2 (ridge 3 to 30).
  2. Less ridge. The old choice (best R2) made the steps too equal; a small ridge gives a larger held-out slope.
  3. The designs of the woman, boy, girl and man are fitted together: a common slope and an own part for each voice (`scripts/pool.py`).
     The slopes of the man predict the design of the woman as well as her own data do (z 2.5 and 2.5, at 5.7 rounds).
- **Held-out check of the slopes** (sentences not in the fit): loss z 4.4 (woman), 6.3 (boy), 6.8 (girl); UTMOS22 z 13.8, 12.7, 8.5.
- **Direction.** Loss (clean 0.6, telephone 0.4) minus 0.05 x UTMOS22, Newton step.

Line search on 84 screen sentences, seed 7, change against the start point (36 of the 84 were also in the transfer set of section 2; on the 48 that were not,
the taken scale gives woman -4.3 +- 1.1, boy -3.8 +- 1.1, girl -4.7 +- 1.3 points):

| voice | scale | loss | word errors | clean | telephone | UTMOS22 |
|---|---|---|---|---|---|---|
| woman | start (level) | 349 | 24.9 | 21.6 | 28.3 | 3.661 |
| woman | 0.2 | -46 +- 10 | -2.8 +- 0.7 | -2.7 +- 0.8 | -2.9 +- 1.1 | +0.063 +- 0.013 |
| woman | 0.35 | -65 +- 14 | -3.9 +- 0.8 | -3.7 +- 0.9 | -4.1 +- 1.2 | +0.087 +- 0.014 |
| woman | 0.7 | -40 +- 19 | -3.2 +- 1.0 | -2.9 +- 1.3 | -3.5 +- 1.3 | +0.021 +- 0.017 |
| woman | 1.1 | -12 +- 20 | -1.2 +- 1.1 | -0.1 +- 1.3 | -2.3 +- 1.5 | -0.121 +- 0.021 |
| woman | parts a and d only, 0.7 | -42 +- 17 | -2.7 +- 0.9 | -1.9 +- 0.9 | -3.4 +- 1.3 | +0.069 +- 0.015 |
| boy | start (level) | 401 | 28.0 | 23.9 | 32.1 | 3.398 |
| boy | 0.2 | -64 +- 16 | -3.8 +- 0.8 | -3.4 +- 1.0 | -4.2 +- 1.1 | +0.085 +- 0.017 |
| boy | 0.35 | -53 +- 21 | -4.0 +- 1.1 | -3.5 +- 1.1 | -4.4 +- 1.5 | +0.044 +- 0.018 |
| boy | 0.55 | +6 +- 24 | -0.8 +- 1.3 | -0.4 +- 1.3 | -1.3 +- 1.7 | -0.034 +- 0.020 |
| girl | start (level) | 445 | 30.0 | 23.7 | 36.3 | 3.362 |
| girl | 0.2 | -67 +- 15 | -3.2 +- 0.9 | -1.9 +- 0.9 | -4.4 +- 1.3 | +0.110 +- 0.016 |
| girl | 0.35 | -70 +- 18 | -2.4 +- 0.9 | -1.4 +- 1.2 | -3.4 +- 1.1 | +0.066 +- 0.018 |
| girl | 0.55 | -13 +- 22 | -0.5 +- 1.0 | +0.1 +- 1.2 | -1.1 +- 1.4 | -0.045 +- 0.022 |

- The best scale is small: 0.35 for the woman, 0.2 for the boy and the girl (mean size of a move 0.22 to 0.26 step; 11 to 25 knobs move more than 0.5 step).
  Larger steps lose the gain, first for hubert-large, the judge that is not in the map.
- Girl: 0.2 and 0.35 are equal in the loss. The smaller one was taken before the confirm run.
- The own directions of the three voices are similar (correlation 0.75 to 0.82; a part of this comes from the common fit).
  The largest common moves: a different IH and IY shape, /s/ noise centre lower, more lip rounding for /r/, less effort at the end of a phrase, `durScale` lower.
- **Constraint.** tools/check.mjs has a limit of 15 % for the distance between a tuned vowel shape and the measured vowel. OW was over it in all three voices
  (17 to 21 % in F2) and IY in the boy and the girl. `scripts/constrain.mjs` made the offsets of these vowels smaller (largest move 14.5 %).
  This was done before the scores of the confirm run were read. The boy's run had started; it started again with the new setting.
  The table above is from before this change.
- Crest factor of the check text: woman 18.1 dB, boy 15.3 dB, girl 16.4 dB (limit 19 dB; G: 14.2, 13.6, 15.3 dB).
  This is one text. Over the 70 confirm sentences, 10 of the woman's are over 19 dB (up to 23.3 dB). See section 8.

## 4. The one confirm run

70 sentences, Harvard lists 56-62, not used before in this repository. Two noise seeds. Four judges (Parakeet, Whisper small.en, Moonshine base, HuBERT
large), clean and telephone. The settings and the rule were committed before the run
(https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/voices-20261222/README.md). Rule: `new` must beat G by more than
1.645 SE on the four-judge mean, and its clean mean must not be worse.

| voice | | old voice (2026-12-21) | G | new | G - old | new - G | new - old |
|---|---|---|---|---|---|---|---|
| woman | both | 21.2 | 16.3 | 11.7 | -4.87 +- 0.98 | -4.62 +- 0.82 | -9.48 +- 1.06 |
| woman | clean | 17.4 | 14.0 | 9.6 | -3.42 +- 0.96 | -4.42 +- 0.83 | -7.84 +- 1.11 |
| woman | telephone | 24.9 | 18.6 | 13.8 | -6.32 +- 1.24 | -4.81 +- 1.04 | -11.13 +- 1.29 |
| woman | 3 unseen judges, both | 20.3 | 15.5 | 11.4 | -4.73 +- 1.05 | -4.12 +- 0.87 | -8.86 +- 1.10 |
| woman | 3 unseen judges, clean | 16.4 | 13.2 | 9.3 | -3.22 +- 1.01 | -3.80 +- 0.94 | -7.03 +- 1.13 |
| woman | 3 unseen judges, telephone | 24.2 | 17.9 | 13.5 | -6.24 +- 1.39 | -4.44 +- 1.07 | -10.69 +- 1.40 |
| woman | UTMOS22 | 3.551 | 3.641 | 3.783 | +0.090 +- 0.020 | +0.142 +- 0.019 | +0.232 +- 0.023 |
| boy | both | 29.2 | 20.8 | 15.4 | -8.43 +- 1.16 | -5.40 +- 0.91 | -13.83 +- 1.38 |
| boy | clean | 24.0 | 17.3 | 12.7 | -6.71 +- 1.29 | -4.59 +- 1.01 | -11.30 +- 1.50 |
| boy | telephone | 34.4 | 24.3 | 18.1 | -10.15 +- 1.42 | -6.21 +- 1.10 | -16.35 +- 1.75 |
| boy | 3 unseen judges, both | 28.2 | 19.4 | 15.2 | -8.74 +- 1.21 | -4.17 +- 0.97 | -12.91 +- 1.49 |
| boy | 3 unseen judges, clean | 22.7 | 15.6 | 11.9 | -7.08 +- 1.42 | -3.69 +- 1.10 | -10.77 +- 1.68 |
| boy | 3 unseen judges, telephone | 33.6 | 23.2 | 18.6 | -10.39 +- 1.53 | -4.65 +- 1.28 | -15.04 +- 1.97 |
| boy | UTMOS22 | 3.255 | 3.311 | 3.490 | +0.056 +- 0.021 | +0.179 +- 0.021 | +0.235 +- 0.030 |
| girl | both | 30.3 | 23.9 | 16.3 | -6.37 +- 1.28 | -7.62 +- 1.05 | -13.99 +- 1.38 |
| girl | clean | 23.8 | 17.6 | 12.9 | -6.18 +- 1.42 | -4.68 +- 1.09 | -10.87 +- 1.42 |
| girl | telephone | 36.8 | 30.2 | 19.6 | -6.55 +- 1.44 | -10.56 +- 1.43 | -17.12 +- 1.75 |
| girl | 3 unseen judges, both | 29.1 | 22.6 | 15.7 | -6.49 +- 1.31 | -6.90 +- 1.16 | -13.39 +- 1.44 |
| girl | 3 unseen judges, clean | 21.9 | 15.9 | 11.8 | -5.98 +- 1.52 | -4.04 +- 1.18 | -10.02 +- 1.52 |
| girl | 3 unseen judges, telephone | 36.4 | 29.4 | 19.6 | -7.00 +- 1.49 | -9.76 +- 1.59 | -16.75 +- 1.90 |
| girl | UTMOS22 | 3.291 | 3.318 | 3.467 | +0.027 +- 0.029 | +0.149 +- 0.023 | +0.175 +- 0.031 |

Word errors in % for each judge (G to new, change):

| judge | woman | boy | girl |
|---|---|---|---|
| Parakeet clean | 4.7 to 2.8 (-1.9 +- 1.0) | 7.9 to 5.3 (-2.6 +- 1.3) | 8.5 to 5.4 (-3.1 +- 1.1) |
| Parakeet telephone | 5.4 to 4.8 (-0.6 +- 1.1) | 11.5 to 9.0 (-2.5 +- 1.4) | 14.5 to 9.1 (-5.4 +- 1.5) |
| Whisper clean | 9.1 to 6.6 (-2.4 +- 1.1) | 13.5 to 10.6 (-2.9 +- 1.7) | 13.9 to 8.7 (-5.1 +- 1.6) |
| Whisper telephone | 17.1 to 10.5 (-6.5 +- 1.8) | 22.0 to 15.8 (-6.3 +- 2.0) | 27.0 to 15.9 (-11.1 +- 2.3) |
| Moonshine clean | 25.7 to 18.6 (-7.1 +- 2.1) | 25.4 to 19.9 (-5.6 +- 2.1) | 25.3 to 21.4 (-3.8 +- 2.2) |
| Moonshine telephone | 31.4 to 25.2 (-6.2 +- 2.0) | 36.1 to 30.9 (-5.1 +- 2.2) | 46.6 to 33.9 (-12.7 +- 2.6) |
| HuBERT clean | 16.6 to 10.4 (-6.3 +- 1.3) | 22.5 to 15.2 (-7.3 +- 1.6) | 22.8 to 16.2 (-6.6 +- 1.6) |
| HuBERT telephone | 20.6 to 14.7 (-5.9 +- 1.6) | 27.5 to 16.6 (-10.9 +- 1.5) | 32.7 to 19.7 (-13.0 +- 1.9) |

**All three voices pass.** 24 of the 24 judge cells are better than G; the smallest gain is Parakeet telephone, woman (-0.6 +- 1.1).
The gain is about equal in clean and telephone speech for the woman and the boy; for the girl it is larger in the telephone band.

The gain against G is not from slower speech. Planned total time of the 70 sentences (old voice, G, new): woman 233.7, 242.0, 237.3 s; boy 241.3, 246.5,
243.1 s; girl 231.6, 235.7, 233.6 s. So the new voices are faster than G and 0.7 to 1.5 % slower than the old voices.

"3 unseen judges" leaves out HuBERT, because the start point and the scale were selected with it. UTMOS22 was a small part of the target of the fit (weight 0.05).

## 5. What the voices are now

- `src/voice-woman.js`, `src/voice-boy.js`, `src/voice-girl.js` are GENERATED by `tools/bake-voice.mjs` (general form of the man's script).
  `tune()` in `src/voices.js` puts them on top of the repairs in the voice's entry.
- The baked voices are equal to the judged renders, sample for sample (14 sentences for each voice). The man is byte-identical to the version before.
- `tools/check.mjs`: 33 checks, 0 FAIL. All four voices speak in the page (Playwright, no page errors).
- No export of `src/tract-core.js`, `src/phonemes.js` or `src/transfer.js` changed.

## 6. Limits, and what was not run

- Machine judges only. No person listened to the result.
- The values are fitted to recognisers. They are not measurements of a real tract. The boy and the girl have no real reference speaker in this project.
- The judges and UTMOS22 hear only up to 8 kHz. The fit moves the noise centre of /s/ from 8.0 to 6.8-7.2 kHz. An earlier text here said that /s/ can sound duller.
  That was wrong: the level at 8-12 kHz against the vowels did not fall (woman +0.1, boy +3.3, girl +3.4 dB). The real change is that /s/ is louder (section 8).
- The confirm run compares the old voice, G and the new setting. It does not separate the transferred step from the own step; only the screen sentences do.
- The transfer test has one noise seed. The line search has one noise seed.
- The formant and hybrid backends play the same new scores. No judge heard them; check.mjs only tests that they are stable.
- ARCTIC sentences were not used in the confirm run. The word error chart (bench/history) was not run for the new voices.
- `tools/ctcloss.py` had a fault: the word costs of a text of more than 63 characters stopped with an overflow. It is corrected. Earlier results are not affected (the
  program stopped, it did not give a wrong number).

## 7. Next

1. A second step for each voice from the new point. The slopes were clear and the best scale was small, so more gain is possible. It needs new unused sentences: lists
   63-72 are reserved for the second round of the man. One design for all four voices together is the efficient form (section 3).
2. The common part of the direction can go into the shared tables, so that a new voice starts at a better point.
3. A short listening test by the owner: the clips in https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/voices-20261222/clips

## 8. Independent check (2026-12-22, 14:05 UTC)

A second agent tried to refute each claim, and the coordinator calculated the main numbers again with other code.

**Confirmed:** the gains of section 4 (same means, SEs within 0.03; each noise seed alone gives a clear gain); the rule was committed before the run; the 70 sentences were
not used before; the baked voices equal the judged renders; the man did not change; check.mjs has 0 FAIL; there is no extra CPU cost that the check can see.

**Fault: the hiss sounds are too loud.** `tools/obstruents.py`, the same 30 ARCTIC texts, level in dB against the neighbouring vowel. The real speakers are ONE man (bdl) and
ONE woman (slt). "Before" is a render from before the joint step (an older version, not exactly the last one).

| sound | real man | man before | man now | real woman | woman before | woman now |
|---|---|---|---|---|---|---|
| s | -7.2 | -3.6 | **+3.8** | -12.5 | -14.5 | **+3.2** |
| z | -8.0 | -7.3 | **-0.2** | -6.8 | -9.8 | **+1.5** |
| sh | -9.0 | -8.2 | -4.5 | -11.2 | -12.6 | **-0.2** |
| f | -29.1 | -28.2 | -21.8 | -26.5 | -31.1 | -21.0 |
| k, burst | -18.4 | -16.4 | -12.6 | -17.7 | -19.6 | -10.8 |
| t, burst | -10.9 | -7.2 | -7.9 | -10.7 | -12.6 | -5.1 |

- The boy and the girl have the same fault with another method (/s/ +7 and +4 dB, /ch/ +10 and +11 dB against G).
- The woman's peaks are at /ch/ and at /t/ before /r/. In the page 9 of 70 sentences clip (20 samples, 0.42 ms in 244 s). Boy and girl: none.
- Reason (inferred): each judge gets sound with the same peak level, and louder hiss sounds help a recogniser. UTMOS22 does not punish it. No limit in the fit held the levels.
- So a part of the gain of all four joint steps can come from hiss sounds that are not physical. How large that part is, is not known. The repair measured it: with real levels the man,
  boy and girl lose 0.7 to 0.8 points, the woman 1.1 to 1.7 (not adopted). Record: docs/geckopeach-hiss-20261222.md.

**Corrected:** the overlap of the sentence sets (sections 2 and 3); the crest factor over many sentences; "/s/ can sound duller"; the boy's stopped run had 14
finished sentences (about 42 clips), not 40 sentences; the score file missed 6 % of the rows (a filter in `scripts/autosave.sh` removed each key that starts with "a").
The 78 missing confirm clips were rendered and judged again (216 of 216 control scores are identical) and are in `cache.jsonl.gz` now. 364 of 5760 design renders stay lost,
so the fit cannot be repeated exactly.
