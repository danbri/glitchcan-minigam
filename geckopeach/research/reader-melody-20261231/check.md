# Independent check of the melody from many readers (started 31 December 2026, 12:05 UTC)

By an assistant that did not write this work. Branch `wip/geckospeach-melody-check`. Marks: M measured, R read, I inferred, N not tested. Standard errors (SE) in ( ).
**No person has judged these voices. Only the owner's ear decides; a computer score never proves a good voice.**
I had read the record [README.md](README.md) with all its numbers before I wrote this. Sections 1 to 5 were written and pushed before any number of this check.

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
