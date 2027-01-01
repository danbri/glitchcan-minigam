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
