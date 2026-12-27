# The women's own rhythm and melody (started 2026-12-24, 12:04 UTC)

Branch `wip/geckopeach-g4-women` (from `wip/geckopeach-g4-four`). Voice: woman 2 of that branch (network `h1t`, mix `wr7`, `../g4four/README.md`). Today all voices speak with `data/prosody-man.json`: phone lengths, pauses and pitch learned from one man (`bdl`).
`ear` x 100: 0 = real speech, 100 = our old live voices, lower is better, reference `none4`. It does not hear a monotone voice, so the direct measures come first. No person has listened, if the text does not say so.

## 1. Rules (written 12:07 UTC, before any result)

**Data.** CMU ARCTIC `slt` and `clb`, sentences a0001 to b0450 with `split` = train. The texts of T20 and V are never trained on. V = the 20 sentences of V as `slt` and `clb` said them (40 recordings). T20 the same, one time, after the choice. b0451 to b0539 and `join/texts-e.json` are not used.

**Models.** The same tools as for the man: pauses, phone lengths, four pitch values for each syllable, the bank of real deviations, real pitch curves in the consonants, the wander of the periods. The pitch is counted from the median of each woman. The two women read the same texts, so a fold of a cross-validation always takes both of them.
Three forms for lengths and pitch: (a) each woman alone; (b) both women together, with one input that says who speaks; (c) all four speakers together (men too), with the speaker as input. The form with the lowest error in 6 folds of the TRAINING sentences is taken, separately for lengths and pitch; if two are within 1 SE, the smaller number of speakers.
Woman 2 is nobody, so she gets the middle of the two women (the speaker input half and half), not one of them.
**Questions and commas:** the ends of `melody` stay as in `../join2/README.md` (yes/no questions rise, the others fall); only the spread is that of the women.

**D. Direct test, on V, no sound of ours needed** (model against the recording of the same text; the man's file against the women's file, paired by sentence, both women; the man's file gets the woman's median pitch, and a second form of it also her mean tempo, so that the content is compared and not only the speed):
1. error of the phone lengths (RMS of ln; all phones but the last of a sentence); 2. error of the length of the whole sentence; 3. error of the pitch (RMS, semitones, sentence mean removed); 4. spread of the pitch and speed of the pitch; 5. phrase ends: pitch of the last syllable, length of the last vowel; 6. pauses: how many, where.
**D is passed** if 1 and 3 are lower than with the man's file by more than 2 paired SE for the mean of the two women, not higher for either of them, and spread, speed and ends (4, 5) are not farther from the women than with the man's file.

**E. `ear` and words**, woman 2 from text by the page's code, V + M (70 texts), four renders, paired: the own file must not be worse than the man's file by more than 2 points or 1 paired SE, the larger one; words wrong (two recognisers, renders 0 and 1) not over 1 point more. S sounds (`hiss.py`): not over 3 dB from today.
If D is passed and E fails, the parts (lengths, pitch, curves, periods) are changed one at a time, to find which one costs; the largest set that passes is taken.

**F. Are the phone lengths too even?** Spread = SD of ln length after the mean of each phone is removed. For the four speakers: spread of the person, how much of it both aligners see, how much the text gives, spread of our timing. A repair must be one rule from data, the same for all speakers. Two are tried:
F1. a better prediction: the rest that the model leaves is compared between speakers of the same sentence. What four persons do in the same place is given by the text. If this part is larger than 10 % of the rest, a larger or common model can find it.
F2. the average is flat (as it was for the pitch): the predicted distance of a length from the mean of its phone is multiplied by one factor, so that the spread is that of the person (only the part that both aligners see). The factor comes from training sentences. No draw by chance: `../vary/README.md` measured that each draw costs 2.5 to 8 points.
F is accepted for a voice if the spread is nearer to people and rule E is met against the same voice without it. It goes to all voices only if it passes for woman 2 and man 3 both.

**T20** one time after the choice. **Forecast [inferred]:** the lengths of the women are 10 to 15 % better with their own model (error 0.36 against 0.41), the pitch 15 % better; `ear` changes by less than 2 points in either direction; the shared rest between speakers is 20 to 30 %; F2 costs 1 to 3 points of `ear`.

## 2. First measurements on the training sentences (12:52 UTC) [measured, out of the fold, about 833 sentences of each speaker]

**Pitch and periods of the two women.** Median pitch 177 (slt) and 185 Hz (clb). SD of the pitch over all training sentences: slt 1.87 semitones, clb 1.85 (bdl 2.77, rms 2.96). The wander of the periods is only HALF of that of the man: median rest 0.22 % (slt 0.25, clb 0.19; the man's settings make 0.37 %, `irr4.py`).

**Lengths: which training set predicts the women best?** RMS of ln length, all phones (`choose.py`, `cmpo.py`).

| | slt | clb |
|---|---|---|
| each woman alone, 48 hidden values as for the man | 0.385 | 0.372 |
| both, 48 | 0.387 | 0.369 |
| both, 72 | 0.380 | 0.361 |
| all four speakers, 48 | 0.388 | 0.371 |
| **all four speakers, 96** | **0.375** | **0.358** |

Four speakers against two (both with the larger net): -0.0038 +- 0.0006 in a sentence (n = 834 texts): form (c) for the lengths. The larger net alone gives -0.008.
**Pitch:** two women 1.292 / 1.225 semitones, four speakers 1.293 / 1.219; difference -0.0015 +- 0.0015: form (b), two women, 72 hidden values.

**Rule F, first part (`even.py`).** SD of ln length, mean of the phone removed:

| | first aligner | second aligner | both see (the person) | the text gives (48) | rest that both see | factor F2 |
|---|---|---|---|---|---|---|
| bdl | 0.494 | 0.367 | 0.370 | 0.328 | 0.259 | 1.13 |
| rms | 0.524 | 0.422 | 0.411 | 0.344 | 0.290 | 1.20 |
| slt | 0.518 | 0.386 | 0.376 | 0.348 | 0.254 | 1.08 |
| clb | 0.504 | 0.376 | 0.375 | 0.342 | 0.254 | 1.10 |

- **The rest is not chance: 30 to 51 % of it is the same in two persons who read the same sentence** (bdl and rms 30 %, slt and clb 51 %; the rest of one person by one aligner against the rest of the other person by the other aligner, n about 23,500 phones for each pair). My forecast was 20 to 30 %. So the text gives more than our network finds. The earlier sentence "text gives no more" (`../vary/README.md` D) is wrong for a better network.
- The lack of spread is smaller than it looked: 8 to 20 %, when the error of the aligner is taken away.

**One more form (d), written 12:52 UTC before its result.** What is missing is texts: our speakers read only 830 different sentences. So the four speakers together with the phone times of LibriTTS (302 readers, 8,028 other sentences, 300,000 phones; `libri.py`; only times, no sound; CC BY 4.0). Reader and phone-of-a-reader are inputs, because that corpus has another aligner.
It is taken if its error for the four speakers out of the fold is lower than that of form (c) by more than 2 SE.
Note: `libri.py` in its first form read `join/texts-e.json` by program for a comparison of texts (nothing was printed); this is removed, the file is not read now.

**Result of form (d) (13:24 UTC): not taken.** Folds 0 and 1, all four speakers: form (c) 0.3744; first the readers, then our speakers 0.3792 to 0.3926; both together, all folds: 0.382 against 0.371 (mean of the four). A larger net (192) without the readers: 0.3773. The readers of long books speak in another way, or their other aligner disturbs [not separated]. `tables/lengths.txt`.
So the shared rest stays: with the larger net of form (c) it is still 30 to 50 %. What our inputs do not say (for example how usual a word is, or if it is new in the text) is probably missing [inferred].

## 3. The direct test D, on V (13:39 UTC) [measured, 20 sentences x slt and clb, four seeds; `direct4.py`, `tables/direct-v.txt`]

Pitch: the settings of the man (gain 1.3, 0.6 of the real deviations) are not taken over. On 200 TRAINING texts gain 1.0 with the full real deviations gives the spread, the range and the speed of the women (1.69, 1.86, 14.4 against 1.69, 1.73, 14.3); no other pair of a grid of 15 is nearer. Pauses: the limit of the network is set so that there are as many as in the training sentences.

| | the women | man's file (today) | **own file** | own file, lengths x F2 (1.05) |
|---|---|---|---|---|
| error of the lengths, RMS of ln | | 0.410 | **0.362** (-0.048 +- 0.006; slt -0.029 +- 0.007, clb -0.067 +- 0.008) | 0.363 |
| the same without the tempo | | 0.401 | **0.357** (-0.044 +- 0.006) | 0.358 |
| length of the whole sentence, ln, over the women | | -0.139 +- 0.014 | **-0.049 +- 0.014** | -0.041 |
| error of the pitch, semitones | | 2.29 | **1.48** (-0.81 +- 0.06; slt -0.91, clb -0.71) | 1.48 |
| the same, usual reading (no deviations) | | 2.00 | **1.16** | |
| spread of the pitch, semitones | 1.61 +- 0.05 | 2.88 | **1.68** | 1.68 |
| speed of the pitch, semitones/s | 15.2 +- 0.4 | 14.3 | **14.9** | 14.8 |
| pitch of the last syllable, against the mean | -2.2 +- 0.1 | -6.2 | **-2.4** | -2.4 |
| movement inside it | -1.5 +- 0.3 | -5.5 | **-1.6** | -1.6 |
| length of the last vowel, ln, over the usual | 0.48 +- 0.09 | 0.55 | 0.61 | 0.64 |
| spread of the lengths, ln (first aligner; a part is its error) | 0.51 | 0.35 | 0.37 | 0.39 |
| pauses that are wrong, for each sentence | | 0.28 | 0.28 | 0.28 |

- **The voice of today ends each statement 4 semitones too deep for a woman**, moves its pitch 1.8 times as much as they do, and speaks 13 % faster than they do. The own file repairs most of all three.
- The man's file is also too deep at the end for the man himself (-6.5 against -3.9 +- 1.1; `tables/direct-v-man3.txt`).
- **D is passed for 1, 3, spread, speed and the pitch of the ends. By the letter one point is missed:** the last vowel is 0.13 too long, with the man's file 0.07 too long. The SE of the recordings is 0.09, so this difference is not shown. I go on and say so.

**Rule F, the choice.** F1 is met in a small form: the lengths of all speakers come from one network of all four (bdl: error 0.378 to 0.368, text gives 0.340 in place of 0.328). F2, factor from `even.py` with this network: women 1.05, bdl 1.09, rms 1.16. The lack is small when the error of the aligner is taken away.

**What is scored with `ear` (written before any score, 13:39 UTC).** V + M, four renders, page code: `w0` woman 2 today; `w1` own file with everything (own curves in the consonants, own periods); `w2` = `w1` with F2. `m0` man 3 today; `m2` man 3 with the lengths of the four-speaker network and F2 (1.09), nothing else changed.
If `w1` fails: first without the curves, then deviations 0.6 with gain 1.2, then the man's lengths. If `w2` or `m2` fails by rule E, F2 is not used; then `m1` (only the new lengths) is scored for man 3.

## 4. The ear on V + M (14:20 UTC) [measured, 70 texts, four renders, paired, reference none4; one network]

| | near6 | near9 | fault7 | UTMOS22 | **ear** | against today |
|---|---|---|---|---|---|---|
| w0 woman 2 today | 21 | 54 | 39 | -19 | 24 | |
| w1 own file | 18 | 52 | 48 | -10 | 27 | **+3.1 +- 1.0** (22 of 70 lower): fails rule E |
| w2 = w1 with F2 | 19 | 52 | 49 | -10 | 28 | +3.7 +- 1.0: fails |
| m0 man 3 today | 20 | 53 | 6 | 11 | 22 | |
| m2 new lengths and F2 | 18 | 52 | 6 | 8 | 21 | **-1.5 +- 0.6** (43 of 70): passes |

The two parts of the ear do not agree for the woman: nearer to real speech (near6 -2.5 +- 0.5, near9 -2.1 +- 0.5) but more faults (+8.5 +- 2.9, UTMOS22 +8.6 +- 1.9). My forecast was wrong here. I now change one part at a time, as written above (two renders to find the part; the form that is chosen gets four).

**One part at a time (14:35 UTC), two renders, against w0** (from `w2`, so all have F2): `w2` +3.7 +- 1.1; without the curves in the consonants +2.3 +- 1.2; deviations 0.6 with gain 1.2: +2.9 +- 1.1; the man's period changes +3.9 +- 1.2 (own ones cost nothing); **own lengths and pauses with the man's melody: -0.2 +- 1.0**.
So the lengths and pauses pass and the cost is in the melody. Next: both changes together (`nd06`, four renders). It has a slow pitch (about 9 against 15 semitones/s), so it can pass E only by giving up a point of D.

**Is the ear a judge of melody at all? Test R, rule written 14:36 UTC before its result (`real.mjs`).** Woman 2 says the 20 sentences of V with the REAL phone times and pauses of slt and of clb (40 clips, two renders, same median pitch), and one of four melodies: `real` = the pitch that the woman really had, `man` = the man's file (today), `own` = the women's file, `flat` = the real pitch with 0.3 of its movement.
If `real` is not better than `man` by more than 2 SE, the ear does not prefer the true melody of a woman to the wrong one. Then its +3 is no evidence against the own melody (and none for it): rule E stays failed by its letter, the page file on this branch gets the largest set that passes, and the full file is given to a listener as the second choice.
Forecast: `real` is about 0 to 4 better than `man`; `flat` is not worse than `man`.

**Stopped by the coordinator at 14:45 UTC on 2026-12-24.** The owner works only on man 3 ("Everything else is v robotic", "Yes consolidate on man3"). Test R and the four renders of `nd06` have no result. Result for man 3: with the lengths of the four-speaker network and a pitch spread of 1.09 (`m2`), `ear` is 1.5 +- 0.6 lower. That is far too small to hear, so it is not a reason for a release. Nothing of this folder is live.
