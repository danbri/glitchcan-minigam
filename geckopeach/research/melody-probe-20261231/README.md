# Is a long melody training with a small language model worth it? A cheap test (started 31 December 2026, 22:05 UTC)

Branch `wip/geckospeach-probe` = `wip/geckospeach-slide-check` + this folder. Marks: M measured, R read, I inferred, N not tested. Standard errors (SE) in ( ), readers as groups.
**No person has judged this. Only the owner's ear decides; a computer score never proves a good voice.**
Sections 1 to 5 were written and pushed before any number of this work.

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
- 22:45 UTC, **the ceiling (question B)** (M; `scripts/ceiling.py`; SE over the sentences or over the pairs of readers). Common = what two readers of the same text share, after each one has his own middle and spread. `part` = how much of this common part our melody has (made with the times of the one reader, asked on the other).

| | plain single sentences (ARCTIC, ten readers, 20 sentences) | stories (LibriTTS: 1,325 pairs of the same sentence, 111 readers, 26,921 syllables) |
|---|---|---|
| **common: height / movement** | **0.62 (0.02) / 0.32 (0.03)** | **0.46 (0.02) / 0.23 (0.02)** |
| part of the common that `p` has | 0.75 / 0.48 | 0.57 (0.01) / 0.32 (0.02) |
| `m` (the mean of the newer network) | 0.85 / 0.57 | 0.67 / 0.40 |
| `r`+`p`+`h`+`m` | | 0.69 / 0.45 |

  Read: more than half of the height and three quarters of the movement of a reader of stories is his own free choice (or an error of the measure). No text program can know it. Of the part that is common, the network that we have already (`m`) gives two thirds of the height; in plain sentences 85 %. So the space for ANY better understanding of the text is about 0.15 of the height and 0.13 of the movement in stories.
- The gain of the small language model comes from everywhere (M, `scripts/where.py`): it is a little larger after commas, in short sentences and in questions with a question word; not larger in yes-or-no questions and paragraphs.
- 23:05 UTC, **the middle model (RoBERTa base, 125 million numbers) is clearly better than the small one** (M, one seed, 170 new readers): `b+m+a+M` height 0.373, movement 0.148, `E` 0.2605 against 0.2452 for the control: **ratio 1.062 (0.004)**; against the planned control (`b+M` to `b+a`) 1.087. In the common part of stories 1.10 (0.01), in plain sentences 1.03 (0.02). It is real, but far from the 1.20 of rule 1. My forecast (+0.03 in `E`) was too high: +0.015.
- 23:28 UTC, **controls** (M, 170 new readers, ratio to `b+m+a`): outputs of ANOTHER sentence (`M-o`) 1.000 (0.000), so the fit alone gives nothing; a fixed vector for each word and its neighbours, no context (`T`) **1.021 (0.001)**; small model 1.032 (0.002); middle model 1.062 (0.004), with stronger brakes against learning by heart 1.058. So a third of the gain of the middle model is in the words themselves and two thirds need the sentence.
- A fault of mine: my first fits for the curve of question D learned the small parts by heart (they had too many steps before the first look at `dev.clean`). I made them again with an earlier and closer look, for both arms.
- **Browser** (M, `scripts/time.mjs`; WebAssembly, one thread, on this busy server): the small model (8-bit numbers, 23.0 MB, 16.2 MB packed) starts in 0.54 s and needs 14 to 25 ms for a sentence of 10 to 25 pieces of words, 73 ms for 128. The program that runs it: 11.2 MB, 2.9 MB packed. The voice of today is 5.0 MB packed in all.
- 23:55 UTC, **the larger model is not better** (M): ModernBERT large (395 million numbers, 8-bit): 1.042 (0.003), under the middle one. Both together 1.068 (0.005). So size is not the limit, and the best on `dev.clean` is `M`.
- 00:00 UTC, **does the gain grow with the data? (question D)** (M, mean of two choices of readers; each fit mixed with `b`; 170 new readers)

| part of the 244 readers | control `b+a` | `b+M` | ratio |
|---|---|---|---|
| 1/8 | 0.2231 | 0.2322 | 1.041 |
| 1/4 | 0.2259 | 0.2401 | 1.063 |
| 1/2 | 0.2289 | 0.2456 | 1.073 |
| all | 0.2341 | 0.2527 | 1.079 |

  Both grow by about 0.003 to 0.007 each time the data are doubled. The ratio grows more and more slowly (+0.022, +0.010, +0.006). Four times the data: `E` of about 0.265 against 0.243, ratio 1.07 to 1.11 (I). It does not come near 1.20.
- 00:05 UTC, **where is the gain? (question C)** (M, `scripts/where.py`, 170 readers): everywhere nearly the same. `E` +0.015 in all; three syllables after a comma +0.026 (0.002), strong words that were said before +0.022, new ones +0.019, small words +0.014, last syllable of a sentence +0.014, paragraphs +0.014 to +0.016. **Yes-or-no questions only +0.010 (0.003), questions with a question word +0.013 (0.005): less than elsewhere.** Words after "not, only, even, but" +0.013. The height of whole sentences: share 0.152 to 0.180.
- **A finding that needs no language model** (M): in yes-or-no questions `p` has only 0.07 of the height of the readers; the control `b+m+a` (only inputs that we have) has 0.21, and with the language model 0.235. In all text `p` 0.298, `b+m+a` 0.352. (`p` is the melody of people-live-19 to 21; the questions of the live voice were repaired by rule since.)
- **Can it be heard? (`scripts/size.py`, each arm as wide as the readers)** The language model moves the control by 0.71 semitones (RMS) in height, 0.75 in the movement; the largest syllable of a sentence by 1.4; no sentence has two syllables that move by 3 semitones. So nearly nobody would hear it. All together, today's `p` to `b+m+a+M`: 1.35; and the distance to the reader stays 2.5 (today 2.7).
- **One more test, and why, written before its numbers.** By rule 4 (ratio 1.10 or more) question 6 is not done: the ratio is 1.06. But the step from `p` to `b+m+a+M` is a third more of `E`. If the programs hear nothing in this large step, the small one is not worth a training. So: the 88 recordings of `test.clean` of the older test (26 are questions), `fit` = `b+m+a`, `fitM` = `b+m+a+M`, against the old scores of `p`, `own4`, `wrong`. This can not change a "no" into a "yes". *Forecast (I), mean of three judges:* `fit` less `p` 0.00 (0.01), in questions +0.03; `fitM` less `fit` +0.005 (0.008).
