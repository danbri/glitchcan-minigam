# Independent check: is a long melody training with a small language model worth it? (started 1 January 2027, 00:12 UTC)

By an assistant that did not write this work. Branch `wip/geckospeach-probe-check`. Marks: M measured, R read, I inferred, N not tested. Standard errors (SE) in ( ).
**No person has judged this. Only the owner's ear decides; a computer score never proves a good voice.**
I had read the record [README.md](README.md) with all its numbers, and all its scripts, before I wrote this. Sections 1 to 5 were written and pushed before any number of this check.

## Results in short (1 January 2027, 01:45 UTC)
**The advice "do not train" is right. But the gain of a language model is larger than the record says, and two of its reasons are weaker than they look.** No person has judged this.

| claim of the record | verdict | what I found (M, if not marked) |
|---|---|---|
| Ratio 1.062 (0.004), with the times of the reader | **holds**, a little low | 121 new readers, 123 new books, my own code: **1.079 (0.005)**, second seed 1.080. His fits with my scores: 1.061 |
| The gain does not reach 1.20 | **holds** | best number with a fair control: 1.13 |
| The same number is right for a page | **does not hold** | the page does not know the pauses of a reader. With the times of our engine: **1.114 (0.007)**; without any times 1.129 (0.007) |
| No leak | **holds in part** | no reader, no chapter. But 51 of 170 test readers read a book of the learning set: gain there 1.078, elsewhere 1.057 (0.005) |
| Control strong enough | **holds** with the reader's times | a wider look without a language model gives 1.013 (0.002), a fifth of the gain at most |
| Words in another order, more text round it: no result | **now tested** | another order keeps 23 % of the gain: it needs the sentence. Text before and after: +0.0009 (0.0005), nothing |
| "The larger model is not better, so size is not the limit" | **not shown** | the larger one ran with 8-bit numbers, the others with full ones (R) |
| Ceiling in stories 0.46 and 0.23 | **holds** | 0.464 (0.034), 0.234 (0.026); but 72 readers, not 111, and the SE is 1.6 times larger |
| Gain everywhere, most after commas, little in yes-or-no questions | **holds** | the same places |
| More data: 1.07 to 1.12 | **holds** with the reader's times | 1.034, 1.061, 1.079 for 1/4, 1/2, all; my guess 1.08 to 1.13 (I); for a page perhaps 1.10 to 1.17 (I) |
| Judges find no gain in recordings | **numbers hold, the conclusion only in part** | in the 50 statements and lists even the reader's OWN melody is only +0.018 (0.024) over `p`. There the judges can not see any better melody |
| Nobody would hear it | **not shown** | 0.6 to 0.8 semitones, 1 to 2 % of the syllables over 2 semitones: small (I) |
| Browser: 19.1 MB, 5 times heavier, first sound 15 s later | **sizes hold; "15 s later" does not have to be** | with 8,000 pieces of words about 13.6 MB (quality N); the page can speak before the model is there |
| Outputs only during learning give nothing | **not tested**, right by reason (I) | |
| "Use the time on the questions by rule" | **does not hold as advice** | rules for the end of questions were tried in 312 recordings: +0.01 (0.01), and the distance to the reader stayed at -0.16 (R) |

**My advice: do not train for 5 hours.** Reasons: (1) the gain on a page is about 11 %, not 20 %; (2) it comes from a model of 125 million numbers that a page can not load, and the small one gives half; (3) no program of ours can show that it is better, so after the training we could not say if it was worth it.
**What to do first (I, N):** one cheap listening test of the ceiling. In our own voice, the same sentence with the melody of today and with the mean melody of the ten ARCTIC readers, six blind pairs. No text program can be much better than this mean (it explains 0.62 and 0.26 of one reader). If the owner does not prefer it, no training of a melody is worth it, with or without a language model. If he does, train first the cheap part: a fit without a language model that looks at four syllables on each side already gives +26 % over today's melody on a page (0.194 to 0.246), for about 10 minutes of processor time and about 0.6 MB in 8-bit form (I). The programs give such a melody no better opinion (record: +0.002 (0.008)), so only his ear can decide that, too.

## 1. The question
The record says: a frozen language model explains only 1.06 times as much of the readers' pitch as our own inputs (limit 1.20), nobody would hear it, so do not train. Is this "no" right, for the right reasons, and is any part of it said too strongly?

## 2. Seen by reading, before any number (R)
1. **Readers and sentences do not overlap** between learning and test, by the code. The record never looked at **books**: two readers can read two chapters of the same book. A language model can know a name or a style from it. (If this leak exists, the true gain is smaller, so the "no" stays.)
2. **The test is made to find a small number, so the danger is the other way: the gain can be too SMALL.** (a) The fit sees one word, the one before and the one after, and nothing else of the language model; (b) only 192 numbers of each model are kept (57 % of the spread for the middle one); (c) the language model is not taught; (d) it reads one sentence, not the paragraph; (e) the "larger" model ran with 8-bit numbers, which can damage it, so "size is not the limit" is not shown.
3. **The times of the reader are in all arms.** His pauses and lengths tell where his phrases end. A page does not have them. So the control can be too strong: where the times come from rules, the language model could help more. Not in the limits of the record as a number.
4. **The control got harder during the work** (`m` came in after the first numbers). It is written openly, and both numbers are given. Both fail.
5. **Two controls that the job asked for have no result:** the words in another order, and the sentences before.
6. The SE draws readers again, but only one seed of the fit. SE 0.004 is then too small.
7. **Recordings.** The judges are known to like the usual melody, also more than a real reader's. So "no better opinion" can not say that a person hears nothing. And `p` is the OLD melody: the questions of the live voice were repaired by rule after it (people-live-22 and 23). So "+0.165 in questions" is the distance of an old form, and the advice "use the time on questions" stands on it.
8. **Browser.** "First sound 15 s later" is true only if the page waits. It can speak with today's melody until the model is there. 19.1 MB is not the smallest form: half of the small model is its list of 30,522 words.
9. "Outputs used only during learning give about nothing" is I. It is right for a network with the same inputs; a small text network that copies the large one is another way (the "tiny model" row).

## 3. Tests
**A. Leaks.** Readers, chapters, books (CHAPTERS.TXT of LibriSpeech), same sentences, between learning, choice and test sets. The record's own fits scored apart on readers whose books are in no learning or choice set.
**B. The main number with my own code** on **new readers and new books**: LibriTTS `train.clean.360`, readers that are in no table of this project, chapters from books that are not in `train.clean.100`, `dev.clean` or the other test sets; 60 readers or more. Only the tables with the inputs and today's networks (`rows.mjs`, `mean.py`) are shared, because they are the thing that is tested. My own: targets, reading of RoBERTa base (full numbers), the fits, the mix, the SE.
**C. Is the gain hidden by a weak fit?** Both arms with a fit that sees four syllables to each side (one layer over the neighbours, one layer out). RoBERTa with the text before and after (up to about 380 pieces of words). RoBERTa with words in another order. More numbers of the model (384).
**D. Without the reader's times** (lengths and pauses out of both arms): the nearest thing to a page that I can make.
**E. SE**: readers drawn again; books drawn again; a second seed.
**F. Ceiling** with my own code: pairs in stories; the mean of nine readers against the tenth in ARCTIC (how much can the best text melody give?); only syllables with all four points measured.
**G. Recordings**: the numbers again from the files, SE over readers; yes-or-no and question words apart; what size of difference these 88 clips can show; what is known about the questions of today's voice.
**H. Data**: my own points at 1/4, 1/2, all readers.
**I. Browser**: sizes measured; the smallest honest form of the small model.

Fits: under 90 minutes of PROCESSOR time in all, measured with the clock of the process. No training of a language model.

## 4. Rules (I keep them)
- **"Ratio 1.06" holds** if my ratio on the new readers and books is 1.03 to 1.10. **"The training is not worth it" falls** if an arm with a language model is 1.20 or more over the control that has the same kind of fit and the same company, on the new readers and books. Between 1.10 and 1.20: holds in part, the number was too small.
- **Leak**: a book leak counts if the gain on readers without shared books is smaller than the others by 2 SE.
- **Needs the sentence**: the words in another order keep less than two thirds of the gain.
- **Ceiling holds** if mine is within 0.05 (height) and 0.05 (movement).
- **"Judges find no gain" holds** if the mean of three is inside 2 SE of 0; **"nobody can hear it" can not be shown by judges**; I give the size in semitones.
- The advice on questions holds only if the distance is there for TODAY's questions, too.

## 5. Forecasts (I, before any number)
| | forecast |
|---|---|
| A: readers of the test sets whose books are in the learning set | 10 to 20 %; gain the same |
| B: ratio, new readers and books, `b+m+a+M` to `b+m+a` | 1.060 (0.006) |
| C: fit over neighbours: control / with RoBERTa | `E` +0.003 / +0.006; ratio 1.07 |
| C: text before and after | ratio +0.01 more |
| C: words in another order keep | 50 % of the gain |
| D: without the reader's times | `E` of the control 15 % lower; ratio 1.09 |
| E: SE over books | 1.3 times that over readers; seed 0.003 |
| F: stories 0.46, 0.23 / ARCTIC: nine readers on the tenth | the same / 0.60, 0.30 |
| G | judges blind for differences under 0.025; today's questions are nearer to the reader than `p` |
| H | the same bend |
| I | small model with 8,000 words, 8-bit, packed: about 9 MB with the program 12 MB |
| my chance that "do not train" falls | 5 % |

## 6. Log
- 00:17 UTC, **new readers** (M, `check/scripts/readers.py`): 4,047 recordings of 122 readers of `train.clean.360`, 123 books, 90,135 syllables. None of these readers and **none of these books** is in any table of this project.
- 00:19 UTC, **A, leaks** (M, `check/data/leaks.txt`): no reader and no chapter of the record's test sets is in the learning set. **But books are:** 10 + 25 + 16 = 51 of the 170 test readers read at least one book that is also in the learning set (other chapters, other readers). The record does not say this. `test.clean` and `dev.clean` share 107 long sentences (two readers of the same book), and in the ceiling set 2 readers and 3 chapters are also in `dev.clean`.
- 00:20 UTC, **my own targets give the same base** (M, `check/scripts/mine.py`; no script of the record). On his 170 readers: `p` 0.298, 0.102, `E` 0.200; `b+m` 0.348, 0.135, 0.241 (record 0.298, 0.100, 0.199; 0.347, 0.132, 0.240). On my 121 new readers (one has too little pitch) all is a little higher: `p` 0.318, 0.126, 0.222; `m` 0.251; `b+m` 0.267.
- 00:21 UTC, **G, the recordings again** (M, `check/scripts/recordings.py`, `check/data/recordings.txt`): all numbers of the record follow from his files. But one line that he did not draw a conclusion from changes the reading:

| less `p`, mean of three judges | all 88 | 26 questions | 12 paragraphs | 50 statements and lists |
|---|---|---|---|---|
| with the middle model | +0.003 (0.012) | +0.007 (0.021) | +0.034 (0.018) | -0.007 (0.015) |
| **the reader's OWN melody** | +0.072 (0.019) | +0.165 (0.033) | +0.094 (0.051) | **+0.018 (0.024)** |

  **In statements and lists the judges find no clear gain even for the reader's own melody** (one of the three, DistillMOS, puts it lower). So in these 50 clips they can not see any better melody, and "no gain" for the language model says nothing there. Only the questions, and perhaps the paragraphs, can show something.
- Same time, **the advice "use the time on questions by rule" was already tried** (R). `research/questions2-20261231/README.md` and its `check.md`: the repaired questions, that are in the live voice now, were put into 249 + 63 recordings. They are level with the old `p` (+0.01 (0.01), 0.00 (0.01)), and the distance to the reader stays: -0.16 (0.02) in plain questions, -0.10 (0.02) with a question word. A REAL end of another reader costs 0.07 too. For question words no repair was found. So the distance of +0.165 is real and is there today, but a part of it is the reader's own free choice, and rules for the END did not make it smaller.
- 00:22 UTC, **F, the ceiling with my own code** (M, `check/scripts/common.py`): stories 0.464 (0.034) and 0.234 (0.026), ARCTIC 0.653 (0.031) and 0.327 (0.017). The record: 0.459, 0.230; 0.620, 0.322. Only syllables with four measured points: 0.466, 0.244, so holes in the pitch are not the reason. Without the readers of `dev.clean`: 0.452, 0.235. The mean of the other readers of ARCTIC explains 0.62 of the height and 0.26 of the movement of one reader. Two small errors in the text of the record: the pairs come from **72 readers, not 111** (the others have no partner in the table), and with readers as groups the SE is about 1.6 times larger (0.034 in place of 0.019).
- 00:23 UTC, **I, the smallest form of the small model** (M for the sizes, N for the quality): 23.0 MB, packed 16.2, as in the record. 7.6 MB of the 16.2 is the list of 30,522 pieces of words. With 8,000 pieces: about 10.7 MB packed, and 13.6 MB with the program. And the page does not have to wait: it can speak with today's melody until the model is there. So "the first sound comes 15 s later" is only the worst way to build it.
- 00:31 UTC, **the fits of the record with my targets, my mix, my SE** (M, `check/scripts/his.py`, `check/data/his-fits.txt`): ratio of the middle model **1.061 (0.004)**, small 1.030, larger 1.041: the record is right. Books drawn again in place of readers: the same SE. **The book leak is there, but small:** chapters of books that are also in the learning or choice set 1.078 (0.008), all other chapters **1.057 (0.005)**. So the record is a little too kind to the language model, not too hard.
- 00:40 UTC, **a stronger control without a language model** (M, my fits, new readers and books): if the small fit also sees the inputs of four syllables on each side, the control goes from `E` 0.2723 to 0.2760, ratio 1.013 (0.002). So a little of any gain is only "a wider look". On his 170 readers 1.009 (0.001).
- 00:58 UTC, a fault of mine: the first start of the fits with the language model stopped at once (an empty part of a batch); started again at 00:52. No number was lost.
- 01:02 UTC, **B, the main number on new readers and new books** (M, `mine.py`, one seed; 121 readers, 83,846 syllables; RoBERTa with full numbers, 4 layers, 384 numbers for each word, in place of 3 layers and 192):

| arm | height | movement | `E` | ratio |
|---|---|---|---|---|
| `b+m+a` (control) | 0.374 (0.012) | 0.170 (0.009) | 0.2723 | 1 |
| `b+m+a+aN` (control that also sees four syllables on each side) | 0.379 | 0.174 | 0.2762 | 1.014 (0.001) |
| `b+m+a+M` | 0.402 (0.012) | 0.186 (0.009) | 0.2939 | **1.079 (0.005)** |
| `b+m+a+aN+M` | 0.403 | 0.187 | 0.2949 | 1.083; to its own control 1.068 |

  So the gain is a little larger than the record says (+0.022 in place of +0.015 in `E`), because more of the language model is used. It is far from 1.20. On the record's `test.clean` my ratio is 1.065 (0.007).
- 01:23 UTC, **D, WITHOUT the times of the reader the language model helps much more** (M, one seed, new readers and books): control `aT` (our inputs, lengths and pauses of the reader taken out) `E` 0.222; with the language model 0.268: **ratio 1.210 (0.011)**, gain +0.047 in place of +0.022. By the letter of my rule this is over 1.20. But this control is only one small fit that sees the text piece by piece, without the better company (`b`, `m`) of the main test; those networks need times. **So before I say anything I make this control stronger, written before its numbers:** (1) `aNT` = the fit that sees four syllables on each side, without times; (2) `q` = the melody `p` of the page with the times and pauses that OUR ENGINE makes for the same text (the real case of a page), if a tool for this is there. Then the ratio of `q+aT+aNT+MT` to `q+aT+aNT`. *Forecast (I):* 1.13 (0.01).
- 01:25 UTC, **a stronger control without the reader's times, and the real case of a page** (M; `check/scripts/page-times.mjs`, `page.py`; 121 new readers; for `q` only the 3,535 of 3,992 sentences where our engine makes the same number of syllables):

| what the program knows: only the text | `E` | ratio |
|---|---|---|
| `q` = the old melody `p` as the page makes it, with our own times | 0.194 | 0.79 |
| `q` + `aT` + `aNT` (our inputs, two small fits, no language model) | 0.246 | 1 |
| the same + RoBERTa | 0.274 | **1.114 (0.007)** |
| for comparison, all networks with the READER's times, no language model | 0.270 | 1.098 |

  The control `aT` alone was too weak (1.21). With the fair control the ratio is 1.11 to 1.13. **So on a page the language model gives about 1.5 to 2 times more than the record says (+11 % in place of +6 %), because there the program does not get the reader's pauses. It is still under 1.20.** My forecast was 1.13. The record does not say that its number is only for the times of a real reader; it says "the mix uses the times of the reader" in the limits, without the direction of the error. One warning: a part of this gain is knowledge of where a reader makes a pause. On a page it is of use only if our pauses are at these places too.
- Size, same case: the language model moves the height by 0.76 semitones and the movement by 0.84 (root mean square); 1.6 % of the syllables move by more than 2 semitones; the largest one in a sentence by 1.5 (middle sentence). From `q` to all together: 1.3, 1.6, 12 %, 2.7.
- 01:26 UTC, **C, a second seed** (M): 1.080 (0.005) after 1.079; both together 1.086. So the seed is not a problem here. **More text round the sentence, before and after** (half of the learning readers): 1.064 against 1.061 for the sentence alone, difference +0.0009 (0.0005) in `E`: nothing. This was one of the two controls without a result in the record. Also nothing in paragraphs (+0.0006 (0.0007)) and questions.
- **H, data** (M, one seed each): 1.034, 1.061, 1.079 for about 1/4, 1/2 and all readers. The steps get smaller (+0.027, +0.018). Four times the data: about 1.10, range 1.08 to 1.13 (I), with the reader's times.
- **C, where** (M, `check/data/where.txt`): three syllables after a comma +0.039 (0.003), all +0.023 (0.001), paragraphs +0.024, yes-or-no questions +0.014 (0.006), question words +0.023 (0.009), last three syllables of statements +0.024. As in the record.
- **Part of the common pitch** (M, stories): `p` 0.445, control 0.603, with the language model 0.672 (record 0.44, 0.60, 0.66). It closes 17 % of the gap.
- 01:37 UTC, **C, words in another order** (M, half of the learning readers): 1.014 (0.002) against 1.061 (0.004) for the right order. So 23 % of the gain is in the words alone, 77 % needs the sentence. Rule 2 of the record (not more than a third) is met. (The record's table of fixed word vectors keeps a third.)
- **My rules.** "Ratio 1.06" holds (1.079, inside 1.03 to 1.10). "Not worth it" falls at 1.20: the letter was met one time (1.210, without times, one small control); I did not count it, because that control does not have the same company as the main test, and I wrote this before the numbers of the stronger one. With the fair control 1.114 and 1.129: "holds in part, the number was too small". A reader who wants to be strict can say: my rule was not clear about "the same company".
- **Forecasts.** Ratio 1.060 forecast, 1.079 found. Fit over neighbours: right. Text before and after +0.01: wrong, nothing. Another order keeps 50 %: 23 %. Without times 1.09: 1.11 to 1.13. SE over books 1.3 times larger: wrong, the same. Seed: right. Ceiling: right. Books shared by 10 to 20 % of the readers: 30 %.
- **Limits.** Frozen language model only; one that learns is N, and it is the largest thing that is not known. One seed for most arms. Our engine's times are for each sentence alone. `q` is the old `p`, not the melody with the repaired questions. English stories only.
- **Cost.** All my fits: 71 minutes of processor time (`check/data/fits.txt`, and two short trials). Reading with the language model is not in this number. One program of mine was stopped by the machine for too much memory (01:17 UTC); I ran it again with less.
- **Lessons for the skill:** say if a number about pitch is made with the reader's times or with ours; put the reader's own melody into each table of judges first, because where it does not win, nothing can; look at books, not only at readers; give the control the same look and the same company before you count a ratio.
- Model and data: RoBERTa base (MIT, https://huggingface.co/Xenova/roberta-base), all-MiniLM-L6-v2 (Apache-2.0, only its size), LibriTTS (CC BY 4.0), times of LibriTTSLabel, list of chapters of LibriSpeech (https://huggingface.co/datasets/s3prl/librispeech_metadata). All files deleted after use.
