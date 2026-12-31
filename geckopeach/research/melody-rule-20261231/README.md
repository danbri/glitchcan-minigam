# The same slide in each sentence: a repair by rule (started 31 December 2026, 11:50 UTC)

Branch `wip/geckospeach-slide` = `wip/geckospeach-melody` + master. Start: the live engine `snapshots/people-live-20/engine/` with `manboth` and `womanclear`. Marks: M measured, R read, I inferred, N not tested.
**No person has judged this. Only the owner's ear decides; a computer score never proves a good voice.**
Sections 1 to 5 were written and pushed before any number of this work.


## Results in short
**One repair passes the rule: `mpc1`** (persons `manevenmean`, `womanevenmean`). It is the middle of the present melody and of the mean of 32 readings of the new network, and then twelve fixed numbers for the place in the sentence. There is no chance in it. A pass says "no loss for programs", not "better". No program gives it a gain.

| last test (M) | `p` today | `c5` half | `c1` full | `m` mean of readings | **`mpc1`** |
|---|---|---|---|---|---|
| 1. measures outside the range of readers, of 66 | 18 | 13 | 2 | 17, 7 of them new | **5** |
| 2. opinion inside 88 recordings, less `p` | 0 | -0.003 (0.006) | **-0.027 (0.008)** | -0.011 (0.009) | **-0.014 (0.009)** |
| 3. wrong words in noise less `p`, man / woman, points | 0 | -0.8 / -0.1 | -1.4 / -0.3 | not made | **-0.6 / -0.3** |
| 4. questions | | same samples | same samples | not made | **same samples** |
| 5. likeness with the reader, women / men | 0.53 / 0.62 | 0.53 / 0.61 | **0.51 / 0.58** | 0.58 / 0.63 | **0.56 / 0.62** |
| 5. opinion in our engine less `p`, largest loss of a judge | 0 | -0.015 | -0.037 | not made | **-0.018** |
| 5. likeness of the voice to one of ten readers, at most (three models) | 0.30 | 0.30 | 0.30 | not made | **0.30** |
| **result** | | passes (13, just) | fails: 2 and 5 | fails: 1 | **passes, chosen: fewer measures outside** |

1. **The slide is an error of the mean:** 18 of the 19 faults on dev readers, and 16 of 18 on new readers, go away with the same twelve numbers in each statement (M). Only one is missing variety.
2. **What is not good in `mpc1`** (M): in 20 plain single sentences it is less like ten other readers (r 0.60 and 0.62; today 0.69 and 0.76), and 39 to 46 % of its last syllables go up by more than a semitone (readers 8 to 12 %). In our engine 3 of 10 short statements of the woman go up at the end (today 1), of the man 0. My rule did not contain this, so the pass must be read together with it. `c5` is the careful form: it loses less there (0.65 and 0.72), but repairs less.
3. **The slide is not where the programs find the loss of our melody.** Our slide put into a real reader's own melody: +0.016 (0.007). Our melody less the reader's own one in the same recording: single statements -0.01 (0.03), lists -0.05 (0.05), paragraphs -0.09 (0.05), **yes-or-no questions -0.18 (0.04), questions with a question word -0.14 (0.06)** (M, looked at after the test).
4. **The loss is in how heights and movements belong together:** the reader's heights with our movements -0.064 (0.012), our heights with his movements -0.092 (0.018), all ours -0.072 (0.020) (M). So the next work on melody for these programs is the questions, then paragraphs; not the slide (I).
5. **Why every mean has the slide:** the text tells our network about a third of the reader's movement, and we give it the full width; so what is common to all sentences comes out about two times too large (M on dev, I for the reason). A rule can not give the right width, the right slide and only what the text tells, all at the same time.
6. **The page** (`scripts/page.sh`: man repaired, man until now, woman repaired, woman until now; as people-live-20) passes `page-check.mjs`. It is not published. Six blind pairs are in `clips/`; the key is `data/clips-key.json`: do not show it before the answers. `scripts/engine.py` also works on the engine of people-live-22: three questions of `manask` and `womanask` keep their samples (M); I made no other test there (N).

### Forecasts and results
| | forecast | result |
|---|---|---|
| faults of `p` on dev: mean / part / variety | 11 / 2 / 6 | **18 / 0 / 1** |
| numbers in the correction | about 15 | 12 |
| explained part by position | 5 % | 9 % |
| measures outside `c5` / `c1` / `m` | 11 / 8 / 12 | 13 / 2 / 17 |
| likeness less `p`, `c5` / `c1` / `m` | +0.01 / +0.02 / +0.01 | -0.005 / -0.03 / +0.03 |
| opinion in recordings | 0.00 / 0.00 / -0.03 | -0.003 / -0.027 / -0.011 |
| wrong words `c5` / `c1` | +0.3 / +0.6 | -0.5 / -0.9 (mean of man and woman) |
| one arm passes | 55 % | yes |
| programs show a clear gain | 15 % | no |

## 1. Questions
1. Which of the 18 faults of our present melody (record: `../reader-melody-20261231/README.md`) are errors of the MEAN (the same error in each sentence), and which are missing variety?
2. Does a repair of only the mean, by position in the sentence and with no chance, bring more measures inside the range of real readers, and keep the opinion inside recordings and the clear words?
3. Is the plain mean of many drawings of the new network `n` a better mean?

Names: `p` present melody; `n` drawn melody of the new network; `h` the older half of `p` (learned from a synthetic voice); `r` the readers' half.

## 2. Mean or variety: how I decide
On `dev.clean` (35 readers, times of the readers). A correction curve that depends only on the position (first syllables, syllables after a comma, before a comma, before the full stop, line through the sentence, movement inside the last syllable, place in the paragraph) is fitted to the mean of reader less `p`, each reader with the same weight. Then each measure is made again.
- **Mean**: the measure is outside the range with `p`, and inside with the full correction.
- **Part**: still outside, but the distance to the edge is half or less.
- **Variety**: all others.
To be sure that this is not only learned from the same readers: the fit is made on half of the readers and asked on the other half.

## 3. The repair and the arms (four at most)
Statements only (all sentences that do not end with "?"). **All questions keep the samples of today.** The correction is in semitones round the middle of the person, one table for the man and one for the woman, few numbers. After it the spread over all statements is made as large as before (one factor), so the comparison is not one of width.
- `c1` full correction. `c5` half of it. `m` the mean of 32 drawings of `n` in place of `p`, statements only, the same middle and spread. The fourth arm can be a middle of these (for example `m` and `p`, then corrected) and is named before the last test.
- Which positions, and if the size must depend on the length of the sentence, on lists or on the paragraph: by the part of (reader less `p`) that is explained in readers who are not in the fit. An input stays only if it gives more than 2 % of the part that the whole model explains.
- All choices on `dev.clean`. The recordings and readers of `test.clean`, ARCTIC and the texts in our engine: one time.

## 4. Rule for success (exact)
An arm passes if ALL are met, in the one last test:
1. **Measures** (`test.clean`, 36 readers, 66 measures): at least 5 fewer outside the range than `p` (`p` 18, so 13 or less), and no measure outside that is inside for `p` by more than a tenth of the width of the range.
2. **Opinion inside recordings** (88 recordings of `test.clean`): the mean of UTMOS22, SCOREQ and DistillMOS, arm less `p`, is -0.02 or higher. A judge counts only if it puts `own4` over `wrong` and over `flat` by 2 standard errors.
3. **Words** in noise at 0 dB in our engine (five recognisers, four noises): not over +1.0 point against `p`, for the man and for the woman.
4. **Questions**: the samples of yes-or-no questions and questions with a question word are the same as today.
5. **Guards**: likeness with the readers (`test.clean`, r over syllables) not under `p` by more than 0.02 (women and men together); fit with the text over the wrong sentence by 80 % of the way from wrong to real; opinion in our engine: no judge that counts under `p` by more than 0.05; likeness to each of the ten ARCTIC readers 0.35 or less in three models; no new clicks.
If two arms pass: the one with fewer measures outside; if equal, the higher mean of the judges. If only point 2 or 3 fails by less than 1 standard error: "not decided", no page.
Because three judges like the usual melody more than that of another real reader (R), a pass says only "no loss for programs". A fail in point 2 is weak proof against a melody; a fail in point 3 is stronger.

## 5. Forecasts (I, before any number)
| | forecast |
|---|---|
| of the faults of `p` on dev (19): mean / part / variety | 11 / 2 / 6 |
| variety: | height from sentence to sentence, likeness of tunes, SD of the spread, statements that end over the middle (part) |
| numbers in the correction | about 15 for each person |
| explained part of (reader less `p`) by position | 5 % |
| measures outside, `test.clean`: `c5` / `c1` / `m` | 11 / 8 / 12 |
| likeness with the reader: `c5` / `c1` / `m` less `p` | +0.01 / +0.02 / +0.01 |
| judges in recordings, mean of three, `c5` / `c1` / `m` less `p` | 0.00 / 0.00 / -0.03 |
| wrong words `c5` / `c1` / `m` less `p` | +0.3 / +0.6 / +1.5 points |
| chance that one arm passes | 55 % |
| chance that programs show a gain of 2 standard errors in two judges | 15 % |

## 6. Log
- 12:20 UTC, **the faults are errors of the mean: 18 of 19** (M, `dev.clean`, 35 readers; the correction comes from one half of the readers, the measures from the other half; all 19 positions). My forecast (11 / 2 / 6) was wrong.

| | measure | readers: 5 %, middle, 95 % | `p` | repaired | sort |
|---|---|---|---|---|---|
| woman | place of the highest (0 start, 1 end) | 0.17, 0.27, 0.32 | 0.14 | 0.21 | mean |
| woman | statement: last syllable | -3.87, -3.03, -1.67 | -5.90 | -3.77 | mean |
| woman | statement: ends over the mean, % | 2.06, 11.86, 22.66 | 0.74 | 5.96 | mean |
| woman | statement: movement in the last | -2.78, -1.33, -0.16 | -4.87 | -2.15 | mean |
| woman | comma: last syllable before it | -2.71, -1.62, -0.97 | -2.90 | -2.18 | mean |
| woman | comma: step after it | 1.35, 2.38, 3.34 | 3.93 | 2.94 | mean |
| woman | height from sentence to sentence, SD | 0.94, 1.66, 2.16 | 0.89 | 0.97 | mean |
| woman | end to the start of the next sentence | 2.38, 4.07, 6.21 | 6.82 | 5.35 | mean |
| woman | tune of one statement like another (r) | 0.16, 0.27, 0.49 | 0.51 | 0.37 | mean |
| man | the same, strong | 2.57, 2.99, 3.44 | 3.47 | 3.51 | variety |
| man | statement: last syllable | -3.79, -3.18, -1.26 | -5.02 | -3.44 | mean |
| man | statement: ends over the mean, % | 2.88, 12.17, 27.40 | 2.40 | 6.72 | mean |
| man | statement: movement in the last | -3.74, -2.52, -1.08 | -5.50 | -3.27 | mean |
| man | statement: slope of the line | -4.24, -3.53, -2.35 | -4.78 | -3.81 | mean |
| man | comma: last syllable before it | -3.37, -1.85, -0.21 | -3.37 | -2.19 | mean |
| man | comma: movement in this syllable | -3.53, -1.77, -0.72 | -3.90 | -2.63 | mean |
| man | comma: goes up, % | 11.06, 24.13, 38.92 | 9.13 | 26.45 | mean |
| man | height from sentence to sentence, SD | 0.92, 1.55, 2.30 | 0.87 | 1.00 | mean |
| man | tune of one statement like another (r) | 0.11, 0.19, 0.29 | 0.38 | 0.27 | mean |

  Read: also measures that look like variety (likeness of the tunes, height from sentence to sentence) come inside. Reason: the common slide used a fifth of the spread. Without it, the same total spread goes to the parts that are different from sentence to sentence (factor 1.21). But four of them are only just inside and stay in the lowest quarter of the readers: height from sentence to sentence, its spread, statements that end over the middle.
- **The positions that stay** (rule: more than 2 % of the explained part, taken away one at a time, readers who are not in the fit): 12 of 19: the first three syllables, the second and third syllable after a comma, the last before a comma, the last of the sentence and the movement in it, the line through each part between commas, strong syllables and their movement, movement of the others. Explained part of (reader less `p`): 8.9 % (all 19: 9.0 %).
- **Not needed** (gain under 2 % or a loss): length of the sentence, lists, place in the paragraph, the last syllable strong or not. The mean error is the same in each sentence. So the correction is 12 numbers for each person.
- **The numbers** (semitones at amount 1, woman / man; the movement is from the first to the last point of a syllable; `data/numbers.json`): start -1.2, -2.1, -1.0 / -0.3, -1.6, -1.2; after a comma, second and third syllable -0.9, -0.6 / -0.8, -0.7; last before a comma +0.8 / +1.2; last of the sentence +2.9 / +2.3, its movement +4.1 / +3.1; line of a part +0.8 / +1.5; strong -0.5 / -0.7. Then all times 1.21.
- **On `dev.clean`** (M; `data/measures-dev.txt`; `mc1` = `m` with its own correction, `mpc1` = middle of `m` and `p`, corrected):

| | `p` | `c5` | `c1` | `m` | `mc1` | `mp` | `mpc1` |
|---|---|---|---|---|---|---|---|
| measures outside, of 66 | 19 | 10 | 2 | 17 | 2 | 22 | 3 |
| likeness with the reader, women | 0.59 | 0.58 | 0.56 | 0.63 | 0.61 | 0.63 | 0.61 |
| men | 0.58 | 0.57 | 0.55 | 0.59 | 0.56 | 0.60 | 0.58 |

  Read: **the plain mean of many drawings is the most like the reader, and has the same slide as `p`.** So the slide belongs to each mean of readings, also to a good one. `c1` loses 0.03 in likeness: the r of two curves likes a too large common slide. By my guard (0.02) `c1` can fail for this reason only. I do not change the guard.
- **The fourth arm**, how I choose it (written before the scores): `mc1` or `mpc1`, the one with the higher mean of UTMOS22, SCOREQ and DistillMOS on the 58 recordings of `dev.clean`. The other arms are fixed: `c5`, `c1`, `m`. The scores of `dev.clean` do not change them.
- 12:10 UTC, **texts of the engine test, written before any score** (`data/texts-new.json`): 20 new statements and lists and two paragraphs. With them the statements and lists `s..` and `l..` of `../reader-melody-20261231/data/texts-final.json` (16; I never chose a number on them). Words in noise: these 36 single sentences, 436 words. Questions are not in this test, because their samples are the same as today; so the test is a little harder than the rule of the older record, where a third of the texts were questions. Opinion: the same 36 and the paragraphs.
- **Order of the last test:** first the part without sound (measures, likeness, fit), then the recordings, then the engine. An arm that has already failed in a point of section 4 does not go to the next part, except `c5` and `c1`: these go through all parts, because the question of the work is about them.
- The other agent emptied its folder while I worked. I got the recordings again with the same program and the same lot (the same 58 and 88 clips); I use its scores for `own4`, `p`, `wrong`, `flat` only after `p` of `dev.clean` gives the same scores again.
- The engine option is `even: 0.5` or `even: 1` (`scripts/engine.py`, `even.js`): 200 real statements each, largest difference from the Python form 0.0045 semitones (M).
- 12:15 UTC, **a new fault of `c1`, found on `dev.clean` and in the engine** (M). Last syllables of statements that go up by over 1 semitone, in %, by length of the sentence (2 to 8, 9 to 15, 16 to 30, over 30 syllables): readers women 23, 22, 15, 11, men 21, 15, 10, 9; `p` 11, 3, 2, 1 and 3, 0, 0, 0; `c5` 27, 14, 9, 7 and 14, 4, 4, 3; **`c1` 44, 30, 22, 20 and 31, 19, 16, 13**; `mc1` 32, 25, 15, 9 and 22, 15, 6, 5. In the engine, ten short statements: up by 2 semitones or more at the end: woman today 1, `c5` 2, `c1` **4**; man 1, 0, 1. Reason (I): the readers' fall is smaller in the mean, but `p` varies too much in the movement of the last syllable; a fixed step then puts too many over zero. The 66 measures do not see it. I do not change `c1` now; it counts against it.
- In the engine (36 sentences, two noises): clicks 0.05 to 0.03 each second (man), 0.12 to 0.08 (woman); tones and depth between the harmonics as today (M). Questions: 24 of 24 have the same samples as today: point 4 is met by `c5` and `c1`.
- 13:00 UTC, **opinion on the recordings of `dev.clean`** (M, 58 clips; `data/opinion-dev-*.json`; `p` gives exactly the scores of the older record, so I can use its other scores).

| less `p` | UTMOS22 | SCOREQ | DistillMOS | mean |
|---|---|---|---|---|
| `c5` | -0.010 (0.013) | +0.001 (0.011) | -0.013 (0.019) | -0.007 |
| `c1` | -0.029 (0.012) | -0.019 (0.012) | +0.001 (0.021) | -0.016 |
| `m` | -0.023 (0.015) | +0.012 (0.012) | -0.022 (0.023) | -0.011 |
| `mc1` | -0.029 (0.016) | -0.015 (0.018) | -0.028 (0.024) | -0.024 |
| `mpc1` | -0.005 (0.013) | +0.001 (0.013) | +0.016 (0.020) | +0.004 |
| older record: `h` / `r` | +0.004 / -0.077 | -0.004 / -0.071 | +0.048 / -0.037 | +0.016 / -0.062 |

  **So the fourth arm is `mpc1`** (the middle of `p` and `m`, then its own full correction). In statements alone all repairs are a little under `p` (`c1` -0.03, -0.05, -0.07).
- **The judges have a noise that the standard error does not show** (M). By the way of making the width equal, the questions of the arms were up to 0.1 semitone higher than those of `p`: nobody can hear that. DistillMOS gave +0.05 to +0.10 (0.03) for 12 such questions, single clips up to +0.27. Two changes before the last test: the questions of all arms are now exactly `p` (`scripts/raw.py`), and there is a control `null`: `p` 0.05 semitones higher in all clips. A difference that is not larger than that of `null` means nothing.
- 13:15 UTC, **last test, part 1: without sound** (M; `test.clean`, 18 women and 18 men; ARCTIC, ten readers, 20 plain sentences; `data/measures-test.txt`, `likeness-arctic.txt`, `fit-test.txt`, `places.txt`).

| | `p` | `c5` | `c1` | `m` | `mpc1` | readers |
|---|---|---|---|---|---|---|
| measures outside, women + men, of 66 | 11 + 7 = 18 | 9 + 4 = **13** | 1 + 1 = **2** | 10 + 7 = 17 | 4 + 1 = **5** | |
| new ones outside that are inside for `p` | | 0 | 0 | 7 | 0 | |
| likeness with the reader, women / men | 0.53 / 0.62 | 0.53 / 0.61 | 0.51 / 0.58 | 0.58 / 0.63 | 0.56 / 0.62 | |
| likeness with ARCTIC readers, women / men | 0.69 / 0.76 | 0.65 / 0.72 | **0.53 / 0.60** | **0.74 / 0.78** | **0.60 / 0.62** | 0.76 / 0.70 |
| fit with the text less the real melody | +2.4 / +3.2 | +2.3 / +3.1 | +2.2 / +2.9 | +2.7 / +2.9 | +2.6 / +3.2 | 0 |

  Point 1: met by `c5` (just), `c1`, `mpc1`; **not by `m`**: the plain mean of the new network has the same slide. Guard likeness: **`c1` fails** (-0.03); `c5` -0.005, `mpc1` +0.015.
- **A limit of my rule, found after its numbers: the size of the fault is not the same for all texts** (M). In stories (`test.clean`) our top at the start is about 2 semitones too high and the end 2 to 3 too low. In 20 single plain sentences (ARCTIC) our start is nearly right (+3.0 and +2.7, readers +2.2 and +2.3) and only the end is 1 to 1.5 too low. A fixed correction then does too much: with `c1` and `mpc1` 39 to 46 % of the last syllables go up (readers 8 and 12 %), and the likeness falls by 0.09 to 0.16. The length of the sentence does not explain it: story sentences of 9 to 16 syllables need the same correction as long ones. Half of the correction (`c5`) loses 0.04. So the fault is that `p` makes its own slide too LARGE, not that a fixed curve lies on it (I). Point 5 of my rule looks at `test.clean` only; I report this beside it and do not hide it.
- 13:30 UTC, **why each mean of readings has the slide** (M, exploration after part 1, only `dev.clean` and ARCTIC; `scripts/follow.py`). A repair that also knows the value of `p` at each place explains 20 to 22 % of (reader less `p`), the fixed one 9 %. But what it does is simple: it takes away **half of the whole melody** (women 0.51, men 0.45), not only the slide. So the best guess of the reader's pitch is half of ours. We give a melody that knows about a third of the reader's movement the full spread of a reader; so all that is common to readers comes out two times too large. If the width is given back afterwards (factor 1.7), 23 measures are outside again. **There is no way by rule to have the right spread, the right slide and only what the text tells us:** the missing two thirds must be a real reading, or chance.
- **One more diagnosis, written before its numbers** (`scripts/parts.py`): the 88 recordings with the reader's own melody and only one part of ours: `slide` = his melody plus our mean error; `level` = his height of each syllable, our movement inside it; `move` = our heights, his movement. No rule depends on it. *Forecast (I), mean of three judges less `own4`:* `p` -0.07 (known), `slide` -0.02, `level` -0.02, `move` -0.06. If `slide` loses less than a third of `p`, the slide is not where the opinion is lost.
- 15:15 UTC, **last test, part 2: inside recordings of real readers** (M; 88 recordings of `test.clean`; `data/opinion-test-*.json`; the scores of `own4`, `p`, `wrong`, `flat` from the older record; the three judges count).

| less `p` | UTMOS22 | SCOREQ | DistillMOS | mean of three | only statements, lists, paragraphs (62) |
|---|---|---|---|---|---|
| `null` (0.05 semitone higher) | -0.001 (0.009) | -0.000 (0.010) | +0.004 (0.017) | +0.001 (0.008) | -0.002 (0.010) |
| **`c5`** | -0.001 (0.006) | -0.008 (0.006) | +0.001 (0.014) | **-0.003 (0.006)** | -0.004 (0.009) |
| **`c1`** | -0.018 (0.008) | -0.033 (0.008) | -0.029 (0.018) | **-0.027 (0.008)** | -0.038 (0.011) |
| **`m`** | +0.009 (0.008) | -0.000 (0.010) | -0.041 (0.019) | **-0.011 (0.009)** | -0.015 (0.013) |
| **`mpc1`** | +0.012 (0.009) | -0.006 (0.008) | -0.047 (0.018) | **-0.014 (0.009)** | -0.020 (0.013) |
| `n` (older record) | -0.119 | -0.150 | -0.122 | -0.131 (0.016) | -0.157 (0.016) |

  Point 2: met by `c5`, `m`, `mpc1`; **not by `c1`**. No repair gives a gain: the slide costs nothing for these judges.
- **Where `p` loses against the reader himself: in the questions, not in the statements** (M; mean of three judges, `p` less `own4`): 40 statements **-0.01** (0.03), lists -0.05 (0.05), paragraphs -0.09 (0.05); yes-or-no questions **-0.18** (0.04) (men -0.30 (0.04), women -0.05 (0.02)); questions with a question word **-0.14** (0.06). So in statements our melody is level with the reader's own one in the same recording, for these judges. I looked at this after the test, without a rule; but the differences are large.
- 16:15 UTC, **the diagnosis: our mean error put into the reader's own melody costs nothing** (M; 88 recordings, less `own4`, mean of three judges):

| | UTMOS22 | SCOREQ | DistillMOS | mean of three | statements, lists, paragraphs |
|---|---|---|---|---|---|
| `slide`: his melody, our slide | +0.019 (0.007) | +0.005 (0.007) | +0.024 (0.016) | **+0.016 (0.007)** | +0.023 (0.009) |
| `level`: his heights, our movement in the syllable | -0.080 (0.015) | -0.116 (0.018) | +0.003 (0.018) | -0.064 (0.012) | -0.052 (0.015) |
| `move`: our heights, his movement | -0.099 (0.020) | -0.149 (0.027) | -0.027 (0.020) | -0.092 (0.018) | -0.069 (0.022) |
| `p`: all ours | -0.080 (0.019) | -0.145 (0.030) | +0.010 (0.024) | -0.072 (0.020) | -0.033 (0.023) |

  Read: these judges like the slide a little, also in a real reader. So a repair of the slide can not get points from them. The loss is in how each word moves: heights and movements that belong together. Our heights with his movements, and his heights with our movements, both lose as much as our whole melody. My forecast for `level` (-0.02) was wrong.
- 16:15 UTC, engine: 39 older persons, 110 comparisons, 0 other samples; 396 odd cases of the four new persons (speeds, pitches, sample rates, short words): all finite. Likeness to each of the ten ARCTIC readers at most 0.28 (man) and 0.30 (woman) in three models, none of 200 draws over 0.35 (M; `data/likeness-voice.json`). Likeness: met by all.
- Words in noise, man (M, 36 new sentences, 436 words, five recognisers, four noises): today 37.5 %, `c5` 36.7 %: **-0.8 (0.4) points**; without noise -0.7 (0.3).
- 16:45 UTC, words in noise, woman (M, same texts): today 37.1 %, `c5` 37.0 %: **-0.1 (0.3) points**; without noise +0.3 (0.2). **Point 3 is met by `c5` for the man and the woman.**
- 17:20 UTC, words in noise, `mpc1` (M; `data/words-noise.txt`): man 36.9 % (**-0.6 (0.5)** points), woman 36.9 % (**-0.3 (0.4)**); without noise -0.1 (0.3) and -0.4 (0.3). Point 3 is met. Single programs differ by up to 1.7 points in both directions, none by 2 standard errors to the bad side.
- Engine, `mpc1`: 24 of 24 questions with the same samples as today (point 4 met); clicks 0.07 and 0.10 each second (today 0.05 and 0.12); likeness of the voice 0.28 and 0.30 at most. Ten short statements: up by 2 semitones or more at the end: man 0, woman **3** (today 1). One statement of the ten readers in 12 goes up, so three of ten is too many: this is the known limit of a fixed step.
- The page folder with `mpc1` is made with `scripts/page.sh` and passes `page-check.mjs` (all four persons speak, first sound after 0.12 to 0.17 s, Stop, 390 pixels, no errors). It counts only if the last part passes.
- 17:50 UTC, **last test, part 3: opinion in our engine** (M; 36 sentences and six paragraphs, two noises; `data/opinion-engine-*.json`; today is `both` for the man and `wclear` for the woman):

| less today | UTMOS22 | SCOREQ | DistillMOS | mean of three |
|---|---|---|---|---|
| man `c5` | +0.002 (0.006) | +0.005 (0.008) | -0.010 (0.009) | -0.001 (0.005) |
| man `c1` | +0.001 (0.006) | -0.014 (0.008) | -0.037 (0.011) | -0.016 (0.005) |
| man `mpc1` | -0.008 (0.007) | -0.014 (0.010) | -0.018 (0.013) | -0.013 (0.007) |
| woman `c5` | -0.009 (0.007) | +0.001 (0.005) | -0.015 (0.027) | -0.008 (0.010) |
| woman `c1` | -0.015 (0.007) | -0.018 (0.008) | -0.028 (0.030) | -0.020 (0.010) |
| woman `mpc1` | -0.008 (0.006) | -0.005 (0.010) | +0.014 (0.035) | +0.000 (0.012) |

  No judge falls by more than 0.05: the guard is met by all. **So `c5` and `mpc1` pass all points; by the rule `mpc1` is chosen (5 measures outside, `c5` 13).**
- 18:15 UTC, words in noise, `c1` (M): man **-1.4 (0.5)** points, woman **-0.3 (0.4)**; without noise -0.7 (0.3) and +0.4 (0.3). No repair costs words; for the man all three give a little fewer wrong words. So the loss of 4 words in 100 of the drawn melody `n` came from the chance, not from the smaller slide.
