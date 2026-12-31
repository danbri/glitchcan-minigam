# Independent check of the best parts: the man and the woman (started 31 December 2026, 06:22 UTC)

By an assistant that did not write this work. Branch `wip/geckospeach-best-check`. Marks: M measured, R read, I inferred, N not tested.
**No person has judged these voices. Only the owner's ear decides; a computer score never proves a good voice.**
I had read the record [README.md](README.md) with all its numbers before I wrote this. Sections 1 to 5 were written and pushed before any number of this check.

## 1. Questions
- **The man.** The record says: `manboth` = `mansharp` + learned stops + middle of two melodies is better than `mansharp` (UTMOS22 +0.039 (0.014), SCOREQ +0.059 (0.021), DistillMOS +0.050 (0.015), wrong words in loud noise -3.2 (1.5) points). True on other texts? And is it more natural, or only more like Kokoro?
- **The woman.** The record says: `womanclear` = `womanboth` + a fixed colour has 4.2 (1.2) points fewer wrong words, the same UTMOS22, and SCOREQ -0.007 (0.002), so she fails one point of the rule.

## 2. Seen by reading, before any number (R)
- Order: the plan was pushed at 03:51 UTC (commit `232a95e1d`); the man's form was frozen at 04:19 and tested at 04:59; the woman's colour was frozen at 05:22 and tested at 05:38. Three colours were tried, each on old texts.
- The texts were compared with other lists by the author. I compare them again, also with the texts of the labels from which the older melody network learned.
- **No control for "only more like Kokoro".** The half of the new melody that is new comes from a network that learned from am_michael, the same voice that is the teacher and the goal. The record says this as a limit, but it did not test it. The check of the text side found for the woman that only a melody of her own teacher helps (R).
- **The two parts of the man were not apart on new texts.** The stops alone gave +0.024 (0.013) in UTMOS22 on the choice texts: under 2 standard errors.
- The recognisers and the two noises of the test of the woman are the same as those of the choice of the colour. The "many voices" noise has af_heart in it.
- The depth between the harmonics (a buzz), clicks and whistling were not measured again. No long text was scored.
- The rule of the woman has no size for the loss. I say here what size I take: **0.02 of a point**.

## 3. Tests
**Texts.** 16 new sentences `check/data/texts-new.json` (`d01` to `d16`), three paragraphs `check/data/texts-long.json`, written now. For another kind of text: the 20 sentences of old books (CMU ARCTIC) of the check of the text side. Noises of the engine 9 to 12 (the record used 1 to 8). All sounds: delay taken away, then `norm.py`. SE = standard error of the paired difference over the texts. Judges: UTMOS22, SCOREQ, DistillMOS, DNSMOS P.808; NISQA-TTS in the tables only.

**A. Opinion, 16 new texts, from text, four noises.** Man: Kokoro am_michael, `sharp`, only stops, only melody, both. Woman: Kokoro af_heart, `wstops`, `wboth`, `wclear`. Then together with the 24 texts of the record: 40 texts.
**B. More natural, or only more like Kokoro? (man)**
- In our engine, always with the learned stops and our lengths, only the melody changes: `a` middle of ours and the older Kokoro network (must be equal to `both`); `b` and `c` middle of ours and the melody of two other good Kokoro men (am_fenrir, am_puck), moved to the same middle and spread as the older network; `f` ours with the middle and the spread of `a`; `t` middle of ours and am_michael's own answer.
- Real men: recordings of four ARCTIC readers (bdl, rms, ahw, jmk; 20 sentences each). Their own pitch, ours, `a`, am_michael's, a wrong sentence, all through the same tool (WORLD) in their own voices. And the likeness of the curves. The recordings are only measured, never published or used as a goal.
- `sharp`, stops, melody, both on the 20 old-book sentences.
**C. Is it the place, the level or the colour?** `sharp` with the mean spectrum of `both` (one filter for each sentence); `sharp` and `both` with other small shifts for each noise (0 to 45 ms, drawn by lot); start of the speech of each form. Woman: `wstill` = `wboth` through ONE still filter, the same for all texts.
**D. Wrong words with other noises and other recognisers.** New noises: many voices (new draw, without am_michael and af_heart), speech-shaped noise, white noise, speech-shaped noise that goes up and down four times a second; 0 dB. Recognisers: Zipformer (GigaSpeech), Moonshine base and HuBERT with CTC (none was used in the record), and Whisper small.en and Parakeet again.
**E. Faults.** 48 kHz: bands to 14 kHz, clicks, whistling tones. Depth between the harmonics at 2.5 to 5 kHz. Likeness from text to the ten ARCTIC readers in three models. Speeds, pitches and rates: finite samples, level, peaks.
**F. Paragraphs.** Three texts of about 90 words: opinion in windows of 8 s at the same places, level and pitch from the first to the last sentence, wrong words, clicks, peak, an end.
**G. The page** of `page.sh`: build, start, Stop, cost, other persons with equal samples; and the published people-live-18 against the tested form.

## 4. Rules (I keep them)
**Man**
1. *He helps for programs* if `both` is over `sharp` by 2 SE in two or more of the four judges on my 16 texts and under it by 2 SE in none, and UTMOS22 is up by 2 SE on all 40 texts.
2. *The stops help by themselves* if two judges are up by 2 SE and none down by 2 SE.
3. *The gain of the melody is only "more like this teacher"* if `b` and `c` (mean) give less than half of the gain of `a` over the stops alone (mean of the four judges, each divided by the loss of `sharp` against Kokoro), AND in the recordings of real men `a` is not over ours by 2 SE in two judges. *Not only that* if `b` and `c` give half or more, or real men agree. Else not decided.
4. *A simple change* if colour or place gives a third or more of the gain.
5. *Clearer words* if `both` minus `sharp` is under 0 by 2 SE over all five recognisers; *not worse* if it is not over +1 point.
6. *New faults*: clicks 0.1/s more, two times as many tones, depth between harmonics 1 dB more than `sharp`, a band over 7.3 kHz changed by 1.5 dB, likeness over 0.35.

**Woman**
7. *The colour gives words back* if `wclear` minus `wboth` is under 0 by 2 SE with the new noises and all five recognisers, and also with the three new recognisers alone. Point of the record: not over 1 point more than `wstops`.
8. *The opinion stays* if no judge of the four is lower than `wboth` by more than 0.02. The strict rule of the record (1 SE) is given beside it.
9. *Only an equaliser* if `wstill` gives the same within 0.01 of opinion and 1 point of words. This is no fault, but it says what the gain is.

## 5. Forecasts (I, before any number)
| | forecast |
|---|---|
| A, man, both - sharp: UTMOS22 / SCOREQ / DistillMOS / P.808 | +0.045 / +0.06 / +0.06 / +0.01 |
| only the stops / only the melody, UTMOS22 | +0.015 / +0.03 |
| B: `b`, `c` against the gain of `a` | about 0.1: other Kokoro men do not help |
| B: real men, `a` against ours | 0.00: no difference; their own pitch is the best |
| old-book sentences, both - sharp, UTMOS22 | +0.015 (0.02) |
| C: colour, place | 0.00; the differences move by 0.01 |
| D, man, both - sharp | -2 points (1.5) |
| D, woman, wclear - wboth | -2.5 points; in white noise -1 |
| A, woman, wclear - wboth: UTMOS22 / SCOREQ | 0.000 / -0.008 |
| `wstill` | the same as `wclear` |
| E | no new fault; depth between the harmonics 3.0 dB for both men, Kokoro 1 |
| F | no drift |
| G | passes |

## 6. Log
- 06:30 UTC, **texts** (M, `check/scripts/overlap.py`: all text files of `geckopeach/` and `docs/`, the learning texts of the stops, and the 293 label files of am_michael and af_heart from which the older melody network learned; 13.3 million words). The 24 texts of the record: no equal sentence; the longest shared groups are 5 words ("and only one of them", "was far better than the") and 4 words in two other texts. So **no text of the test was in the learning or in the choice**. Three of my first 16 sentences shared 5 or 6 words with older texts; I changed them before any score. Now my longest shared group is 4 words.
- 06:39 UTC, **the place in the file** (M, 16 texts): `both` against `sharp`, and `wboth` and `wclear` against `wstops`: middle shift 0 ms, from -2 to +3 ms. So the delay of the filter is taken away correctly.
- Same time, **what the stops change is very small** (M, four texts): the sound with the learned stops minus that without them is 23 to 29 dB under the voice. Bands: 0.0 dB everywhere. A person can hear it only at single stops (I).
- Same time, **bands at 48 kHz** (M, 70 Hz to 14 kHz): `both` against `sharp` at most 0.4 dB, over 7.3 kHz at most 0.2 dB. `wclear` against `wboth`: +2.0 dB at 3.5 to 5 kHz, +0.4 dB at 2.5 to 3.5 kHz, all other bands 0.0. As in the record.
- Same time, **clicks, whistling, buzz** (M, 16 texts; depth in windows of 4 periods, times from the pitch of Praat, the same for all forms):

| form | clicks over 7 kHz, each second | tones over 7 kHz | tones at 1 to 7 kHz | depth between the harmonics, dB, 0.1 to 1 / 1 to 2.5 / 2.5 to 5 kHz |
|---|---|---|---|---|
| `sharp` | 0.06 | 0.02 | 0.77 | 22.2 / 6.0 / 2.9 |
| `both` | 0.08 | 0.02 | 0.80 | 22.0 / 5.7 / 2.6 |
| am_michael | - | - | 1.28 | 19.8 / 3.2 / 1.2 |
| `wstops` | 0.16 | 0.00 | 0.42 | 28.6 / 18.2 / 9.3 |
| `wboth` | 0.12 | 0.01 | 0.43 | 29.6 / 18.6 / 11.6 |
| `wclear` | 0.12 | 0.01 | 0.36 | 29.5 / 18.6 / 11.4 |
| af_heart | - | - | 1.05 | 26.8 / 11.9 / 6.4 |

  No new fault from this work. But both our voices are more regular than Kokoro over 1 kHz: the man 2.5 dB at 1 to 2.5 kHz, the woman 6.7 dB there and 5 dB at 2.5 to 5 kHz. This is the place where an ear can find a buzz or a hard, electronic sound (I). It was there before this work.
- Same time, **likeness from text** (M, highest of the ten ARCTIC readers in three models, my 16 texts): `sharp` 0.22 / 0.30 / 0.17, `both` 0.22 / 0.29 / 0.18, `wboth` 0.21 / 0.30 / 0.16, `wclear` 0.21 / 0.31 / 0.16, `wstops` 0.27 / 0.31 / 0.15. In 200 draws of the texts by lot none is over 0.35.
- 06:50 UTC, **the man, opinion on 16 new texts** (M, from text, noises 9 to 12; difference, standard error, in how many texts higher):

| form | texts | UTMOS22 | SCOREQ | DistillMOS | DNSMOS P.808 | NISQA (not used) |
|---|---|---|---|---|---|---|
| sharp | 16 | 4.154 | 4.265 | 4.230 | 3.878 | 3.616 |
| both | 16 | 4.177 | 4.306 | 4.263 | 3.894 | 3.602 |
| stops | 16 | 4.166 | 4.287 | 4.257 | 3.917 | 3.623 |
| melody | 16 | 4.172 | 4.285 | 4.248 | 3.873 | 3.577 |
| michael | 16 | 4.319 | 4.408 | 4.207 | 3.940 | 3.915 |
| **both - sharp** | 16 | +0.023 (0.031) 11 | +0.042 (0.024) 11 | +0.033 (0.031) 9 | +0.017 (0.022) 9 | -0.013 (0.035) 8 |
| **stops - sharp** | 16 | +0.013 (0.014) 13 | +0.022 (0.014) 12 | +0.028 (0.007) 14 | +0.039 (0.012) 12 | +0.007 (0.015) 8 |
| **melody - sharp** | 16 | +0.019 (0.028) 11 | +0.020 (0.021) 8 | +0.018 (0.029) 8 | -0.004 (0.024) 9 | -0.039 (0.031) 6 |
| **both - stops** | 16 | +0.010 (0.026) 11 | +0.019 (0.020) 8 | +0.006 (0.028) 7 | -0.022 (0.022) 7 | -0.021 (0.031) 5 |
| **michael - sharp** | 16 | +0.165 (0.025) 16 | +0.143 (0.041) 14 | -0.022 (0.036) 8 | +0.063 (0.037) 12 | +0.299 (0.088) 14 |
| **michael - both** | 16 | +0.142 (0.036) 15 | +0.102 (0.036) 13 | -0.056 (0.028) 5 | +0.046 (0.041) 8 | +0.313 (0.073) 15 |

  With the 24 texts of the record, 40 texts:

| form | texts | UTMOS22 | SCOREQ | DistillMOS | DNSMOS P.808 | NISQA (not used) |
|---|---|---|---|---|---|---|
| sharp | 40 | 4.135 | 4.258 | 4.242 | 3.881 | 3.655 |
| both | 40 | 4.168 | 4.310 | 4.285 | 3.888 | 3.659 |
| michael | 40 | 4.293 | 4.351 | 4.228 | 3.942 | 3.907 |
| **both - sharp** | 40 | +0.032 (0.015) 27 | +0.052 (0.016) 29 | +0.043 (0.015) 27 | +0.007 (0.017) 19 | +0.004 (0.024) 21 |
| **michael - both** | 40 | +0.125 (0.022) 36 | +0.041 (0.025) 26 | -0.057 (0.020) 13 | +0.054 (0.028) 24 | +0.248 (0.058) 32 |

  Read: all four differences have the same sign as in the record, but they are about half to two thirds as large and **none is over 2 standard errors on my texts. So my rule 1 is not met on the 16 texts alone.** On all 40 texts UTMOS22 is +0.032 (0.015), that is 2.1 standard errors, SCOREQ 3.3, DistillMOS 2.9; DNSMOS P.808 hears nothing. The stops alone are small but steady: DistillMOS +0.028 (0.007) and DNSMOS P.808 +0.039 (0.012), 14 and 12 of 16 texts: rule 2 is met. The melody part goes up in 8 to 11 of 16 texts and down in the others.
- Same time, **the melody and real men** (M, 20 old-book sentences that four ARCTIC men read; how alike the pitch curves are for our lengths, mean of the four men): ours 0.673, **middle (`manboth`) 0.745, that is +0.072 (0.016)**, the older Kokoro network alone 0.737, am_michael's own answer 0.687, am_fenrir's answer 0.746; the men with each other 0.700. So for the man the new melody is nearer to real men, and not only nearer to Kokoro. For the woman the check of the text side found no such gain (R). A limit: ours has chance in it, as real readers have; a middle of two curves has less of it, and a curve with less chance is nearer to a mean of people without being more alive (I).
- Same time, **the page** (M). `page.sh` builds; `page-check.mjs` passes in Chromium at 390 pixels: first sound 119 to 179 ms for the four persons, Stop, a long text, no errors, no sideways scroll, on a machine with load 5. The published https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/people-live-18/ passes too (134 to 181 ms) and its `manboth` gives the same samples as the tested form (4 texts, 48 kHz). Its engine file still has the older, stronger colour (trial 3) for `womanclear`; that person is not on the page, so nobody hears it. `same.mjs`: 33 older persons, 84 comparisons, 0 other samples; 198 sounds of the two new persons all finite. The peak of 0.92 at 22,050 Hz is there again. Cost: `mansharp` 0.35, `manboth` 0.32, `womanstops` 0.27, `womanboth` 0.34, `womanclear` 0.34 of real time (Node, shared machine): the new parts cost nothing that I can measure.
- 06:55 UTC, **a new fault that the record does not see: the questions no longer go up** (M). This test was not in my plan. I found it because the clip `k2` ("Could you turn the music down a little, please?") ends 4.6 semitones lower in `man-best` than in `man-sharp`. Then 10 yes-or-no questions and the same 10 as statements (`check/data/texts-ask.json`), pitch by Praat from the sound, two noises. "Up": the end of the voice over the lowest pitch of the last 0.3 s, semitones.

| form | questions: up, mean | questions that go up by 2 semitones or more | end of a question against the middle of the sentence | end of a statement |
|---|---|---|---|---|
| `mansharp` | 4.4 | 8 of 10 | +2.0 | -4.6 |
| **`manboth`** | **1.3** | **1 of 10** | **-2.1** | -5.2 |
| `womanplain` | 2.9 | 6 of 10 | -0.2 | -2.9 |
| `womanstops` | 1.2 | 3 of 10 | -3.0 | -4.8 |
| `womanclear` | 1.4 | 2 of 10 | -2.7 | -4.5 |

  Reason (R, code): the older Kokoro network ends all sentences low, questions too (in its plan 0 of 10 go up), and `melody: 0.5` halves the rise that the work on the real readers put in on purpose. That work measured 64 % rising ends in questions of real readers and 56 % for our man ([real rhythm](../real-rhythm-20261230/README.md), section 20, R). So `manboth` and all women with `melody: 0.5` (also the woman of people-live-17) lose a repair that was made from real people. A person can hear this: "Did you lock the back door?" sounds like a statement (I).
- Same time, **and the judges reward this fault** (M, looked at after the fact, 40 texts, `both` - `sharp`): in the five yes-or-no questions (b02, b08, b21, d02, d13) UTMOS22 +0.104 (0.034), SCOREQ +0.081 (0.025), DistillMOS +0.157 (0.065). In the 35 other texts UTMOS22 only **+0.022 (0.016)**, SCOREQ +0.048 (0.018), DistillMOS +0.027 (0.013). So without the questions UTMOS22 does not show the gain (1.4 standard errors); the two others keep a small one.
- 07:21 UTC, **the melody in the voices of four real men** (M, 20 old-book sentences each, WORLD, every melody in the range of the reader; mean over the men, standard error over the sentences):

| in the voices of real men | UTMOS22 | SCOREQ | DistillMOS | DNSMOS P.808 | NISQA (not used) |
|---|---|---|---|---|---|
| middle (manboth) - ours | +0.027 (0.010) | +0.063 (0.011) | -0.012 (0.021) | -0.015 (0.012) | +0.002 (0.015) |
| his own pitch - ours | +0.037 (0.013) | +0.105 (0.020) | +0.101 (0.026) | -0.016 (0.014) | +0.030 (0.017) |
| his own pitch - middle | +0.009 (0.014) | +0.042 (0.019) | +0.113 (0.036) | -0.001 (0.013) | +0.028 (0.016) |
| older Kokoro network - ours | +0.010 (0.014) | +0.045 (0.017) | -0.041 (0.027) | -0.023 (0.013) | +0.004 (0.021) |
| am_michael's - ours | +0.021 (0.013) | +0.042 (0.019) | +0.054 (0.030) | -0.008 (0.014) | +0.005 (0.013) |
| am_fenrir's - ours | -0.014 (0.015) | +0.004 (0.021) | +0.031 (0.033) | -0.015 (0.011) | +0.032 (0.015) |
| wrong sentence - ours | -0.124 (0.012) | -0.143 (0.020) | -0.081 (0.024) | -0.010 (0.010) | -0.001 (0.021) |

  The judges do here what they must do: his own pitch is on top, a wrong sentence is at the bottom. **The new middle melody is over ours in two judges by more than 2 standard errors** (UTMOS22 +0.027 (0.010), SCOREQ +0.063 (0.011)), in a voice that has nothing of Kokoro. DistillMOS and DNSMOS P.808 hear no difference. The melody of am_fenrir gains nothing. So by my rule 3 the gain of the melody of the man is **not** only "more like Kokoro". My forecast (0.00) was wrong. These sentences are statements: they say nothing about the questions.
- Same time, **the woman, opinion on 16 new texts** (M, from text, four noises), and with the 24 of the record:

| form | texts | UTMOS22 | SCOREQ | DistillMOS | DNSMOS P.808 | NISQA (not used) |
|---|---|---|---|---|---|---|
| wboth | 16 | 4.344 | 4.601 | 4.020 | 3.859 | 3.459 |
| wclear | 16 | 4.347 | 4.594 | 4.054 | 3.857 | 3.457 |
| wstops | 16 | 4.336 | 4.531 | 3.672 | 3.754 | 3.442 |
| wstill | 16 | 4.348 | 4.593 | 4.051 | 3.856 | 3.460 |
| heart | 16 | 4.483 | 4.791 | 4.400 | 3.952 | 3.670 |
| **wclear - wboth** | 16 | +0.003 (0.002) 13 | -0.007 (0.002) 1 | +0.033 (0.006) 15 | -0.003 (0.005) 7 | -0.001 (0.007) 9 |
| **wclear - wstops** | 16 | +0.011 (0.009) 12 | +0.063 (0.014) 13 | +0.382 (0.065) 16 | +0.103 (0.029) 13 | +0.015 (0.037) 6 |
| **wboth - wstops** | 16 | +0.008 (0.008) 9 | +0.070 (0.014) 16 | +0.348 (0.063) 15 | +0.105 (0.030) 13 | +0.016 (0.040) 6 |
| **wstill - wclear** | 16 | +0.001 (0.001) 10 | -0.001 (0.001) 8 | -0.002 (0.002) 8 | -0.001 (0.001) 7 | +0.002 (0.003) 7 |
| **heart - wclear** | 16 | +0.136 (0.035) 16 | +0.197 (0.035) 15 | +0.347 (0.064) 15 | +0.095 (0.043) 11 | +0.213 (0.053) 14 |

| form | texts | UTMOS22 | SCOREQ | DistillMOS | DNSMOS P.808 | NISQA (not used) |
|---|---|---|---|---|---|---|
| wboth | 40 | 4.349 | 4.539 | 4.049 | 3.850 | 3.490 |
| wclear | 40 | 4.350 | 4.531 | 4.078 | 3.849 | 3.505 |
| wstops | 40 | 4.339 | 4.482 | 3.643 | 3.758 | 3.420 |
| **wclear - wboth** | 40 | +0.001 (0.001) 27 | -0.007 (0.001) 5 | +0.029 (0.004) 36 | -0.001 (0.004) 15 | +0.015 (0.006) 26 |
| **wclear - wstops** | 40 | +0.011 (0.006) 29 | +0.049 (0.009) 31 | +0.435 (0.048) 37 | +0.090 (0.017) 32 | +0.085 (0.028) 25 |
| **wboth - wstops** | 40 | +0.010 (0.006) 27 | +0.056 (0.009) 34 | +0.406 (0.048) 36 | +0.092 (0.018) 33 | +0.069 (0.029) 24 |

  The numbers of the record are there again, to the third digit: SCOREQ -0.007 (0.002), DistillMOS up, UTMOS22 and DNSMOS P.808 the same. The strict rule of the record fails again (3 standard errors); with a size of 0.02 (my rule 8, written before the numbers) **the opinion stays**. One still filter behind the engine (`wstill`, five points, the same for all texts) gives the same as `womanclear` within 0.002 in all judges: the colour is an equaliser and nothing more.
- 07:49 UTC, **wrong words of the man with new noises and other recognisers** (M, 16 new texts, 159 words, 0 dB, noises 9 to 12 of the engine; `check/scripts/hear5.py`):

16 texts, 159 words, 8 cells
| form | noise, four | two new | Whisper | Parakeet | Zipformer | Moonshine | beat | crowd | shape | white | clear |
|---|---|---|---|---|---|---|---|---|---|---|---|
| sharp | 28.9 | 35.4 | 23.5 | 21.3 | 27.4 | 43.4 | 14.2 | 52.1 | 24.1 | 25.1 | 1.4 |
| both | 26.1 | 32.7 | 21.4 | 17.8 | 25.6 | 39.8 | 13.4 | 48.5 | 22.2 | 20.4 | 1.1 |
| both - sharp | -2.8 (1.2) | -2.7 (1.6) | -2.1 (1.2) | -3.5 (1.4) | -1.8 (1.5) | -3.6 (2.4) | -0.9 (1.2) | -3.6 (2.9) | -1.9 (1.5) | -4.7 (1.5) | -0.3 (0.7) |

  `both` has 2.8 (1.2) points **fewer** wrong words, that is 2.3 standard errors; all four recognisers and all four noises have the same sign. Two of the recognisers (Zipformer, Moonshine) and all these noises are new. HuBERT with CTC hears nothing at 0 dB (98 % wrong for both forms), so it is not in the table; with it the difference is -2.2 (0.9). I counted the words of the record again with my own rule: 29.1 and 25.8 %, -3.2 (1.5), and for the woman -4.1 (1.2). The same as in the record.
- Same time, **level and peaks at other pitches** (M): `steady` works: at the pitch 1.5 `manboth` is 0.2 dB softer than without a correction (`mansharp` 1.8), `womanclear` 1.2 dB (`womanboth` 3.3). The engine gives samples over 1 for the men at high pitches (`manboth` up to 1.49 at 1.5, 1.03 at 1.3; the plain man 1.63), as before this work. The page plays with a gain of 0.62 and its dial ends at 1.3, so nothing is cut there. Somebody who uses the samples directly must take care.
- 07:59 UTC, **another kind of text: 20 sentences of old books** (M, from text, two noises):

| form | texts | UTMOS22 | SCOREQ | DistillMOS | DNSMOS P.808 | NISQA (not used) |
|---|---|---|---|---|---|---|
| sharp | 20 | 4.136 | 4.298 | 4.192 | 3.849 | 3.645 |
| both | 20 | 4.199 | 4.356 | 4.200 | 3.846 | 3.689 |
| stops | 20 | 4.172 | 4.326 | 4.226 | 3.859 | 3.653 |
| melody | 20 | 4.171 | 4.322 | 4.165 | 3.838 | 3.681 |
| **both - sharp** | 20 | +0.063 (0.017) 18 | +0.058 (0.017) 17 | +0.007 (0.017) 10 | -0.003 (0.038) 11 | +0.043 (0.041) 9 |
| **stops - sharp** | 20 | +0.036 (0.019) 15 | +0.028 (0.016) 14 | +0.033 (0.006) 18 | +0.010 (0.013) 11 | +0.008 (0.015) 9 |
| **melody - sharp** | 20 | +0.035 (0.009) 17 | +0.023 (0.012) 13 | -0.027 (0.018) 7 | -0.011 (0.037) 11 | +0.035 (0.035) 11 |
| **both - stops** | 20 | +0.026 (0.009) 14 | +0.030 (0.018) 12 | -0.026 (0.018) 4 | -0.013 (0.032) 8 | +0.035 (0.043) 11 |

  On old-book texts the gain is there too: UTMOS22 +0.063 (0.017) and SCOREQ +0.058 (0.017), 18 and 17 of 20 texts. DistillMOS and DNSMOS P.808 hear nothing. The stops again give DistillMOS +0.033 (0.006), now 18 of 20 texts. In DistillMOS the melody goes down (-0.026 (0.018)).
- 08:07 UTC, **a repair of the question ends, tried, not planned** (M, 10 questions and 10 statements, two noises). One condition in the engine: where the plan has a `rise` (yes-or-no questions only), do not mix in the older melody. Then `manboth` goes up in 8 of 10 questions again (mean 4.3, was 1.3), `womanclear` in 6 of 10 (3.0, was 1.4). Three statements compared: the same samples. The place is `if (style && this.older)` in `new-voice.js` of the page: add `&& !style.rise`. It is not in any page. Whether the judges like it less was not measured.
- Same time, **read again** (R): the record of clear words is finished; its form `bright` failed its own rule and is not in this work. The two later commits of the check of the corrections name this work as the next step, with a forecast for the man of UTMOS22 +0.05 and "wrong words the same". Nothing there changes this check.
- 08:25 UTC, **wrong words of the woman with new noises and other recognisers** (M, as for the man; the man again for comparison):

16 texts, 159 words, 8 cells
| form | noise, four | two new | Whisper | Parakeet | Zipformer | Moonshine | beat | crowd | shape | white | clear |
|---|---|---|---|---|---|---|---|---|---|---|---|
| sharp | 28.9 | 35.4 | 23.5 | 21.3 | 27.4 | 43.4 | 14.2 | 52.1 | 24.1 | 25.1 | 1.4 |
| both | 26.1 | 32.7 | 21.4 | 17.8 | 25.6 | 39.8 | 13.4 | 48.5 | 22.2 | 20.4 | 1.1 |
| wboth | 28.5 | 35.0 | 24.1 | 19.7 | 29.6 | 40.4 | 9.0 | 52.1 | 13.1 | 39.5 | 1.3 |
| wclear | 27.0 | 32.9 | 23.4 | 18.7 | 28.1 | 37.8 | 8.3 | 49.2 | 12.6 | 38.0 | 1.3 |
| wstops | 28.4 | 35.5 | 23.3 | 19.5 | 29.2 | 41.7 | 9.3 | 53.0 | 16.5 | 35.0 | 1.4 |
| both - sharp | -2.8 (1.2) | -2.7 (1.6) | -2.1 (1.2) | -3.5 (1.4) | -1.8 (1.5) | -3.6 (2.4) | -0.9 (1.2) | -3.6 (2.9) | -1.9 (1.5) | -4.7 (1.5) | -0.3 (0.7) |
| wclear - wboth | -1.5 (0.4) | -2.0 (0.7) | -0.7 (0.6) | -1.0 (0.7) | -1.5 (0.4) | -2.6 (1.3) | -0.8 (0.5) | -2.9 (0.8) | -0.6 (0.6) | -1.6 (0.8) | +0.0 (0.0) |
| wclear - wstops | -1.4 (0.9) | -2.5 (1.4) | +0.1 (1.3) | -0.8 (1.6) | -1.1 (1.4) | -3.9 (1.7) | -1.0 (1.1) | -3.8 (1.6) | -3.9 (1.2) | +3.0 (1.8) | -0.2 (0.2) |
| wboth - wstops | +0.0 (0.8) | -0.5 (1.1) | +0.8 (1.3) | +0.2 (1.3) | +0.4 (1.4) | -1.3 (1.3) | -0.2 (1.1) | -0.9 (1.5) | -3.4 (1.2) | +4.6 (1.8) | -0.2 (0.2) |
- 09:15 UTC, **paragraphs of about 90 words** (M, three texts of 25 to 29 s; the judges heard equal windows cut from them; noises from `lg/`):

| form | texts | UTMOS22 | SCOREQ | DistillMOS | DNSMOS P.808 | NISQA (not used) |
|---|---|---|---|---|---|---|
| sharp | 9 | 4.202 | 4.021 | 4.498 | 4.097 | 3.392 |
| both | 9 | 4.251 | 4.080 | 4.541 | 4.157 | 3.359 |
| wboth | 9 | 4.298 | 4.394 | 3.945 | 4.109 | 3.008 |
| wclear | 9 | 4.302 | 4.394 | 3.934 | 4.108 | 3.056 |
| **both - sharp** | 9 | +0.050 (0.014) 8 | +0.058 (0.014) 8 | +0.043 (0.019) 8 | +0.061 (0.031) 5 | -0.033 (0.046) 5 |
| **wclear - wboth** | 9 | +0.004 (0.005) 6 | -0.000 (0.002) 4 | -0.011 (0.008) 4 | -0.002 (0.005) 4 | +0.049 (0.018) 8 |

  All three paragraphs are complete in all four forms: at most 1 word of about 90 is not as in the text, in all forms the same one. The level of the four quarters stays within 1.7 dB, the pitch does not sink away, the ends are at zero, no sample over 0.81, clicks at most 0.2 each second and not more than before.
- 09:45 UTC, **is the melody only "more like this teacher"?** (M, 16 new texts, our engine with the learned stops; every other melody in the pitch range of `a`). `o`: ours. `a`: middle with the older network (`manboth`). `b`, `c`: middle with the answer of am_fenrir, am_puck. `t`: middle with am_michael's own answer. `f`: ours in the range of `a`:

| form | texts | UTMOS22 | SCOREQ | DistillMOS | DNSMOS P.808 | NISQA (not used) |
|---|---|---|---|---|---|---|
| o | 16 | 4.163 | 4.283 | 4.249 | 3.912 | 3.585 |
| a | 16 | 4.180 | 4.310 | 4.245 | 3.881 | 3.622 |
| b | 16 | 4.174 | 4.336 | 4.295 | 3.908 | 3.650 |
| c | 16 | 4.168 | 4.301 | 4.278 | 3.907 | 3.661 |
| t | 16 | 4.214 | 4.352 | 4.294 | 3.874 | 3.620 |
| f | 16 | 4.173 | 4.306 | 4.243 | 3.920 | 3.609 |
| **a - o** | 16 | +0.017 (0.023) 10 | +0.027 (0.018) 10 | -0.004 (0.028) 8 | -0.030 (0.018) 6 | +0.037 (0.037) 10 |
| **b - o** | 16 | +0.011 (0.028) 10 | +0.054 (0.025) 10 | +0.046 (0.014) 13 | -0.003 (0.021) 9 | +0.065 (0.032) 11 |
| **c - o** | 16 | +0.006 (0.012) 9 | +0.018 (0.020) 8 | +0.029 (0.018) 11 | -0.005 (0.023) 11 | +0.075 (0.044) 10 |
| **t - o** | 16 | +0.052 (0.022) 13 | +0.069 (0.022) 12 | +0.045 (0.023) 12 | -0.038 (0.018) 5 | +0.035 (0.045) 9 |
| **f - o** | 16 | +0.010 (0.008) 9 | +0.023 (0.012) 12 | -0.005 (0.017) 8 | +0.009 (0.014) 12 | +0.024 (0.040) 11 |
| **b - a** | 16 | -0.006 (0.020) 6 | +0.026 (0.020) 11 | +0.050 (0.024) 11 | +0.027 (0.025) 10 | +0.028 (0.021) 12 |
| **c - a** | 16 | -0.011 (0.021) 7 | -0.009 (0.013) 8 | +0.033 (0.025) 10 | +0.026 (0.028) 9 | +0.038 (0.031) 10 |

  No melody of another Kokoro voice is clearly worse or better than the one of `manboth`. **So the gain is not only "more like am_michael"** (my rule 3, both halves). But it is also so small on these texts that it cannot be told from zero: `a` against `o` is under 1.3 standard errors in all judges, and ours with only another range (`f`) gets about the same. Of the step of `manboth`, the melody part is the uncertain one.
- 10:52 UTC, **place in the file and colour as reasons** (M, 16 new texts, the man). `sharpmove`, `bothmove`: each sound 0 to 45 ms later, by lot. `sharpcol`: `sharp` with the mean spectrum of `both` for each sentence:

| form | texts | UTMOS22 | SCOREQ | DistillMOS | DNSMOS P.808 | NISQA (not used) |
|---|---|---|---|---|---|---|
| sharp | 16 | 4.154 | 4.265 | 4.230 | 3.878 | 3.616 |
| both | 16 | 4.177 | 4.306 | 4.263 | 3.894 | 3.602 |
| sharpmove | 16 | 4.147 | 4.257 | 4.225 | 3.850 | 3.590 |
| bothmove | 16 | 4.187 | 4.316 | 4.268 | 3.890 | 3.577 |
| sharpcol | 16 | 4.111 | 4.216 | 4.218 | 3.861 | 3.598 |
| **both - sharp** | 16 | +0.023 (0.031) 11 | +0.042 (0.024) 11 | +0.033 (0.031) 9 | +0.017 (0.022) 9 | -0.013 (0.035) 8 |
| **bothmove - sharpmove** | 16 | +0.040 (0.023) 12 | +0.059 (0.021) 12 | +0.043 (0.020) 10 | +0.041 (0.026) 12 | -0.013 (0.041) 7 |
| **sharpmove - sharp** | 16 | -0.007 (0.009) 8 | -0.008 (0.009) 6 | -0.004 (0.017) 8 | -0.028 (0.024) 6 | -0.026 (0.021) 7 |
| **bothmove - both** | 16 | +0.010 (0.012) 8 | +0.009 (0.008) 8 | +0.005 (0.011) 7 | -0.004 (0.008) 6 | -0.026 (0.017) 7 |
| **sharpcol - sharp** | 16 | -0.042 (0.014) 3 | -0.048 (0.017) 3 | -0.012 (0.009) 4 | -0.016 (0.019) 6 | -0.017 (0.019) 8 |

  Neither place nor colour makes the gain; the colour alone goes down (a filter in steps of 1/6 octave can also hurt the voice, so take this only as "not the colour"). With another place in the file the same comparison gives +0.040 (0.023) in place of +0.023 (0.031) in UTMOS22, and 2 or more standard errors in SCOREQ and DistillMOS. So 16 texts are at the limit of what these judges can see.
- 10:52 UTC, **what the tried repair of the questions does to the judges** (M, 10 questions, 10 statements, two noises, UTMOS22 only). Questions: `both` - `sharp` +0.050 (0.023); with the repair the gain is gone, +0.001 (0.010). Statements: `both` - `sharp` +0.051 (0.016), and the repair changes nothing. So UTMOS22 likes the falling questions better. am_michael also lets 7 of 10 of these questions fall. This is one more reason not to decide this point with a judge.
- Same time, **all texts that are not yes-or-no questions together** (M, not planned; 35 texts of today, 10 short statements, 20 old-book sentences): UTMOS22 +0.039 (0.010) on 65 texts, higher in 48. SCOREQ +0.052 (0.013) and DistillMOS +0.020 (0.010) on 55 texts. DNSMOS P.808 +0.007 (0.018). **This corrects my line of 06:55:** the gain does not come from the questions alone.
- 10:56 UTC, **the question ends are already repaired on the live page** (M). While this check ran, the coordinator put the repair from this log into https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/people-live-19/ (commit db7fdeee0, 07:06). I measured that page from master: `manboth` goes up in 8 of 10 questions, `womanclear` and `womanboth` in 6 of 10; the 10 statements have the same samples as the tested forms; nothing else in the engine is different from the build of `page.sh`. people-live-18 and the branch `wip/geckospeach-best-parts` still have the fault.
- 10:57 UTC, **the page people-live-19** (M): `page-check.mjs` passes: first sound 125 to 187 ms for the four persons, Stop, long text, no errors, 390 pixels. The likeness of its question sounds to the readers was not measured again; pitch and body are the same as in the tested forms.

## 7. Result (10:52 UTC)
**No person has listened. Only the owner's ear decides. All numbers here are from programs.**

### The man (`manboth`)
**Does it help?** Yes for the programs, by a little. The step is real, but smaller than the record says on my 16 texts, and **my own rule 1 is not met**: no judge is 2 standard errors up on these 16 texts alone. All other sets agree in direction: all 40 texts UTMOS22 +0.032 (0.015), 65 texts without questions +0.039 (0.010), paragraphs +0.050 (0.014). DNSMOS P.808 and NISQA hear nothing. He has 2.8 (1.2) points fewer wrong words in loud noise, also with new noises and new recognisers.
**How sure?** Sure that he is not worse for programs and that the words are at least as clear. Nearly sure of a small gain. Not known if a person hears it: +0.03 to +0.04 on a scale of 1 to 5 is small.
**One fault that the record does not have:** he no longer lets yes-or-no questions go up (1 of 10; `mansharp` 8 of 10; real readers about 6 of 10). This fault is in the branch, in the clips and on https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/people-live-18/ . It is repaired on https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/people-live-19/ .
**What to listen for:** (1) "Did you lock the back door?" and "Is it still raining in Leeds?": a question on people-live-19, a statement on people-live-18? (2) The end of sentences, clip k2 near 2.4 s and k6 near 3.6 s: calm, or tired and flat? (3) A buzz or a hard electronic sound in long vowels: `mansharp` has it as well, if it is there.
**One next step:** the owner compares the persons of `manboth` and `mansharp` on https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/people-live-19/ with two questions and three statements. Cost: about five minutes for the owner, no computing. Honest gain: nothing in scores; it decides if a step of 0.03 to 0.04 in UTMOS22 is one that a person hears. The chance that the owner hears a clear difference in statements is perhaps one third (I). In the questions both now go up.

### The woman (`womanclear`)
**Does it help?** For clear words yes, for a natural voice no. Against `womanboth` she has 1.5 (0.4) points fewer wrong words with my noises and recognisers; the record says 4.2 (1.2), so take about 2. Against `womanstops` 1.4 (0.9) fewer, not sure. The opinion does not move: UTMOS22 +0.003, SCOREQ -0.007 (0.002), DistillMOS +0.033. The strict rule of the record fails again, as it says. With a rule that has a size (0.02) she passes.
**How sure?** Sure that the opinion is the same within 0.01 for UTMOS22 and SCOREQ. Sure that words get a little clearer. It is an equaliser with five points and nothing more: one filter behind the engine gives the same scores.
**What to listen for:** (1) S, T and the edge of vowels at 3.5 to 5 kHz in `woman-colour` against `woman-both`: clearer, or sharp and thin? (2) A buzz: her harmonics are 5 dB more regular than those of af_heart at 2.5 to 5 kHz. (3) Questions: in the clips only 2 of 10 go up; on people-live-19 6 of 10, as in `womanplain`.
**One next step:** the owner compares `womanclear` and `womanboth` on https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/people-live-19/ (or the clips k1 to k6); if there is no sharpness, use `womanclear` in place of `womanboth`. Cost: five minutes of listening, no computing. Honest gain: about 2 points fewer wrong words in loud noise, 0.00 in opinion. She still loses about 0.14 in UTMOS22 and 0.35 in DistillMOS against af_heart, and nothing in this work changes that.

### Rules
| rule | result |
|---|---|
| 1, he helps for programs | **not met** on 16 texts (0.7 to 1.8 standard errors); the part for 40 texts is met (2.1) |
| 2, the stops help by themselves | met: DistillMOS 4, DNSMOS P.808 3 standard errors. The gain is small (0.01 to 0.04) |
| 3, only "more like this teacher" | **no**: other Kokoro men give the same gain, and in real men's voices the new melody is better in two judges |
| 4, place or colour | no |
| 5, clearer words | met: -2.2 (0.9) with five recognisers, -2.8 (1.2) without HuBERT |
| 6, new faults | none of the listed ones. The question ends were not in my list |
| 7, the colour gives words back | met with four recognisers (-1.5 (0.4)) and with the two new ones (-2.0 (0.7)); HuBERT is not counted |
| 8, the woman's opinion stays | met with the size 0.02; the strict rule of the record fails |
| 9, only an equaliser | yes for the opinion (0.002); words not tested |

### Forecasts against results
Right: only the stops and colour/place, the words of the man, `wclear` against `wboth` in opinion, `wstill`, the page, no drift. Wrong: the step of the man on new texts (+0.045 forecast, +0.023), old-book texts (+0.015 forecast, +0.063), other Kokoro voices (0.1 of the gain forecast, all of it found), real men (0 forecast, better in two judges), the words of the woman (-2.5 forecast, -1.5).

### Faults of the work
1. **The questions.** `melody: 0.5` halves the rise that an earlier work put in on purpose. No test of the work looks at it, and `womanboth` on people-live-17 has it as well.
2. No control for "only more like this teacher". I made it; the answer is good for the work.
3. The two parts were not separated on the new texts. The stops are steady, the melody is not: on my texts it alone is +0.019 (0.028) in UTMOS22.
4. The woman's test used the recognisers and two noises of the choice of the colour. With new ones the gain is about a third.
5. The strict SCOREQ rule had no size. The record says so itself.
6. The published engine of people-live-18 has the old, stronger colour for `womanclear`. No button uses it.
7. Buzz, clicks and long texts were not measured. I found no new fault there.

Checked and good: no text of the test in the learning or the choice (13 million words searched); the same place in the file; bands; likeness 0.31 or less; older persons with equal samples; finite samples; start under 0.2 s; Stop; cost; the clips are the frozen forms; the tables of the record from its data.

### Faults of this check
- 16 texts are few for a step of 0.03. I should have planned 40.
- The question test and the sum over 65 texts were made after I had seen numbers. The question ends themselves are counted from the pitch, not from a judge.
- I took HuBERT out after I saw that it hears nothing at 0 dB. The result with it is given for the man.
- Three of my texts were near old ones; I replaced them before any score.

### Not tested
A person's ear. A phone and Safari. Wrong words for the questions, for the stops alone and for `wstill`. SCOREQ and DistillMOS for the question repair. Other speeds in noise. Other languages and singing.
