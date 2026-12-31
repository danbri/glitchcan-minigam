# A more natural melody from many real readers (started 31 December 2026, 07:12 UTC)

Branch `wip/geckospeach-melody` = `wip/geckospeach-best-check` + master. Start: the live engine `snapshots/people-live-19/engine/` with `manboth` and `womanclear`. Marks: M measured, R read, I inferred, N not tested.
**No person has judged this. Only the owner's ear decides; a computer score never proves a good voice.**
Sections 1 to 6 were written and pushed at 07:22 UTC, before any number of this work.

## Results in short (31 December, 11:20 UTC)
**The answer is no: the new melody must not take the place of the present one.** It varies as real readers do, but it is less often the melody that fits. It is ready as a test page, if the owner wants to hear it. Until then the live voices keep their melody.

What was wrong with our melody (M, 33 readers of `test.clean`, 66 measures): the present one (`p`) is outside the range of the readers in 18, the network of the readers alone (`r`) in 9. **Each sentence is the same slide:** the top at the start, a large step up after each comma, a deep fall at the end; only 1 to 2 % of the statements end over their middle (readers 12 %; these two on `dev.clean`). The older Kokoro half makes this worse. Yes-or-no questions, spread, strong words and movement inside a syllable are in the range. Real readers do little at the start and at the end of a paragraph.

What I made: `n`, a network of 244 readers that learned how they differ, and draws one reading (persons `mantune`, `womantune`; 0.2 MB more).

| the five rules of section 5 | result of the one last test (M) | |
|---|---|---|
| 1. recordings, 88 clips of 33 readers, `n` less `p` | UTMOS22 **-0.119 (0.016)**, SCOREQ **-0.150 (0.027)**, DistillMOS **-0.122 (0.027)** | not met |
| 2. measures outside the range of the readers | 1 of 66 (`p` 18) | met |
| 3. likeness with ten readers on 20 plain sentences | 0.52; `p` 0.72; readers with each other 0.73 | not met |
| 4. yes-or-no questions go up | man 61 % (readers 62), woman 48 % (68); in the engine 3 and 4 of 10 (present 8 and 6) | not met; repaired after the test |
| 5. wrong words in noise at 0 dB | man **+3.7 (1.4)** points, woman **+3.7 (1.0)** | not met |
| 5. likeness to each ARCTIC reader | 0.33 or less | met |
| 5. opinion in our engine, UTMOS22, SCOREQ | man -0.048 (0.015), -0.047 (0.033); woman -0.099 (0.023), -0.124 (0.024) | not met (woman) |

For the new melody: a small network can tell `p` from a real reader in 96.5 %, `n` in 62 % (50 % = it cannot). Its fit with the text is that of a real reader (-0.2 and -0.6 of a distance of 8 to 12).

**What the numbers can not show.** UTMOS22 also puts the melody of **another real reader** under ours (`p` is 0.066 (0.009) over it, 198 recordings of ARCTIC). SCOREQ does the same: 0.071 (0.015). So a small loss in them is no proof against a melody. **But `n` is also under the melody of the other real reader:** UTMOS22 -0.068 (0.013), SCOREQ -0.119 (0.017), DistillMOS -0.106 (0.020). This is the fair comparison, and it says that `n` is not yet as good as a real melody that was made for another recording. The wrong words, that no judge of opinion gives, say the same. No person has heard it.

**What I would do next (I).** Not more chance and not more of these inputs (they gave nothing). (1) Let the owner hear the six pairs: they show if more variety is worth anything. (2) If yes: a network that understands the text better. The likeness with one reader stops near 0.6 for all our networks (`r`, `p`, `n` with little chance); inputs from a small language model at the time of learning, and all of LibriTTS (`train.clean.360`, 900 readers more, about 5 hours of two threads for data and learning, from the times of this work, I) are the two things to try. (3) The small repair that needs no new network: less fall at the end and a smaller step after a comma in `p`, by rule, to the middle of the readers. N.

Ready: the page (`bash scripts/page.sh <empty folder> data/engine`, all tests passed), six pairs of clips (`clips/`, key in `data/clips-key.json`), the engine option `tune: true` (`scripts/engine.py`; 37 older persons give the same samples).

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
- 07:27 UTC, **where our melody is outside the range of real readers** (M, `dev.clean`, 19 women and 16 men with 20 sentences or more, 5,611 sentences, the times of the readers; all numbers `data/measures-dev-today.txt`). Semitones; readers: 5 %, middle, 95 %.

| | women: `r`, `p`, `h` | readers | men: `r`, `p`, `h` | readers |
|---|---|---|---|---|
| statement: last syllable less the mean | -3.8, **-5.9**, -6.8 | -3.9, -3.0, -1.7 | -3.6, **-5.0**, -5.6 | -3.8, -3.2, -1.3 |
| fall inside this last syllable | -2.7, **-4.9**, -6.1 | -2.8, -1.3, -0.2 | -3.5, **-5.5**, -6.7 | -3.7, -2.5, -1.1 |
| statements that end over their mean, % | **1.8, 0.7**, 1.6 | 2, 12, 23 | 3.9, **2.4**, 2.8 | 3, 12, 27 |
| place of the highest syllable (0 start, 1 end) | 0.20, **0.14**, 0.13 | 0.17, 0.27, 0.32 | **0.22**, 0.24, 0.31 | 0.23, 0.28, 0.42 |
| step up after a comma | **3.4, 3.9**, 3.7 | 1.4, 2.4, 3.3 | 3.7, 4.5, 4.5 | -0.5, 1.9, 5.2 |
| from the end of a sentence to the start of the next | 5.4, **6.8**, 7.1 | 2.4, 4.1, 6.2 | 5.5, 6.4, 6.3 | 2.4, 3.7, 6.6 |
| height from sentence to sentence, SD | 1.2, **0.9**, 0.7 | 0.9, 1.7, 2.2 | 1.3, **0.9**, 0.5 | 0.9, 1.6, 2.3 |
| tune of one statement like another, r | 0.39, **0.51**, 0.49 | 0.16, 0.27, 0.49 | **0.33, 0.38**, 0.35 | 0.11, 0.19, 0.29 |
| measures outside the range (of 33) | 3, **9**, 13 | | 3, **10**, 12 | |
| likeness with the reader, r | 0.56, 0.59, 0.54 | | 0.52, 0.58, 0.56 | |

  Read: **each sentence of ours is the same slide:** the top at the start, a big step up after each comma, a deep fall at the end. Real readers have their top later, reset less, and 12 % of their statements end over the middle. The present middle with the older melody makes most of this worse than the network of the readers alone; its likeness is higher only because it has less chance in it (I). Yes-or-no questions are right in `r` and `p` (63 % and 61 to 67 % go up; readers 57 and 55 %).
  Movement inside a syllable, spread, strong words: inside the range. So my forecast (too little movement) was wrong.
  **Paragraphs:** the readers do much less than the usual rule says. First sentence of a paragraph (3 sentences or more) against the middle ones: 0.0 semitones for the whole sentence, +0.4 to +0.5 for its first four syllables; the end of the last sentence -0.1 (women) and -0.7 (men). `r` has +0.1 and +0.5; +0.1 and -0.4.
- **The reason (I, from the code):** the network learned a mean over readers, with four numbers for the style of a sentence and one for each strong word. What these numbers do not say is lost; then `width: 1.3` makes the rest wider, and the rest is the common slide. So the repair is in the way of drawing chance: a network that learns how readers **differ** (a distribution for each syllable, that knows the syllables before it), and draws one reading. Two changes: (1) this way of drawing, (2) more inputs (`reader-melody.js`: kind of question or list, place of the last strong word, how usual a word is, what kind of word, said before in the paragraph, first and last sentence of the paragraph).
- **One more measure, added now, before its numbers:** how well a small network can tell a melody from that of a real reader (it learns from `train.clean.100` and the melodies of `r`, `p`, `h` or `n` for the same times; test on `test.clean`; 50 % = it cannot tell). *Forecast (I):* `r` 80 %, `p` 85 %, `h` 90 %, `n` 65 %.
- 07:57 UTC, **how I choose on `dev.clean`, written before the first number of the new network:** chance in the level T 0.6, 0.8 or 1; chance inside a syllable T1 0.5, 0.8 or 1; one reading, or the middle one or the most probable one of 9. Rule: the fewest measures outside the range (women and men together, at three seeds); if there is a tie within 1, the higher likeness with the reader. The judges of sound do not take part in the choice. *Forecast:* T 0.8, T1 0.8, the middle one of 9; 2 to 4 measures outside; likeness 0.50 (less than `p`, because there is more chance in it; the best possible value of a drawing is that of one reader with another).
- Texts for the last test in the engine: `data/texts-final.json` (30), for the clips `data/texts-clips.json` (6). Written before the network was ready. No sentence is in another text of this project; at most 5 words in a row are equal.
- A fault of mine at 07:45 UTC: I stopped a queued job of the best-check agent (`j2.sh`) because my command looked for a file name that two jobs had. No file was lost. I told the coordinator which steps must run again.
- 08:14 UTC, **the fit judge works, but it must not count as "higher is better"** (M, `dev.clean`; it learned from `train.clean.100` in 9 minutes). It finds the right one of two real melodies in 96.9 % of the pairs (forecast 88 %). But it gives our too usual melodies more than the real ones: real 4.0 (women) and 4.8 (men), `r` 6.4 and 6.8, `p` 6.6 and 7.5, `h` 5.7 and 7.3, wrong sentence -4.1 and -4.6. So the limit that I wrote in section 3 is real. **Change of rule 1, before any number of `n`:** the fit judge does not count among the judges. It is only a guard: `n` must be over the wrong sentence by 80 % of the way from wrong to real, or more. This makes rule 1 harder for `n`: it now needs two judges of sound.
- The measure "can a small network tell it from a real reader" learns on `dev.clean` (there I have `r`, `p`, `h`) and is asked on `test.clean`. Same number of steps for each melody.
- 09:03 UTC, **the network and the choice** (M, `dev.clean`; all lines in `data/choice-dev.txt`). Learned in 32 minutes on two threads: 32,460 sentences, 244 readers of `train.clean.100`, questions five times in each pass (a first trial of 5 minutes had only 19 and 27 % of the yes-or-no questions going up). By the rule of 07:57: chance T 1, T1 1, the middle one of 9 readings.

| | measures outside the range, of 66 | likeness with the reader, women, men | yes-or-no questions that go up | statements that end over the mean | tune of one statement like another |
|---|---|---|---|---|---|
| readers | (about 6 by definition) | | 57, 55 % | 12, 12 % | 0.27, 0.19 |
| `r` | 6 | 0.56, 0.52 | 63, 67 % | 1.8, 3.9 % | 0.39, 0.33 |
| `p` | 19 | 0.59, 0.58 | 63, 61 % | 0.7, 2.4 % | 0.51, 0.38 |
| **`n` (chosen)** | **1.3** | 0.43, 0.40 | 52, 50 % | 9.0, 8.5 % | 0.25, 0.25 |
| `n`, one reading, T 0.8, T1 1 | 3.7 | 0.48, 0.46 | 55, 50 % | 5.0, 5.4 % | 0.34, 0.33 |
| `n`, the one of 9 most like the others, T 0.8 | 17 | 0.58, 0.53 | 65, 53 % | 0.8, 0.6 % | 0.49, 0.48 |

  Read: **two goals pull against each other.** A melody that is likely to be near to any reader is the usual slide, and it is outside the range in many measures. A melody that varies as readers do is less like one given reader. My forecast (T 0.8, 2 to 4 outside, likeness 0.50) was a little careful.
- **Risk for rule 1 (I):** the judges may like the usual slide more. On the recordings of `dev.clean` (58 clips, M; UTMOS22, SCOREQ, DistillMOS): `p` less own4 -0.066 (0.024), -0.121 (0.033), -0.063 (0.029); `r` -0.143, -0.192, -0.100; and `h`, that is outside the range in 25 measures, loses not more than `p`: -0.062, -0.125, -0.015. The controls are right: wrong sentence -0.67, -0.95, -0.22; flat -0.36, -0.57, -0.31. DNSMOS does not count (wrong -0.009). So I ask the control `other` in ARCTIC: if the judges put the melody of another REAL reader under `p`, then they do not measure what we want.
- **Now frozen** (`data/engine/`). Forecast for the last test (I): in recordings `n` - `p` UTMOS22 -0.08, SCOREQ -0.09; rule 1 fails; measures 3 outside; likeness in ARCTIC `n` 0.55, so rule 3 fails; tell: `n` 58 %; `other` - `p` in UTMOS22 -0.05.
- 09:12 UTC, **last test, part 1: no sound, no judge** (M; `test.clean`, 17 women and 16 men; ARCTIC; files `data/measures-test.txt`, `likeness-arctic.txt`, `fit-test.txt`).

| | readers | `r` | `p` | `h` | `n` |
|---|---|---|---|---|---|
| measures outside the range, women + men, of 66 | | 9 | 18 | 27 | **1** |
| yes-or-no questions that go up, women / men, % | 68 (4) / 62 (6) | 72 / 70 | 64 / 73 | 7 / 3 | **48 (4)** / 61 (6) |
| question words that go up, % | 31 / 21 | 15 / 8 | 14 / 0 | 12 / 0 | 22 / 18 |
| fit with the text, less the real melody | 0 | +2.2 / +2.5 | +2.4 / +3.2 | +1.5 / +2.9 | **-0.2 / -0.6** |
| likeness with the ten readers of ARCTIC, women / men | 0.76 / 0.70 | 0.69 / 0.69 | 0.69 / 0.76 | 0.61 / 0.75 | **0.49 / 0.55** |

  Rule 2: met. **Rule 3: not met** (0.52 against 0.72 for `p`). **Rule 4: not met for the woman** (48 % against 68 % of the readers, difference 20, standard error 5.7; the man is right). So by my rule the answer is **no**: this melody must not take the place of the present one.
  Why rule 3 fails (I): the ten readers of ARCTIC read single plain sentences, all in nearly the same way. The readers of LibriTTS read stories, each in his own way, and the network draws from all these ways. In 20 plain sentences it is therefore less like a reader than two readers are like each other. The network does not know which way of reading is right for a single plain sentence.
- 09:35 UTC, **can a small network tell the melody from that of a real reader?** (M; learned 4 minutes for each on `dev.clean`, asked on `test.clean`; 50 % = it cannot): `n` **62 %**, `p` 96.5 %, `r` 96.6 %, `h` 98.7 % (forecast 65, 85, 80, 90). In pairs of the same text: `n` 71 %, the others over 99 %. Limit: a part of this can come from the fine shape inside the syllable (ours is very smooth), not from the tune.
- 09:36 UTC, **UTMOS22 puts the melody of a real reader UNDER ours** (M; ARCTIC, 198 recordings, 10 readers, 20 sentences, standard error over the sentences; `scripts/other.py`). Less `own4`: another real reader -0.074 (0.007), `r` -0.021 (0.011), `p` -0.008 (0.009), wrong sentence -0.726 (0.026). So `p` less a real reader is **+0.066 (0.009)**. This judge knows a wrong melody from a right one, but between right ones it likes the usual one. **It cannot say that a melody is more like a person.** A limit of this control: the four points of the other reader are laid on the times of this one, so small errors of time can be in it.
- 09:20 UTC, **in our engine** (M). Ends of ten yes-or-no questions (texts of the best-check): up by 2 semitones or more: `manboth` 8, new man **3**, `womanclear` 6, new woman **4**. Rule 4 is not met here also. **Changed after the last test:** in a question for yes or no the new persons keep the melody of `reading`, as the live voices do. On ten new questions: 9 and 9 of 10 (men), 7 and 7 (women); all other texts have the same samples as in the test.
- Clicks, spikes, tones, depth between the harmonics: no difference (`both` 0.056, new 0.040 clicks each second; women 0.093, 0.071). Likeness to the ten readers of ARCTIC (highest of ten, three models): new man 0.22, 0.30, 0.18; new woman 0.17, 0.33, 0.13; none of 200 random choices over 0.35. 37 older persons: the same samples in 106 comparisons. 198 odd cases (speed, pitch, sample rate, short words): all finite.
- Highest sample at the pitch dial 1.3: man 1.42 (until now 1.13), before the gain of the page. At pitch 1: 0.86 (0.78).
- The page: `bash scripts/page.sh <empty folder> data/engine`; `page-check.mjs`: all passed (390 px, first sound 130 to 165 ms).
- 11:18 UTC, **last test, part 2: the judges** (M; `data/opinion-*.json`; 88 recordings, standard error over the clips).

| less `own4` | UTMOS22 | SCOREQ | DistillMOS |
|---|---|---|---|
| `p` | -0.080 (0.019) | -0.145 (0.030) | +0.010 (0.024) |
| `r` | -0.129 (0.023) | -0.210 (0.034) | -0.029 (0.028) |
| `n` | -0.199 (0.022) | -0.295 (0.034) | -0.112 (0.028) |
| `flat` | -0.319 (0.023) | -0.515 (0.033) | -0.275 (0.034) |
| `wrong` | -0.673 (0.037) | -0.902 (0.049) | -0.181 (0.041) |

  The three count by the rule of section 3; DNSMOS does not. In each kind of text (statements, lists, questions, paragraphs) `n` is under `p` in UTMOS22; paragraphs -0.133 (0.027). My forecast was -0.08 and -0.09: the loss is larger.
- 11:55 UTC, **the fairest control: another real reader** (M; ARCTIC, 198 recordings, standard error over 20 sentences).

| | UTMOS22 | SCOREQ | DistillMOS |
|---|---|---|---|
| another real reader less `own4` | -0.074 (0.007) | -0.109 (0.009) | -0.038 (0.012) |
| `p` less another real reader | **+0.066 (0.009)** | **+0.071 (0.015)** | -0.001 (0.018) |
| `n` less another real reader | **-0.068 (0.013)** | **-0.119 (0.017)** | **-0.106 (0.020)** |

  Read: two judges like the usual melody of `p` more than a real one, so they can not lead us past `p`. DistillMOS puts `p` equal to a real reader. All three put `n` under a real reader.
- 10:20 UTC, **which of the two changes helps?** (M; three more runs of 10 minutes each, other readers of `dev.clean`, minus ln p for each syllable, less is better): all inputs 1.082 (6,441 steps); **without** word kinds, how usual a word is, place in the paragraph and kind of question 1.064 (7,809 steps); without the syllable before 1.571 (6,152 steps). The numbers of steps differ because the machine was busy, so the first two are equal. So change 1 (the way of drawing, with a memory of the syllables before) does all the work, and **change 2 (more inputs) gives no gain that can be seen**. Forecast wrong (I had expected 0.03 of explained melody from words and place). All learning together: about 100 minutes on two threads.
- 10:42 UTC, **wrong words in noise at 0 dB: the new melody makes both voices less clear** (M; 26 new texts, 269 words, five recognisers, four noises, two noises of the engine; `data/heard-final.json`). Man 39.1 % to 42.8 %: **+3.7 (1.4)** points; woman 40.1 % to 43.8 %: **+3.7 (1.0)**. Without the yes-or-no questions, where the melody is repaired now: +4.4 (1.6) and +3.7 (1.2). Four of the five recognisers say the same (HuBERT hears nearly nothing in this noise). Without noise: +0.3 (0.4) and +0.6 (0.5). **Rule 5 is not met.** Reason (I): a listener, also a program, uses the usual melody to find the words; an unusual one does not help him. Only the melody differs in these forms. N: if people lose words too.
