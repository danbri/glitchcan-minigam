# Independent check: is a long melody training with a small language model worth it? (started 1 January 2027, 00:12 UTC)

By an assistant that did not write this work. Branch `wip/geckospeach-probe-check`. Marks: M measured, R read, I inferred, N not tested. Standard errors (SE) in ( ).
**No person has judged this. Only the owner's ear decides; a computer score never proves a good voice.**
I had read the record [README.md](README.md) with all its numbers, and all its scripts, before I wrote this. Sections 1 to 5 were written and pushed before any number of this check.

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
