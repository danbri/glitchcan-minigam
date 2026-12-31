# Independent check of the melody from many readers (started 31 December 2026, 12:05 UTC)

By an assistant that did not write this work. Branch `wip/geckospeach-melody-check`. Marks: M measured, R read, I inferred, N not tested. Standard errors (SE) in ( ).
**No person has judged these voices. Only the owner's ear decides; a computer score never proves a good voice.**
I had read the record [README.md](README.md) with all its numbers before I wrote this. Sections 1 to 5 were written and pushed before any number of this check.

## Results in short (31 December, 15:02 UTC)
**The "no" of the record is right, and the case against the new melody is stronger than the record says. Do not publish it as a voice.** No person has heard it.

| claim of the record | verdict | what I measured (M) |
|---|---|---|
| Not better inside recordings | **holds** | 60 other recordings, SE over 30 readers: UTMOS22 -0.126 (0.022), SCOREQ -0.124 (0.026), DistillMOS -0.097 (0.034); a second drawing -0.086, -0.116, -0.123 |
| Its numbers, and the order plan, freeze, test | **holds** | the same numbers from the files, also with SE over readers |
| Wrong words in noise +3.7 and +3.7 points | **the direction holds, the size does not** | 38 new texts, other noises, one other recogniser: man **+11.0 (2.1)**, woman **+5.9 (1.6)**; clear sound: no loss |
| Reason: a usual melody helps to find the words (was I) | **holds for programs** | with the levels of the present melody the loss stays (+9.6, +5.6); the readers' network alone lies between (+3.8, +1.5) |
| Judges put a real person's melody under ours | **holds** (UTMOS22, SCOREQ) | a second other reader: +0.074 (0.011), +0.082 (0.017). The mean of 3 to 4 real readers is over one reader by the same amount and equal to ours (-0.014, -0.007). So they like the usual melody, not our smooth lines |
| The new melody is under a real reader | **holds** | the second drawing, the second reader: -0.037 (0.009), -0.078 (0.017), -0.068 (0.019) |
| "1 of 66 measures outside, `p` 18" | **the count holds, the meaning only in part** | the melody of a WRONG sentence of the same reader is outside in only 8, fewer than our present one. The count says how varied a melody is, not if it fits |
| Questions repaired | **holds** | 12 plain ones: the same as the live voices (man 10, woman 5). Not for "A or B?" and tags: there it is by lot |
| No new fault | **in part** | the record did not test its own rule for the ends of statements: the new man goes up by 2 semitones or more at the end in 24.9 % (readers 16.9 %, same sentences), the woman in 29.4 % (25.7 %). In plain single sentences it ends over the middle in 7 and 12 % (readers 1 and 3 %) |
| Clicks, level, dials, older persons, likeness | **holds** | likeness of the new woman 0.33, 2 of 200 choices over 0.35: small space |
| Page ready | **holds** | same files, all checks passed. people-live-20 has the same engine |
| Six blind pairs ready | **does not hold** | key right, but "until now" is clip a in 5 of 6. Use `check/clips/` (3 and 3), key `check/data/clips-key-even.json` |

**Not in the record: our PRESENT melody is worse in the engine than it says.** Of 1,959 statements none ends over its middle (readers 10 to 11 %), and 0.4 % (man) and 1.7 % (woman) go up at the end (readers 17 and 26 %). And the live woman goes up in only 5 of 12 new plain questions.

**Can not be shown by programs:** if the variety is worth more to a person than the lost words. For the judges there is nothing to win in plain sentences: `p` is already equal to the mean of real readers.

**Publish or not:** no new page. people-live-20 already has the trial, so nothing is missing.
**The one next step with an honest chance:** the owner hears the six pairs in the even order. Programs can not decide this, and all further work on variety depends on it. If he prefers the new melody in 5 or 6 of 6 (by chance alone this happens in 11 % of such tests), more variety is worth work. If not, stop it and keep the usual melody. For any later melody: test wrong words FIRST; it is the fastest and the clearest sign.

## 1. The question
The record says "no": the drawn melody `n` must not take the place of the present one `p`. It passes one rule of five in full. Is this "no" right, is it right for the right reasons, and is the test page fit for the owner's ear?

## 2. Seen by reading, before any number (R)
1. **Rule 2 may be too easy.** The measures compare the MEAN of ours over 33 readers with the range of SINGLE readers. The mean of the real readers is by definition always inside. And no measure looks at the text word by word. So a melody of another sentence, that does not fit at all, could pass too. The record has no such control. "1 of 66" then says only: the statistics are right.
2. **"Readers have about 6 outside by definition"** (table of 09:03) is not a fair comparison for the same reason: a mean of readers has 0.
3. **The new faults of section 5 of the record** (a statement that ends over its middle too often, a syllable over the highest 0.5 % of the readers, a small word as the highest word) have no result in the record, although they were in the rule. In the last test in the engine, `wtune` went up by 2 semitones or more at the end of 3 of 10 **statements** (log of the author, `final.log`), the present woman in 1 of 10. The record does not say this. A statement that ends like a question is what an ear hears first.
4. **All measures of section 4 use the times of the readers.** In our engine the times are ours. The range was never measured there.
5. **The control "another real reader" is one reader, and his four points are not smooth** (errors of the pitch program, other sounds at the borders). `p` is smooth. So "the judges put a real melody under ours" can also come from this. A fairer control: a second other reader, and the MEAN of all other readers of the same sex (a usual real melody).
6. The standard errors of the 88 clips take each clip as independent, but there are 33 readers.
7. The test of words used the same four noises and five recognisers as earlier work; HuBERT hears nothing in it.
8. The repair of the questions was made after the test, on ten plain questions. Other kinds (tags, "You're leaving already?", questions in a paragraph) were not asked.
9. The number of the sentence in the text is a part of the lot. So the same sentence gets another melody at another place. This is right for a paragraph, but one drawing for each sentence is a small sample.

## 3. Tests
**A. The numbers again** from the files in `data/`, with SE over readers. Order of plan, freeze and test in the history of the branch.
**B. New recordings.** 60 other clips of `test.clean` (none of the 88; other lot), the three judges: `own4`, `p`, `n`, `n2` (a second drawing, other lot), `wrong`. ARCTIC, 198 recordings: `other2` (a second other reader), `mean` (mean of the four points of all other readers of the same sex with the same syllables, at least two), `n2`.
**C. What rule 2 can see.** The same 66 measures for `x`: the real melody of ANOTHER sentence of the same reader (same kind of end mark, nearest number of syllables, stretched), and for `s`: the syllables of the real sentence in another order.
**D. In our engine, without sound.** The pitch points of the engine for all sentences of `test.clean` of 4 to 25 words (the text only): how often a statement ends with a rise of 2 semitones or more, ends over its middle, the highest syllable, the largest step, for each sentence and not only the mean; against the readers on the same sentences, measured in the same way.
**E. Questions**, 30 (`check/data/questions-check.json`): 12 plain, 12 of other kinds, 6 with a question word; from the points and from the sound (Praat). The question inside a paragraph.
**F. Wrong words.** 24 new texts and 2 paragraphs (`check/data/texts-check.json`), noises of the engine 9 and 10, room noises `people` (12 real readers) and `pink`, 0 dB; Whisper small.en, Parakeet, Zipformer, Moonshine, Canary (new). A paragraph only in the sound tests, not here.
**G. Faults.** Clicks, spikes, tones, level, peak at speeds 0.7, 1, 1.3 and pitches 0.8, 1, 1.3, also after the gain of the page; likeness to the ten ARCTIC readers in three models with my texts; the level from sentence to sentence.
**H. Other persons**: the same samples as people-live-19, on other texts, speeds and pitches than the record. The engine of people-live-20 (published with the new melody as a trial) against the tested one.
**I. The page and the clips**: page-check; the text of the page against the numbers; the same text two times; two paragraphs; 390 px. The clips against the key, their level, their length, and if a question for yes or no made two equal clips.

## 4. Rules (I keep them)
- **The "no" holds** if on my clips `n` is under `p` by 2 SE (over readers) in two of three judges, or if the words in F are worse by 2 SE for the man and for the woman.
- **"A real melody is put under `p`" holds** if `p` - `other2` is over 0 by 2 SE in UTMOS22 and SCOREQ. **It is a love of the usual melody (not of smoothness)** if `mean` is over `other` by 2 SE in the same two.
- **"`n` is under a real reader" holds** if `n2` - `other2` is under 0 by 2 SE in two of three.
- **Rule 2 shows something** if `x` or `s` is outside in 6 measures or more. If both are outside in 3 or less, "1 of 66" is no proof of a good melody.
- **New fault**: statements that go up by 2 semitones or more at the end, share for `n` over that of the readers by 2 SE; or a highest syllable over 99.5 % of the readers in more than 1 % of the sentences.
- **Questions**: for each kind, `n` not more than one question fewer than `p`.
- **Words**: the same sign and 2 SE for a person = holds for this person.
- Faults: 0.1 clicks/s more, peak after the page's gain over 1, likeness over 0.35, one other sample in an older person.
- **The page may be shown to the owner** if it works, says the truth, and I find no fault that spoils the comparison.

## 5. Forecasts (I, before any number)
| | forecast |
|---|---|
| B: `n` - `p`, UTMOS22 / SCOREQ / DistillMOS, new clips | -0.11 / -0.14 / -0.11; the "no" holds |
| `n2` - `n` | 0.00 (0.02) |
| ARCTIC: `p` - `other2`, UTMOS22 / SCOREQ | +0.06 / +0.06 |
| `mean` - `other`, UTMOS22 | +0.06: over `other`, and as high as `p` or higher |
| C: measures outside for `x` / `s` | 1 / 12 |
| D: statements that go up by 2 semitones or more at the end: readers / `p` / `n` | 10 % / 3 % / 13 % |
| E: plain questions that go up, of 12: `p` man, woman / `n` | 9, 8 / the same |
| E: other kinds: | the repair misses tags and "or", for both melodies |
| F: words, `n` - `p`, man / woman | +2.5 (1.5) / +2.5 (1.5) points |
| G, H | no fault; peak at pitch 1.3 over 1 before the gain, under 1 after it |
| I | passes; the text of the page is right |
| chance that the "no" of the record stands | 92 % |

## 6. Log
- 12:07 UTC, **A, the numbers of the record are right** (M, `check/scripts/again.py`). Again from the files, with SE over the 33 readers: `n` - `p` UTMOS22 -0.119 (0.015), SCOREQ -0.150 (0.021), DistillMOS -0.122 (0.028). ARCTIC, SE over the ten readers: `p` - other +0.066 (0.011), +0.072 (0.015), -0.001 (0.018); `n` - other -0.068 (0.015), -0.119 (0.011), -0.106 (0.027). The order plan, freeze, test in the history of the branch is right: the freeze (09:04) is before the first number of the test (09:09).
- Same time, **C, what "1 of 66" shows** (M, `check/scripts/misfit.py`, `check/data/measures-misfit.txt`):

| melody | measures outside, of 66 | likeness with the reader, women, men |
|---|---|---|
| the readers themselves | 0 (not 6, as the table of 09:03 says) | 1 |
| `n`, and a second drawing `n2` | 1, 1 | 0.39, 0.43; 0.39, 0.41 |
| **`x`: the melody of ANOTHER sentence of the reader** | **8** | 0.21, 0.17 |
| `r` | 9 | 0.51, 0.56 |
| `p` | 18 | 0.53, 0.62 |
| `s`: the syllables of the right sentence in another order | 24 | 0.00, 0.00 |
| `h` | 27 | 0.48, 0.58 |

  By my rule (6 or more) rule 2 does show something, and `n` is really better than `x`. **But a melody of a wrong sentence is outside in fewer measures (8) than our present melody (18).** So the count says how varied a melody is, not if it fits the words. It must never be a reason by itself to take a melody. My forecast (1 and 12) was too low.
- Same time, **D, the ends of the statements in our engine** (M, 1,959 statements of `test.clean`, our own times, points of the pitch, no sound; `check/scripts/ends.py`, `place.py`, `agree.py`):

| share of the statements, % | readers (men, women) | present man, woman | new man, woman |
|---|---|---|---|
| go up by 2 semitones or more at the end | 16.9 (1.4), 25.7 (1.2) | **0.4, 1.7** | 24.9 (1.7), 29.4 (1.3) |
| go up by 4 or more | 8.2, 12.1 | 0.0, 0.0 | 9.9, 13.2 |
| end over the middle of the sentence | 10.1, 11.0 | **0.0, 0.0** | 7.9, 9.0 |

  - On the same sentences the new man goes up more often than the readers by +8.3 (2.2) points, the new woman by +3.8 (1.7). By my rule this is a **new fault**, but a small one. For the times of the readers it is not there: `n` 18.8 (1.1) %, readers 21.0 (1.1) %.
  - In 20 plain single sentences (ARCTIC), where readers nearly always end low (over the middle: 1 to 3 %), `n` ends over the middle in 7 (2.6) % (men) and 12.5 (4.0) % (women). This is the part that an ear can hear as an unfinished sentence.
  - **`n` does not know where to go up:** where the reader goes up, `n` does in 25 % (man) and 32 % (woman); where he does not, in 25 and 29 %. But real readers do not agree either: where one of the ARCTIC readers goes up, 19 % of the others do; where he does not, 15 %. So this is the free choice of a reader, not an error that a better network can take away.
  - **The present melody is worse in our engine than the record says:** not one of 1,959 statements ends over its middle, and 0.4 and 1.7 % go up. On the times of the readers it was 1 %.
  - Last sentence of a paragraph: readers go up in 21.9 (2.2) %, `n` 19.4 (2.1), `p` 1.4. So the end of a paragraph is not special for real readers, and `n` is right there.
  - The highest syllable and the largest step: `n` is over the 99.5 % of the readers in 0.0 to 0.2 % of the sentences. No fault.
- Same time, **E, questions, points of the pitch** (M). 12 plain ones: up by 2 or more: both men 12, both women 9 (three more are up by 1.6 to 1.7). 12 others: the repair works for "You're leaving already?", "Really?", a part with "if" before it, "Excuse me, ...", "..., please?", and inside a paragraph. It does not work for tags ("doesn't it?") and for "A or B?": there the new persons draw by lot. "Would you like the red one or the green one?" goes up by 6.0 and 5.2 at the end; the present ones fall, and for a choice this is right. One drawing for each, so this is an example and no share.
- 12:14 UTC, **a change of test F, before any number of it**: the six questions for yes or no have the same samples in both melodies, so they go out. For more power I add 20 texts that another assistant wrote for the work `melody-rule-20261231` (`s21` to `s36`, `l21` to `l24`): 38 texts, `check/data/texts-words.json`.
- 12:18 UTC, **E, questions from the sound** (M, Praat, noises 9 and 10; up by 2 semitones or more at the end):

| | man, present / new | woman, present / new |
|---|---|---|
| 12 plain questions for yes or no | 10 / 10 | **5 / 5** |
| 12 other kinds | 7 / 10 | 6 / 8 |
| 6 with a question word | 0 / 1 | 1 / 0 |
| 12 statements | 1 / 3 | 0 / 1 |

  The repair works: the new persons are never more than one question under the present ones. **But the woman, also the live one, goes up in only 5 of my 12 plain questions** (record: 7 of 10 on its texts; the best-check: 6 of 10). Together 18 of 32, readers about 64 to 74 %. This is a weak point of the live voice, not of the new melody.
- Same time, **G, faults** (M). 48 kHz, noises 9 and 10: clicks each second man 0.04, new 0.07; woman 0.14, new 0.11; spikes, tones and the depth between the harmonics (22.9 / 5.7 / 2.3 dB, new 22.5 / 6.0 / 2.7; woman 30.7 / 18.9 / 11.4, new 30.4 / 18.5 / 10.9) are the same. Dials: all samples finite, the level is the same to 0.5 dB. Highest sample of the new man at pitch 1.3: 1.15 (present man 0.95), 0.71 after the gain of the page (0.62), and the page has a limiter: no fault. With the 1.42 of the record it is 0.88.
- Same time, **likeness** (M, my texts, highest of ten readers in three models): new man 0.20 / 0.30 / 0.16, new woman 0.19 / **0.33** / 0.16; present 0.20 / 0.28 / 0.16 and 0.20 / 0.31 / 0.16. In 2 of 200 choices by lot of the texts the new woman is over 0.35 (record: none). Met, but the space is small.
- Same time, **H** (M, `check/scripts/same2.mjs`): 37 older persons, 63 comparisons with other texts, speeds, pitches and with two paragraphs: all samples the same. The new persons have the same times of the sounds as the present ones, and the same text gives the same samples two times. `new-voice.js` and the data of the melody in people-live-20 are the same as in this branch.
- Same time, **I, the page** (M): the build gives the same files as the author's; `page-check.mjs`: all passed at 390 px, first sound 121 to 203 ms. The numbers in its text are those of the record.
- Same time, **I, the six pairs: the key is right, but the order is not even** (M, `check/scripts/clips2.py`). Each clip is the form that the key says (r 1.000 with the engine), the level is the same to 0.1 dB, the length is the same, no tag gives it away. **But "until now" is clip a in five of the six pairs.** A person who likes the second clip a little more, or who sees the row, gives a false result of 5 to 1. I made the same clips with an even order, 3 and 3: `check/clips/`, key `check/data/clips-key-even.json`. Use these.
- 12:49 UTC, **B, 60 other clips of `test.clean`, UTMOS22** (M, 30 readers, SE over the readers): `n` - `p` -0.126 (0.022), second drawing `n2` - `p` -0.086 (0.023); `p` - `own4` -0.100 (0.027), wrong sentence -0.708 (0.041). The same loss as in the record. In questions for yes or no there is no loss (0.005 (0.053), before the repair); in all other kinds there is.
- 13:07 UTC, **B, the other two judges on the 60 new clips** (M): `n` - `p` SCOREQ -0.124 (0.026), DistillMOS -0.097 (0.034); `n2` - `p` -0.116 (0.029), -0.123 (0.033); `n` - `n2` -0.008 (0.026), +0.026 (0.030). So the loss does not come from one bad lot.
- 13:26 UTC, **F, the loss of clear words is real, and larger than the record says** (M; 38 new texts, 436 words, noises `people` (12 real readers) and `pink` at 0 dB, two noises of the engine, five recognisers with Canary new; `check/data/heard-new.json`). Wrong words, %:

| | present | new | new less present | in the record |
|---|---|---|---|---|
| man | 44.5 | 55.5 | **+11.0 (2.1)** | +3.7 (1.4) |
| woman | 48.4 | 54.2 | **+5.9 (1.6)** | +3.7 (1.0) |

  Each of the five recognisers and both noises say the same (+3.7 to +13.2). My 18 texts: +10.3 (4.2), +4.1 (2.6); the 20 of the other assistant: +11.6 (2.0), +7.3 (2.0). Without noise there is no loss: +0.0 (0.2) and +0.1 (0.1).
- 13:28 UTC, **why? One more test, forecast before the numbers.** The record says that a usual melody helps to find the words (I, not tested). But the levels of the vowels follow from the pitch, so they change too (M: 2.1 dB for the man, 1.7 for the woman, root mean square; the spread is the same). `tunel`: the new melody with the levels of the usual one. `read`: the network of the readers alone, without the older half (its small chance in the style stays). *Forecast (I):* `tunel` as `tune`, not more than 2 points better; `read` +3 points against `both`.
- 13:55 UTC, **B, ARCTIC, UTMOS22** (M, 198 recordings; SE over the ten readers): `p` less a second other reader +0.074 (0.011) (the first: +0.066 (0.011)). **The mean of three or four real readers, `mean`:** +0.052 (0.012) and +0.060 (0.007) over one real reader, -0.022 (0.010) under the reader's own, and equal to `p` (-0.014 (0.013)). So the judge does not like our smooth lines more than people; **it likes the usual melody, and our present one is already as good for it as the mean of real readers.** In plain sentences there is nothing to win for `p` in this judge. The second drawing `n2` less the second other reader: -0.037 (0.009); `n`: -0.060 (0.013).
- 14:29 UTC, **why the words are lost: the melody itself, not the levels** (M, the same 38 texts). Less the present melody: `tunel` (new melody, levels of the usual one) +9.6 (1.9) for the man, +5.6 (1.5) for the woman. So the levels are only 1.4 (0.5) of the 11.0 points, and nothing for the woman. `read` (readers' network alone, no older half): +3.8 (1.1) and +1.5 (1.0). As I had forecast. So the order is: the more usual the melody, the fewer wrong words (`p`, then `r`, then `n`). That programs lose words is M; that people do is N. **A warning for the next work:** each step from `p` to more variety can cost words. Test this first, before the judges of opinion.
- 15:00 UTC, **B, ARCTIC, SCOREQ and DistillMOS** (M, SE over the ten readers): `p` less the second reader +0.082 (0.017), +0.018 (0.021); `mean` less one reader +0.065 (0.013) and +0.075 (0.010), +0.019 (0.008) and +0.038 (0.019); `mean` less `p` -0.007 (0.012), +0.020 (0.020); `n2` less the second reader -0.078 (0.017), -0.068 (0.019); `n` -0.109 (0.014), -0.087 (0.026). A limit: `mean` was made as wide as one reader again, as all other melodies here.
- **My forecasts:** right for the judges, `mean`, the ends of statements of the present man (3 %: it is 0.4 %, too high), the levels and `read`. Wrong: the loss of words (I said +2.5, it is +11.0 and +5.9); a wrong sentence is outside in 8 measures (I said 1); the woman's plain questions (I said 8 of 12, it is 5 from the sound).
