# Independent check of the repaired questions (started 31 December 2026, 16:45 UTC)

Object: branch `wip/geckospeach-ask`, commit adab74bd3, [README.md](README.md). Branch of this check: `wip/geckospeach-ask-check`. Marks: M measured, R read, I inferred, N not tested. I had read the record and its tables of numbers before I wrote this. My texts were written after that, but before any sound or number of them.
**No person has judged this. Only the owner's ear decides.**

## Results in short
**Publish as a trial, after three small changes on the page.** The engine needs no change for a trial. Six of my seven rules are met; the seventh (the page says nothing false) is not met yet.
**Change first:** (1) the example "Really? You sold the car?" -> "You sold the car?"; (2) "in only about half of such questions" -> "in about two of three such questions, and often only a little"; (3) "a little more often than readers" -> "more often than readers: in almost all such questions; readers in about 3 of 4".

| claim | result |
|---|---|
| 1. Readers: 76 % go up, about 6.5 semitones | **holds**, also with 44 other readers and another pitch program (77 %) |
| 1. Women and men are equal | **holds in part**: in the author's data; not in my other readers (89 and 61 %) |
| 1. Low, then up; tags, choices, question words | not checked again (N) |
| 2. Why she missed | **holds** (counted again from the tables) |
| 3. "The rises differ" in size | **holds**: SD 2.7 and 2.2 (readers 4.0) |
| 4. The repaired persons go up more often and further | **holds**: my 25 texts, 24 of 25 each, before 19 of 25; middle size 5.8 and 6.1, before 3.2 and 3.6 |
| 4. "89 %, readers 76 %" | **holds in part**: with my texts 40 of 43 (93 %), 2.4 SE over the readers. The author's upper limit was met only because 18 texts are few |
| 4. Choices, question words, statements: same samples | **holds**, also beside a repaired question in a paragraph |
| 4. Tags go up in about 7 of 10 | **holds**: 3 of 6 each on my texts, with the author's 13 and 14 of 18 (72 and 78 %) |
| 4. Older persons: same samples | **holds** (43 persons, other texts) |
| 4. Likeness 0.35 or less | **holds**: woman 0.25, 0.33, 0.20 at most, man 0.21, 0.28, 0.18 |
| 4. Clicks | **holds** |
| Not met: words of the woman, by one word | on my 72 texts no loss: woman 0 real errors before and after, man 1 and 1 |
| Weak point: "Yes?" of the woman is softer | **holds in part**: also "Ready?", "And you?" (woman) and "Me?" (man), 4 to 6 dB |
| 5. The page works | **holds**; its text and one example must change |
| Opinion programs, 234 sounds at all sample rates | not checked again (N) |

## 1. Questions
- A. Do the numbers for the readers hold, with my own pitch program and with OTHER readers (a part of LibriTTS that the record did not use)?
- B. Plain questions: do the two repaired persons go up more often and as far as readers, on 20 new texts and 5 with a question inside or a "not"? How many get worse than before?
- C. Does the end sound like a question, by a measure that the author did not use: a line between questions and statements of real readers, drawn from the pitch of the last part of the sentence?
- D. Strange ones: one word, long words with a late or early accent, a name at the end, a statement with a question mark, "right?", tags, choices, two questions in a row, inside a paragraph, in quotation marks.
- E. Statements, choices, question words: the same samples? Also the sentences BEFORE and AFTER a repaired question?
- F. Is a rise too large or too quick for a reader? Is there a jump in the pitch before it?
- G. Older persons, other speeds and pitches, clicks, the level of short words.
- H. Likeness, words in clear sound, on MY texts.
- I. The page as a user, and the text of the page against the numbers.
- J. Does the text of the report agree with the files?

## 2. Texts
`check/data/texts.json` (p plain, n with a question inside or "not", k long or special last words, o one or two words, v name or "please", d statement form, r "right?", g tags, c choices, w question words), `paragraphs.json`, `statements.json`. Noises 3 and 4 of the engine (the author used 5 to 9).

## 3. Measures (my own code, `check/scripts/`)
- Pitch: WORLD Harvest, not Praat. `up2`: the middle of the last 60 ms of voice less the lowest 40 ms middle of the last 0.5 s of voice (the author: Praat, last 0.3 s). `end`: the same less the middle of the sentence. "Goes up" = `up2` of 2 semitones or more.
- The line of C: from readers, four numbers (up, end, slope of the last 0.2 s of voice, place of the lowest point), questions for yes or no against statements, a linear rule. I make it from one group of readers and test it on others.
- Quick: the largest change in 50 ms of voice inside the last 0.6 s.

## 4. Rules
"Publish as a trial" if all are true: (1) B: each repaired person goes up in at least 3 more of the 25 than before OR in at least 80 %, and not over 2 SE under the readers; (2) C: more of the 25 are on the question side than before for the woman, and not fewer for the man; (3) E holds without exception; (4) F: not more than 1 in 20 rises over the highest 1 % of the readers; (5) no sound that is not finite, older persons equal; (6) H: likeness 0.35 or less in three models over all my texts, words not more than 3 wrong more; (7) the page works and says nothing false.

## 5. Forecasts (I)
| | forecast |
|---|---|
| A: other readers, plain, go up by my measure | 75 % (record 76), size 6.5 |
| B: woman before, repaired (of 25) | 14, 23 |
| B: man before, repaired | 19, 23 |
| questions of the 25 where the repaired rise is smaller than the old one by 2 or more | woman 2, man 6 |
| C: on the question side, woman before, repaired; man before, repaired; readers | 50 %, 90 %; 70 %, 90 %; 75 % |
| D: "right?", "OK?", "yes?" go up | 3 of 3 (the kind is seen as a statement form) |
| D: '"Is the water cold?" she asked' | goes up |
| D: "Is there a cup or a glass I can use?" | falls, wrongly |
| E | holds |
| F: rises over the highest 1 % of the readers | 1 of 100 |
| H: likeness of the woman, middle model | 0.34; chance that it is over 0.35: 25 % |
| H: wrong words, woman | 2 more than before |
| I | works; one small error in the text |
| the end of this check | publish as a trial: 75 % |

## 6. Log
- 16:55 UTC, **A, other readers** (M; LibriTTS `test.other` and `dev.other`, 177 plain questions of 44 readers, 354 statements; `scripts/others.py`, my measure): plain questions 77 (3) % go up, middle size of all 6.4. The share of the record (76 %) holds with other readers and another pitch program. But the sexes differ here: women 89 (3) %, men 61 (6) %. In the record they are equal (I counted its `test.clean` file again: women 76 %, men 75 %). So "women and men are equal" is not shown for all readers. My measure is easier: also 41 % of the readers' statements "go up" with it. So I give both measures for our voices.
- 16:55 UTC, **B, 25 plain questions** (M; `data/ends.txt`; mean of noises 3 and 4):

| | go up, author's measure | middle size, 25 to 75 % | go up, my measure | middle size | on the question side of the line (C) |
|---|---|---|---|---|---|
| woman until now | 19 | 3.2 (2.1 to 4.5) | 22 | 3.7 | 17 |
| **woman repaired** | **24** | 5.8 (4.5 to 8.4) | 24 | 7.9 | **25** |
| man until now | 19 | 3.6 (2.4 to 5.6) | 21 | 3.9 | 14 |
| **man repaired** | **24** | 6.1 (4.7 to 8.5) | 25 | 7.0 | **23** |

  The line of C puts 67 to 68 % of other readers' questions and 17 to 29 % of their statements on the question side, so it is a weak judge of one sentence. Smaller than before by 2 or more: woman 3 (p02, p08, p17), man 1 (p04).
  - **The live woman is not as bad as the job said.** All texts so far with the author's measure: 18 of 32, 12 of 18, 19 of 25: 49 of 75 = 65 %, readers 76 %: 1.5 SE, not a clear difference. Her clear fault is the SIZE (middle 2.6 and 3.2, readers 5.7) and the low end.
  - **The repaired persons go up in almost all.** Both sets together: 40 of 43 for each person (93 %), and one of the three others is a choice. That is 2.4 SE over the readers: over the author's own limit of 2 SE, which he met only because 18 texts are few. In the engine there is no plain question that falls. The record says 94 to 96 % in the points; the short report says only 89 %.
- 16:55 UTC, **D, strange ones** (M, author's measure, woman / man repaired, before in brackets): one or two words 8 / 8 of 8 (5 / 8); long or special last words 6 / 6 of 6 (4 / 5); a name or "please" 4 / 3 of 4 (3 / 3); statement form 4 / 4 of 4 (3 / 2); "right?", "yes?", "OK?" 3 / 3 of 3 (2 / 2); tags 3 / 3 of 6 (1 / 1); choices 1 / 0 of 4, question words 0 / 0 of 4, the same samples. In a paragraph, in quotation marks and two in a row (`data/paragraphs.txt`): of 11 sentences for yes or no without "or", 9 / 11 up (before 8 / 7).
  - Not repaired: every question with the word "or" falls, also "Is there a cup or a glass I can use?" and "Or do we need a new one?". As before. In readers about half of those with "or" go up. Not caused by this work.
  - "Are you coming, Margaret?" (man): 1.2, still flat.
- 16:55 UTC, **E** (M): 20 statements, 4 choices, 4 question words: the same samples for both. In paragraphs the melody of the sentences before and after a repaired question does not change (the same points), so no new rise.
- 16:55 UTC, **F** (M; `data/low.txt`): of 50 questions for each person no rise is over the highest 1 % of the readers, none is quicker than the quickest 1 %, no low place is under the lowest 5 %.
- 16:55 UTC, **G** (M): 43 older persons, a question and a statement each: 86 comparisons with the live folder of `master`, 0 other samples. Clicks each second: woman 0.049 (before 0.054), man 0.065 (0.056). Speed 0.7 with pitch 0.8, and 1.3 with 1.3, on the page: the rise is 7.4 and 7.0.
  - **Softer short questions are more than "Yes?".** Whole sound, new less old: woman "Yes?" -5.6 dB, "Ready?" -4.4, "And you?" -3.7; man "Me?" -6.0. So 4 of 16 sounds of one or two words, also for the man at normal pitch. The record says only "Yes?" of the woman.
  - "Doctor, is it serious?" (man): the highest sample is 1.04, before 1.00 (the T of "Doctor", 5 samples). The page has a limiter, so nothing is cut. Not new.
- 16:58 UTC, **I, the page** (M, Chromium, 390 pixels; `scripts/user.mjs`; I built it again with `page.sh`: equal to the built copy): every example with every person recorded from the output of the page; empty text, only marks, keyboard, Escape, change of person, dials, no sideways scroll, no missing file: all right. page-check: passes, first sound 140 to 204 ms.
  - **The third example works against the comparison.** "Really? You sold the car?": the end of the last sentence is LOWER with "new" (1.0 semitones over the middle) than with "until now" (3.3); the size is 3.1 against 1.6, and in the points 4.0 against 6.5. The same words alone, "You sold the car?", show the difference very well: end -5.4 until now, +2.7 new. **Change this example.**
  - **Two sentences are not right:** "Our woman went up in only about half of such questions": it is about two of three (49 of 75), and often only a little. "Our voices go up a little more often than readers": it is 40 of 43 against about 3 of 4.
- 17:05 UTC, **H, likeness of the woman** on my texts (M, noise 3; nearest of the ten readers, three models): all 72 texts 0.25, 0.33, 0.19; the 53 questions for yes or no and tags alone 0.25, 0.32, 0.20. The live woman on the same questions: 0.26, **0.35** (121 of 200 random choices of the texts are over 0.35), 0.23. So the repair makes the likeness a little smaller, as the record says.
- 17:08 UTC, **the cause, counted again from the author's tables** (M): 12 misses of 22; in 10 of them the last pitch point is 1.6 to 3.1 over the lowest of the last two syllables, "minute" 3.6 and "Norwich" 5.2 with 1.1 and 0.3 in the sound. As in the record.
- 17:43 UTC, **H, likeness of the man** (M): all texts 0.21, 0.28, 0.18; questions alone the same.
- 17:43 UTC, **H, words** (M, small Whisper, 72 texts, 480 words, noise 3; `data/words.json`): woman 2 before, 2 after; man 3 and 4. All but one of them for each man are only another spelling ("okay", "harbor", "Welch"). The real one ("shed") is there before and after. So the loss of the record ("uncle") is one word, not a general loss.
  - Whisper also writes a question mark or a full stop. It guesses from the words: also the falling choices get a mark. Only the statement forms and the single words can show something: "?" in 4 of 12 before and 6 of 12 after (woman), 5 and 5 (man). For the man "You ate the whole cake?" lost its mark: its rise ends only 0.3 over the middle. A weak measure and few texts: no clear gain for this program.
- 17:45 UTC, **J, the report against the files** (M): the tables of the report, the likeness, the words and the two built pages agree with the files.
- **My forecasts:** right: readers, goes up inside quotation marks, "or" falls wrongly, "right?" and "OK?", the page has an error in the text, E. Wrong: the woman before (I said 14 of 25, it is 19 with the author's measure and 22 with mine); smaller rises than before for the man (6, it is 1); words (2 more, it is 0); likeness (0.34, it is 0.33).
- **My faults:** my folder had 218 MB for some minutes (limit 200). My measure of "goes up" looks at 0.5 s and is too easy for a voice with small rises.
- **For later, not for this page:** a word that starts low should keep its loudness (short questions); a question with "or" that is not a choice; the height of the end is always drawn, so a plain question never falls.
**N:** iPhone, Safari, the ear of a person.
