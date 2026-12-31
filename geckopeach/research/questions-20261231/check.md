# Independent check of the repaired questions (started 31 December 2026, 16:45 UTC)

Object: branch `wip/geckospeach-ask`, commit adab74bd3, [README.md](README.md). Branch of this check: `wip/geckospeach-ask-check`. Marks: M measured, R read, I inferred, N not tested. I had read the record and its tables of numbers before I wrote this. My texts were written after that, but before any sound or number of them.
**No person has judged this. Only the owner's ear decides.**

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
