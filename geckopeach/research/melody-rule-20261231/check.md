# Independent check of the repair by rule (started 31 December 2026, 18:08 UTC)

By an assistant that did not write this work. Branch `wip/geckospeach-slide-check`. Marks: M measured, R read, I inferred, N not tested. Standard errors (SE) in ( ).
**No person has judged these voices. Only the owner's ear decides; a computer score never proves a good voice.**
I had read the record [README.md](README.md) with all its numbers, and all its scripts, before I wrote this. Sections 1 to 5 were written and pushed before any number of this check.

## Results in short (31 December, 20:00 UTC)
**The numbers of the record are right, and the repair is more than a flatter melody. But it has a fault that the record did not count: in our engine every second statement of the woman, and every third of the man, now goes up at the end, about two times as often as in real readers. Do not publish `mpc1` as it is, and do not put it in the place of the live melody.** The fault can probably be taken away by a small limit. No person has heard it.

| claim of the record | verdict | what I measured (M) |
|---|---|---|
| The correction is not fitted on the test data | **holds** | my fit gives the same numbers; 62 new readers would give nearly the same ones |
| 5 of 66 measures outside, today 18 | **holds** | new readers: 5, today 22, `c5` 13. Only flatter: 27; same size at wrong places: 20. Most of the gain is at the places that were fitted |
| No loss inside recordings | **holds, just**, for texts like stories; **does not hold** for single plain sentences | new readers -0.017 (0.011), limit -0.02; ARCTIC -0.026 (0.006). In the record 26 of 88 clips are questions that count as zero; without them -0.020 |
| No loss of words in noise | **holds** | man -1.6 (1.3), woman -2.1 (1.3) points, other texts, noises and one other recogniser |
| Questions keep their samples | **holds** | 18 of 18 for each person, also inside paragraphs and on people-live-22 |
| Judges in recordings and in the engine | **holds in part** | both: only flatter is a clear loss. `mpc1`: man -0.013 (0.009), woman +0.002 (0.014) |
| The weak point: "3 of 10 short statements of the woman, man 0" | **does not hold: much too small** | 5,554 statements in the engine, up by 2 semitones or more: woman 50 % (readers 25, today 2), man 34 % (20, today 1). Up to 8 syllables: 59 to 63 % and 51 to 54 %. Short answers of 2 to 5 syllables: 20 and 13 of 34 ("Never.", "Thank you.", "On the table.") |
| `c5` is the careful form | **holds in part** | no loss in ARCTIC (-0.002); all statements 31 and 12 %; but short ones of the woman 39 to 47 % |
| "No chance in it" | **holds** for the same text at the same place in the paragraph | (R) |
| Paragraphs | **not shown** that they are better | recordings +0.031 (0.017) in the record's clips, -0.004 (0.014) in mine; engine 0 |
| Page ready | **holds in part** | same files, all checks passed. But its text makes the risk too small, it has no short example, and it has the old questions |
| Six blind pairs | **holds in part** | key right, level and length the same; order 2 and 4, not even; no short statement in them |

**Before a page goes out:** (1) limit the correction so that it never turns the last syllable of a statement from falling to rising. In a quick trial (`check/scripts/cap.py`) the short ones (2 to 4 syllables) then go up as often as in readers (31 and 34 %, readers 25 and 33), and 7 of 66 measures are outside. This trial used the times of the readers; in the engine: N. Choose it on `dev.clean`, and test ends, recordings, ARCTIC and words again. (2) Take people-live-22 as base, with `manask` and `womanask`: `engine.py` works there. (3) Put two or three short statements in the examples and in the pairs; make the order 3 and 3. (4) Correct the text about the risk. Then it can be a trial for the owner's ear, not more: no program gives it a gain.

## 1. The question
The record says: `mpc1` (persons `manevenmean`, `womanevenmean`) passes. Is this true for other readers, sentences and noises, is it more than a flatter melody, and may it go on a page or take the place of the live melody?

## 2. Seen by reading, before any number (R)
1. **The fit is on `dev.clean`, the last test on `test.clean`.** The scripts show no way from the test readers to the twelve numbers. I make the fit again to be sure.
2. **The measures are the thing that was repaired.** Twelve numbers were fitted to the mean of the readers, and at least 10 of the 18 faults are the same places (end, movement at the end, start, after and before a comma). That they come inside is nearly certain. The older check showed that a melody of a WRONG sentence is outside in only 8 of 66. So "5 of 66" is a proof that the mean was moved, not of a better voice.
3. **"Flatter" is hidden by the rule "same spread".** After the correction all that is left is made 1.26 times wider. So the slide gets smaller and all other movements get larger: strong words, and also errors.
4. **ARCTIC fails, and the rule does not count it.** The older record had likeness on ARCTIC as its rule 3 (not under `p` by more than 0.02). This record took `test.clean` for this guard before its numbers. `mpc1` loses 0.09 and 0.14 there. No judge heard these ARCTIC recordings with the new forms, although the older record has all controls for them. This is the most important hole.
5. **Short sentences.** The numbers for the start (three syllables) and for the end lie on top of each other in a sentence of two to four syllables. A fixed rise of 2 to 3 semitones inside the last syllable meets "Thank you." and "Not yet.". The record tested ten short statements, none of two or three syllables in a table.
6. The middle of 32 readings still has a small part of chance: the lot depends on the text and on the place in the paragraph. "No chance" is right for the same text at the same place.
7. The times in the log of the record are later than the times of the commits with the same results (example: log 13:15, commit 13:02). Not important, but the order must be taken from the commits.
8. The base is people-live-20. The live voices are now `manask` and `womanask` (people-live-22).

## 3. Tests
New readers: `dev.other` and `test.other` of LibriTTS (about 66 readers; not in the learning, not in `dev.clean` or `test.clean`). Names as in the record. My controls:
- `soft`: `p` in statements made smaller toward the middle by ONE factor, so that the last syllable of statements is as low as in `mpc1` on `dev.clean`. Not made wider again. This is "only flatter".
- `flat2`: the same, but the factor is chosen so that the change (root mean square) is as large as from `p` to `mpc1`.
- `else`: the correction of `mpc1` on the same middle, but its rows are given to other syllables of the same sentence by lot: the same size, wrong places.

**A. The fit again** from the tables of the author; the numbers that the new readers would give; the 66 measures on the new readers for `p`, `c5`, `mpc1`, `soft`, `flat2`, `else`; how sure is the count (readers drawn again 200 times).
**B. Recordings of the new readers**, 60 clips (26 statements, 6 yes-or-no, 6 question word, 8 lists, 14 paragraphs; questions only as a control that they are equal): `own4`, `wrong`, `p`, `mpc1`, `c5`, `soft`, `else`; three judges; SE over readers.
**C. ARCTIC**, 198 recordings, ten readers, plain sentences: `mpc1` and `c5`, three judges, against `p`, `own4` and `other` of the older record.
**D. In our engine, points of the pitch**: all statements of the new readers (text only): how often the end goes up by 2 semitones or more, or over the middle, by length, against the readers on the same sentences. Short answers (`check/data/texts-short.json`, 42) and what readers do in statements of 1 to 4 syllables.
**E. In our engine, sound**: 24 new texts with 4 paragraphs (`check/data/texts-check.json`), noises of the engine 11 and 12: opinion of three judges (does it change in the same direction as in B?), wrong words at 0 dB in `people` and `pink` noise (Whisper small, Parakeet, Zipformer, Moonshine, Canary), clicks, level, peak.
**F. Questions**: 14 alone and 4 in small paragraphs: the same points as today? Does the statement after a question change its start?
**G. Page**: build from the script, compare with the folder of the author, page-check, first sound with a slow processor (4 times slower), the words of the page against the numbers, 390 px, the clips against the key and their order.
**H. people-live-22 as base**: engine script, questions, older persons.

## 4. Rules (I keep them)
- **"Not fitted on the test data" holds** if my fit on `dev.clean` gives the same numbers to 0.01.
- **"The measures come inside" holds** if on the new readers `mpc1` has at least 5 fewer outside than `p`. **"More than flatter" holds** if it also has at least 5 fewer than `soft` and than `else`.
- **"No loss inside recordings" holds** if in B the mean of the three judges, `mpc1` less `p` (statements, lists, paragraphs), is -0.02 or higher; **does not hold** if it is under -0.02 by itself and under 0 by 2 SE; else not shown. The same rule for C, reported apart: C is the case "single plain sentence".
- **"The judges say the same in recordings and in the engine"**: the sign of `mpc1` - `p` is the same for the mean of three in B, C and E, or all are inside 2 SE of 0 (then: "both say nothing").
- **New fault: ends.** In D the share of statements that go up by 2 or more at the end is over that of the readers by 2 SE and by 5 points, in any length group with 100 sentences or more. Short answers: more than 4 of the 34 with two syllables or more go up by 2 or more, where `p` does not.
- **Words**: loss if over +1 point and 2 SE for a person.
- **Questions**: one other point = does not hold.
- **The page may be shown to the owner as a trial** if it works, says the truth and no fault spoils the comparison. **`mpc1` may take the place of the live melody** only if A, B, C, D, E and F hold AND the owner prefers it. A pass of programs alone is never enough.

## 5. Forecasts (I, before any number)
| | forecast |
|---|---|
| A: fit again / outside of 66 on the new readers: `p`, `c5`, `mpc1`, `soft`, `flat2`, `else` | the same / 17, 12, 6, 14, 20, 22 |
| B: `mpc1` less `p`, mean of three / `c5` / `soft` / `else` | -0.015 / -0.005 / -0.03 / -0.10 |
| C: `mpc1` less `p` / `c5` | **-0.05 (0.01)** / -0.01 |
| D: statements that go up by 2 or more: readers, `p`, `mpc1` | 20 %, 1 %, 15 %; in 2 to 8 syllables 20 %, 2 %, 35 % |
| D: short answers that go up, of 34: `p` / `mpc1`, man and woman | 1 / 10 each |
| E: opinion, `mpc1` less `p`, man / woman | -0.01 / 0.00 |
| E: wrong words, man / woman | 0 (1) / 0 (1) |
| F | the same points; also in paragraphs |
| G | passes; with a slow processor the first sound of `mpc1` is 100 ms later |
| my chance that `mpc1` is fit to take the place of the live melody | 15 % |

## 6. Log
- 18:13 UTC, **A, the fit** (M, `check/scripts/controls.py`): my fit on `dev.clean` gives the twelve numbers of the record exactly (difference 0.00000). None of the readers of learning, `dev.clean`, `test.clean` is in my 65 new readers (`dev.other`, `test.other`). The numbers that the new readers would give are nearly the same (end +2.6 / +2.0, record +2.5 / +2.4; only the movement at the end of the men is smaller, +1.1 in place of +2.0). **So the correction is not fitted on test data, and the mean error is the same in other readers.**
- 18:20 UTC, **A, the measures on 62 new readers** (M; 36 women, 26 men, 8,900 sentences; `check/data/measures-new.txt`, `measures-boot.txt`):

| | `p` | `c5` | `mpc1` | `soft` (only flatter, same end) | `flat2` (only flatter, same change) | `else` (same size, wrong places) |
|---|---|---|---|---|---|---|
| outside, of 66 | 22 | 13 | **5** | 27 | 28 | 20 |
| readers drawn again, 5 to 95 % | 15 to 25 | 11 to 19 | 3 to 10 | 23 to 29 | | 17 to 25 |
| at the 28 places that the numbers were fitted to / 32 others | 17 / 5 | 8 / 5 | 3 / 2 | 9 / 18 | | 12 / 8 |
| likeness with the reader, women, men | 0.52, 0.54 | 0.52, 0.53 | 0.55, 0.53 | 0.52, 0.54 | 0.52, 0.54 | 0.53, 0.53 |

  **It holds, and it is more than a flatter melody.** But most of the gain is where the numbers were fitted; at the other places it is 5 to 2.
- 18:19 UTC, **D, short answers in our engine: a new fault** (M, points of the pitch, 34 answers of two syllables or more). Up by 2 semitones or more at the end: man today 1, `mpc1` **13**, `c5` 8; woman today 2, `mpc1` **20**, `c5` **15**. Examples of the woman: "Never." +4.5, "Nobody." +8.8, "Thank you." +3.1, "Tomorrow." +5.7, "About ten minutes." +4.2, "On the table." +3.4. Answers of one syllable do not change. My forecast (10) was too low.
- 18:18 UTC, **D, with the times of the readers** (M, 6,466 statements of the new readers; `check/data/ends-readers-times.txt`). Up by 2 or more at the end, %:

| syllables | women: readers, `p`, `c5`, `mpc1` | men: readers, `p`, `c5`, `mpc1` |
|---|---|---|
| 2 to 4 | 33, 13, 43, **64** | 25, 3, 22, **48** |
| 5 to 8 | 28, 16, 43, **54** | 29, 4, 22, **40** |
| 9 to 15 | 25, 2, 18, **34** | 21, 0, 7, **28** |
| 16 to 30 | 26, 1, 15, 32 | 18, 0, 4, 18 |
| over 30 | 21, 1, 14, 29 | 21, 0, 4, 15 |
| all | 26, 5, 23, **39** (+12.7 (1.0)) | 22, 1, 10, **27** (+5.3 (1.0)) |

  By my rule a **new fault**: in short statements `mpc1` goes up two times as often as readers. **The 66 measures can not see it**, because they use the MEAN movement of the last syllable; the mean is right, but the spread of `p` round it is too large, and the correction moves too many over zero. (`p` has the other fault: nearly no statement goes up.) The record says this for `c1` on `dev.clean`, but not for `mpc1`, and not for two to four syllables.
- 18:19 UTC, **F, questions** (M): 14 alone and 4 inside a small paragraph: the same points and times as today, for both forms and both persons.
- 18:29 UTC, **the author's opinion numbers again** (M, from `data/opinion-test-*.json`, SE over the 33 readers): `mpc1` less `p` -0.014 (0.011), `c5` -0.003 (0.008), `c1` -0.027 (0.007): right. **But 26 of the 88 clips are questions, where all forms are the same samples; they count as zero.** In the 62 clips that changed it is **-0.020 (0.015)**: exactly at the limit. And the kinds pull apart: 12 paragraphs +0.031 (0.017), 10 lists -0.015 (0.014), and the 40 single statements **-0.036 (0.018)**. The record gives the 62 clips in its table, but not in its result.
- 18:30 UTC, **G, the page** (M). My build is the same as the author's folder, all files. `page-check.mjs`: all passed at 390 px (first sound 145 to 181 ms, all persons the same). With a processor 4 times slower on a busy machine, the new persons start later (0.7 to 1.8 s, until now 0.6 to 1.3 s): the 32 readings cost time in each sentence. Two paragraphs, change of person while it speaks, empty text: right. The numbers in the text are those of the record. **What is wrong or missing in the text:** "most of all in short single sentences with the woman": the man has the fault too; the risk is larger than it says ("Never.", "Thank you."); no example text on the page shows it; the questions are those of people-live-20, not the better ones that are live now.
- Same time, **the clips** (M, `check/scripts/clips3.py`): each clip is the form that the key says (r 1.000, noise 5), the same length, the level is the same to 0.1 dB, no tag tells it. **Order: "until now" is clip a in 2 of 6** (once man, once woman). Chance made this; an even order is better. No pair has a short statement or a sentence without a comma or list, except pair 3; so question (2) to the owner ("does the end of a short statement sound unfinished?") cannot be answered from these pairs.
- 18:31 UTC, **H, people-live-22 as base** (M, `check/scripts/base22.mjs`): `engine.py` works; the 14 newest persons keep their samples; with `manask` and `womanask` plus the repair 18 of 18 questions each, alone and in small paragraphs, keep their points, and all statements change. So a page can be made from it.
- 18:33 UTC, **exploration, not a form of the record: what would take the new fault away?** (M, `check/scripts/cap.py`; looked at on my new readers, so it must be tried again on `dev.clean` and other readers.) `cap` = `mpc1`, but the correction may make the last syllable level, never rising (if it rises already in `p`, it keeps this rise). Up by 2 or more in 2 to 4 syllables: women 34 %, men 31 % (`mpc1` 64, 48; readers 33, 25); 5 to 8 syllables 31 and 21 % (54, 40; readers 28, 29). Measures outside: 7 (`mpc1` 5, `p` 22). So nearly all of the repair stays without the rises.
- 18:48 UTC, **D, all statements of the new readers in our engine: the new fault is larger there, and it is in all lengths** (M; 5,554 statements, our own times, points of the pitch; `check/data/ends-engine.txt`). Up by 2 semitones or more at the end, %:

| syllables | women: readers, today, `c5`, `mpc1` | men: readers, today, `c5`, `mpc1` |
|---|---|---|
| 2 to 4 | 29, 4, 39, **59** | 23, 2, 27, **51** |
| 5 to 8 | 27, 8, 47, **63** | 27, 4, 31, **54** |
| 9 to 15 | 25, 2, 30, **50** | 19, 0, 11, **37** |
| 16 to 30 | 26, 1, 26, **45** | 18, 0, 5, 25 |
| over 30 | 21, 1, 24, **44** | 21, 0, 4, 21 |
| all | 25, 2, 31, **50** (+24.5 (1.1)) | 20, 1, 12, **34** (+14.1 (1.2)) |

  So **every second statement of the woman goes up at the end**, two times as often as in readers. The same with the other measure (last syllable rises by over 1): 40 % (readers 19 %), men 30 % (13 %). These are low rises: only 2 to 4 % end over the middle of the sentence (readers 11 to 12 %). The record looked at ten short statements in the engine and at 20 ARCTIC sentences; it did not ask this for normal text.
- Same time, **short answers from the sound** (M, Praat, noises 11 and 12, 34 answers): up by 2 or more: man today 1, `mpc1` **9**; woman today 3, `mpc1` **11** ("Never.", "Monday.", "Thank you.", "My sister.", "On the table."). The sound shows fewer than the points, because the last part of a word is often without voice, but the fault is there.
- 19:25 UTC, **B, recordings of new readers** (M; 60 clips, 43 readers; 48 clips with a change, 37 readers; SE over the readers; `check/scripts/opinion.py`):

| less `p`, 48 changed clips | UTMOS22 | SCOREQ | DistillMOS | mean of three |
|---|---|---|---|---|
| **`mpc1`** | -0.024 (0.016) | -0.007 (0.017) | -0.019 (0.018) | **-0.017 (0.011)** |
| `c5` | -0.016 (0.015) | -0.007 (0.011) | +0.019 (0.026) | -0.001 (0.012) |
| `soft`: only flatter | -0.090 (0.014) | -0.075 (0.017) | -0.078 (0.020) | **-0.081 (0.010)** |
| `else`: same size, wrong places | -0.033 (0.013) | -0.039 (0.015) | -0.081 (0.022) | **-0.051 (0.012)** |
| `p` less `own4` / `wrong` less `own4` | -0.028 / -0.648 | -0.086 / -0.810 | -0.003 / -0.169 | -0.039 (0.018) / -0.542 (0.035) |

  By kind, `mpc1` less `p`: 26 statements -0.010 (0.013), 8 lists -0.062 (0.037), 14 paragraphs -0.004 (0.014). **It holds by my rule, just** (-0.017, limit -0.02), and the same number as in the 62 changed clips of the record (-0.020). The gain in paragraphs that I saw in the record's files (+0.031) is not there again. The programs can see changes of this size: the controls `soft` and `else` lose 5 and 3 times more. So `mpc1` is not "only flatter", also for the judges.
- 19:42 UTC, **C, ARCTIC: a small loss in single plain sentences** (M; 198 recordings, SE over the ten readers; the scores of `p`, `own4`, `other` are from the older record):

| less `p` | UTMOS22 | SCOREQ | DistillMOS | mean of three |
|---|---|---|---|---|
| **`mpc1`** | -0.021 (0.010) | -0.036 (0.011) | -0.020 (0.016) | **-0.026 (0.006)** |
| `c5` | -0.004 (0.007) | -0.013 (0.006) | +0.010 (0.016) | -0.002 (0.004) |

  By my rule "no loss" **does not hold here** (over 0.02, and more than 4 SE). It is small (forecast -0.05), and `mpc1` is still over the melody of another real reader (+0.020 (0.010)), as the usual melody always is for these judges. So it is a weak sign, but it goes with the likeness (-0.09, -0.14) and with the ends. `c5` loses nothing.
- Same time, **E, wrong words** (M; 20 new sentences, noises 11 and 12 of the engine, `people` and `pink` at 0 dB, five recognisers; `check/data/heard.json`): man 47.5 % to 45.9 %: **-1.6 (1.3)** points; woman 53.5 % to 51.3 %: **-2.1 (1.3)**; without noise +0.1 and 0.0. No loss: it holds.
- Same time, **E, faults** (M, 48 kHz, 231 s for each form): highest sample 0.86 (today 0.85) and 0.54 (0.55), level the same to 0.1 dB, short spikes 0.013 and 0.052 each second (today 0.004 and 0.065): no new fault.
- 19:56 UTC, **E, opinion in our engine** (M; 20 sentences and 4 paragraphs, noises 11 and 12; SE over the texts; mean of three): `mpc1` less today man **-0.013 (0.009)**, woman **+0.002 (0.014)**; no judge loses more than 0.019. Only flatter (`soft`): man -0.047 (0.007), woman -0.039 (0.012). So the programs say the same in recordings and in the engine about "flatter" (a loss), and for `mpc1` a very small loss (man) or nothing (woman).
- **My forecasts:** right for the measures (I said 17, 12, 6; it is 22, 13, 5), the recordings (-0.015; it is -0.017), the words, the questions and the page. Wrong: ARCTIC (-0.05; it is -0.026), `soft` (-0.03; it is -0.081), `else` (-0.10; it is -0.051), and above all the ends: I said 15 % of the statements go up, it is 34 and 50 %.
