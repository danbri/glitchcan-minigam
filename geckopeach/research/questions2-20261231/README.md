# Questions, second round: recordings, question words, short questions, "or" (started 31 December 2026, 18:00 UTC)

Branch `wip/geckospeach-ask2` = `wip/geckospeach-ask-check`. Start: the live engine `snapshots/people-live-22/engine/` of master, persons `womanask` and `manask`. Marks: M measured, R read, I inferred, N not tested. Standard errors (SE) in ( ).
**No person has judged this. Only the owner's ear decides; a computer score never proves a good voice.**
Sections 1 to 6 and all texts were written and pushed before any number of this work. I had read the records `../questions-20261231/` (with `check.md`), `../melody-rule-20261231/`, `../reader-melody-20261231/`.

## 1. Questions
- **A.** Put into recordings of real readers: does the new form (`ask`) lose less than the melody before it? And do the opinion programs like falling questions also in real readers, or only in our engine?
- **B.** Questions with a question word: what do many readers do, what do we do, where is a difference that is the same in many readers?
- **C.** Why are "Yes?", "Ready?", "And you?", "Me?" too soft, and how loud are such short questions in readers?
- **D.** Can the text say if an "or" is a choice?
- **E.** A quarter of the readers' plain questions do not go up. Does the text say which? What must our voice do?

## 2. Data
LibriTTS (CC BY 4.0, H. Zen and others, 2019), numbers only; recordings are read, measured and thrown away. To learn and choose: `train.clean.100`, `dev.clean` (and, for "or", texts of other learning parts). For the comparison at the end: `test.clean` and, if I can get its times, `test.other`. The form `ask` was learned from `train.clean.100` and `dev.clean`, so `test.clean` is new for it.
Texts of our engine: to choose, the texts of `../questions-20261231/`; for the test, `data/texts-test.json` (70 new: 22 plain, 12 of one or two words, 14 with a question word, 8 with "or" that are no choice by my reading, 6 choices, 4 tags, 4 statements with a question mark) and `data/texts-statements.json` (20).

## 3. The test inside recordings (A)
WORLD, only the pitch changes; the melody is made for the times of the reader; middle and spread of the reader (as in the earlier tests). All recordings of one plain question of `test.clean`, at most 5 of one reader. "End" = from the last strong syllable to the last one.

| name | melody |
|---|---|
| `own4` | the reader's own, four points in each syllable |
| `p` | our present melody before `ask` |
| `ask` | `p` with the new end |
| `pfall` | `p` with the end of a statement of the readers (wrong form, control) |
| `ownrise` | the reader's own melody, only the end from `ask` |
| `ownfall` | the reader's own melody, only the end of a statement |

`ownrise` and `ownfall` have the same cut in the same place. So they show what a program thinks of up and down, and nothing else. I look at them in two groups: recordings where the reader goes up (2 semitones or more at the end), and where he falls.
- **A program has the fault "likes falls"** if in the recordings where the reader went UP `ownfall` is over `ownrise` by 2 SE. It hears questions rightly if there `ownrise` is over `ownfall`, and the difference gets smaller or turns round where the reader fell.
- A second look, weaker: scores of the untouched recordings, own rising against own falling questions, less the statements of the same readers.
- **`ask` is good inside recordings** if, in the mean of the programs without this fault, `ask` less `p` is not under -0.02. If all have the fault, this test cannot decide, and I say so.

## 4. The rules for B to E
- **B:** a repair only for a measure where our mean differs from that of the readers by 0.5 semitones or more, to the same side in women and men, in `train.clean.100` and again in `dev.clean`, and where at least 70 % of the readers with 5 or more such questions are on that side of us. Then the mean error, at half size (a full repair of the slide did too much in plain sentences).
- **C:** the level of one- and two-word questions, against longer texts of the same voice, must be inside the middle 80 % of the readers and not over 2 dB under the older form (`womandrift`, `mancalm`).
- **D:** I mark each "or" question of the readers as choice or no choice by a text rule that is fixed on `train` and `dev` data and then asked on other readers. The rule is safe if readers go up in at least 60 % of its "no choice" and in at most 30 % of its "choice".
- **E:** a plain question may stay level or go up less only if its end is not under the middle of the sentence. No plain question gets the end of a statement.

## 5. Rules for success of `womanask2`, `manask2` on the new texts (noises 5 and 6, from the sound)
1. Plain questions: at least 76 - 2 SE % and at most 95 % go up by 2 or more; none ends more than 1 semitone under its middle.
2. Short ones: rule C; and at least 10 of 12 go up.
3. "or": at least 5 of the 8 that are no choice go up (if D finds a safe rule); at most 1 of 6 choices.
4. Question words: the repaired measures come nearer to the readers; all others stay. Statements: the same samples as before.
5. **Words first:** in noise at 0 dB (five recognisers, four noises, the changed texts) not over +1.0 point against `womanask` / `manask`; in clear sound not over one word more.
6. Likeness to each of the ten ARCTIC readers 0.35 or less in three models; no new clicks; finite at all speeds and pitches; older persons with the same samples.
7. A page only if the change can be heard: short questions at least 2.5 dB louder, or the end of the changed questions higher by 3 semitones or more. Opinion programs in our engine are only reported.

## 6. Forecasts (I)
| | forecast |
|---|---|
| A: recordings, plain questions / readers | about 90 / 30 |
| A: `p` less `own4`, mean of three programs | -0.12 |
| A: `ask` less `p` | -0.03: `ask` has large rises in fixed form |
| A: where the reader went up: `ownfall` less `ownrise`: UTMOS22, SCOREQ, DistillMOS | +0.05, +0.05, 0.00: UTMOS22 and SCOREQ have the fault |
| A: untouched, rising less falling | -0.05 in UTMOS22 |
| B: readers | the highest place is on the question word or the first strong word in about half; a fall to -3.5; 26 % up |
| B: us | start too high by 1, last syllable too low by 1.5; the same mean error as in statements |
| C: cause | the picture network makes a low pitch soft, 0.5 dB for each semitone; "Yes?" starts 5 semitones lower than before |
| C: readers' short questions | 1 dB under their other speech; they start at the middle or over it, not low |
| D: a rule from the text | safe for "or something", "any ... or", an "or" at the start, and words after the second part; not for the others |
| E: what the text says about falling | almost nothing (questions with "not" fall a little more) |
| chance that all rules are met | 45 % |
| chance of a page | 60 % |

## 7. Log
