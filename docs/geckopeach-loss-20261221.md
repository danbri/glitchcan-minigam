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
@VAL@
| noise seed 8 / 9 (no change) | control | 60 | @SEEDL@ | @SEEDW@ | @SEEDU@ |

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

Left out: 50 knobs that do nothing or act in less than 3 % of the sentences with the present setting, one that only changes the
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

@TOPL@

SHAPE.X.0 to .3 are offsets of the four tongue mode weights of vowel X; SHAPE.X.4 is its lip aperture. The strongest groups
for the loss are the vowel shapes (mean z^2 2.9; 1 is chance), the constriction places (2.4) and the vowel durations (2.3).
Four of the first 20 are the same request: open the lips more in IH, AE, EH and ER.

The knobs with the largest z for UTMOS22:

@TOPU@

Here the acoustics (mean z^2 29), the pitch and effort knobs (6.4) and the constriction places (5.0) are the strongest.

### Check of 12 knobs, one at a time, on 50 other sentences

@SINGLE@

- Loss: @LCHK@
- UTMOS22: the four knobs with a large z have three correct signs (tube losses and `effortEnd`), with 60 to 70 % of the
  size in the map. `hfNoise` has the wrong sign: a small amount helps, a full step harms. One slope is not enough there.
- **Do not adopt single knobs from the loss map.** Use it for a joint direction only.

## 5. The joint step

Direction: a ridge regression makes noisy slopes small (the strength is from cross-validation), then a Newton step with one
mean curvature for all knobs. L = loss only. U = UTMOS22 only. B = loss - 0.3 x UTMOS22. Each knob moves at most 1.5 steps
and stays in its range.

Line search on 50 screen sentences that are not in the map or in the validation:

@LINE@

- UTMOS22 alone is a bad target: the step U lowers UTMOS22 by 0.43 to 0.66, because its moves are far outside the area of the map.
- Crest factor of the check text: present 14.8 dB, joint step 15.8 dB (limit 19 dB).
- Selected before the test: L0.5+B0.5. It has the largest loss gain on hubert with a UTMOS22 gain. Mean size of a move:
  0.30 step (29 of 359 knobs move more than 0.5 step). The speech is 1.2 % shorter and the pitch is 111.5 Hz (was 108).

### The one test: 100 sentences, Harvard lists 36 to 45, not used before

@TEST@

| judge, condition | WER change, points |
|---|---|
@CELLS@

These 100 sentences are now used. Do not use them again as a held-out set (lists 46-72 are still free).

### Which part of the step gives the gain? (after the test, on the 50 line sentences)

@GROUPS@

@GTEXT@

## 6. What this means

- Measured: the setting that came from about 35 one-knob experiments was not at an optimum. A gradient with all knobs found a better point in
  about 8 hours of machine time, and it holds on new sentences and with judges that it did not see.
- Inferred: many small faults add up. Each one is below the noise of a one-knob test, so a one-knob test cannot find it.
  This is a reason for the plateau.
- Limits: one voice (man), one noise seed, one test, machine judges only. No person listened to the result. The step is a
  local correction: twice the step (L2) is not better, so a new map at the new point is necessary for more gain. The largest gap (the
  replacement test: 14.6 % against 1.2 % for the recording) stays open.
- 359 changed values are hard to read. The values have no physical proof: a lower tube loss (`ACOUSTIC.loss`) raises UTMOS22
  but makes the formant peaks sharper. Compare it with measured bandwidths before adoption.

## 7. Recommendations

1. Owner decision: adopt the joint step for the man voice, after a listening check. Before that, run the present rule on a set
   that is not used for this work (CMU ARCTIC prompts), on the present master. The test here used the engine at
   https://github.com/danbri/glitchcan-minigam/commit/92546e23e ; since then the man voice got `andDrop` 3 (only the words "and a").
2. Put the values in the man's plan and not in the global tables: ACOUSTIC, OMEGA, PLACE, DUR and VOWEL_MS are global now, so
   a change there also changes the other three voices.
3. Do a second round (map, line search, new test set) from the new point. Do not use the ranks of single knobs.
4. Use w2v2-base loss + UTMOS22 for each screen (1.2 s for one clip), and the four judges only for the confirm step.
5. For the woman, boy and girl: make a new map for each voice. The transfer of this step is not tested.

## 8. Not done, and faults

- Finite differences for each knob on 40 sentences: replaced by the random design (section 4). Only 12 knobs were checked one by one.
- Hubert loss in the map: not run (CPU time). It was used in the line search, so for the test it is only partly independent.
- UTMOS22 is in the direction B, so its gain in the test is on new sentences but not with a new judge. DNSMOS was not run.
- The container restarted on 2026-12-22 at 03:22 UTC, after the test. The test was not repeated. The one-knob check was completed after the restart.
- Knobs that are off or have (almost) no effect: @DEAD@.
- Knobs left out by kind: @SKIP@.
