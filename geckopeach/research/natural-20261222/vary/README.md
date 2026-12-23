# Natural variation: loudness, lengths, pitch speed, period steadiness (started 2026-12-23, 15:42 UTC)

Branch `wip/geckopeach-vary` (from `wip/geckopeach-r3-melody` with master merged). Voice "man 2 (trial)", network `y574`. No person has listened, if the text does not say so.
Reason: `../../controller-20261223/measure2/README.md` section 7: vowel levels 2.9 dB (person 4.9), phone lengths 0.33 (0.39), pitch speed 18.6 semitones/s (22.1), period change 0.52 % (0.69).

## Rules, written before any result (15:44 UTC)

1. **Sentences.** Models: `bdl` sentences with `split` = train (a0001 to b0450, 826 sentences). Tests of the models: 5 folds by sentence, so each number is for sentences not seen. Choices: V (20) and M (`../melody/texts-m.json`, 50 texts). T20 one time at the end. b0451 to b0539 and `join/texts-e.json` are not used.
2. **Question of part A.** For level, length and pitch: how much of the variance (a) is the phone itself, (b) can be predicted from the text, in steps (stress; word class; place in the phrase; neighbours; all), (c) is a slow movement over the phrase that the text does not give, (d) is not predictable.
   A part of (d) is an error of the measurement. For the lengths two aligners of two families measure the same phone: only the part that BOTH see is counted as real.
3. **The amount of variation is not tuned to a score.** The draw is from the remainder (d) of real syllables of the man, with the real neighbours in the real order, and with length, level and pitch of the SAME real syllable together. The amount is 1.0 times the part that is real (rule 2).
   Only if a guard fails, the amount goes down in fixed steps: 1.0, 0.7, 0.5, 0. The first step that passes is taken.
4. **Guards on V and M together (70 texts), paired, against the control "man 2 plus the new pitch file"**: (a) wrong words, mean of the two judges: not more by over 1 paired SE; (b) `ear` not worse by more than 1 paired SE or 2 points, the larger one.
   `ear` likes usual speech (`../pros/README.md`: real recorded times are worse for it than usual times), so a gain in `ear` is not necessary. A gain in `ear` or in `measure2` is not a proof of "more natural".
5. **Control for the content:** the same deviations, shuffled between the syllables. The new voice must be better than or equal to it (`ear`, words). If the shuffled one is better by more than 1 paired SE, the benefit is not from the content, and the record says so.
6. **`measure2` is only a report.** No part of it is in a loss, and no setting is chosen by it. My own measures of the recordings (this folder) are made in another way where possible.
7. **Level is physical:** it changes the pulse (strength and shape together), with the relation of level and spectrum that the recordings have (part B). It is not a gain after the tract.
8. Order: level, then lengths and pitch speed, then periods. Each one has its own line in the results, so that a loss can be found.
