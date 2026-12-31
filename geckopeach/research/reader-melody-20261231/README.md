# A more natural melody from many real readers (started 31 December 2026, 07:12 UTC)

Branch `wip/geckospeach-melody` = `wip/geckospeach-best-check` + master. Start: the live engine `snapshots/people-live-19/engine/` with `manboth` and `womanclear`. Marks: M measured, R read, I inferred, N not tested.
**No person has judged this. Only the owner's ear decides; a computer score never proves a good voice.**
Sections 1 to 6 were written and pushed at 07:25 UTC, before any number of this work.

## 1. Questions
1. In which measure is our melody outside the range of many real readers?
2. Can one or two small changes of the network, its inputs or its way of drawing chance bring it inside?
3. Does the new melody lose less than the present one inside recordings of real people, and does it keep the words and the ends of questions in our engine?

Names: `r` = only the network from readers (as `mansharp`); `p` = present, the middle of `r` and the older melody that learned from a synthetic voice (`melody: 0.5`), but in yes-or-no questions only `r`; `h` = only the older melody; `n` = new.

## 2. Data
LibriTTS (CC BY 4.0, H. Zen and others, 2019), numbers only: words, times of the sounds (Montreal Forced Aligner, https://github.com/kan-bayashi/LibriTTSLabel), pitch and level each 10 ms.
- `train.clean.100`, all sentences (the work of 30 December used 10,493 sentences of the same part): learning only.
- `dev.clean`: the only place where I choose.
- `test.clean`: one test at the end, and the recordings of the fair test.
- CMU ARCTIC, ten readers, 20 same sentences: likeness of the curves at the end, and the control "melody of another real person". An older check used them for `r` and `p`; they are not in the learning.
- How usual words are and with which words they stand: Common Voice sentences (CC0) and the texts of `train.clean.100`.

## 3. The fair test
Recordings of readers of `test.clean`, women and men, texts chosen by a rule on the text: statements, yes-or-no questions, questions with a question word, lists, paragraphs. Tool: WORLD; only the pitch changes. **The melody is made for the times of this reader** (the times go into the network), so no time warping of our curve is necessary. Each melody gets the middle and the spread of the reader over all his texts; voice on and off stay as in the recording.

| name | melody | what for |
|---|---|---|
| `own` | the reader's own pitch | upper control |
| `own4` | his own pitch, only four points in each syllable, straight lines | what our form of a melody can reach |
| `warp` | his own pitch, moved in time (up to 60 ms, slow changes) | the cost of small errors of time |
| `other` | another real reader of the same sentence (ARCTIC only) | a real melody that was not made for this recording: **no model can be asked for more** |
| `r`, `p`, `h`, `n` | see section 1 | |
| `wrong` | the pitch of another sentence of the reader, made as long | lower control |
| `flat` | the middle pitch, with 10 % of the movement | lower control |

Judges: UTMOS22, SCOREQ, DistillMOS, DNSMOS P.808 (NISQA-TTS in the table only). **A judge counts only if it puts `own4` over `wrong` and over `flat` by 2 standard errors** in this test. In ARCTIC I also look if it puts `other` over `wrong`.

**A second judge that learned only from real people** (new): a small network hears a melody and sees the text; it learned to tell the melody of this sentence from the melody of another sentence of the same reader (`train.clean.100`). It never saw a synthetic voice. It counts if it is right in more than 80 % of the pairs of `test.clean`. A limit: it hears if the melody fits the text, not if it is beautiful; a too usual melody can get more points than a real one.

## 4. Measures without judges
For each reader, with the times of the reader, over his sentences; range = 5 to 95 % of the readers of the same sex with 20 sentences or more. All readers get the same width.
Likeness with the reader (r over syllables); spread in a sentence; movement inside a syllable; strong less other syllables; step from syllable to syllable; last syllable of statements (height, movement); yes-or-no questions (height and movement of the last syllable, share that goes up); question words; commas (last syllable before it: height, movement; the step after it); height from sentence to sentence, step to the next one; likeness of the tune of one sentence with another; in paragraphs of 3 sentences or more: height of the first and the last sentence against the middle ones, fall at the end of the last one against the others.

## 5. Rules (I keep them)
`n` **is good if, in the one test at the end:**
1. in the recordings of `test.clean` it is over `p` by 2 standard errors in two or more of the judges that count (the fit judge of section 3 is one of them), and under `p` by 2 standard errors in none;
2. it has fewer measures of section 4 outside the range than `p`, and none outside that is inside for `p` by more than a tenth of the width of the range;
3. likeness with ARCTIC readers: not under `p` by more than 0.02, and over `r` by 0.02 (mean of women and men);
4. questions for yes or no: the share that goes up is within 2 standard errors of the readers, in the engine too;
5. in our engine: wrong words in noise at 0 dB not over 1 point more than `p`; likeness to each of the ten ARCTIC readers 0.35 or less in three models; no judge that counts under `p` by more than 0.05.
A new fault: a statement that ends over its middle more often than readers do; a syllable over the highest 0.5 % of the readers; a small word as the highest word more often than in readers; clicks; samples that are not finite.
If 1 fails and all others are met, the new melody is an option for the owner's ear and the result is "not shown by programs". If 3, 4 or 5 fails: no.
The judges in our own engine do not decide more than point 5, because they learned from synthetic voices and rewarded a fault (questions that do not go up).

## 6. Forecasts (I, before any number)
| | forecast |
|---|---|
| what is outside for `r` | tune of one sentence too like the next; too little movement inside a syllable; the paragraph: no higher start and no lower end; commas too like each other |
| what is outside for `p` | the same, more; spread too small; last syllable of statements too low |
| `own4` - `own`, UTMOS22 | -0.01 |
| `other` - `own` (ARCTIC), UTMOS22 | -0.03 |
| `r` - `own4` / `p` - `own4`, UTMOS22 | -0.05 / -0.05 |
| `wrong` - `own4` / `flat` - `own4`, UTMOS22 | -0.15 / -0.25 |
| the judges that count | UTMOS22 and SCOREQ yes, DistillMOS probably, DNSMOS no |
| fit judge: right pairs | 88 % |
| explained part of the melody inside a sentence, other readers, style from the text: today, three times the data, plus words and place | 0.32, 0.35, 0.38 |
| likeness with a reader of ARCTIC: `r` 0.68, `n` | 0.72 |
| `n` - `p` in recordings, UTMOS22 | +0.015 (0.01): so point 1 is met only with the fit judge and one more |
| chance that all points are met | 30 % |

## 7. Log
