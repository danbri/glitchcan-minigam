# The melody by rule with the right share of ends that go up (started 31 December 2026, 19:58 UTC)

Branch `wip/geckospeach-ends` = `wip/geckospeach-slide-check`. Start: the live engine `snapshots/people-live-23/engine/` with `womanask2` and `manask2`. Marks: M measured, R read, I inferred, N not tested. Standard errors (SE) in ( ).
**No person has judged this. Only the owner's ear decides; a computer score never proves a good voice.**
Sections 1 to 6 were written and pushed before any number of a trial. I had read the record [../melody-rule-20261231/README.md](../melody-rule-20261231/README.md) with its [check](../melody-rule-20261231/check.md) (so I know that `cap` looked good on `dev.other` and `test.other` with the readers' times), and I had counted the ends of the READERS of `dev.clean` by length and by words (section 7, first line).

## Results in short
**The share of the ends can be made right, but the change is too small to hear by the rule that I wrote before the numbers. So: no page, no pairs, and the live melody stays.** The opinion of the judges does not fall by more than the limit, but it does not rise.

| rule | result (M) |
|---|---|
| 1. share of ends that go up, in the engine | **holds in all ten groups**, 8,314 statements of other readers: woman 26 % (readers 25, today 2, `mpc1` 50), man 18 % (readers 19, today 1, `mpc1` 34) |
| 2. measures outside, of 66 | **holds**: `test.clean` 3 (today 18), new readers 8 (today 22) |
| 3. words in noise | not tested: the form had failed already |
| 4. short answers from the sound | **fails** by my limit: woman 14 of 38 go up (limit 12; today 11), man 1 (today 0). My limit was not a fair one: I did not know that today's voice has 11 |
| 5. recordings, mean of three judges, new less today | **holds**: ARCTIC, 198 plain sentences, -0.008 (0.005) (`mpc1` -0.026); 60 new clips of story readers **-0.0196 (0.009): just** (limit -0.02). In the 20 clips cut from paragraphs -0.035 (0.010) |
| 6. likeness | not tested; only the melody changes |
| 7. clicks | holds |
| 8. first sound, slow processor | holds: 1.2 s, today 1.0 s |
| 9. older persons, all questions | holds: the same samples |
| 10. **can it be heard?** | **fails by far**: the pitch differs from today by 1.1 semitones (RMS, middle of the statements), the most different syllable by 2.5. Both limits (1.5 and 3) are met in 9 to 16 % of the statements; the rule wants 50 % |

1. **The form `vote`:** `mpc1`, but the 32 readings of the network vote about the end. If enough of them go up, the statement goes up; if not, its end stays under 2 semitones over its lowest point. Statements of one to three words get only half of the correction. No lot.
2. **The vote follows something real, but only in books.** Readers go up in 44 and 40 % of the statements that end with "said ...", "replied ...", and in 19 and 16 % of the others; the form does nearly the same. In 9 to 15 syllables it puts a rising statement before a falling one in 65 % of the pairs; in short statements it knows nothing.
3. **In everyday texts nearly nothing goes up:** 1 (woman) and 2 (man) of 42 statements in my new texts. So the examples of a page would not show what the numbers show.
4. **The whole repair of the slide is small, not only this form:** `mpc1` differs from today by 1.2 semitones. The limit of 3 semitones for "heard" is from memory ('t Hart 1981) and is strict; only a person can say if it is right for paragraphs. In books 24 and 15 % of the statements end 4.5 to 5.6 semitones higher than today; that part can be heard (I).
5. **What stays useful:** the vote and its limits, if a later voice gets a melody that differs more. **I do not advise more work on the melody of statements by rule.**

### Forecasts and results
| | forecast | result |
|---|---|---|
| the vote puts the rising one first, % of the pairs | 57 | 52, 65, 59 (woman), 54, 64, 55 (man); short, middle, long statements |
| share up on `dev.clean`, woman / man: `cap`, `cap7`, `line`, `vote`, `c5cap` | 20 / 12, 15 / 8, 25 / 18, 25 / 18, 10 / 4 | 19 / 9, 11 / 5, 24 / 16, 22 / 17, 12 / 4 |
| outside on `dev.clean` | 6, 7, 5, 5, 13 | 4, 10, 5, 5, 11 |
| ARCTIC / story readers | -0.02 / -0.01 | -0.008 / -0.020 |
| first sound later | 0.2 s | 0.2 s |
| can be heard by rule 10 | yes, 2 semitones | **no, 1.1** |
| all rules met | 40 % | no |

## 1. Question
Today 1 to 2 % of our statements go up at the end, real readers 20 to 25 %. The repair `mpc1` puts the mean right, but then 50 % (woman) and 34 % (man) go up. Is there a form that keeps most of the repair and has the right share, by length, in our engine?

**Up** = the last pitch point is 2 semitones or more over the lowest point of the last two syllables (as in `ends2.py`).

## 2. What I may use to choose
Only `dev.clean`: its readers with their times (the 66 measures), and its texts in our engine with our own times (the shares). The numbers of `mpc1` and `c5` stay as they are; I add only what decides the last syllable. No lot: the same text at the same place in the paragraph gives the same sound. (The middle of 32 readings uses chance that comes from the text and the place.)

## 3. The trials (six, no more)
| name | what |
|---|---|
| `cap` | `mpc1`; the correction can make the last syllable level, never rising. A rise that today's melody has already stays |
| `cap7` | the same with the correction at 0.7 of its size, at all places |
| `line` | `mpc1`; the movement inside the last syllable is a fixed number plus a part of what the melody has there. Two numbers for each length group (2 to 4, 5 to 8, 9 to 15, 16 and more syllables), chosen so that the mean movement and the share in the engine are those of the readers of `dev.clean` |
| `vote` | `mpc1`; the 32 readings of the network vote: the share of them that goes up at the end is what the network knows about this text. If it is over a limit (one for each length group, chosen for the share of the readers), the end goes up as `mpc1` or the readers' usual rise; if not, the end is as in `cap` |
| `c5cap` | `c5` (half of the correction, no readings) with the limit of `cap` |
| `pend` | today's melody, only the last syllable repaired (level and movement), with the best rule for the end of the forms above |

**Statements of one to three words:** the numbers for the start and for the end lie on top of each other there. I look at the mean curve of the readers for 2, 3 and 4 syllables against each form. If a form is wrong there by 1 semitone or more to the same side in both sexes, it gets one own number or no start correction in such statements; this counts as a part of the form, not as a new trial. One syllable alone stays as today.

## 4. How I choose on `dev.clean`
1. The share in the engine: each length group inside 6 points of the readers, or between today and the readers.
2. Of these, forms with 13 or fewer of the 66 measures outside.
3. Of these, the fewest outside. If two are within 3: the one with the higher likeness with the readers on the plain single sentences of `dev.clean`; if equal (0.01), the simpler one.
Then the form is fixed. If no form passes 1 and 2: the answer is no.

## 5. Rules for the last test (one time, one form; the second best is only made if the first fails in ONE point by less than 1 SE)
| | rule |
|---|---|
| 1. ends in the engine | statements of `test.clean`, `dev.other`, `test.other` (texts only), own times: the share by length group and sex within 6 points of the readers, or between today and the readers; never over the readers by more than 6 |
| 2. measures | `test.clean`, and again the 62 readers of `dev.other` and `test.other`: 13 or fewer of 66 outside on each |
| 3. words in noise | 20 sentences and the short answers, two noises at 0 dB, five recognisers: not over +1.0 point against today, for each person |
| 4. short answers | 36 new ones of two or more syllables, from the SOUND (Praat, two noises of the engine): up by 2 or more in at most 12 (woman) and 10 (man), which is the readers' share plus 6 points; none goes up by more than 6 semitones |
| 5. recordings | WORLD, only the pitch changes. New clips of story readers (`test.clean`, `dev.other`, `test.other`; only clips that change), and 198 single ARCTIC sentences: the mean of UTMOS22, SCOREQ, DistillMOS, less today, not under -0.02 in each of the two sets. UTMOS22 and DistillMOS like falling ends (R), so I also report SCOREQ alone; it does not rescue a fail |
| 6. likeness of the voice | 0.35 or less to each of the ten ARCTIC readers, three models |
| 7. clicks | not over today by more than 0.05 each second |
| 8. first sound | processor 4 times slower: the middle first sound not later than today's by more than 0.3 s |
| 9. older persons, questions | the same samples (all persons of people-live-23; all questions of `womanask2` and `manask2`, alone and inside paragraphs) |
| 10. can it be heard? | in half of the statements or more: RMS difference of the pitch against today 1.5 semitones or more, AND one syllable that differs by 3 semitones or more (differences under 3 semitones are seldom heard as another melody in speech: 't Hart 1981, R from memory). If not: no page |

A page only if all ten are met. A pass says "no loss for programs and a melody nearer to the readers", not "better".

## 6. Forecasts (I)
| | forecast |
|---|---|
| does the network know which statements go up? The vote of the 32 readings puts a rising one before a falling one in | 57 % of the pairs (50 = nothing) |
| share up in the engine, all lengths, woman / man: `cap`, `cap7`, `line`, `vote`, `c5cap` | 20 / 12, 15 / 8, 25 / 18, 25 / 18, 10 / 4 |
| outside of 66 on `dev.clean`, the same order | 6, 7, 5, 5, 13 |
| chosen | `cap` or `vote` |
| ARCTIC, less today | -0.02 (0.006): at the limit |
| story readers, less today | -0.01 |
| words | -1 (1.3) |
| first sound | 0.2 s later |
| can be heard by rule 10 | yes, RMS 2 semitones |
| my chance that all rules are met | 40 % |

## 7. Log
- 20:00 UTC, the readers of `dev.clean` (M, 4,542 statements): up by 2 or more, women / men: 2 to 4 syllables 32 / 32 %, 5 to 8 29 / 25, 9 to 15 26 / 20, 16 to 30 19 / 15, over 30 16 / 12. By words: one word 36 / 38 % (14 and 8 statements), two 37 / 34, three 33 / 28, four and five 30 / 26, more 20 / 16. So short statements go up more often, not less.
- 20:07 UTC, **does the network know which statements go up?** (M, `scripts/look.py`, `data/vote-knows.txt`; 3,060 statements of `dev.clean`, our own times): the vote of the 32 readings puts a rising one before a falling one in 45 to 54 % (woman) and 51 to 56 % (man) of the pairs in statements up to 8 syllables, that is nothing, and in **64 and 65 %** in 9 to 15, 55 and 59 % in 16 and more syllables. So the text says a little, and nothing in short statements.
- 20:10 UTC, **changes of the plan, after the first look at the shares of the trials on `dev.clean`, before any of the 66 measures** (I say this openly): (1) In the first `vote` a statement without the vote ended as in `cap`, but the ends of `cap` go up by themselves in 10 to 35 %. So the vote decided nothing. Now an end without the vote is held under 2 semitones over the lowest point of the last two syllables. (2) Three length groups in place of four (up to 8, 9 to 15, 16 and more): the group of 2 to 4 syllables had only 20 statements with more than three words.
- 20:11 UTC, **statements of one to three words** (M, `scripts/shape.py`, `data/shape-dev.txt`; mean curves of 2, 3 and 4 syllables; RMS error against the readers, woman / man): today 0.8 / 1.0, `mpc1` 1.4 / 1.4, `cap` 1.1 / 1.3, `cap7` 0.9 / 1.0, `c5cap` 0.8 / 1.1, `pend` 1.5 / 1.6. **So today's melody is right in the mean for very short statements; the full correction makes it worse**, because the numbers for the start and for the end meet there. Without the start correction the whole statement came 2 semitones too high. All trials now use `c5cap` in statements of one to three words: the mean stays right and the share goes from 7 and 4 % to 25 and 17 % (readers 22 and 31).
- 20:13 UTC, **the choice on `dev.clean`** (M; `data/share-dev.txt`, `data/measures-dev.txt`). Up by 2 or more in our engine, %, and measures outside of 66:

| | readers | today | `mpc1` | `cap` | `cap7` | `line` | `vote` | `c5cap` | `pend` |
|---|---|---|---|---|---|---|---|---|---|
| woman, 2 to 4 syllables | 22 | 7 | 55 | 24 | 20 | 29 | 24 | 25 | 33 |
| 5 to 8 | 27 | 6 | 62 | **35** | 22 | **42** | 30 | 26 | **40** |
| 9 to 15 | 25 | 1 | 51 | 22 | 12 | **32** | 24 | 14 | 18 |
| 16 to 30 | 19 | 0 | 40 | 13 | 7 | 18 | 23 | 8 | 8 |
| over 30 | 16 | 0 | 41 | 14 | 7 | 18 | 17 | 9 | 11 |
| man, 2 to 4 | 31 | 4 | 47 | 23 | 18 | 22 | 18 | 17 | 19 |
| 5 to 8 | 22 | 3 | 45 | 16 | 9 | 20 | 21 | 8 | 16 |
| 9 to 15 | 20 | 0 | 36 | 13 | 7 | 19 | 20 | 4 | 6 |
| 16 to 30 | 14 | 0 | 27 | 4 | 1 | 13 | 17 | 2 | 4 |
| over 30 | 12 | 0 | 21 | 4 | 1 | 12 | 11 | 1 | 2 |
| measures outside, of 66 | | 19 | 3 | 4 | 10 | 5 | **5** | 11 | 11 |
| likeness with the reader, women / men | | 0.59 / 0.58 | 0.61 / 0.58 | 0.61 / 0.58 | 0.62 / 0.59 | 0.61 / 0.58 | 0.61 / 0.58 | 0.58 / 0.57 | 0.59 / 0.57 |

  `cap`, `line` and `pend` fail the share for the woman. Of the others (`vote` 5, `cap7` 10, `c5cap` 11) **`vote` is chosen by the rule**. Its end is the only one that follows the text. The limits (share of the 32 readings) are 0.44, 0.41, 0.31 for the woman and 0.34, 0.34, 0.28 for the man (`data/ends.json`). The form is now fixed.
- 20:15 UTC, **the form in the engine** (M; `scripts/even.js`, `scripts/engine.py` on people-live-23, persons `womanends`, `manends`; `scripts/parity.py`): 509 statements give the same melody as the trial program, largest difference 0.002 semitones.
- 20:27 UTC, **last test, first part** (M, one time, the fixed form `vote`):
  - **Rule 2, measures: holds.** `test.clean` 3 of 66 outside (today 18, `mpc1` 3); `dev.other` and `test.other` 8 (today 22, `mpc1` 6). `data/measures-test.txt`, `data/measures-new.txt`.
  - **Rule 1, ends in the engine, `test.clean`** (2,746 statements, `data/ends-test.txt`): all lengths, woman 26 % (readers 25, today 2), man 15.5 % (readers 16, today 1). By length woman 23, 30, 28, 30, 18 (readers 29, 25, 30, 25, 22), man 23, 28, 16, 14, 13 (readers 34, 16, 19, 17, 13). One group is over: men with 5 to 8 syllables, +12 (5.5), 97 statements. The rule counts it together with the new readers; that count still runs.
  - **Rule 4, short answers from the sound: does not hold.** 38 new ones; up by 2 or more: woman 14 (my limit 12; today **11**), man 1 (today 0). The largest rise is 3.5 semitones. I had set the limit in the belief that today's voice has 3; for these texts it has 11. In the pitch points it is 7 (today 1) and 5 (today 2).
  - **Rule 10, can it be heard: does not hold, by far.** Statements of `test.clean` in the engine (`data/heard.txt`): the RMS difference against today is 1.1 semitones (middle), the syllable that differs most differs by 2.6 (woman) and 2.4 (man). Both limits are met in 16 and 9 % of the statements; the rule wants 50 %. In the 44 short answers the RMS difference is 0.5. `mpc1` is not better on `dev.clean` (1.2; 14 and 12 %). So this is not caused by the new end: the whole repair of the slide is small.
  - What can be heard is one thing: **24 % (woman) and 15 % (man) of the statements in books now go up where they fell before**; there the last point is 5.6 and 4.5 semitones higher (middle).
- Same time, **but not in everyday texts** (M, looked at after the test; `data/kinds.txt`): of the 42 statements in my 20 new sentences and 5 new paragraphs, 1 (woman) and 2 (man) go up; today 1 and 0. The network votes for a rise mostly when "said ..." or "replied ..." follows the speech: readers go up there in 44 and 40 % of the statements, the new form in 43 and 36 %, against 19 and 16 % (new form 21 and 16 %) without it. So the share in books is right for the right reason, but a page with everyday examples would show nearly no difference.
- 20:34 UTC, **rule 1, ends in the engine: holds in all ten groups** (M; `scripts/pool.py`, `data/ends-all.txt`; 8,314 statements of `test.clean`, `dev.other`, `test.other`, own times). Up by 2 or more, %:

| syllables | woman: readers, today, new (`mpc1` in the check) | man: readers, today, new (`mpc1`) |
|---|---|---|
| 2 to 4 | 29, 4, **20** (59) | 25, 3, **19** (51) |
| 5 to 8 | 26, 8, **30** (63) | 25, 4, **26** (54) |
| 9 to 15 | 27, 1, **26** (50) | 19, 0, **19** (37) |
| 16 to 30 | 26, 0, **30** (45) | 17, 0, **17** (25) |
| over 30 | 22, 0, **19** (44) | 17, 0, **12** (21) |
| all | 25, 2, **26** (50) | 19, 1, **18** (34) |

  The limits were chosen on `dev.clean` only. (The numbers of `mpc1` are from the older check: `dev.other` and `test.other` only.) The rises are low: 1 to 2 % of the statements end over their middle, readers 11 %.
- Same time (M): **rule 9 holds**: 47 older persons, 77 comparisons, all samples the same; 10 questions alone the same samples, 16 questions alone and in paragraphs the same points, times and levels, for each person; 162 sounds with odd texts, speeds, pitches and sample rates are finite. **Rule 7 holds**: clicks each second 0.111 (today 0.130) woman, 0.090 (0.069) man.
- **Rule 10 on `dev.other` and `test.other`** (5,561 statements): both limits are met in 16 and 14 %. The same as before: does not hold.
- 20:42 UTC, **rule 8, first sound, holds** (M, processor 4 times slower, busy machine, two rounds of three texts for each person, both persons together): middle 1.0 s today, 1.2 s new (limit +0.3 s). At full speed no difference.
- Same time: **I do not run rule 3 (words in noise), rule 6 (likeness) and I make no page and no pairs.** Two rules have failed already, and one of them is "can it be heard". Words: N for this form; `mpc1`, whose melody is the same except for the last syllable and for statements of one to three words, lost nothing (R, -1.6 and -2.1 points). The recordings (rule 5) were in work and are finished for the record.
- 20:59 UTC, **rule 5, recordings: holds, but not with a gain** (M; pitch changed with WORLD in both; the scores of today's melody in ARCTIC are from the older run with the same tools, and that run gives `mpc1` its older value again). New less today, UTMOS22, SCOREQ, DistillMOS, mean (standard error over the readers):
  - ARCTIC, 198 sentences, ten readers: -0.001, -0.004, -0.018, mean **-0.008 (0.005)**. `mpc1` there: -0.026 (0.006). So the limit for the ends takes away most of the loss (new less `mpc1` +0.018 (0.006)).
  - 60 new clips, 41 readers: -0.010, -0.003, -0.046, mean **-0.0196 (0.009)**. Single statements -0.024 (0.014), lists (`li`) +0.026 (0.037; 10 clips), clips from paragraphs -0.035 (0.010). SCOREQ alone, the judge that does not like falling ends so much: -0.004 and -0.003, no difference.
  - The own melody of the reader is +0.028 (0.014) in ARCTIC. The third set (62 clips of `test.clean`) was not a part of the rule; I stopped it.
