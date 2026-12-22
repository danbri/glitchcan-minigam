# Geckopeach: a sensitive score, a map of all knobs, and one joint step (2026-12-21)

Questions: Is the present setting of the man voice a local optimum? Which knobs matter? Does one step with all knobs
together do more than the one-knob steps? **No engine default and no voice changed in this work.**

- Tool: https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/tools/ctcloss.py
- Data and scripts: https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/loss-20261221
- The setting of the joint step (359 knob values):
  https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/loss-20261221/settings-test.json

## 1. Short answer

Measured (paired bootstrap SE):

1. **The joint step is better on 100 sentences that no work used before.** Four-judge word error rate (WER), mean of
   clean and telephone: 18.1 % to 15.1 % (-3.0 +- 0.6 points). The three judges that are not in the score (Parakeet,
   Moonshine, Whisper): -2.3 +- 0.7. UTMOS22: 3.660 to 3.806 (+0.146 +- 0.012). No judge-condition cell is worse. This
   test was done one time, with a setting that was selected before the test.
2. **So the present setting is not a local optimum** for the score or for UTMOS22. But a random move of all knobs makes it
   worse (+0.116 nats per character, UTMOS22 -0.10). The good directions are few.
3. **The CTC loss is more sensitive than WER, but not by a large factor.** It has the correct sign for 9 of 10 known
   changes; the WER of the same two judges has the correct sign for 7 of 10.
4. **The map of single knobs is weak for intelligibility and good for naturalness.** The rank of one knob in the loss map
   is not reliable: the first knob of the map did not repeat on other sentences. The sum of many small moves did repeat.
5. **The gain in intelligibility comes from the vowel shapes and the consonants** (section 5, 50 screen sentences, after the
   test). The acoustic knobs give no intelligibility, and they make the formants too narrow (median B1 90 to 56 Hz). Without
   them the step keeps its gain (UTMOS22 +0.113 against +0.117). So the better candidate is the step WITHOUT the acoustic part.

Inferred, not measured: the joint step is larger than the total gain of all adoptions of 2026-12-21 on their own fresh set
(man -0.69 +- 0.45). The two numbers come from different sentences. We did not compare with the full history: the early
steps of 2026-12-15 (64 % to about 10 % on Parakeet) were much larger.

## 2. The score

`ctcloss.py` gives -log P(correct text | sound) / characters. It adds all CTC alignments, from the character logits of
w2v2-base and hubert-large. One model pass gives the loss and also the WER of that judge. The text is upper case with "|"
between words, and numbers are in words.

- Check: the forward pass is equal to brute force on 50 small cases (largest difference 7e-15); the probabilities of all
  texts add to 1 (`python3 -I geckopeach/tools/ctcloss.py selftest`).
- CPU time for one clip of 3.6 s, one thread, 4 clips, on a busy machine: w2v2-base 0.6 s, hubert-large 1.5 s, UTMOS22 0.6 s,
  Moonshine 0.2 s, Parakeet 0.7 s, Whisper small 2.9 s. So w2v2-base costs about one ninth of the four judges (5.3 s).

## 3. Validation: 60 screen sentences, man voice

The z-score is the change divided by its SE. Plus means worse than the engine under test. "Correct" for a good change
that is undone, and for a bad change that is applied, is plus.

| change | known as | sentences changed | loss, both judges, z | WER, both judges, z | UTMOS22 z |
|---|---|---|---|---|---|
| `funcIH` off (-1) | good | 8 | +1.8 | +2.2 | +0.8 |
| `votCR` 0 | good | 28 | +4.0 | +2.7 | -0.3 |
| `latArea` 0 | good | 47 | +3.1 | +1.6 | -5.4 |
| `onsetRamp`, `onsetCreak` 0 | good | 8 | +2.3 | +1.7 | +0.0 |
| `velumShut` 0 | good | 12 | +1.2 | -1.8 | -1.2 |
| `wRamp`, `wRelease` 0 | good | 34 | +3.1 | +3.4 | -2.7 |
| `weakForms` 0 | good | 30 | +0.8 | +1.0 | -3.4 |
| `accentPeakSyl` 0 | good for UTMOS22 | 60 | -0.3 | -0.4 | -6.6 |
| `rate` 1.15 applied | bad | 60 | +3.4 | +1.6 | -0.9 |
| `hfNoise` 0.12 applied | bad | 60 | +0.5 | -0.3 | -12.9 |
| noise seed 8 / 9 (no change) | control | 60 | +0.5 / -0.8 | -1.6 / -1.2 | -0.3 / -2.1 |

- Correct sign: loss 9 of 10 (z more than 2: 5); WER 7 of 10 (z more than 2: 3). Sum of the ten z: loss 20.0, WER 11.7.
  If z grows with the square root of the number of sentences, the loss is worth about 3 times as many sentences on
  this sum. This factor comes from only ten changes, so it is a rough value. Hubert alone shows no clear difference (12.9 and 11.6).
- w2v2-base alone (18.0) is almost as good as the two judges together (20.0), at 30 % of the CPU time. The map uses it.
- Where the loss disagrees with the earlier decisions: it does not see `accentPeakSyl` (z -0.3). This agrees with the fresh-set
  check, which found no WER gain; the gain is in UTMOS22 (z -6.6 when undone). It does not see `hfNoise` 0.12 (z +0.5),
  which UTMOS22 rejects (z -12.9). `weakForms` is not clear (z +0.8; w2v2-base +1.9, hubert -1.1). `velumShut` has the
  correct sign, but only z +1.2; the WER of these two judges has the wrong sign (z -1.8).
- So the loss needs UTMOS22 as a second score. It cannot see quality faults.
- A new noise seed changes the loss of one sentence by about 0.12. This noise, not the judge, is the main limit.
- `RATE_KNOBS` and `hfNoise` in the voice: the render worker sets a knob in the voice's plan when the plan holds it, because
  the plan overrides the global table (`scripts/worker.mjs`).

## 4. The map: 374 knobs

Method change: the task asked for finite differences of one knob at a time. That needs 2 renders for each knob and
sentence, and each difference has the full noise of the render (374 knobs x 40 sentences x 2 = about 30,000 renders).
We used a random design in its place: each render moves ALL knobs by +0.4 or -0.4 step, with random signs, in pairs of
opposite sign. A regression gives all slopes at the same time. 10 rounds x 100 screen sentences x 2 = 2000 renders, 3.2
hours of CPU. Steps: 8 % of the range, then scaled to about equal audible change (`steps.json`). The loss is taken for each word, and a
knob counts only for the words that it changes. The same noise seed for all renders. SE: sandwich, by sentence.

Left out: 52 knobs that do nothing or act in less than 3 % of the sentences with the present setting, one that only changes the
silence at the end (`RATE_KNOBS.pause`), and 28 switches, text values or duplicates. Section 8 lists them.

Quality of the map:

| | loss | UTMOS22 |
|---|---|---|
| knobs with abs(z) > 2 (about 17 by chance) | 37 | 51 |
| knobs with abs(z) > 3 (about 1 by chance) | 10 | 15 |
| correlation of two half maps | 0.14 | 0.23 |
| variance explained on sentences not in the fit | 0.1 % | 23 % |

The knobs with the largest z for the loss. "Better" gives the direction that lowers the loss. Full table:
https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/loss-20261221/wmap.md

| knob | now | one step | better | loss slope for one step, x 1000 | z |
|---|---|---|---|---|---|
| SHAPE.UW.3 | 0 | 0.149 | less | +23 +- 4 | +5.7 |
| VOWEL_MS.EH.2 | 60 | 4.8 | less | +2 +- 1 | +4.0 |
| SHAPE.IH.4 | 0 | 0.274 | more | -28 +- 7 | -3.7 |
| SHAPE.AE.4 | 0 | 0.384 | more | -16 +- 5 | -3.6 |
| SHAPE.EH.4 | 0 | 0.332 | more | -20 +- 6 | -3.4 |
| CONS.codaNoise | 0.025 | 0.00923 | more | -14 +- 4 | -3.4 |
| GESTURE.contactShare | 0.6 | 0.168 | more | -5 +- 2 | -3.2 |
| CONS.dtPkDb | 12 | 5.33 | less | +11 +- 4 | +3.2 |
| VOWEL.durScale | 2 | 0.12 | less | +44 +- 14 | +3.1 |
| VOWEL.glideRamp | 0.7 | 0.141 | more | -15 +- 5 | -3.0 |
| SHAPE.AH.0 | 0 | 0.15 | more | -27 +- 9 | -2.9 |
| SHAPE.OW.3 | 0 | 0.081 | less | +19 +- 6 | +2.9 |
| PLACE.postalveolar | 0.81 | 0.0105 | more | -12 +- 4 | -2.9 |
| GESTURE.lBodyDeg | 0.8 | 0.072 | less | +15 +- 5 | +2.8 |
| SHAPE.AE.3 | 0 | 0.15 | less | +8 +- 3 | +2.7 |
| VOWEL_MS.OY.0 | 190 | 15.2 | less | +4 +- 2 | +2.6 |
| OMEGA.tipDeg | 70 | 8.29 | more | -26 +- 10 | -2.5 |
| VOWEL_MS.UH.0 | 60 | 4.8 | less | +5 +- 2 | +2.5 |
| SHAPE.OW.0 | 0 | 0.117 | more | -16 +- 7 | -2.4 |
| SHAPE.ER.4 | 0 | 0.199 | more | -9 +- 4 | -2.4 |

SHAPE.X.0 to .3 are offsets of the four tongue mode weights of vowel X; SHAPE.X.4 is its lip aperture. The strongest groups
for the loss are the vowel shapes (mean z^2 2.9; 1 is chance), the constriction places (2.4) and the vowel durations (2.3).
Four of the first 20 are the same request: open the lips more in IH, AE, EH and ER.

The knobs with the largest z for UTMOS22:

| knob | now | one step | better | UTMOS22 slope for one step, x 1000 | z |
|---|---|---|---|---|---|
| ACOUSTIC.loss | 0.999 | 0.00096 | more | +94 +- 7 | +13.6 |
| ACOUSTIC.viscous | 0.003 | 0.00144 | less | -58 +- 7 | -8.0 |
| VOICE.effortEnd | 0 | 2.65 | less | -48 +- 6 | -7.8 |
| VOICE.tractCm | 15.8 | 0.378 | less | -35 +- 7 | -5.1 |
| VOICE.accentPeakSyl | 0.25 | 0.1 | less | -34 +- 7 | -5.0 |
| VOICE.effortStart | 0 | 1.89 | more | +29 +- 6 | +4.9 |
| SOURCE.hfNoise | 0 | 0.0703 | more | +58 +- 12 | +4.8 |
| ACOUSTIC.wallMass | 1.5 | 0.408 | more | +29 +- 6 | +4.5 |
| PLACE.postalveolar | 0.81 | 0.0105 | more | +63 +- 15 | +4.1 |
| VOICE.finalLow | -3 | 0.662 | less | -24 +- 6 | -4.1 |
| ACOUSTIC.radScale | 1 | 0.24 | less | -24 +- 6 | -3.9 |
| CONS.dhMedDeg | 1 | 0.0153 | less | -32 +- 9 | -3.5 |
| SHAPE.EH.4 | 0 | 0.332 | more | +29 +- 9 | +3.4 |
| VOICE.effortFinal | 0 | 1.7 | less | -22 +- 7 | -3.3 |
| CONS.teethArea | 0.6 | 0.288 | more | +23 +- 7 | +3.2 |

Here the acoustics (mean z^2 29), the pitch and effort knobs (6.4) and the constriction places (5.0) are the strongest.

### Check of 12 knobs, one at a time, on 50 other sentences

| knob, one step | loss, map | loss, measured | UTMOS22, map | UTMOS22, measured |
|---|---|---|---|---|
| SHAPE.UW.3 down | -0.023 | +0.007 +- 0.009 | -0.003 | +0.001 +- 0.002 |
| SHAPE.IH.4 up | -0.028 | -0.028 +- 0.015 | +0.012 | +0.015 +- 0.004 |
| SHAPE.AH.0 up | -0.027 | -0.011 +- 0.009 | +0.001 | +0.003 +- 0.003 |
| SHAPE.EH.4 up | -0.020 | +0.003 +- 0.005 | +0.029 | +0.003 +- 0.003 |
| VOWEL.durScale down | -0.044 | -0.008 +- 0.021 | +0.002 | -0.013 +- 0.011 |
| OMEGA.tipDeg up | -0.026 | -0.009 +- 0.018 | +0.006 | -0.011 +- 0.009 |
| CONS.vot up | -0.022 | -0.016 +- 0.018 | +0.007 | -0.003 +- 0.009 |
| VOICE.f0 up | -0.026 | -0.016 +- 0.018 | -0.011 | -0.023 +- 0.010 |
| ACOUSTIC.loss up | -0.013 | +0.012 +- 0.009 | +0.094 | +0.055 +- 0.005 |
| ACOUSTIC.viscous down | +0.010 | +0.018 +- 0.009 | +0.058 | +0.038 +- 0.004 |
| VOICE.effortEnd down | -0.012 | -0.006 +- 0.009 | +0.048 | +0.033 +- 0.005 |
| SOURCE.hfNoise up | +0.003 | -0.046 +- 0.022 | +0.058 | -0.030 +- 0.012 |

- Loss: of the 8 knobs that were selected for the loss (first 8 rows), 6 have the correct sign, but none has abs(z) > 2. The sum is -0.08; the map says -0.22. The first knob
  of the map (SHAPE.UW.3) did not repeat.
- UTMOS22: of the four knobs with a large z, three have the correct sign (tube losses and `effortEnd`), with 60 to 70 % of the
  size in the map. `hfNoise` has the wrong sign: a full step harms (-0.030), as does 0.12 in section 3. One slope is not enough there.
- **Do not adopt single knobs from the loss map.** Use it for a joint direction only.

## 5. The joint step

Direction: a ridge regression makes noisy slopes small (the strength is from cross-validation), then a Newton step with one
mean curvature for all knobs. L = loss only. U = UTMOS22 only. B = loss - 0.3 x UTMOS22. Each knob moves at most 1.5 steps
and stays in its range.

Line search on 50 screen sentences that are not in the map or in the validation:

| setting | loss w2v2 | WER w2v2 | loss hubert | WER hubert | UTMOS22 |
|---|---|---|---|---|---|
| now | 0.716 | 44.5 | 0.346 | 22.3 | 3.669 |
| L0.5 | -0.120 +- 0.029 (-4.1) | -4.0 +- 1.4 (-2.9) | -0.023 +- 0.018 (-1.3) | -1.0 +- 1.3 (-0.8) | +0.021 +- 0.011 (+1.9) |
| L1 | -0.163 +- 0.035 (-4.6) | -5.7 +- 1.8 (-3.2) | -0.061 +- 0.022 (-2.8) | -2.9 +- 1.3 (-2.2) | +0.025 +- 0.014 (+1.8) |
| L2 | -0.157 +- 0.045 (-3.5) | -9.5 +- 1.9 (-4.9) | -0.017 +- 0.034 (-0.5) | -0.8 +- 2.1 (-0.4) | -0.046 +- 0.015 (-3.1) |
| B0.5 | -0.098 +- 0.028 (-3.5) | -1.9 +- 1.7 (-1.2) | -0.037 +- 0.018 (-2.1) | -1.7 +- 1.3 (-1.3) | +0.132 +- 0.015 (+8.5) |
| B1 | -0.126 +- 0.041 (-3.1) | -4.8 +- 2.1 (-2.3) | -0.036 +- 0.028 (-1.3) | -0.1 +- 1.9 (-0.1) | +0.080 +- 0.024 (+3.3) |
| U0.25 | -0.047 +- 0.033 (-1.4) | -1.6 +- 1.5 (-1.0) | +0.007 +- 0.028 (+0.2) | +1.8 +- 1.7 (+1.1) | -0.430 +- 0.033 (-13.1) |
| U0.5 | -0.043 +- 0.043 (-1.0) | -0.4 +- 2.3 (-0.2) | +0.013 +- 0.037 (+0.3) | +2.5 +- 1.6 (+1.5) | -0.659 +- 0.037 (-18.0) |
| L0.5+B0.5 | -0.191 +- 0.035 (-5.5) | -7.0 +- 1.6 (-4.4) | -0.054 +- 0.023 (-2.4) | -2.5 +- 1.8 (-1.4) | +0.117 +- 0.015 (+8.0) |
| L1+B0.5 | -0.179 +- 0.039 (-4.5) | -8.1 +- 1.6 (-4.9) | -0.056 +- 0.029 (-1.9) | -3.1 +- 1.9 (-1.6) | +0.062 +- 0.019 (+3.3) |
| L1.5 | -0.193 +- 0.036 (-5.3) | -9.2 +- 2.0 (-4.7) | -0.041 +- 0.032 (-1.3) | -1.2 +- 1.9 (-0.6) | -0.006 +- 0.017 (-0.3) |

In brackets: the change divided by its SE.

- UTMOS22 alone is a bad target: the step U lowers UTMOS22 by 0.43 to 0.66, because its moves are far outside the area of the map.
- Crest factor of the check text: present 14.8 dB, joint step 15.8 dB (limit 19 dB).
- Selected before the test: L0.5+B0.5. It has the largest sum of the two loss gains, and UTMOS22 +0.117. Mean size of a move:
  0.30 step (29 of 359 knobs move more than 0.5 step). The speech is 1.2 % shorter and the pitch is 111.5 Hz (was 108).

### The one test: 100 sentences, Harvard lists 36 to 45, not used before

| setting | loss w2v2 | WER w2v2 | loss hubert | WER hubert | WER parakeet | WER moonshine | WER whisper | WER the judges not in the loss | WER four judges | UTMOS22 | cells worse by 2 SE |
|---|---|---|---|---|---|---|---|---|---|---|---|
| now | 0.675 | 44.3 | 0.354 | 23.2 | 8.9 | 25.2 | 15.1 | 16.4 | 18.1 | 3.660 |  |
| joint | -0.144 +- 0.023 (-6.3) | -9.8 +- 1.4 (-7.1) | -0.088 +- 0.019 (-4.7) | -5.0 +- 1.2 (-4.1) | -1.6 +- 0.8 (-1.9) | -2.3 +- 1.5 (-1.5) | -3.2 +- 1.0 (-3.2) | -2.3 +- 0.7 (-3.2) | -3.0 +- 0.6 (-4.8) | +0.146 +- 0.012 (+12.0) | none |

| judge, condition | WER change, points |
|---|---|
| parakeet-tdt, clean | -0.7 +- 0.8 |
| parakeet-tdt, telephone | -2.5 +- 1.2 |
| moonshine-base, clean | -1.6 +- 1.4 |
| moonshine-base, telephone | -3.0 +- 2.2 |
| whisper-small, clean | -1.7 +- 1.2 |
| whisper-small, telephone | -4.7 +- 1.2 |
| hubert-large, clean | -4.0 +- 1.3 |
| hubert-large, telephone | -6.0 +- 1.6 |

These 100 sentences are now used. Do not use them again as a held-out set. Lists 46-55 are in use by the combined test (section 7); lists 56-72 are free.

### Which part of the step gives the gain? (after the test, on the 50 line sentences)

| setting | loss w2v2 | WER w2v2 | loss hubert | WER hubert | UTMOS22 |
|---|---|---|---|---|---|
| now | 0.716 | 44.5 | 0.346 | 22.3 | 3.669 |
| only vowel shapes | -0.094 +- 0.020 (-4.6) | -4.9 +- 1.4 (-3.6) | -0.029 +- 0.012 (-2.5) | -1.0 +- 1.1 (-0.9) | +0.017 +- 0.007 (+2.3) |
| only consonants, gestures, places | -0.077 +- 0.024 (-3.2) | -1.9 +- 1.6 (-1.2) | -0.036 +- 0.014 (-2.5) | -1.2 +- 1.1 (-1.0) | +0.010 +- 0.011 (+0.9) |
| only acoustics, tract length | +0.003 +- 0.013 (+0.2) | -0.5 +- 1.2 (-0.4) | +0.008 +- 0.011 (+0.7) | +0.9 +- 1.1 (+0.8) | +0.042 +- 0.007 (+5.9) |
| only source, pitch, effort | -0.026 +- 0.024 (-1.1) | +1.7 +- 1.3 (+1.3) | +0.017 +- 0.018 (+1.0) | +0.9 +- 1.4 (+0.6) | +0.055 +- 0.010 (+5.5) |
| only timing, vowel rules | -0.043 +- 0.022 (-2.0) | +0.1 +- 1.5 (+0.1) | -0.010 +- 0.014 (-0.7) | -1.2 +- 1.2 (-1.0) | +0.001 +- 0.012 (+0.0) |
| joint without acoustics | -0.178 +- 0.035 (-5.1) | -5.8 +- 1.8 (-3.3) | -0.073 +- 0.022 (-3.4) | -4.0 +- 1.4 (-2.8) | +0.113 +- 0.011 (+9.9) |
| only vowel shapes and consonants | -0.155 +- 0.029 (-5.3) | -6.9 +- 1.5 (-4.7) | -0.055 +- 0.019 (-2.9) | -2.9 +- 1.3 (-2.2) | +0.037 +- 0.011 (+3.3) |
| the complete joint step | -0.191 +- 0.035 (-5.5) | -7.0 +- 1.6 (-4.4) | -0.054 +- 0.023 (-2.4) | -2.5 +- 1.8 (-1.4) | +0.117 +- 0.015 (+8.0) |

- Intelligibility: vowel shapes and consonants, each with both losses better by more than 2 SE. Timing: only the w2v2-base loss, z -2.0.
- The separate gains almost add: the five w2v2-base losses add to -0.24 (complete step -0.19); UTMOS22 adds to +0.125 (complete step +0.117).
- Without the acoustic part (10 knobs, tract length included) nothing measurable is lost.
- These rows are explanations on screen sentences that also selected the step. They are not a held-out test.

### Formant bandwidths of the joint step

Closed form (`scripts/bandwidth.mjs`), ten static vowels of the man, median in Hz: B1 90 to 56, B2 104 to 72, B3 134 to
110. Earlier measurements: the engine's B1 agreed with CMU ARCTIC bdl, and its B2 and B3 (105, 188) were already narrower than bdl (150, 231).
So the acoustic part moves AWAY from real speech, and UTMOS22 likes it (+0.042 alone). This is the same effect as in the bandwidth work of 2026-12-16,
where wider and more correct bandwidths lowered UTMOS22.

## 6. What this means

- Measured: the setting that came from about 35 one-knob experiments was not at an optimum. A gradient with all knobs found a better point in
  about 5 hours of elapsed time (two processes), and it holds on new sentences and with judges that it did not see.
- Inferred: many small faults add up. Each one is below the noise of a one-knob test, so a one-knob test cannot find it.
  This is a reason for the plateau.
- Limits: one voice (man), one noise seed, one test, machine judges only. No person listened to the result. The step is a
  local correction: twice the step (L2) is not better, so a new map at the new point is necessary for more gain. The largest gap (the
  replacement test: 14.6 % against 1.2 % for the recording) stays open.
- 359 changed values are hard to read, and they are fitted to recognisers. They are not measurements of a real tract.
- The replacement test (docs/geckopeach-swap-20261221.md) agrees by a different method: the spectral envelope below 2.5 kHz
  carries the word errors, vowels first, then stops.

## 7. Recommendations

1. Candidate for the man voice: the joint step without its acoustic part (`settings-parts.json`, "joint without
   acoustics", 349 values). It needs its own held-out confirm run. Such a run is in progress in different work, with a combined setting, on Harvard
   lists 46-55 (https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/combo-20261222). Use that result.
   A person must also listen before adoption.
2. The test here used the engine at https://github.com/danbri/glitchcan-minigam/commit/92546e23e . Since then the man voice got
   `andDrop` 3 (it acts only on the words "and a").
3. An adoption needs new code. A voice's `plan` can hold only the knob tables of the planner. OMEGA, PLACE, DUR, VOWEL_MS,
   LATERAL_KNOBS and the CONS_KNOBS that the renderer reads (for example `aspGain`) are global, so a change there changes all four voices.
4. Do a second round (map, line search, new test set) from the new point. Do not use the ranks of single knobs.
5. Use w2v2-base loss + UTMOS22 for each screen (about 1.2 s of CPU for one clip), and the four judges only for the confirm step.
6. For the woman, boy and girl: make a new map for each voice. The transfer of this step is not tested.
7. Before more map work: reduce the render noise (more than one noise seed for each sentence), because noise is the limit of the map.

## 8. Not done, and faults

- Finite differences for each knob on 40 sentences: replaced by the random design (section 4). Only 12 knobs were checked one by one.
- Hubert loss in the map: not run (CPU time). It was used in the line search, so for the test it is only partly independent.
- UTMOS22 is in the direction B, so its gain in the test is on new sentences but not with a new judge. DNSMOS was not run.
- The container restarted on 2026-12-22 at 03:22 UTC, after the test. The test was not repeated. The one-knob check, the parts of the step and the bandwidths were done after the restart.
- To repeat a report from the cache, use `geckopeach/src` at commit 92546e23e: the cache key contains the engine constants, and later commits added some.
- Knobs that are off or have (almost) no effect: CONS.codaLabial, CONS.codaHold, CONS.initLead, CONS.sibExp, SOURCE.onsetMs, SOURCE.aspFloor, SOURCE.creakF0, SOURCE.rdMin, SOURCE.hfHz, SOURCE.hfFloor, SOURCE.subglottal, SOURCE.subLen, SOURCE.subR, SOURCE.subSrc, VOICE.vowelDur, VOICE.tenseLax, VOICE.accentAlign, VOICE.declinationRate, VOICE.continuation, VOICE.questionRise, VOICE.declLung, VOICE.declRd, VOICE.durSecondary, VOICE.durUnstressed, VOICE.durUnstressedLax, VOICE.durFunc, GESTURE.contactBody, GESTURE.contactAfterC, GESTURE.lFit, GESTURE.rFit, VOWEL.sonShift, VOWEL.reduceSchwa, VOWEL.aPreC, VOWEL.aPreVL, VOWEL.aPreClus, VOWEL.v2vAt, VOWEL.v2vLips, ACOUSTIC.sideLen, DUR.ZH, VOWEL_MS.EY.2, VOWEL_MS.AA.2, VOWEL_MS.AO.1, VOWEL_MS.AO.2, VOWEL_MS.OW.1, VOWEL_MS.UH.2, VOWEL_MS.UW.1, VOWEL_MS.AY.1, VOWEL_MS.AY.2, VOWEL_MS.AW.2, VOWEL_MS.AX.0, VOWEL_MS.AX.1, VOWEL_MS.AX.2.
- Knobs left out by kind: on/off or integer switch: CONS_KNOBS.velumBurst, CONS_KNOBS.velumShutOn, CONS_KNOBS.velumShutFunc, CONS_KNOBS.wallPoles, CONS_KNOBS.srcFrontMax, CONS_KNOBS.lipJet, GESTURE_KNOBS.labRelOn, GESTURE_KNOBS.glideBodyWait, VOWEL_KNOBS.onsetMedial, VOWEL_KNOBS.v2vMax, ART_KNOBS.lipContact; text or word list: VOWEL_KNOBS.onsetWords, VOWEL_KNOBS.aPreCSet, VOWEL_KNOBS.aPreVLSet, FRONT_KNOBS.weakForms, FRONT_KNOBS.lang, FRONT_KNOBS.weakOff, FRONT_KNOBS.initStrong; off, and a jump to another rule when set (no derivative at off): VOICE_KNOBS.accentRiseSyl, VOICE_KNOBS.accentFallSyl, VOICE_KNOBS.accentFallShare, GESTURE_KNOBS.velarTipL, GESTURE_KNOBS.velarTipF, GESTURE_KNOBS.labRelV, GESTURE_KNOBS.labRelAp, GESTURE_KNOBS.labRelDur; the voice sets its own field, the global does nothing: SOURCE_KNOBS.rdLoud; the same as another knob of the map: VOICE_KNOBS.rdScale.
