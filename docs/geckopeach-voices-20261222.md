# Geckopeach: own values for the woman, boy and girl (2026-12-22)

Question: the man voice got one joint step of about 350 values and lost a quarter of its word errors. Does that step help the
other voices, and does each voice gain more from a step of its own?

- Data, settings, scripts, clips: https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/voices-20261222
- Before this work: the repair "G" of each voice, https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-release3-20261221.md
- Method of the map and the step: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-loss-20261221.md
- The page: https://danbri.github.io/glitchcan-minigam/geckopeach/

+- is one standard error (SE) of a paired bootstrap over the sentences. "Word errors" is the word error rate in %.

## 1. Short answer

@@SHORT@@

## 2. Does the step of the man transfer?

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

Line search on 84 other screen sentences, seed 7, change against the start point:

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
- Crest factor of the check text: woman 18.6 dB, boy 15.3 dB, girl 16.4 dB, before the constraint below...  (limit 19 dB).

## 4. The one confirm run

70 sentences, Harvard lists 56-62, not used before in this repository. Two noise seeds. Four judges (Parakeet, Whisper small.en, Moonshine base, HuBERT
large), clean and telephone. The settings and the rule were committed before the run
(https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/voices-20261222/README.md). Rule: `new` must beat G by more than
1.645 SE on the four-judge mean, and its clean mean must not be worse.

@@CONFIRM@@

"3 unseen judges" leaves out HuBERT, because the start point and the scale were selected with it. UTMOS22 was a small part of the target of the fit (weight 0.05).

## 5. What the voices are now

- `src/voice-woman.js`, `src/voice-boy.js`, `src/voice-girl.js` are GENERATED by `tools/bake-voice.mjs` (general form of the man's script).
  `tune()` in `src/voices.js` puts them on top of the repairs in the voice's entry.
- The baked voices are equal to the judged renders, sample for sample (@@BYTES@@). The man is byte-identical to the version before.
- `tools/check.mjs`: @@CHECK@@. All four voices speak in the page (Playwright, no page errors).
- No export of `src/tract-core.js`, `src/phonemes.js` or `src/transfer.js` changed.

## 6. Limits, and what was not run

- Machine judges only. No person listened to the result.
- The values are fitted to recognisers. They are not measurements of a real tract. The boy and the girl have no real reference speaker in this project.
- The judges and UTMOS22 hear only up to 8 kHz. The fit moves the noise centre of /s/ from 8.0 to 6.8-7.2 kHz. In the page (48 kHz) this can sound duller, and
  no measurement here can show it.
- The confirm run compares the old voice, G and the new setting. It does not separate the transferred step from the own step; only the screen sentences do.
- The transfer test has one noise seed. The line search has one noise seed.
- The formant and hybrid backends play the same new scores. No judge heard them; check.mjs only tests that they are stable.
- ARCTIC sentences were not used in the confirm run.
- `tools/ctcloss.py` had a fault: the word costs of a text of more than 63 characters stopped with an overflow. It is corrected. Earlier results are not affected (the
  program stopped, it did not give a wrong number).

## 7. Next

1. A second step for each voice from the new point. The slopes were clear and the best scale was small, so more gain is possible. It needs new unused sentences: lists
   63-72 are reserved for the second round of the man. One design for all four voices together is the efficient form (section 3).
2. The common part of the direction can go into the shared tables, so that a new voice starts at a better point.
3. A short listening test by the owner: the clips in https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/voices-20261222/clips
