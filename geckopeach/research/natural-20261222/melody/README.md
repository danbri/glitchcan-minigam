# Questions and phrase melody (started 2026-12-23, 12:57 UTC)

Branch `wip/geckopeach-r3-melody`. Voice: "man 2 (trial)", network `y574`, pitch and timing from `src/prosody.js`.
`ear` x 100: 0 = real speech, 100 = our old live voices, lower is better. No person has listened, if the text does not say so.

## Rules, written before any result (12:59 UTC)

1. **Choice set M** (`texts-m.json`, 50 texts, written now): 20 yes/no questions, 10 questions with a question word, 10 statements, 4 lists, 6 texts with commas or long texts. All choices use M (and V for statements of the old kind).
2. **Adoption**, new voice minus present trial voice, paired by text, on M:
   questions (30) better in `ear` by more than 2 paired SE; statements (10) not worse by more than 1 paired SE; wrong words (Whisper small.en and Parakeet, all 50 texts) not more.
3. **The end must be a question.** `ear` knows only read statements, so it can like a question with the fall of a statement. A lower `ear` from ends that fall is not a repair.
   So the ends are compared with real questions: for yes/no questions, the share of ends that rise must be inside +- 15 points of the share in the corpus for the same kind of question, and the spread (SD between texts) of the pitch movement at the end must be 0.5 to 1.5 of that in the corpus.
   If the rule and `ear` disagree, the record gives both and the present voice stays.
4. **Speech of other persons** gives only numbers of pitch and time, in semitones round the median of each speaker, pooled over many speakers. No sound of them is kept or used. No person's own values are kept with a name.
   Corpus speakers are split: 80 % for the models, 20 % only for the tests of the models.
5. **Sealed set M2** (`texts-m2.json`, 28 texts, written now): rendered and scored one time, after the choice, for the report. T20 one time after the choice. `join/texts-e.json` is not opened for this work, only a check by program that no text is the same.
6. **First period of a voiced part**: the target is the measure of `pros/jsnd.py` in the sound: recordings 2.21 %, now 0.94 %. Accepted if it comes to 1.5 to 2.9 % and `ear` on V is not worse by more than 1 paired SE, or by more than 2 points.
