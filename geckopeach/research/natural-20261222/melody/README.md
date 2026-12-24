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

## Answer (14:25 UTC)

1. **Our present question ends are wrong, and `ear` cannot hear it.** Each yes/no question has the same rise: the last value is +4.9 semitones over the man's middle, with an SD of 0.2 between texts. Real speakers: +2.8, SD 3.5. [measured]
2. **The new ends are like real ones.** Distance to the ends of real speakers, measured in the sound: yes/no 1.36 before, 0.06 now (real against real: under 0.18 in 95 % of samples); question word 1.72 before, 0.29 now (real: under 0.51). Four readings of each text: 1.25 to 0.26 and 1.73 to 0.42. [measured]
3. **The rule for the adoption (rule 2) is NOT met.** Questions on M: -0.5 +- 2.0 (n = 30, paired; needed: more than 2 SE). Statements -1.1 +- 2.0: passed. Words wrong 2.5 and 2.0 of 381 (+0.1 +- 0.3 %): half a word more, so by the letter not passed.
   Four readings of each question: -0.9 +- 1.2; the part near6 alone -3.1 +- 0.8.
4. **Why `ear` cannot decide:** it likes REAL questions less than real statements of the same speaker: yes/no questions with a high end +8.7 +- 2.7 (n = 57; UTMOS22 part +21 +- 7). In our voice the rise costs 9.2 +- 1.5: the same size. [measured] So this number has no room left for a better question melody. [inferred]
5. **A fault in all statements found and repaired:** the pitch jumped up by 3 to 5 semitones at the end of each statement. Cause: the picked closure instants fail in the weak last vowel. With pitch targets from Praat the model is also better (R2 of the four values 0.39 0.47 0.40 0.23 before, 0.44 0.50 0.49 0.38 now).
   `ear` of the complete new voice: **V -2.5 +- 1.1, T20 -3.0 +- 1.3** (n = 20 each, read statements; both over 2 SE). Words wrong on V 1.6 and 0.5 % (+1.1 +- 0.6 points, limit 2). So the general rule (V better by more than 2 SE, words not over 2 points more) is met.
   Gate on T20: fault7 0.83 +- 0.05 over the recording (before 0.88, limit 0.86): "NOT SURE" in place of "FAIL".
6. **My proposal** (the coordinator decides): use the new file. The general rule on V is met and the ends agree with real speakers; the special rule for questions is not met. By rule 3 the present voice stays until somebody decides. This branch has the new voice in its files; master is not changed.

## Sealed set M2 and T20, one time, after the choice (choice 14:03 UTC, scores 14:15 to 14:25 UTC) [measured, paired]

| | n | present | new | difference |
|---|---|---|---|---|
| M2 questions | 18 | 54.7 | 52.5 | -2.2 +- 2.0 |
| M2 statements | 6 | 40.7 | 39.0 | -1.7 +- 1.7 |
| M2 all | 28 | 50.8 | 48.8 | -2.0 +- 1.4 |
| T20 | 20 | 44.9 | 41.9 | -3.0 +- 1.3 |

Words wrong on M2 (mean of two judges, of 185): 0.5 now, 1 before. T20: 3.5 of 202 before and now.
Distance of the ends to real speakers on M2: yes/no 1.22 before, 0.43 now (real, n = 12: under 0.38); question word 2.69 before, 0.62 now (real, n = 6: under 0.80). So on new texts the yes/no ends are near the border of real samples, not clearly inside.
Pitch movement in the sound on V: SD 2.53, range 8.8 semitones (before 2.39 and 7.9; man, strict range 2.33 to 2.57 and 7.0 to 7.9). The range is now a little too large, because the statements end lower.

## To hear

`clips/questions-now-then-new.mp3` (17 s): "Is there any milk left?", "Where did you put the keys?", "Did the parcel come this morning?", "Who left the gate open?" (the first two of each kind in M, no selection), each time the present trial voice, then the new one. No person has listened.

## 1. What was wrong with our questions (13:01 to 13:10 UTC) [measured, M, network `y574`, texts written today]

| present voice | n | `ear` | near6 | near9 | fault7 | utmos | wrong words (mean of two judges) |
|---|---|---|---|---|---|---|---|
| yes/no questions | 20 | 53.9 +- 4.7 | 38 | 62 | 58 | 57 | 1.0 |
| question word | 10 | 41.6 +- 6.7 | 36 | 61 | 30 | 40 | 0.5 |
| statements | 10 | 42.1 +- 3.8 | 28 | 55 | 56 | 29 | 0 |
| lists | 4 | 56.2 +- 9.9 | 43 | 83 | 49 | 51 | 0 |
| commas, long | 6 | 36.1 +- 6.5 | 33 | 49 | 38 | 25 | 0.5 |

- The same yes/no questions without the rise: 44.7, -9.2 +- 1.5 (UTMOS22 part -26). So the whole difference to statements comes from the rise.
- The real yes/no question is higher as a whole (mean +1.3 semitones), the last accent is high (about +1), and only then the pitch goes up. Our rule put a LOW start on the last accent and then one straight line. Questions with a question word are also higher as a whole (+1.6) and start high; ours did not.

## 2. The speech corpus and its licence

- **LibriTTS** (H. Zen and others, 2019): read books of LibriVox, about 2,400 speakers, with the original marks of the text. **Licence: CC BY 4.0** (field `license: cc-by-4.0` of the dataset card https://huggingface.co/datasets/mythicinfinity/libritts, commit 35f26bd, read 2026-12-23).
- Phone times: https://github.com/kan-bayashi/LibriTTSLabel (Montreal Forced Aligner). Its README has no licence text; we use it only to find the vowels, and no file of it is here.
- Read: dev, test and train-clean-100 (30 files). Used: 7,511 texts with 8,027 sentences of 372 speakers: 1,121 yes/no questions, 1,365 with a question word, 611 statements with "?", 89 tags, 4,841 statements. Only measurements (words, phone times, pitch, level) are kept, in the scratch folder; the sound was read, measured and thrown away.
  One exception: 320 short clips were on the disk for 10 minutes for point 4 of the answer. They are deleted; `results/ear-real-questions.json` has the scores without speaker numbers.
- The pitch is in semitones round the median of each speaker, and scaled to the spread of our man (2.5 semitones; the readers have 3.9). 80 % of the speakers are for the model, 20 % only for tests.

## 3. What real speakers do [measured, sentences of 4 to 14 syllables with no comma]

| | n | last value, mean (SD) | movement up at the end, mean (SD) | ends over +1.5 |
|---|---|---|---|---|
| yes/no | 373 | +2.8 (3.5) | 3.7 (2.7) | 72 % |
| question word | 437 | -0.8 (3.6) | 1.2 (2.3) | 20 % |
| statement with "?" | 234 | +2.2 (3.8) | 3.2 (2.6) | 65 % |
| statement | 880 | -1.8 (2.8) | 1.0 (1.7) | 11 % |

- **Lengths:** a question does not change them much. Against statements of the same speaker: last syllable +3 +- 2 % (yes/no), +5 +- 1 % (question word), other syllables -6 to +2 %. So the timing is not changed.
- **Level:** the last syllable of a rising yes/no question is about 4 dB stronger than that of a statement (-3.6 and -7.7 dB). In our voice it is 1.2 dB stronger before and 2.1 dB now. The rest is not repaired.
- **Lists:** neighbours in a list have the same kind of end in 25 % (by chance 19 %), so each item gets its own.

## 4. The model

- All ends of stretches (question or comma) of the training speakers and of the man fall into 6 typical ends (k-means on the level before the last accent and nine points after it): two falls, fall from high, level, rise, high level. For each kind of stretch the share of the six ends is known (yes/no: 9 8 7 23 39 14 %; question word: 21 22 24 14 10 10 %).
- `src/prosody.js` finds the kind of each stretch from the text (`kindsOf`), draws one typical end with its real share (same text and seed: same draw), and a small network (32 hidden values, mean of 2) gives the four pitch values of each syllable from it. For speakers not seen: R2 0.28 to 0.36 (yes/no), 0.37 to 0.42 (question word).
- The two low falls are not drawn for yes/no questions, tags and statements with "?" (17 % of the real yes/no ends): without a situation the listener needs the pitch to know that it is a question. My decision, not measured.
- On M, commas and lists together with the other changes: lists -5.9 +- 1.6 (n = 4), commas and long texts -1.4 +- 2.2 (n = 6).
- `gain` 1.83 (a repeated training gives the same file, value for value; the formula rounds to 1.84) with none of the man's own deviations gives the real spread of the pitch inside a question (2.3 semitones). Two other pairs with the same spread (1.78 with 0.3; 1.6 with 0.6) had the same `ear` (+0.3 +- 0.8, +0.3 +- 1.4); gain 1.2 was worse by 3.7 +- 1.0.
- Statements without a comma use the man's own network with the new targets; gain 1.3 in place of 1.42, because the new targets leave less unexplained.
- `data/prosody-man.json`: 160 kB (136 kB before). `node geckopeach/tools/prosody-test.mjs`: JavaScript and Python agree to 1e-7; kinds of 8 texts; share and spread of the ends over 40 seeds.

## 5. The first periods of a voiced part (rule 6)

144 training sentences, from the instants: median rest of period 1 to 4: 1.80 1.65 1.28 0.78 %, 90 % points 7.4 7.3 4.5 3.0 %. So most starts are nearly regular and some are very irregular. Our periods had 0.97 0.86 0.97 0.79 and 3.1 3.2 3.1 2.6.
New: a one-time deviation for each of the first four periods with a size that differs from part to part (`irr.on`, `irr.onRun`, fitted by `onset.py`): 1.93 1.79 1.30 0.83 and 6.8 7.2 4.6 2.8. `ear` on V -0.3 +- 0.9.
**In the sound the target of rule 6 is NOT reached:** first period 1.31 % (before 1.00, recordings 2.21; target 1.5 to 2.9). Even two times larger deviations gave only 1.46, because the measure leaves out the most irregular periods (correlation under 0.8) and starts later. I keep the setting that agrees at the instants. My decision after the result.

## 6. Two faults of tools

- `join/say.mjs` had an option `src=` in its help that did nothing. It works now, with the man's table values of that `src` folder. My first series without these values is thrown away; all numbers here are from the repaired tool, except the choice between the gains (both sides had the same fault).
- The closure instants of `epochs.py` fail in the weak voice at the end of a sentence (share of voice near the last point: 0.35). The controller training still uses them.

## 7. Repeat

    python3 collect.py <folder with textgrid/> cor 0 1; python3 prep.py cor a.pkl                 # corpus -> measurements (30 files, 25 minutes)
    python3 man.py man.pkl; python3 man2.py man.pkl man2.pkl --cv                                  # the man; pitch again with Praat; then ../pros/train.py with these targets
    python3 cv.py a.pkl man2.pkl; python3 final.py a.pkl man2.pkl <prosody-man.json> <out.json>  # kinds of ends, network, and the settings of 4 and 5
    python3 like.py a.pkl man2.pkl yn y <folder> <folder>; node ends.mjs <texts> <geckopeach folder>; python3 kinds.py <ear json> ...

What is not done: the level of a rising last syllable (2 dB too weak), "A, or B?" has only 10 real examples (it uses the ends of yes/no and question word), a plan over a paragraph, a person's opinion.
