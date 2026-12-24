# The women's own rhythm and melody (started 2026-12-24, 12:04 UTC)

Branch `wip/geckopeach-g4-women` (from `wip/geckopeach-g4-four`). Voice: woman 2 of that branch (network `h1t`, mix `wr7`, `../g4four/README.md`). Today all voices speak with `data/prosody-man.json`: phone lengths, pauses and pitch learned from one man (`bdl`).
`ear` x 100: 0 = real speech, 100 = our old live voices, lower is better, reference `none4`. It does not hear a monotone voice, so the direct measures come first. No person has listened, if the text does not say so.

## 1. Rules (written 12:12 UTC, before any result)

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
