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
@@TRANSFER@@

Measured:

- **The step transfers to all three voices**, and the parts add. The complete step is the best setting for each voice.
- **The gain comes from the vowel shapes (d) and the consonants (a)**, as for the man. Timing (b) and source (c) give nothing that this test can
  see (girl: b and c about -1.5 points, near 2 SE; boy: c makes the loss worse alone).
- The old voices against G on these sentences: woman 30.2 to 26.7 %, boy 37.0 to 31.0 %, girl 38.3 to 34.8 % (two judges).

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
@@LINE@@

- The best scale is small: 0.35 for the woman, 0.2 for the boy and the girl (mean size of a move 0.22 to 0.26 step; 11 to 25 knobs move more than 0.5 step).
  Larger steps lose the gain, first for hubert-large, the judge that is not in the map.
- Girl: 0.2 and 0.35 are equal in the loss. The smaller one was taken before the confirm run.
- The own directions of the three voices are similar (correlation 0.75 to 0.82; a part of this comes from the common fit).
  The largest common moves: a different IH and IY shape, /s/ noise centre lower, more lip rounding for /r/, less effort at the end of a phrase, `durScale` lower.
- **Constraint.** tools/check.mjs has a limit of 15 % for the distance between a tuned vowel shape and the measured vowel. OW was over it in all three voices
  (17 to 21 % in F2) and IY in the boy and the girl. `scripts/constrain.mjs` made the offsets of these vowels smaller (largest move 14.5 %).
  This was done before the scores of the confirm run were read. The boy's run had started; it started again with the new setting.
- Crest factor of the check text: @@CREST@@ (limit 19 dB).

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
