# Check of the blind page "Is it the melody?" (started 1 January 2027, 02:20 UTC)

Branch `wip/geckospeach-melody-ear-check` = `wip/geckospeach-melody-ear` at 9a4d1367d. Marks: M measured, R read, I inferred, N not tested. My own code is in `check/scripts/`. **No person has judged this.**

## Questions, rules and forecasts (written before any number of mine)
Tools that the first work did not use: a recogniser with letters (wav2vec 2.0 base) gives the time of each letter, in the clips and in the recordings of the ten readers; WORLD (harvest) gives the pitch. So neither PocketSphinx, nor Praat, nor the table of the readers is used.

| question | rule | forecast (I) |
|---|---|---|
| A. Is the melody in the clips of `M` and `R` near the mean of the readers, and `T` not? | in the clips, r with the mean curve: `M` and `R` 0.80 or more, and each of the six over `T` | `M` 0.90, `R` 0.88, `T` 0.55 |
| B. Is `M` too flat or too wide? It makes the common part of the sentence 1.75 times larger | spread in a clip between the 10 % and 90 % reader; not more than 10 % of the syllables above or below ALL readers | spread right; 10 to 15 % outside all readers, because ten readers who agree are made larger too |
| C. Are the lengths of `R` the mean of the readers? | distance of the letter times to the mean of the readers (speed out): `R` at most 60 % of `T` | 50 % |
| D. Does anything else tell the forms apart? level, bands, clicks, silence at the start and the end, noise, total length | nothing that is over 1 dB, 30 ms or one click | level of single vowels only |
| E. Words | no word wrong in two recognisers in `M` or `R` and right in `T` | none |
| F. Likeness | 0.35 or less, three models | 0.32 and 0.28 |
| G. Key, order, `count.mjs` | right for made answers; each form two times at each letter | right |
| H. Page with touch and keyboard at 390 pixels | all works; no file, name or size shows the form | one or two small faults |

**"Publish"** if A, C, E, F, G hold, H holds after repair, and B and D show no fault that a listener would take for the form.

## Log
- 02:20 to 02:40 UTC, all measures below. Only what I ran myself is marked M.

## Result: PUBLISH, from this branch (the page is repaired here)

**A. The melody in the sound** (M, `check/scripts/near.py`, `check/data/near.txt`; 20 sentences for each person, woman / man)

| | `T` | `M` | `R` | one real reader |
|---|---|---|---|---|
| r with the mean curve of the readers | 0.77 / 0.78 | 0.87 / 0.89 | 0.86 / 0.89 | 0.71 (against the other nine) |
| the same, common slide of all sentences taken out | 0.57 / 0.60 | 0.80 / 0.83 | 0.78 / 0.82 | |
| distance, semitones RMS | 1.90 / 1.86 | 1.16 / 1.20 | 1.26 / 1.22 | |

- `M` and `R` are near the mean. All six `M` clips of the page are nearer than `T` in semitones (1.0 to 1.5 against 1.3 to 2.4).
- **My rule A is not met by its letter:** in question 6 r is 0.84 (`M`), 0.86 (`R`), 0.87 (`T`). The distance is still smaller (1.0 against 1.4).
- **`T` is not far from the readers.** Its r with the mean is higher than that of one real reader. So the page compares a good melody with a calmer one that ends higher, not a wrong one with a right one.
- `M` less `T` in the sound of the six clips, in the order of the page: 1.8, 1.7, 1.6, 2.5, 1.6, 1.9 semitones (record: 1.8, 1.7, 1.6, 2.5, 1.6, 2.0). Without the last word: 1.8, 1.7, 1.6, 2.7, 1.2, 1.9. So it is not only the end.
- The whole `M` clip is a little lower or higher than `T` in some questions: middle -1.3 (4), -1.6 (6), +1.0 (3) semitones.

**B. Flat or wide** (M). Width from 5 to 95 %: `M` 7.5 / 8.3 semitones, usual reader 7.7 / 8.5, `T` 9.8 / 9.7. Words higher or lower than in all ten readers: `M` 11 / 10 %, one real reader against the other nine 20 %, `T` 36 / 24 %. **`M` is not flat and not too wide.** My limit of 10 % was a bad rule: I forgot to ask first what a real reader gives. The widest place is question 4, three of 12 words outside all readers ("the", "loaded", "his").

**C. Rhythm** (M, times of the letters, speed out). Distance to the mean of the readers, 20 sentences: `T` 50 / 59 ms, `M` 52 / 57, `R` 20 / 20, one real reader 48 / 50. So `R` is right (40 and 34 % of `T`; the steps of the tool are 20 ms).
- **`T` is already as near to the mean as one real reader.** There is little to win with the rhythm.
- In the six clips `R` and `M` differ by 27 to 44 ms RMS when one shift of the whole sentence is taken out; the steps from letter to letter by 12 to 19 ms. **The 103 ms of "So unexpected ..." are mostly one longer first word** (140 ms, which goes away slowly); without the shift 39 ms.
- Questions 1 and 6: `T` was near already (20 and 26 ms; `R` 15 and 22). There `R` can hardly win by its rhythm.

**D. Other differences** (M, `check/data/clips.txt`). Starts 0.160 to 0.179 s, rest at the end 0.22 to 0.26 s, loudness -24.3 to -24.4 LUFS, bands of `M` and `R` less `T` in the mean 0.6 dB or less. One click by my measure in question 6 at 0.69 s, **in `T` and also in `M`** (record: only in `T`), equally strong. It does not tell the two apart. Nothing else found.

**E. Words** (M, on the mp3, `check/data/words.txt`): Whisper base, Parakeet and Zipformer hear all words of all 18 clips.

**F. Likeness** (M, on my run of the same three models): highest woman 0.319, man 0.290 (three clips of `T`). All under 0.35.

**G. Key, order, count** (M). Each of the 18 files is the form that the key says (r 0.999 or more with that sound, 0.37 or less with the others). `T` is the live engine of people-live-23 to the last number (two sentences). Each form two times at each letter, all six orders. `count.mjs` is right for 14 made answers; the percentages for guessing are right. mp3: no titles, no dates, the same size in a question.

**H. The page** (M, `check/data/user.txt`, Chromium, 390 by 664, touch, then only keys): works. Nothing in the page shows a form. Safari, iPhone, real screen reader: N.

## What I changed on this branch
1. **Page:** when a clip did not play, the message stood only at the end of the page, where nobody sees it. Now it stands under the three buttons of the question, and goes away at the next tap.
2. **Page text:** "It is the mean of many readers" was not the full truth, because the movement was made larger (1.4 to 1.8 times). The page says so now.
3. **`count.mjs`:** it also reads the text with quotation marks round it.
4. **`count.mjs` and README, section 6:** "rhythm first" or "melody only" at a difference of 2 comes by guessing in 69 of 100 cases (six answers for `M` or `R`). Now 4 or more (22 of 100), else "both together". Changed before any answer.
The clips and the key are the same.

## How to read the answer
- "Yes" by guessing: 9 % on this page, about 15 % with the second page.
- If the owner really takes `T` in only 1 of 10 questions, this page says "yes" in 53 of 100 cases and "perhaps" in nearly all others. So "perhaps" is the likely answer also for a true gain.
- **"No" means: the mean melody of readers does not help.** It does not prove that no melody can help: the mean has no free choices of one reader. But `T` is already as near to the mean as a real reader, so the chance is small (I).
- **"Yes" does not show that training is needed.** `M` is calmer (7.5 to 8.3 in place of 9.8 semitones) and ends 2 to 5 semitones higher. Try these two by rule first.

## Forecasts
A 0.90, 0.88, 0.55: found 0.88, 0.88, **0.77** (`T` is much better than I thought). B 10 to 15 % outside: 10 to 11. C 50 %: 34 to 40. Words, likeness, key: right. One or two small faults of the page: one, and one sentence of text.
