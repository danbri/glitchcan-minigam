# Is a long melody training with a small language model worth it? A cheap test (started 31 December 2026, 22:05 UTC)

Branch `wip/geckospeach-probe` = `wip/geckospeach-slide-check` + this folder. Marks: M measured, R read, I inferred, N not tested. Standard errors (SE) in ( ), readers as groups.
**No person has judged this. Only the owner's ear decides; a computer score never proves a good voice.**
Sections 1 to 5 were written and pushed before any number of this work.

## Results in short (1 January 2027)
**Advice: do NOT do the training of 5 hours with a language model.** The gain is real, but it is a third of the limit that I set before the numbers, nobody would hear it, and the program for it makes the page 5 times heavier.

1. **Gain (M, 170 new readers).** Share of the pitch of real readers that is explained (height / movement): the melody `p` 0.298 / 0.100; the best mix of all that we have without a language model 0.352 / 0.139; with the best language model (RoBERTa base, 125 million numbers) 0.373 / 0.148. **Ratio 1.062 (0.004). The rule asked for 1.20.** To the control as first planned (without the network `m`): 1.086. A small model (23 million) gives 1.031, a larger one (395 million) 1.042, only a table of words 1.020, the outputs of another sentence 1.000.
2. **Ceiling (M).** In stories, two readers of the same sentence share only 0.46 of the height and 0.23 of the movement; the rest is the free choice of each reader. Of this common part we have 60 % already (with parts that are not on the page), with the language model 66 %: it closes 15 % of the gap. In plain single sentences 76 % and 78 %.
3. **Where (M).** Nearly the same everywhere; most after commas. In yes-or-no questions the gain is smaller than elsewhere, in paragraphs the same as elsewhere. So it does not help where we lose most.
4. **More data (M to all 244 readers; I after that).** The ratio grows more and more slowly: 1.041, 1.063, 1.073, 1.079 for 1/8, 1/4, 1/2 and all. A training of 5 hours with four times the data: about 1.09, range 1.07 to 1.12 (I). 1.20 is not in the range.
5. **Recordings (M, 88 recordings, 33 readers, mean of three computer judges).** All together (no language model) less `p`: +0.002 (0.008). With the language model: +0.003 (0.012). Even the melody of the reader himself is only +0.072 (0.019) over `p`; in questions +0.165 (0.032), and there the language model gives +0.007 (0.021).
6. **Browser (M for sizes and times).** The model must run when the page speaks. The small one costs 19.1 MB more to load (the voice today: 5.0 MB), starts in 0.5 s and then needs 14 to 25 ms for each sentence. The middle one, which gives the gain, is 126 MB: not possible.

**What I did not do, and why.** Words in noise: by rule 4 (ratio under 1.10). The language model with the words in another order, and with the sentences before: no result. My fits ran about 62 minutes on two threads, so the limit of 90 minutes of processor time could be used up, and these two controls can not change the answer. A language model that also learns (not frozen) is not tested; it could give more, and I do not know how much.

**If there is time for the melody, use it here (I):** the questions. There the distance from `p` to the real reader is the largest (+0.165), and it is not a lack of understanding of the words: the reader chooses. Go on with the rules for questions, judged by the owner's ear.

## 1. The question
The melody networks of the page (`r` readers, `p` present) know the sounds, the strong syllables, the commas and the length of a sentence. They do not know what the text means. Does a language model that is already trained, and only reads the text, say enough more about the pitch of real readers, so that about 5 hours of training are worth it?
No large training is done here. The language models are frozen. On their outputs I make only small fits (two layers at most).

## 2. Data and targets
- LibriTTS (CC BY 4.0, H. Zen and others, 2019), only numbers, from the tables of `../reader-melody-20261231/`: learning of the small fits `train.clean.100` (244 readers, 32,460 sentences); **choice on `dev.clean`** (39 readers); **answer on readers that no choice used**: `test.clean` (38), `dev.other` and `test.other` (66), and the 66 readers of the ends-check (`nr`). 170 readers.
- For each syllable: **height** = mean of the measured points of the pitch; **movement** = the straight line through the points, last less first. Semitones; each reader with his own middle and his own spread. The times are those of the reader.
- **Height is scored inside the sentence** (less the mean of the sentence, for the reader and for us). The height of the whole sentence is a separate number.
- `share` = part of the variance that is explained (1 = all). **`E` = the mean of the share of height and the share of movement.** r is given too.
- Base: `r`, `p` and the older half `h` get the best factor and middle for each sex on `dev.clean` (so their too large width does not count against them). `b` = the best straight mix of `r`, `p`, `h`.

## 3. Arms
Each arm is a network of two layers (the same size, the same learning), and then a straight mix with `r`, `p`, `h` (few numbers, from `dev.clean`).
| name | the small fit gets |
|---|---|
| `a` | only the inputs that our network has already (200 numbers: sounds, strong or not, commas, place, how usual the word is ...). **Control (a)** |
| `t` | `a` + a fixed vector for the word and its neighbours, without context: a table for each word |
| `S`, `M`, `L` | `a` + the outputs of a small (about 20 million numbers), middle (about 110) and larger language model for the word and its neighbours |
| `..x` | the same, but the model read the sentence with its words in another order (each word gets the output at its new place). **Control (b)** |
| `..o` | `a` + the outputs of another sentence. **Control (b)** |
| `..c` | the same, but the model also read the sentences before. **Control (c)** |

**Ceiling (question B).** Two readers of the same text: what is common to them = the mean product of their normalised pitch. This is the largest share that a program can explain that knows the text but not the reader. CMU ARCTIC (ten readers; free licence) for plain single sentences; for stories the sentences of LibriTTS that two readers have both read, if there are enough.
**Data (question D).** Fits on 1/8, 1/4, 1/2 and all readers of `train.clean.100`, for `a` and for the best language model.

## 4. Rules (I keep them)
1. **The training is worth it** if, on the 170 new readers, `E` of the best language model (chosen on `dev.clean`) is **1.20 times `E` of `a` or more**, and the difference is over 0 by 2 SE. The ceiling is the same number for both, so this is also "a fifth more of the common part".
2. The gain must come from the text: `..x` and `..o` keep not more than a third of it. If they keep more, only the rest counts for rule 1.
3. If rule 1 is not met with this data, but the curve of question D says that 4 times the data (`train.clean.360` too) brings the ratio to 1.20 at the middle of my range: "worth it only with all the data", and the risk is said.
4. Question 6 (recordings) is only done if the ratio is 1.10 or more and over 2 SE. "No loss" = the mean of UTMOS22, SCOREQ and DistillMOS, new less `p`, is -0.02 or higher in the clips that differ, and wrong words in noise not over +1 point and 2 SE. A loss there: no training.
5. A gain only in places that nobody hears is no gain: I give the size of the change in semitones too.
If rule 1 fails: the advice is **do not train**.

## 5. Forecasts (I, before any number)
| | height, movement |
|---|---|
| share of `p` with the best factor / mix `b` | 0.33, 0.15 / 0.35, 0.17 |
| control `a` | 0.37, 0.22 |
| `t` / `S` / `M` / `L` | +0.01 / +0.02 / +0.03 / +0.035 in `E` over `a` |
| ratio best to `a` | 1.11; chance that rule 1 is met 15 % |
| words in another order / another sentence | +0.003 / 0.000 |
| with the sentences before | +0.003 more |
| ceiling, plain sentences / stories | 0.70, 0.50 / 0.50, 0.30 |
| twice the data | `a` +0.004, language model +0.008 in `E` |
| where | commas and strong words that are not the usual ones; not the ends of statements (free choice); questions a little |
| recordings, new melody less `p` | 0.00 (0.02) |

## 6. Log
- 22:20 UTC, **first numbers, 170 new readers** (M; not the end result: one seed). `m` = the mean of 32 readings of the network `n` of the older work (244 readers, reads in both directions). It is the best network we have on the same inputs, so I take it into the control too, which makes the control harder to beat. `b` = `r`+`p`+`h`.

| | height | movement | `E` | r height, movement |
|---|---|---|---|---|
| `p` / `r` | 0.298 (0.010) / 0.255 | 0.100 (0.006) / 0.103 | 0.199 / 0.179 | 0.55, 0.32 / 0.51, 0.33 |
| `b` + `a` (control as planned) | 0.338 | 0.130 | 0.234 | 0.58, 0.37 |
| `b` + `m` + `a` (harder control) | 0.352 | 0.139 | 0.245 | 0.59, 0.38 |
| `b` + `S`, `b` + `m` + `S` | 0.352, 0.361 | 0.138, 0.145 | 0.245, 0.253 | |

  Ratio of the small language model: 1.047 (0.003) to the planned control, 1.031 to the harder one. **From here on the control of rule 1 is `b+m+a`, and the language model gets the same company (`b+m+a+` model).** I also give the planned one.
- 22:25 UTC, **a better way to find the ceiling in stories** (M): in the list of all 373,831 recordings of LibriTTS there are 1,342 sentences of 7 words or more that two to five different readers have read (the same books, read two times). About 24,000 words. I measure their pitch.
- 22:43 UTC, **the ceiling (question B)** (M; `scripts/ceiling.py`; SE over the sentences or over the pairs of readers). Common = what two readers of the same text share, after each one has his own middle and spread. `part` = how much of this common part our melody has (made with the times of the one reader, asked on the other).

| | plain single sentences (ARCTIC, ten readers, 20 sentences) | stories (LibriTTS: 1,325 pairs of the same sentence, 111 readers, 26,921 syllables) |
|---|---|---|
| **common: height / movement** | **0.62 (0.02) / 0.32 (0.03)** | **0.46 (0.02) / 0.23 (0.02)** |
| part of the common that `p` has | 0.75 / 0.48 | 0.57 (0.01) / 0.32 (0.02) |
| `m` (the mean of the newer network) | 0.85 / 0.57 | 0.67 / 0.40 |
| `r`+`p`+`h`+`m` | | 0.69 / 0.45 |

  Read: more than half of the height and three quarters of the movement of a reader of stories is his own free choice (or an error of the measure). No text program can know it. Of the part that is common, the network that we have already (`m`) gives two thirds of the height; in plain sentences 85 %. So the space for ANY better understanding of the text is about 0.15 of the height and 0.13 of the movement in stories.
- The gain of the small language model comes from everywhere (M, `scripts/where.py`): it is a little larger after commas, in short sentences and in questions with a question word; not larger in yes-or-no questions and paragraphs.
- 22:58 UTC, **the middle model (RoBERTa base, 125 million numbers) is clearly better than the small one** (M, one seed, 170 new readers): `b+m+a+M` height 0.373, movement 0.148, `E` 0.2605 against 0.2452 for the control: **ratio 1.062 (0.004)**; against the planned control (`b+M` to `b+a`) 1.087. In the common part of stories 1.10 (0.01), in plain sentences 1.03 (0.02). It is real, but far from the 1.20 of rule 1. My forecast (+0.03 in `E`) was too high: +0.015.
- 23:28 UTC, **controls** (M, 170 new readers, ratio to `b+m+a`): outputs of ANOTHER sentence (`M-o`) 1.000 (0.000), so the fit alone gives nothing; a fixed vector for each word and its neighbours, no context (`T`) **1.021 (0.001)**; small model 1.032 (0.002); middle model 1.062 (0.004), with stronger brakes against learning by heart 1.058. So a third of the gain of the middle model is in the words themselves and two thirds need the sentence.
- A fault of mine: my first fits for the curve of question D learned the small parts by heart (they had too many steps before the first look at `dev.clean`). I made them again with an earlier and closer look, for both arms.
- **Browser** (M, `scripts/time.mjs`; WebAssembly, one thread, on this busy server): the small model (8-bit numbers, 23.0 MB, 16.2 MB packed) starts in 0.54 s and needs 14 to 25 ms for a sentence of 10 to 25 pieces of words, 73 ms for 128. The program that runs it: 11.2 MB, 2.9 MB packed. The voice of today is 5.0 MB packed in all.
- 23:45 UTC, **the larger model is not better** (M): ModernBERT large (395 million numbers, 8-bit): 1.042 (0.003), under the middle one. Both together 1.068 (0.005). So size is not the limit, and the best on `dev.clean` is `M`.
- 23:50 UTC, **does the gain grow with the data? (question D)** (M, mean of two choices of readers; each fit mixed with `b`; 170 new readers)

| part of the 244 readers | control `b+a` | `b+M` | ratio |
|---|---|---|---|
| 1/8 | 0.2231 | 0.2322 | 1.041 |
| 1/4 | 0.2259 | 0.2401 | 1.063 |
| 1/2 | 0.2289 | 0.2456 | 1.073 |
| all | 0.2341 | 0.2527 | 1.079 |

  Both grow by about 0.003 to 0.007 each time the data are doubled. The ratio grows more and more slowly (+0.022, +0.010, +0.006). Four times the data: `E` of about 0.265 against 0.243, ratio 1.07 to 1.11 (I). It does not come near 1.20.
- 23:55 UTC, **where is the gain? (question C)** (M, `scripts/where.py`, 170 readers): everywhere nearly the same. `E` +0.015 in all; three syllables after a comma +0.026 (0.002), strong words that were said before +0.022, new ones +0.019, small words +0.014, last syllable of a sentence +0.014, paragraphs +0.014 to +0.016. **Yes-or-no questions only +0.010 (0.003), questions with a question word +0.013 (0.005): less than elsewhere.** Words after "not, only, even, but" +0.013. The height of whole sentences: share 0.152 to 0.180.
- **A finding that needs no language model** (M): in yes-or-no questions `p` has only 0.07 of the height of the readers; the control `b+m+a` (only inputs that we have) has 0.21, and with the language model 0.235. In all text `p` 0.298, `b+m+a` 0.352. (`p` is the melody of people-live-19 to 21; the questions of the live voice were repaired by rule since.)
- **Can it be heard? (`scripts/size.py`, each arm as wide as the readers)** The language model moves the control by 0.71 semitones (RMS) in height, 0.75 in the movement; the largest syllable of a sentence by 1.4; no sentence has two syllables that move by 3 semitones. So nearly nobody would hear it (I). All together, today's `p` to `b+m+a+M`: 1.35; and the distance to the reader stays 2.5 (today 2.7).
- **One more test, and why, written before its numbers.** By rule 4 (ratio 1.10 or more) question 6 is not done: the ratio is 1.06. But the step from `p` to `b+m+a+M` is a third more of `E`. If the programs hear nothing in this large step, the small one is not worth a training. So: the 88 recordings of `test.clean` of the older test (26 are questions), `fit` = `b+m+a`, `fitM` = `b+m+a+M`, against the old scores of `p`, `own4`, `wrong`. This can not change a "no" into a "yes". *Forecast (I), mean of three judges:* `fit` less `p` 0.00 (0.01), in questions +0.03; `fitM` less `fit` +0.005 (0.008).
- 00:09 UTC, **the extra test in recordings** (M; 88 recordings of `test.clean`, 33 readers; only the pitch is changed; mean of UTMOS22, SCOREQ, DistillMOS; SE with readers as groups; all three judges pass the control `own4` over `wrong` and over `flat`; table `data/judges.txt`).

| | all 88 | 26 questions | 12 paragraphs | 50 others |
|---|---|---|---|---|
| `fit` (all we have, no language model) less `p` | +0.002 (0.008) | +0.000 (0.026) | +0.041 (0.016) | -0.006 (0.012) |
| `fitM` (with the language model) less `p` | +0.003 (0.012) | +0.007 (0.021) | +0.034 (0.017) | -0.007 (0.015) |
| `fitM` less `fit` | +0.001 (0.009) | +0.007 (0.025) | -0.007 (0.010) | -0.001 (0.008) |
| the reader's own melody (`own4`) less `p` | +0.072 (0.019) | +0.165 (0.032) | +0.094 (0.049) | +0.018 (0.024) |
| `p` less a wrong melody | +0.514 (0.028) | +0.522 (0.075) | +0.491 (0.041) | +0.515 (0.042) |

  Read: a melody that explains a third more of the real readers (`E` 0.199 to 0.261) gets no better opinion. The +0.04 in 12 paragraphs is one place of four that I looked at, so it is a hint, not a result; and it does not come from the language model. My forecast for questions (+0.03) was wrong.
- 00:10 UTC, **which part of the possible gain?** (M, stories): mean of height and movement, part of the common: `p` 0.44, `m` 0.54, `b+m+a` 0.60, with the middle model 0.66. Of the gap of 0.40 the language model closes 0.06. In ARCTIC 0.757 to 0.782. None of the 111 readers of the stories is in the learning set; 3 % of the sentences are also there, read by others.
- 00:12 UTC, **the browser (question 7)**.

| way | more to load (packed) | gain on the pitch | answer |
|---|---|---|---|
| the language model only at the time of learning | 0 | near 0 (I) | The network can not use at the time of speaking what it does not get then. It can only learn to copy the outputs from the inputs that it has; those inputs already give `a`, ratio 1.000. |
| a table with a vector for each word | about 2 to 4 MB for 20,000 words with 192 numbers of 8 bits (I) | 1.020 (M, full numbers) | possible, no more time for the first sound after loading; rare words get nothing |
| a tiny model (4.4 million numbers, 4 MB + 2.9 MB for the program) | about 7 MB | not tested; between the table and the small model (I) | possible, not worth it |
| the small model (23 million) | 16.2 + 2.9 = 19.1 MB (M) | 1.031 (M, full numbers; the 8-bit file only timed) | first sound: 15 s more at 10 Mbit/s, 3 s at 50 Mbit/s (I), and 0.5 s to start (M, this server); after that 14 to 25 ms for each sentence |
| the middle model (125 million) | 126 MB (R) | 1.062 | not possible for this page |

- **Forecasts against results.** Ratio 1.11 forecast, 1.06 (harder control) or 1.09 (planned control) found. Chance of the rule 15 %: not met. Share of `p` 0.33 / 0.15 forecast, 0.30 / 0.10 found. Ceiling of plain sentences 0.70 / 0.50 forecast, 0.62 / 0.32 found; of stories 0.50 / 0.30, found 0.46 / 0.23. Larger model the best: wrong, the middle one is. Questions a little: right, less than elsewhere.
- **Rules.** 1: not met (1.062; 1.20 asked). 2: another sentence keeps nothing; order of words not tested; not needed, because rule 1 fails. 3: not met (range 1.07 to 1.12). 4: words in noise not done. 5: 0.7 semitones. So: **do not train.**
- **Limits.** One choice of readers, one seed for most language model arms (two for the curve). The targets are measured pitch with errors, so the true common part can be a little higher. The language models are only run, not taught. The mix uses the times of the reader. English stories only. The computer judges hear single sentences and little of the meaning.
- **Two faults in my way of work.** (1) I counted the minutes of the fits by the clock, not by the processor: about 62 minutes on two threads, which is between 62 and 124 minutes of processor time; the limit was about 90. I stopped the fits when I saw this. (2) One time (23:21 UTC) I stopped my fits by their file name (`scripts/fit.py`), not by number. I know of no program of others with that name that ran then, but I did not look before.
- Models (only run, not in the repository, files deleted): all-MiniLM-L6-v2 (Apache-2.0, https://huggingface.co/Xenova/all-MiniLM-L6-v2), RoBERTa base (MIT, https://huggingface.co/Xenova/roberta-base), ModernBERT large (Apache-2.0, https://huggingface.co/answerdotai/ModernBERT-large), onnxruntime-web 1.22.0 (MIT, npm). Texts and recordings: LibriTTS (CC BY 4.0), CMU ARCTIC (free). Older work (R, only the summary): Wolf and others 2023, https://arxiv.org/abs/2311.17233: text and melody share much, but text can not fully predict the melody.
- All tables: `data/scores.txt`, `data/judges.txt`.
