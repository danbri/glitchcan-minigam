# Independent check of the text side and of the clear words (started 31 December 2026, 04:45 UTC)

By a second assistant that did not write the two works. **The answers are in sections 7 to 10.** Branch `wip/geckospeach-text-check` = `wip/geckospeach-text-side` + `wip/geckospeach-clear-words`. Marks: M measured, R read, I inferred, N not tested.
**No person has judged this. Only the owner's ear decides; a computer score never proves a good voice.**
I had read both records with all their numbers before I wrote this. Sections 1 to 5 were written and pushed before any number of this check.

## 1. Questions
**A. The text side** ([record](README.md)). It says: for the woman the melody loses most and the stops by rule second; the repair (stops from the picture, middle of two melodies) gives 0.62 of the loss back.
**B. The clear words** ([record](../clear-words-20261231/README.md)). It says: the learned correction of the man does not cost words; its duller colour hides a gain; `bright` fails its own rule; `sharp` needs no repair.

## 2. Seen by reading, before any number (R)
- Order of the commits: both plans come before the first numbers. The woman's form was frozen at 01:15 UTC, her test is of 01:31. The plan for B was written at 03:09, the first number on the texts B (hisses) at 03:14.
- **"The order of the parts is sure (four judges, both ways round)" is stronger than the table.** In UTMOS22 the stops and closings lose more (-0.072) than the melody (-0.059). For the stops only one direction was measured. The way back, from the page to better stops, gave +0.020 and -0.006. I test this.
- The repair was tested only as a whole. The share 0.62 can come from one of its two parts.
- The melody part goes toward Kokoro af_heart, and the measure of the loss is the distance to af_heart. The record says this openly. Its control is a second Kokoro voice. **There is no control with real people.**
- A middle of two melodies is also a flatter melody and a mean of two errors. No control for this.
- In B all recognisers and noises were seen in the choice. `sharp` was not chosen by this job.

## 3. Tests
**Texts:** 16 new sentences, `check/data/texts-new.json` (`q01` to `q16`), written by me now. No group of four words is in another text of `geckopeach/`, in the learning texts of the stops or in the new texts of the job "best parts" (M, `check/scripts/overlap.py`). Noises of the engine 5 to 8 (the works used 1 to 4 for the woman). All sounds go through `norm.py`. SE = standard error of the paired difference over the sentences. Judges: UTMOS22, NISQA-TTS, SCOREQ, DistillMOS.

**A1. The repair and its two parts, from text:** `now`, only the stops, only the middle of the melodies, both. Four noises.
**A2. Is it the middle, or is it Kokoro?** Our lengths, our levels, network T, stops by rule; only the melody changes (two noises):
`a` middle of ours and the older Kokoro network (the repair) · `b` middle of ours and af_bella · `c` middle of two draws of our own network of real readers · `f` ours, made as narrow as `a`.
**A3. Real people as control.** 20 sentences of CMU ARCTIC that real women read (slt, clb, eey, lnh). Engine as in A2, two noises. The pitch of the recording goes to our lengths by the distance of the spectra (dynamic time warping) and to the middle and the spread of the teacher. Melodies: ours; ours in that range; `a`; the older network; the teacher's answer for our lengths; the teacher's own reading brought over in the same way as the real readers (control of the way); af_bella; four real women; the melody of a wrong sentence (it must lose).
And in the recordings of slt and clb themselves (WORLD): their own pitch, our melody, `a`, the teacher's. The recordings are used only here and are not published.
**A4. The reason:** the numbers of the record again from its files, with the difference between the parts for each judge.
**A5. The stops:** their time error on my 16 texts against af_heart with our lengths; the page (JavaScript) against `stopfit.py` (Python).

**B1. Is the fault real?** `now`, `today`, `sharp`, `bright`, Kokoro; my 16 texts; new noises (other random numbers) of the same four kinds, 0, -2 and 3 dB; the two recognisers and a third one that has no model of the language (HuBERT large with CTC).
**B2. Is the reason the colour?** The same forms, each with the mean spectrum of the teacher (one still filter for each sentence).
**B3. Opinion of `bright` and `sharp`** with SCOREQ and DistillMOS too.
**B4. Hisses** at 2.5 to 7 kHz, 48 kHz, on my texts.

**C. For both:** bands to 14 kHz at 48 kHz; likeness from text to the ten ARCTIC readers in three models, my texts and the texts of the clips; the published clips made again from the committed code; the two pages: build, start, Stop, cost, other persons with equal samples, finite samples.

## 4. Rules
1. **The repair of the woman helps** (for programs) if both parts together are over `now` by 2 SE in UTMOS22 and in at least two of the three others, and no judge is lower by 2 SE.
2. **A part helps by itself** if two judges are higher by 2 SE and none is lower by 2 SE.
3. **The gain of the melody is only "more like Kokoro"** if the judges put the real women's own melodies (mean of four) lower than `a` by 2 SE in at least two judges AND not over ours by 2 SE in any judge. It is **not only that** if the real women are over ours by 2 SE in at least two judges. Else: not decided.
4. **The gain is only the middle** if `c` or `f` gives half or more of the gain of `a` in the mean of the four judges (each divided by its own loss in the record).
5. **The reason is right** if the melody loses more than the stops by 2 SE in at least three judges, and the stops lose by 2 SE in at least three judges.
6. **The fault of the words is real** if, on my texts and three recognisers, `today` minus `now` is over 1 point and over 2 SE; together with the 80 texts of the record I give the mean of all 96.
7. **The colour is the reason** if, with the colour of the teacher for both, `today` has fewer wrong words than `now` by 2 SE.
8. `sharp` and `bright` keep the words if they have not over 1 point more than `now` at 0 dB. The hisses keep the limit of the record, 1.5 dB.

## 5. Forecasts (I)
| | forecast |
|---|---|
| A1, both parts, UTMOS22 / NISQA / SCOREQ / DistillMOS | +0.04 / +0.08 / +0.07 / +0.12 |
| only the stops / only the melody, UTMOS22 | +0.02 / +0.025 |
| A2: `b`, `c`, `f` against the gain of `a` | 0.5, 0.5, 0.1 |
| A3: real women against ours | lower in UTMOS22 (-0.05), equal in the others: the judges do not know a natural melody |
| wrong melody | -0.15 in UTMOS22 |
| in the recordings: own pitch against `a` | own pitch higher by a little |
| A4 | melody first in three judges, not in UTMOS22 |
| B1, `today` minus `now` | +0.5 points (SE 1.5) |
| B2, with one colour | `today` -5 points |
| `sharp`, `bright` against `now` | -5, -6 |
| hisses, `bright` / `sharp` | +2 / +1.5 dB |
| clips, pages, other persons | equal; no fault |

## 6. Log
- 05:00 UTC, **a change of test A2 before any score of it** (M): I had read that a middle of two melodies is flatter. On my 16 texts it is not: spread inside a sentence 2.40 semitones for ours, 3.69 for the older network, 2.80 for the middle. So `f` is now ours made as **wide** as `a`. I add `d`: the second draw of our network alone.
- 05:01 UTC, A4 (M, from the files of the record, 23 choice texts; change of the score, SE in brackets):

| | UTMOS22 | NISQA-TTS | SCOREQ | DistillMOS |
|---|---|---|---|---|
| stops and closings by rule | -0.072 (0.031) | -0.019 (0.026) | -0.062 (0.013) | -0.093 (0.049) |
| the same, median sentence | -0.021 | +0.015 | -0.048 | -0.019 |
| melody, from the teacher's side / from the page | -0.059 / -0.061 | -0.204 / -0.219 | -0.228 / -0.201 | -0.313 / -0.186 |
| melody minus stops | +0.012 (0.035) | -0.193 (0.053) | -0.152 (0.039) | -0.156 (0.094) |

  The parts add up to the whole (UTMOS22 -0.086 of -0.088, NISQA -0.263 of -0.256, SCOREQ -0.282 of -0.253, DistillMOS -0.450 of -0.335), so nothing important is counted two times. But the order "melody, then stops" is over 2 SE in two judges only; in UTMOS22 the two are equal; and the stops lose by 2 SE in two judges only. By my rule 5 the reason is **likely, not sure**.
- 05:03 UTC, A5 (M, 16 new texts, 126 stops, af_heart with our lengths): middle time error **6.5 -> 4.0 ms**, over 10 ms 30 -> 12 %, error of the depth 6.1 -> 3.6 dB. The record says 6.2 -> 3.8 and 28 -> 11 %. JavaScript and Python: 123 of 124 stops equal in 0.05 ms, the largest difference 1.8 ms.
- 05:05 UTC, clips (M): made again from the committed code. The 14 clips `now` and `repair` of the woman (p1 `now` sentence by sentence) and the 28 clips of the man are the published ones (likeness of the wave 0.997 to 1.000; the rest is mp3). The page of `page.sh` gives the same samples as people-live-16 of master, both women (one text).
- 05:06 UTC, likeness from text (M, my 16 texts; highest of the ten readers in three models): woman `now` 0.28 / 0.34 / 0.19, repair 0.27 / **0.33** / 0.16; man `today` 0.22 / 0.30 / 0.18, `bright` 0.22 / 0.29 / 0.17, `sharp` 0.22 / 0.30 / 0.18. **The man without a correction 0.36 (reader jmk): over the limit.** On the clip texts he has 0.349. His 7 clips `no-correction` are published on the branch of the clear words.
- 05:09 UTC, bands at 48 kHz (M, 16 texts, one noise): woman, repair against `now`: no band from 70 Hz to 14 kHz changes by more than 0.14 dB. Man against Kokoro at 9.3 to 11.2 kHz: +1.4 (none), +2.2 (`today`), +1.9 (`bright`, `sharp`) dB: nothing new. Kokoro ends at 12 kHz.
- 05:09 UTC, B4, hisses at 2.5 to 7 kHz against the teacher (M, 43 hisses in my texts): none +1.8, `today` -0.8, **`bright` +1.2, `sharp` +0.9**. Here both are inside the limit of 1.5 dB. The record had +0.6 and +0.1 on texts A, +3.2 and +2.6 on texts B. So this rule depends on the texts more than on the voice.
- 05:09 UTC, A3, before any score (M): how alike are the melody curves of a sentence and those of a real woman who read it (likeness 1 = the same form, 20 sentences each)?

| reader | ours | the repair | older Kokoro network | the teacher |
|---|---|---|---|---|
| slt | 0.73 | 0.72 | 0.64 | 0.54 |
| clb | 0.69 | 0.70 | 0.63 | 0.53 |
| eey | 0.74 | 0.73 | 0.64 | 0.58 |
| lnh | 0.62 | 0.59 | 0.48 | 0.45 |

  **Our melody is nearer to real women than Kokoro's melody is.** The repair is as near as ours. So the distance to Kokoro is not a fault by itself.
- 05:20 UTC, **A1, the repair of the woman on 16 new texts, four new noises** (M, against `now`; in how many texts it is higher):

| | UTMOS22 | NISQA-TTS | SCOREQ | DistillMOS |
|---|---|---|---|---|
| af_heart / `now` / repair | 4.472 / 4.259 / 4.346 | 3.640 / 3.324 / 3.468 | 4.809 / 4.350 / 4.528 | 4.363 / 3.463 / 3.688 |
| **both parts** | **+0.087 (0.022) 14** | **+0.144 (0.062) 12** | **+0.178 (0.035) 15** | **+0.224 (0.062) 12** |
| only the stops | +0.045 (0.017) 13 | +0.042 (0.028) 10 | +0.077 (0.017) 16 | +0.115 (0.039) 13 |
| only the melody | +0.047 (0.019) 13 | +0.118 (0.044) 13 | +0.119 (0.026) 15 | +0.099 (0.062) 10 |

  The gain is there again and is larger than in the record. Each part helps by itself (rule 2), and the two gains add up. About 41, 46, 39 and 25 % of the distance to Kokoro's own sound comes back.
- 05:20 UTC, **A2, first two judges: only a melody of af_heart helps** (M, 16 new texts, our lengths, two noises, change against ours, UTMOS22 / NISQA-TTS):

| melody | change |
|---|---|
| `a` middle of ours and the older af_heart network (the repair) | **+0.065 (0.017) / +0.094 (0.044)** |
| `h` the older af_heart network alone | +0.066 (0.024) / +0.199 (0.043) |
| `t` af_heart's own answer | +0.075 (0.028) / +0.108 (0.059) |
| `b` middle of ours and af_bella | -0.019 (0.037) / +0.023 (0.059) |
| `x` af_bella alone | -0.099 (0.055) / +0.030 (0.050) |
| `c` middle of two draws of our network | -0.009 (0.016) / -0.060 (0.034) |
| `d` the second draw alone | +0.002 (0.020) / +0.009 (0.060) |
| `f` ours, as wide as `a` | +0.009 (0.011) / +0.020 (0.031) |

  So the gain is not a mean of two errors and not more spread. It comes only from the melody of the one voice whose sound our picture network and mouth network learned.
- 05:25 UTC, pages (M, Chromium at phone size, machine busy): `page.sh` and `page3.sh` build; all checks passed; first sound: women 61 to 74 ms, `manplain` 66 to 77, `mancorrect` 182 to 201, `mansharp` 186 to 206, `manclear` 160 to 172 ms; Stop works; no errors. `same.mjs`: 60 of 60 comparisons of other persons have equal samples; 135 sounds of the repaired woman are finite.
- 05:36 UTC, A2, the two other judges (M, SCOREQ / DistillMOS, change against ours): `a` +0.104 (0.018) / +0.017 (0.064); `h` +0.120 (0.029) / +0.132 (0.089); `t` +0.165 (0.030) / +0.204 (0.102); `b` +0.072 (0.034) / -0.021; `c` +0.006 / -0.033; `d` +0.002 / +0.026; `f` +0.019 (0.012) / +0.014. The same picture: a melody of af_heart helps, the other changes do not. Only SCOREQ also gives something to the middle with af_bella.
- 05:36 UTC, **B1 and B2, first two recognisers** (M, my 16 texts, 150 words, new noises, 8 cells at 0 dB; points of wrong words, SE in brackets):

| form | wrong words, % | against `now` | the same with the colour of Kokoro for all forms, against `now` of that colour |
|---|---|---|---|
| `now` | 32.5 | | |
| `today` | 32.9 | +0.5 (1.8) | **-4.7 (1.9)** |
| `bright` | 25.4 | **-7.1 (2.0)** | -4.5 (2.2) |
| `sharp` | 25.5 | **-7.0 (1.5)** | -2.8 (1.7) |
| Kokoro | 23.2 | -9.2 (3.9) | |

  All three points of the record come back: no fault at 0 dB, a hidden gain of about 5 points under one colour, and about 7 points for `bright` and `sharp`. Under one colour `sharp` and `bright` are not better than `today` (I: most of what they give for words is colour). At all levels together `today` is +1.8 (1.4); Whisper alone says +4.8 (1.7), Parakeet -1.1 (1.7).
- 05:45 UTC, words of the woman (M, same cells, two recognisers): `now` 21.9 %, repair 20.9 %, -1.0 (1.5). No loss.
- 05:46 UTC, `same3.mjs` (M): man9, woman9, man8, folds9 have equal samples (8 of 8); 14 sounds of the two new men are finite.
- 05:46 UTC, **A3, first two judges: on 20 sentences of old books the melody gives nothing in UTMOS22** (M, ARCTIC texts, our lengths, two noises, against ours; UTMOS22 / NISQA-TTS):

| melody | change |
|---|---|
| `a` the repair | -0.002 (0.013) / +0.082 (0.044) |
| `t` af_heart's own answer | +0.001 (0.018) / +0.216 (0.045) |
| `p` ours in her range | -0.010 (0.012) / +0.057 (0.031) |
| `w` her own reading, brought over like the readers | -0.067 (0.024) / +0.036 (0.053) |
| **four real women, mean** | **-0.112 (0.023) / +0.082 (0.028)** |
| `x` af_bella | -0.159 (0.041) / +0.050 (0.048) |
| `z` pitch of a wrong sentence | -0.394 (0.066) / -0.009 (0.048) |

  UTMOS22 puts the melody of real women UNDER ours and under the repair, although they are real readings of these sentences. A part of this (0.067) is the way they were brought over. NISQA-TTS does not hear a wrong melody at all. So these two judges cannot say which melody is natural.
- 05:46 UTC, likeness of the curves, mean of four women (M, 20 sentences): the women among themselves 0.74, ours **0.68**, the repair 0.68 (-0.004, SE 0.019), the older network 0.58, af_heart's own answer 0.56 (-0.12, SE 0.03), af_bella 0.50.
- 05:56 UTC, A3, the two other judges (M, 20 ARCTIC sentences, against ours, SCOREQ / DistillMOS): the repair +0.024 (0.020) / +0.026 (0.066); af_heart's own answer +0.043 (0.032) / +0.136 (0.102); her reading brought over -0.055 (0.034) / -0.079 (0.089); four real women **-0.146 (0.024)** / +0.016 (0.064); wrong sentence -0.537 (0.059) / -0.206 (0.085). So on these texts no judge gives the melody of the repair a clear gain (2 SE).
- 05:56 UTC, **two tests more, not in the plan, written before their numbers.** (1) My control can be unfair: I made the pitch of the women twice as wide as they spoke (1.6 to 3.2 semitones), to have the range of the teacher. So the same four melodies again with their own width (`slt1` ...). (2) `now`, only the stops, and the complete repair on the 20 ARCTIC sentences, from text: does the complete repair hold on texts of another kind? Forecast (I): the women with their own width still under ours in UTMOS22 (-0.06); the repair +0.03, all of it from the stops.
- 06:12 UTC, **the control in natural sound: the recordings of the four women with another melody** (M, WORLD for all, 20 sentences each, every melody in the range of the reader; change against her own pitch, SE over the 20 sentences; UTMOS22 / NISQA-TTS / SCOREQ / DistillMOS):

| melody in her own voice | change |
|---|---|
| ours | -0.036 (0.017) / -0.069 (0.022) / -0.084 (0.027) / -0.138 (0.025) |
| `a`, the repair | -0.033 (0.012) / -0.034 (0.023) / -0.075 (0.024) / -0.107 (0.017) |
| af_heart's own answer | -0.099 (0.018) / -0.003 (0.021) / -0.111 (0.027) / -0.028 (0.018) |
| af_heart's own reading | -0.101 (0.021) / -0.050 (0.020) / -0.152 (0.028) / -0.150 (0.030) |
| pitch of a wrong sentence | -0.279 (0.014) / -0.125 (0.037) / being scored / being scored |
| the repair against ours | +0.003 (0.017) / +0.035 (0.016) / +0.009 (0.024) / +0.031 (0.021) |

  Here all four judges do what a judge must do: the melody of the person herself is the best. Ours loses a little. **The repair is not clearly better than ours, and Kokoro's melody is not better than ours either** (two judges lower, two higher). (Her own pitch has the exact times, the others came over the time warping, so a part of the loss is the way.)
- So the gain of the melody in our engine needs our engine: the same melody gives nothing clear in the voice of a real person, and nothing clear in our engine for old-book sentences. In the record the melody costs the same with the true picture (UTMOS22 -0.059, SCOREQ -0.139) as with network T (R). So the picture network is not the reason. What stays (I): the mouth network, which heard only the sound of af_heart with her own melody.
- 06:12 UTC, the women with their own width in our engine (M, extra test 1): UTMOS22 -0.084 (0.021), NISQA-TTS -0.062 (0.031) against ours. My control was not unfair in UTMOS22; the plus in NISQA-TTS came from the wide pitch.
- 06:12 UTC, **the complete repair on 20 sentences of old books** (M, extra test 2, two noises, against `now`): UTMOS22 +0.020 (0.024), NISQA-TTS +0.099 (0.042); only the stops +0.007 (0.022) and +0.013 (0.019). Weaker than on everyday sentences.
- 06:12 UTC, B3, opinion of the man on my 16 texts, from text (M, four noises):

| against `now` | UTMOS22 | NISQA-TTS | SCOREQ | DistillMOS |
|---|---|---|---|---|
| `today` | +0.193 (0.025) | +0.121 (0.034) | +0.264 (0.026) | +0.538 (0.075) |
| `bright` | +0.190 (0.020) | +0.130 (0.040) | +0.281 (0.027) | +0.555 (0.076) |
| `sharp` | +0.181 (0.029) | +0.209 (0.053) | +0.331 (0.028) | +0.599 (0.074) |

  The gain of opinion stays with `bright`. `sharp` is over `today` in three judges, not in UTMOS22 (-0.012, SE 0.026).
- 06:42 UTC, **my third recogniser does not work in noise, so it is out** (M). HuBERT large with CTC (8-bit file) is perfect without noise, but in noise it writes nothing for 117 to 122 of 128 sounds of each form, Kokoro too. That gives 100 % wrong words and a difference of 0.0 for all forms. The mixing is right (the two others hear the same sounds well). A mean with it would only make each difference a third smaller, so its numbers are not used. In its place, decided now and before their numbers: **both** other recognisers that are on this machine, Zipformer (GigaSpeech, transducer) and Moonshine base (encoder and decoder). I report both, whatever they say. First I check only on `now` that they write words in noise.
- 06:40 UTC, end of the scores (M): wrong sentence in the voices of the women: -0.279 / -0.125 / -0.390 / -0.243. The repair on old-book sentences, SCOREQ / DistillMOS: +0.085 (0.024) / +0.114 (0.085); only the stops +0.042 (0.014) / +0.051 (0.036). Women with their own width against ours: -0.105 (0.018) / -0.009 (0.062).
- 07:05 UTC, **words with four recognisers** (M, my 16 texts, 0 dB, mean of Whisper small.en, Parakeet, Zipformer, Moonshine; points against `now`):

| form | wrong, % | mean of four | Whisper / Parakeet / Zipformer / Moonshine |
|---|---|---|---|
| `now` | 42.7 | | |
| Kokoro | 34.4 | -8.2 (3.0) | -7.3 / -11.2 / -7.8 / -6.7 |
| `today` | 42.9 | **+0.2 (1.7)** | +2.7 / -1.8 / +0.2 / -0.3 |
| `bright` | 35.9 | **-6.8 (1.8)** | -5.1 / -9.1 / -7.1 / -5.8 |
| `sharp` | 35.3 | **-7.4 (1.5)** | -6.5 / -7.5 / -7.8 / -7.6 |
| one colour: `today` against `now` | 36.9 | **-5.5 (1.4)** | -2.0 / -7.3 / -9.6 / -3.2 |

  All 96 texts (80 of the record and mine, Whisper and Parakeet, 0 dB, my word counter): `today` **-0.2 (0.7)**, `bright` -7.0 (0.7), `sharp` -6.4 (0.7).
  **By level, 96 texts:** at -2 dB `today` is **+3.0 (1.0)** worse, at 3 dB 1.1 (0.5) better. On my texts alone at -2 dB: +2.9 (1.7) with four recognisers, but Whisper makes it alone (+12.0, SE 4.0; the others -2.2, +1.2, +0.5) and only in white noise. So in the loudest noise a small loss is likely, not sure. `bright` and `sharp` were not heard at -2 dB on my texts.
- 07:20 UTC, words of the woman with the same four recognisers (M, my 16 texts, 0 dB): `now` 32.6 %, repair 31.3 %, **-1.3 (1.0)**. No loss; the gain of the record (11.7 to 9.1 %) is not proved here.
- The shell programs of all runs are in `check/scripts/runs/`. The stop times of A5 (1.6 MB) are not committed; `check/scripts/stops.mjs` and `stops.py` make them again.

## 7. Forecasts against results
Right: A4; the real women under ours in UTMOS22; own pitch best in the recordings; no fault of the words; the hidden gain; clips and pages. Too low: the gain of the repair (+0.087 for +0.04). Wrong: a middle with af_bella or of two draws would give half of the gain (it gives nothing); the wrong melody costs much more in UTMOS22 than I thought (-0.39 for -0.15); the hisses of `bright` and `sharp` are inside the limit here.

## 8. Rules
| rule | result |
|---|---|
| 1. The repair helps | **met**: all four judges over 2 SE, none lower |
| 2. A part helps by itself | **stops: met** (UTMOS22, SCOREQ, DistillMOS); **melody: met** (UTMOS22, NISQA-TTS, SCOREQ) |
| 3. Only "more like Kokoro" | **not decided by the letter**: UTMOS22 and SCOREQ put the real women under `a`, but NISQA-TTS puts them over ours when their pitch is made twice as wide. With their own width (added later) the rule is met. |
| 4. Only the middle | no: the middle of two draws and the wider pitch give under a fifth of the gain |
| 5. The reason is right | **not met**: melody over stops by 2 SE in two judges of three needed; the stops lose by 2 SE in two of three needed |
| 6. The fault of the words is real | **no** (+0.2, SE 1.7; 96 texts -0.2, SE 0.7) |
| 7. The colour is the reason | **met** (-5.5, SE 1.4) |
| 8. `bright`, `sharp` keep the words / the hisses | words yes; hisses +1.2 and +0.9 dB here: inside; on texts B of the record outside |

## 9. Answers
**A. Text side of the woman.**
- *Is the reason right?* Partly. The melody and the stops do lose, and the stops are truly badly timed. "The melody is the largest part, that is sure" is too strong: two judges of four say it clearly, UTMOS22 says equal. And "our melody loses" does not mean "our melody is less natural": ours follows real women **better** than Kokoro does (0.68 against 0.56), and in the recordings of real women Kokoro's melody is not better than ours. The judges give the loss only when af_heart's melody is replaced in a voice that learned from af_heart.
- *Does the repair help?* For programs yes, on new texts, more than reported, and each part by itself. On old-book sentences the gain is weaker (UTMOS22 +0.020, SE 0.024). The stops are the honest part: an error of time that gets smaller. The melody part is probably (I) for the most part "more like Kokoro". It does not go away from real women, so it does no harm that I can measure.
- *How sure?* The gain in the scores: sure. The stops as a true repair: likely. The melody as more natural: not shown. For a listener: not tested.
- *One next step:* the owner hears in the live page three forms of the woman without names: before, only the stops, both parts. Cost: about 30 minutes of work for one more person on the page, no learning, 5 minutes of listening. Honest expectation: a small difference; chance that the owner hears "both" as clearly more natural about 30 %.

**B. Clear words of the man.**
- *Is the reason right?* Yes. At 0 dB there is no fault, and the duller colour hides a gain of about 5 points. This holds with other texts, other noises and two other recognisers. One limit: in the loudest noise (-2 dB) `today` is probably about 3 points worse; the record gives this only as a hint, and it comes back.
- *Does the repair help?* `bright` and `sharp` both take away about 7 points and keep the gain in opinion. Under one colour neither is better than `today`: what they give for words is brightness (I). That `bright` "fails" for the hisses is right by the rule, but the rule is weak: the same voice is at +0.6, +3.2 and +1.2 dB on three sets of texts, because the teacher changes and not the voice. `sharp` "fails" and "passes" in the same way, so the two cannot be told apart by it. `sharp` is over `today` in three judges of opinion.
- *How sure?* No fault at 0 dB: sure. Colour as the reason: sure for programs. Fewer wrong words for people: not tested.
- *One next step:* keep `sharp` as the man, and let the owner compare `today`, `sharp` and `today` with a plain tone control that has the colour of `bright`, at equal loudness. Cost: about 20 minutes of work, no learning. Honest expectation: about 7 points fewer wrong words for programs, for people perhaps 2 to 4 (I), and no large change of naturalness.

## 10. Faults and limits
**Faults in the works**
1. **7 published clips of the man without a correction (`*-no-correction.mp3`, branch of the clear words) are of a voice at or over the limit of likeness**: 0.349 on the clip texts, 0.360 on mine (reader jmk, one of three models; limit 0.35). The record says "at the limit". He should not be published, or the clips should go. Master already took him from three live pages (commit d3b7cf95c).
2. Text side: "the order of the parts is sure", "four judges", "both ways round" (see 9.A). The stops were measured in one direction only.
3. Text side: no control with real people, so "loses" could not be read as "less natural".
4. Clear words: a limit for the hisses against one teacher and 40 texts is not a stable measure.

**Faults of this check**
- My third recogniser (HuBERT) did not hear anything in noise. I took two others after I saw that, before their numbers.
- Test `f` changed before its scores; the women's own width and the old-book test were added after the first numbers and are marked so.
- The melodies of the women came over by time warping. The same way costs af_heart's own reading 0.067 in UTMOS22, so more than half of their loss there can be the way. Against that control the women are lower in SCOREQ (-0.091, SE 0.044), not clearly in UTMOS22 (-0.044, SE 0.025).
- 16 and 20 sentences are few. All judges and recognisers are programs; UTMOS22 and SCOREQ learned from other synthetic voices.
- For some minutes I ran more than 2 threads. **Not tested:** any listener, iPhone and Safari, other languages, long texts, the woman with her learned correction, `bright` and `sharp` at -2 dB on my texts.
