# The same slide in each sentence: a repair by rule (started 31 December 2026, 11:50 UTC)

Branch `wip/geckospeach-slide` = `wip/geckospeach-melody` + master. Start: the live engine `snapshots/people-live-20/engine/` with `manboth` and `womanclear`. Marks: M measured, R read, I inferred, N not tested.
**No person has judged this. Only the owner's ear decides; a computer score never proves a good voice.**
Sections 1 to 5 were written and pushed before any number of this work.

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
