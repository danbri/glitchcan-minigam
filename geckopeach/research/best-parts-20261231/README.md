# The best parts together: the man and the woman (started 31 December 2026, 03:46 UTC)

**Independent check: [check.md](check.md), section 7.** The man helps a little for programs, but in this form his yes-or-no questions no longer go up (repaired on people-live-19). The woman: clearer words, same opinion.

Branch `wip/geckospeach-best-parts` = `wip/geckospeach-correction-check` + `wip/geckospeach-text-side` + `wip/geckospeach-clear-words`. Marks: M measured, R read, I inferred, N not tested.
**No person has judged this. Only the owner's ear decides; a computer score never proves a good voice.**
Sections 1 to 6 were written and pushed at 03:51 UTC, before any number of this work.

## Results in short (06:18 UTC)

- **The man is good by all points of the rule** (24 new texts): `manboth` against `mansharp`: UTMOS22 +0.039 (0.014), SCOREQ +0.059 (0.021), DistillMOS +0.050 (0.015), wrong words in loud noise 29.1 -> 25.8 %, likeness 0.30 or less (limit 0.35), bands the same. DNSMOS P.808 and NISQA-TTS hear no difference. What stays against Kokoro am_michael: the melody.
- **The woman with the colour is not good by the rule, by one point of four:** `womanclear` against `womanboth`: wrong words 31.6 -> 27.4 % (`womanstops` 30.4 %), UTMOS22 the same, likeness in the limit, but SCOREQ -0.007 (0.002), more than 1 standard error.
- **One script** builds the page with four persons: `bash scripts/page.sh <empty folder>`, test `node scripts/page-check.mjs <folder>`. Clips: `clips/`.
- No person has listened.

## 1. Questions
1. **The man (the more important one).** Do the repairs of the text side (learned stops, middle of the two melodies) add to the sharper pulses (`correct: 'sharp'`), as the two gains add for the woman?
2. For the best man: which part of the loss against Kokoro `am_michael` stays, and is it the lengths, the melody, the picture or the engine?
3. **The woman.** Her learned correction makes her 1.4 to 2 dB duller at 2.5 to 5 kHz and costs about 2.6 points of wrong words in loud noise (R). Can a fixed colour in the engine, the same for all texts, give the words back and keep the opinion?

Known (R): the man with the first correction, stops and melody together: UTMOS22 +0.079, NISQA +0.035 on the choice texts, not tested on new texts. NISQA gives more points to any voice with less noise in it, so NISQA decides nothing here. It is in the tables only.

## 2. Forms, all from plain text
| name | what |
|---|---|
| `michael`, `heart` | Kokoro am_michael and af_heart (Apache-2.0, synthetic) |
| `plain` | `manplain` of people-live-15 and 17: no correction; lengths from many real readers |
| `today` | the same with the first correction (`mancorrect`) |
| `sharp` | the man of people-live-15 (`mansharp`) |
| `stops`, `melody`, `both` | `sharp` + learned stops of the man; + half of the older melody; + both. No other weight of the melody |
| `wstops` | the woman with the repair of the text side (`womanstops`) |
| `wboth` | the same with her learned correction (`womanboth`, people-live-17) |
| `wclear` | `wboth` with the fixed colour |

No network learns here. The stops of the man come from the text-side job (`stopfit.py`, Kokoro sound of learning texts).

## 3. Texts
- **Choice:** `v01` to `v24` without `v07` (old). For the colour: the 40 old texts `texts-a.json` of the clear-words job.
- **New:** 24 sentences, `data/texts-new.json` (`b01` to `b24`), written now. No same sentence and no shared group of four words with the texts of the learning, the choice and the tests of the older works; not found in `geckopeach/` or `docs/` (M, program `overlap.py` and `git grep`). One test at the end, for the man and the woman.

## 4. Measures
- One engine folder makes all forms, through the real audio thread at 48 kHz. **The same place in the file for all forms:** the delay of the correction filter (683 samples) is taken away. Then `ear/scripts/norm.py` for all.
- Opinion: UTMOS22, SCOREQ, DistillMOS, DNSMOS P.808 (and NISQA-TTS, not used). Mean of four noises of the engine: 1 to 4 for the choice, 5 to 8 for the test. Error = standard error of the paired difference over the texts.
- Wrong words at 0 dB: two kinds of noise (many voices, pink), two noises of the engine (5, 6), Whisper small.en and Parakeet; also clear speech. A sentence can have at most as many wrong words as it has words.
- Bands at 48 kHz up to 14 kHz. Clicks. Depth between the harmonics is not measured again.
- Likeness to the ten CMU ARCTIC readers, from text, three speaker models: 0.35 or less, before clips are named.

**Choice of the man's form (rule made now):** the form with the highest mean, over UTMOS22, SCOREQ, DistillMOS and DNSMOS P.808, of (gain over `sharp`) / (loss of `sharp` against the teacher). If two forms are within 0.05 of a share, I take the one with more UTMOS22.

**The colour of the woman (rule made now):** mean spectrum of `wstops` minus `wboth` on the 40 old texts, at equal level of the active parts. Trial 1: one number of dB over 1 kHz. Trial 2: four numbers (1 to 1.7, 1.7 to 2.5, 2.5 to 5, 5 to 7.3 kHz). If trial 1 brings all four bands to within 0.7 dB, trial 2 is not made. If the hisses S SH F TH with the colour are more than 1.5 dB over those of `wstops`, the colour goes only into sounds with voice. At most three trials.

**Question 2:** on the 24 new texts, after the test. From `all ours` one part at a time to the teacher's: lengths; melody (with voice on and off); picture (Kokoro says our lengths and our melody); and the other way: all parts of the teacher in our engine. What then still stays against his own sound is the engine.

## 5. Rules (I keep them)
**Man: good if**, on the new texts, against `sharp`: UTMOS22 is higher by more than 2 standard errors; SCOREQ and DistillMOS are not lower by 1 standard error; wrong words at 0 dB are not over 1 point more; likeness 0.35 or less; bands over 7.3 kHz within 1.5 dB.

**Woman: good if**, on the new texts: wrong words at 0 dB of `wclear` are not over 1 point more than `wstops`; UTMOS22 and SCOREQ of `wclear` are within 1 standard error of `wboth` (or higher); likeness 0.35 or less.

If a part is good: an option (off by default), finite samples at all speeds, pitches and sample rates, other persons the same samples, cost, first sound under 300 ms, and one script for a live page. If not: I say why.

## 6. Forecasts (I, before any number)
| | forecast |
|---|---|
| choice, man: `stops` / `melody` / `both` against `sharp`, UTMOS22 | +0.02 / +0.045 / +0.06 |
| new texts, man: `both` against `sharp`, UTMOS22 / SCOREQ / DistillMOS | +0.05 (0.02) / +0.05 / +0.08 |
| new texts, man: wrong words | -1 point |
| chance that the man passes | 65 % |
| what stays for the man in UTMOS22 | 0.10; most of it still the melody; the picture nothing; the engine with all parts of the teacher 0.04 |
| colour of the woman: one number | 2.0 dB |
| new texts, woman: wrong words, `wboth` / `wclear` against `wstops` | +2 points / 0 points |
| `wclear` against `wboth`, UTMOS22 / SCOREQ | 0.00 / 0.00 |
| chance that the woman passes | 55 % (the noise of the count is about 1.5 points) |
| the softness at pitch 1.5 and in "Shh!" | the numbers of the network go out of the range of its learning; a limit on its inputs repairs half of it |

**Limits before the start:** computer judges only; one teacher for each person; short read sentences; the choice texts were used in earlier choices; the check of these forms has the same author as the work.

## 7. Log
- 03:53 UTC, no sound yet: the engine (`scripts/engine.py`) is that of people-live-17 with the stops of the man and the option `clear`. All forms, with and without a correction, start inside 2 samples of 16 kHz of each other (M, one text). In the meantime another job emptied the folder with the files of SCOREQ and DistillMOS; I got the same files again from Hugging Face.
- 04:03 UTC, **bands of the man** (M, 23 choice texts, one noise, 48 kHz, against `sharp`): `both` at most 0.3 dB in each band from 70 Hz to 14 kHz. So the stops and the melody do not change the colour.
- 04:03 UTC, **her loss of colour is a hole, not a dull voice** (M, 40 old texts, equal level of the active parts, `wboth` minus `wstops`): -4.6 dB at 3.5 to 4 kHz and -6.5 dB at 4 to 4.5 kHz; all other bands from 1 to 14 kHz within 1.5 dB, some higher. Against af_heart (23 choice texts) `wstops` has +4.2 dB and `wboth` -1.5 dB at 4 to 4.5 kHz: so the correction takes away an excess, and a little too much. Trial 1 (one number over 1 kHz) and trial 2 (2.5 to 5 kHz as one band) cannot fill such a hole, so I made no sound of them. Trial 3 is five points: `clear: [[3150, 0], [3600, 4], [4000, 9], [4450, 6], [4700, 0]]` (Hz, dB; two rounds of fitting on the old texts). With it all bands over 1 kHz are within 1.7 dB of `wstops`, 3.5 to 5 kHz +0.2 dB; hisses -0.2 dB, so it can go into all sounds. *Forecast on old texts (I):* wrong words at 0 dB: `wboth` +2 points, trial 3 +0.5; UTMOS22 and SCOREQ of trial 3 against `wboth` -0.01 and 0.00.
- 04:06 UTC, **her softer voice at a high pitch, repaired** (M, level against the same tube without a correction, two texts): pitch 1: -1.4 and -0.8 dB; pitch 1.3: -2.3 and -1.6; pitch 1.5: -3.1 and -2.7 (the man at 1.5: -1.7 and -2.2). The network hears a pitch that it heard seldom and makes the pulses weaker. Repair, option `steady: true`: the network hears the pitch of the person and not that of the dial. Then -1.2 and -0.7 dB at 1.5 (the man -0.2 and -0.4). At pitch 1 all samples are the same as without the option. "Shh!": the corrected woman is only 0.5 dB softer than `wstops`; the 3.5 dB of the check are against the tube of 33 sections, which is louder than the longer tube. No repair needed.
- 04:19 UTC, **the choice of the man's form** (M, 23 old choice texts, four noises 1 to 4; second table: difference to `sharp`, standard error, in how many texts it is higher):

| form | UTMOS22 | SCOREQ | DistillMOS | DNSMOS P.808 | NISQA (not used) |
|---|---|---|---|---|---|
| michael | 4.240 | 4.367 | 4.067 | 3.834 | 3.863 |
| sharp | 4.002 | 4.210 | 3.990 | 3.762 | 3.647 |
| stops | 4.026 | 4.221 | 4.027 | 3.774 | 3.677 |
| melody | 4.062 | 4.288 | 4.040 | 3.783 | 3.673 |
| both | 4.093 | 4.311 | 4.071 | 3.770 | 3.673 |

| against `sharp` | UTMOS22 | SCOREQ | DistillMOS | DNSMOS P.808 | NISQA (not used) | of the loss |
|---|---|---|---|---|---|---|
| stops - sharp | +0.024 (0.013) 18/23 | +0.011 (0.007) 16/23 | +0.036 (0.011) 18/23 | +0.011 (0.024) 15/23 | +0.030 (0.024) 13/23 | share 0.20 (0.10 0.07 0.47 0.16) |
| melody - sharp | +0.060 (0.022) 18/23 | +0.078 (0.020) 19/23 | +0.050 (0.026) 15/23 | +0.020 (0.014) 12/23 | +0.025 (0.027) 14/23 | 0.42 (0.25 0.49 0.65 0.28) |
| both - sharp | +0.091 (0.025) 19/23 | +0.101 (0.020) 21/23 | +0.081 (0.027) 16/23 | +0.008 (0.026) 13/23 | +0.026 (0.022) 15/23 | 0.55 (0.38 0.64 1.05 0.11) |

  By the rule of section 4 the form is **`both`** (share 0.55; the next is `melody`, 0.42). The two gains add: UTMOS22 +0.024 and +0.060 alone, +0.091 together (forecast +0.06). DNSMOS P.808 hears nothing (+0.008 (0.026)). These texts were used in earlier choices, so the numbers are a little too good (I). `both` is frozen now: `manboth` = `mansharp` + `stops: 'man'` + `melody: 0.5` + `steady: true` (the last one does nothing at pitch 1). *Forecast for the new texts (I):* UTMOS22 +0.07 (0.025), SCOREQ +0.08, DistillMOS +0.06.
- Same time, **older persons** (M, sha256): 33 persons, 84 comparisons (two texts; other speeds and pitches for the corrected ones) between people-live-17 and the new engine: all samples are the same. 198 sounds of the two new persons (five sample rates 16 to 96 kHz, speeds 0.6 to 1.6, pitches 0.7 to 1.5, odd texts): all finite.
- 04:33 UTC, **the colour of the woman gives the words back** (M, Whisper small.en and Parakeet, 40 old texts, 0 dB, noises 5 and 6 of the engine; the colour was made from the spectrum of the same 40 texts, but not from a count of words):

40 texts, 439 words, 3512 words in noise for each form
| form | at 0 dB | many | pink | Whisper | Parakeet | clear |
|---|---|---|---|---|---|---|
| wstops | 24.9 % | 35.6 % | 14.2 % | 27.8 % | 22.0 % | 0.6 % |
| wboth | 25.9 % | 34.1 % | 17.7 % | 26.9 % | 24.9 % | 0.8 % |
| the colour, trial 3 | 22.9 % | 30.1 % | 15.8 % | 23.8 % | 22.1 % | 0.8 % |
| wboth - wstops | +1.0 (1.0) | -1.6 (1.5) | +3.5 (1.2) | -1.0 (1.6) | +2.9 (1.1) | +0.2 (0.2) |
| the colour, trial 3 - wstops | -2.0 (0.8) | -5.5 (1.6) | +1.6 (1.0) | -4.0 (1.2) | +0.1 (1.1) | +0.2 (0.2) |

  The fault of `wboth` is small in this count (+1.0 (1.0) points; the check had +2.6 (1.5) with other texts and noises), and it is only in the pink noise. With the colour she has 3.0 points fewer wrong words than `wboth` and 2.0 (0.8) fewer than `wstops`. Trial 3 goes on; its opinion on the choice texts is in the queue.
- 04:38 UTC, **likeness from text** (M, three speaker models, the highest of the ten ARCTIC readers; limit 0.35). 24 new texts: `sharp` 0.20 / 0.30 / 0.17, **`both` 0.19 / 0.30 / 0.16**, `wboth` 0.19 / 0.30 / 0.14; Kokoro am_michael himself 0.23 / 0.28 / 0.20. The seven texts of the clips: `both` 0.21 / 0.29 / 0.17, `wboth` 0.17 / 0.31 / 0.13, **`wclear` 0.17 / 0.32 / 0.14**. All are inside the limit. Bands of `both` against `sharp` on the new texts at 48 kHz: at most 0.3 dB from 70 Hz to 14 kHz, over 7.3 kHz 0.1 dB.
- **Clips for the owner,** folder `clips/`: `k1` to `k6` and `p1`, each as `man-kokoro` (am_michael), `man-sharp` (people-live-15), `man-best` (`both`), `woman-kokoro` (af_heart), `woman-both` (people-live-17), `woman-colour` (`wclear`, not yet tested). -23 LUFS, mp3 128 kbit/s, 70 Hz to 7.2 kHz. The commit is in the next line of this log.
- 04:41 UTC, **the page script** `scripts/page.sh <empty folder>` (from people-live-17 of origin/master) with `scripts/page-check.mjs` in Chromium at 390 pixels width (M, texts with results still open): four persons speak, Stop, long text, no errors, no sideways scroll; first sound 135 to 192 ms for the two new persons and `mansharp`, 140 to 242 ms for `womanboth`, on a machine with other work (load 7).
- **Cost** (M, processor time in part of real time, middle of 5 runs in turn, Node, shared machine): `manplain` 0.298, `mansharp` 0.340, **`manboth` 0.343**; `womanstops` 0.279, `womanboth` 0.335, **`womanclear` 0.347**. So the repairs of this record cost 1 to 4 %.
- 04:44 UTC, **opinion of the colour, trial 3 against `wboth`** (M, 23 choice texts, four noises): UTMOS22 +0.001 (0.002), DistillMOS +0.037 (0.010), DNSMOS P.808 -0.029 (0.034), but **SCOREQ -0.030 (0.005), lower in 20 of 23**. The loss is small, but it is more than 1 standard error, so trial 3 will probably fail the rule on the new texts (I). Reason (I): `wstops` itself has 4 to 5 dB more than af_heart at 4 to 5.5 kHz, and trial 3 brings this excess back.
- Trials 1 and 2 were never made as sound, so I make two more, the last ones. **Half:** half of the dB of trial 3. **Teacher:** the points bring her mean spectrum on the 23 choice texts to that of af_heart from 2 to 7 kHz: more at 2.5 to 4.2 kHz, less at 4.5 to 5.5 kHz. *Choice (rule made now):* from those of the three whose UTMOS22 and SCOREQ on the choice texts are not lower than `wboth` by more than 1 standard error, the one with the fewest wrong words on the 40 old texts. If there is none, the smallest loss in SCOREQ that has not more wrong words than `wstops`. *Forecast (I):* half: SCOREQ -0.012, words -1.5 points against `wboth`; teacher: SCOREQ +0.01, words -1.5.
- 04:59 UTC, **the one test of the man, opinion** (M, 24 new texts, noises 5 to 8 of the engine, all from plain text):

| form | UTMOS22 | SCOREQ | DistillMOS | DNSMOS P.808 | NISQA (not used) |
|---|---|---|---|---|---|
| michael | 4.276 | 4.314 | 4.242 | 3.944 | 3.901 |
| sharp | 4.123 | 4.253 | 4.250 | 3.883 | 3.681 |
| both | 4.162 | 4.313 | 4.300 | 3.883 | 3.696 |
| both - sharp | +0.039 (0.014) 16/24 | +0.059 (0.021) 18/24 | +0.050 (0.015) 18/24 | +0.001 (0.024) 10/24 | +0.015 (0.033) 13/24 | share 0.42 (0.25 0.99 0.01)

  Three judges put `both` over the man of people-live-15: UTMOS22 +0.039 (0.014), that is 2.8 standard errors; SCOREQ +0.059 (0.021); DistillMOS +0.050 (0.015). DNSMOS P.808 and NISQA-TTS hear nothing. The step is about half of that on the choice texts (+0.091), and also less than my forecast (+0.07): those texts were easy for it, because older works chose the stops and the weight of the melody there. DistillMOS puts `sharp` already over Kokoro, so it cannot say how much stays. The words are being counted.
- A fault of a program: the likeness program leaves a file in the folders of the sounds, and the judges read it as a sentence and stopped. `judges2.py` reads only wav files now; the two broken runs are made again.
- 05:05 UTC, **the one test of the man, words** (M, 24 new texts, loud noise at 0 dB of two kinds, noises 5 and 6 of the engine, two recognisers):

24 texts, 252 words, 2016 words in noise for each form
| form | at 0 dB | many | pink | Whisper | Parakeet | clear |
|---|---|---|---|---|---|---|
| sharp | 29.1 % | 34.5 % | 23.6 % | 31.9 % | 26.2 % | 0.8 % |
| both | 25.8 % | 31.6 % | 20.0 % | 28.3 % | 23.4 % | 1.0 % |
| both - sharp | -3.2 (1.5) | -2.9 (2.0) | -3.6 (2.0) | -3.7 (2.1) | -2.8 (1.8) | +0.2 (0.2) |

  `both` has 3.2 (1.5) points **fewer** wrong words than `sharp`; both kinds of noise and both recognisers agree. Why (I): the stops open at better moments, and the melody is nearer to the one that the picture and the mouth know.

**Answer 1: the man is good by all points of the rule.** UTMOS22 +0.039, more than 2 standard errors (2.8); SCOREQ and DistillMOS higher; wrong words not more but fewer; likeness 0.19 / 0.30 / 0.16 (limit 0.35); bands over 7.3 kHz within 0.1 dB. The gains of the stops and the melody add to the sharper pulses. For the owner to judge: this shows that programs prefer him, not that he sounds natural.
- 05:22 UTC, **the two last trials of her colour** (M; words: 40 old texts, 0 dB; opinion: 23 choice texts, four noises; `c2` = trial 3):

40 texts, 439 words, 3512 words in noise for each form
| form | at 0 dB | many | pink | Whisper | Parakeet | clear |
|---|---|---|---|---|---|---|
| wboth | 25.9 % | 34.1 % | 17.7 % | 26.9 % | 24.9 % | 0.8 % |
| wstops | 24.9 % | 35.6 % | 14.2 % | 27.8 % | 22.0 % | 0.6 % |
| c2 | 22.9 % | 30.1 % | 15.8 % | 23.8 % | 22.1 % | 0.8 % |
| half | 24.0 % | 32.1 % | 15.9 % | 24.1 % | 23.9 % | 0.8 % |
| teach | 23.0 % | 30.3 % | 15.8 % | 24.5 % | 21.5 % | 0.8 % |
| wstops - wboth | -1.0 (1.0) | +1.6 (1.5) | -3.5 (1.2) | +1.0 (1.6) | -2.9 (1.1) | -0.2 (0.2) |
| c2 - wboth | -2.9 (0.7) | -3.9 (1.1) | -1.9 (0.8) | -3.1 (1.1) | -2.8 (0.9) | +0.0 (0.0) |
| half - wboth | -1.9 (0.4) | -1.9 (0.7) | -1.8 (0.5) | -2.8 (0.6) | -1.0 (0.7) | +0.0 (0.0) |
| teach - wboth | -2.8 (0.6) | -3.8 (0.8) | -1.9 (0.9) | -2.3 (1.0) | -3.4 (1.0) | +0.0 (0.0) |

| colour minus `wboth` | UTMOS22 | SCOREQ | DistillMOS | DNSMOS P.808 | NISQA (not used) |
|---|---|---|---|---|---|
| trial 3 | +0.001 (0.002) 13/23 | -0.030 (0.005) 3/23 | +0.037 (0.010) 18/23 | -0.029 (0.034) 10/23 | +0.029 (0.018) 14/23 |
| half | +0.001 (0.001) 13/23 | -0.012 (0.003) 6/23 | +0.026 (0.008) 21/23 | +0.007 (0.026) 12/23 | +0.015 (0.010) 15/23 |
| teacher | +0.004 (0.002) 17/23 | -0.019 (0.003) 2/23 | -0.035 (0.014) 5/23 | -0.000 (0.016) 10/23 | -0.058 (0.013) 4/23 |

  All three colours give 2 to 3 points of the words back. **No colour keeps SCOREQ within 1 standard error**, because this judge moves nearly the same way in each text, so its error is very small (0.003 to 0.005 of a point). By the rule of 04:43 the choice is then **`half`**: the smallest loss in SCOREQ (-0.012) with not more wrong words than `wstops` (24.0 % and 24.9 %). Even the spectrum of af_heart herself loses SCOREQ points, so SCOREQ simply likes less sound at 3 to 5 kHz here (I).
- **Said before the test:** I expect that the woman fails the point "SCOREQ within 1 standard error" on the new texts, by about 0.01, and passes the points of the words, UTMOS22 and likeness. I do not change the rule. `womanclear` is frozen now: `womanboth` + `steady: true` + `clear: [[3150, 0], [3600, 2], [4000, 4.5], [4450, 3], [4700, 0]]`. The sounds of trial 3 on the new texts were made but not scored. The clips `woman-colour` of commit c0b1899d6 are trial 3; I make them again.
- 05:23 UTC, the seven clips `woman-colour` are made again with the frozen `womanclear` (half). Likeness from text of these (M): 0.17 / 0.32 / 0.13, inside the limit of 0.35.
- 05:38 UTC, **the one test of the woman** (M, the same 24 new texts, all from plain text; `wclear` = `womanclear`, frozen at 05:22):

24 texts, 252 words, 2016 words in noise for each form
| form | at 0 dB | many | pink | Whisper | Parakeet | clear |
|---|---|---|---|---|---|---|
| wstops | 30.4 % | 38.7 % | 22.0 % | 35.4 % | 25.3 % | 1.4 % |
| wboth | 31.6 % | 40.1 % | 23.2 % | 34.6 % | 28.7 % | 1.0 % |
| wclear | 27.4 % | 35.4 % | 19.4 % | 30.2 % | 24.7 % | 1.0 % |
| wboth - wstops | +1.3 (1.4) | +1.4 (1.9) | +1.2 (1.5) | -0.8 (2.7) | +3.4 (1.7) | -0.4 (0.3) |
| wclear - wstops | -2.9 (1.6) | -3.3 (2.3) | -2.6 (1.5) | -5.3 (2.4) | -0.6 (2.0) | -0.4 (0.3) |
| wclear - wboth | -4.2 (1.2) | -4.7 (1.4) | -3.8 (1.5) | -4.5 (1.5) | -4.0 (1.3) | +0.0 (0.0) |

| form | UTMOS22 | SCOREQ | DistillMOS | DNSMOS P.808 | NISQA (not used) |
|---|---|---|---|---|---|
| wstops | 4.341 | 4.450 | 3.623 | 3.761 | 3.406 |
| wboth | 4.352 | 4.497 | 4.068 | 3.843 | 3.511 |
| wclear | 4.352 | 4.490 | 4.094 | 3.843 | 3.537 |
| wboth - wstops | +0.011 (0.0084) 18/24 | +0.047 (0.0109) 18/24 | +0.444 (0.0673) 21/24 | +0.082 (0.0219) 20/24 | +0.105 (0.0389) 18/24 |
| wclear - wboth | +0.000 (0.0009) 14/24 | -0.007 (0.0020) 4/24 | +0.027 (0.0048) 21/24 | -0.000 (0.0053) 8/24 | +0.027 (0.0078) 17/24 |
| wclear - wstops | +0.011 (0.0087) 17/24 | +0.040 (0.0105) 18/24 | +0.471 (0.0665) 21/24 | +0.082 (0.0224) 19/24 | +0.131 (0.0374) 19/24 |

  Likeness of `wclear` on the 24 new texts 0.19 / 0.30 / 0.14 (limit 0.35). Bands at 48 kHz against `womanstops`: `wboth` -4.1 dB at 3.5 to 5 kHz, `wclear` -2.2 dB; other bands within 1.3 dB; hisses -1.5 dB and -1.1 dB.

**Answer 2, by the rule: the woman with the colour is NOT good, because of one point of four.**
  - Wrong words: passed. 2.9 (1.6) points fewer than `womanstops` and 4.2 (1.2) fewer than `womanboth`, in both noises and with both recognisers.
  - UTMOS22: passed, 0.000 (0.001) against `womanboth`.
  - **SCOREQ: not passed.** -0.007 (0.002), that is 3.5 standard errors. I said this before the test (forecast -0.01).
  - Likeness: passed.
  The loss of SCOREQ is 0.007 of a point, and her gain over `womanstops` is 0.047, so 85 % of the gain stays (M). A paired difference of a still filter has a very small standard error, so "within 1 standard error" is nearly "no loss at all" (I). The rule is not changed for that. DistillMOS puts her higher (+0.027 (0.005)). `womanboth` herself has 1.3 (1.4) points more wrong words than `womanstops`, so she also does not pass the point of the words here.
  What it means for a page (I): for clear words `womanclear` is the best woman that we have; for the program SCOREQ she is a hair lower than `womanboth`. The owner's ear must decide; the page script holds both.
- 05:51 UTC, **the teachers on the same 24 new texts** (M):

| form | UTMOS22 | SCOREQ | DistillMOS | DNSMOS P.808 | NISQA (not used) |
|---|---|---|---|---|---|
| michael | 4.276 | 4.314 | 4.242 | 3.944 | 3.901 |
| sharp | 4.123 | 4.253 | 4.250 | 3.883 | 3.681 |
| both | 4.162 | 4.313 | 4.300 | 3.883 | 3.696 |
| both - sharp | +0.039 (0.014) 16/24 | +0.059 (0.021) 18/24 | +0.050 (0.015) 18/24 | +0.001 (0.024) 10/24 | +0.015 (0.033) 13/24 | share 0.42 (0.25 0.99 0.01)

| form | UTMOS22 | SCOREQ | DistillMOS | DNSMOS P.808 | NISQA (not used) |
|---|---|---|---|---|---|
| heart | 4.469 | 4.658 | 4.421 | 3.950 | 3.736 |
| wstops | 4.341 | 4.450 | 3.623 | 3.761 | 3.406 |
| wboth | 4.352 | 4.497 | 4.068 | 3.843 | 3.511 |
| wclear | 4.352 | 4.490 | 4.094 | 3.843 | 3.537 |
| wboth - wstops | +0.011 (0.008) 18/24 | +0.047 (0.011) 18/24 | +0.444 (0.067) 21/24 | +0.082 (0.022) 20/24 | +0.105 (0.039) 18/24 | share 0.33 (0.09 0.23 0.56 0.44)
| wclear - wstops | +0.011 (0.009) 17/24 | +0.040 (0.011) 18/24 | +0.471 (0.067) 21/24 | +0.082 (0.022) 19/24 | +0.131 (0.037) 19/24 | share 0.33 (0.09 0.19 0.59 0.43)

24 texts, 252 words, 2016 words in noise for each form
| form | at 0 dB | many | pink | Whisper | Parakeet | clear |
|---|---|---|---|---|---|---|
| michael | 35.0 % | 46.0 % | 24.0 % | 38.2 % | 31.8 % | 1.2 % |
| sharp | 29.1 % | 34.5 % | 23.6 % | 31.9 % | 26.2 % | 0.8 % |
| both | 25.8 % | 31.6 % | 20.0 % | 28.3 % | 23.4 % | 1.0 % |
| sharp - michael | -6.0 (2.1) | -11.5 (3.2) | -0.4 (2.6) | -6.2 (2.9) | -5.7 (2.6) | -0.4 (0.3) |
| both - michael | -9.2 (2.3) | -14.4 (3.8) | -4.0 (2.1) | -9.9 (2.9) | -8.4 (2.6) | -0.2 (0.2) |

24 texts, 252 words, 2016 words in noise for each form
| form | at 0 dB | many | pink | Whisper | Parakeet | clear |
|---|---|---|---|---|---|---|
| heart | 25.4 % | 35.8 % | 15.0 % | 29.9 % | 20.9 % | 0.6 % |
| wstops | 30.4 % | 38.7 % | 22.0 % | 35.4 % | 25.3 % | 1.4 % |
| wboth | 31.6 % | 40.1 % | 23.2 % | 34.6 % | 28.7 % | 1.0 % |
| wclear | 27.4 % | 35.4 % | 19.4 % | 30.2 % | 24.7 % | 1.0 % |
| wstops - heart | +5.0 (3.1) | +2.9 (4.5) | +7.0 (2.7) | +5.6 (3.2) | +4.4 (3.5) | +0.8 (0.4) |
| wboth - heart | +6.2 (3.4) | +4.3 (4.9) | +8.2 (2.9) | +4.8 (3.9) | +7.7 (3.4) | +0.4 (0.3) |
| wclear - heart | +2.0 (3.0) | -0.4 (5.0) | +4.5 (2.3) | +0.3 (3.2) | +3.8 (3.4) | +0.4 (0.3) |

  In loud noise our man is clearer than am_michael (25.8 % and 35.0 %); the woman with the colour is near af_heart (27.4 % and 25.4 %, error 3.0).
- Same time, **the page** (M): `page.sh` and `page-check.mjs` pass in Chromium at 390 pixels width; first sound 134 to 210 ms for all four persons; Stop, long text, no errors, no sideways scroll, each data file loaded one time. I looked at the picture. `same.mjs` again with the frozen `womanclear`: 33 older persons with the same samples, 198 sounds of the new persons all finite. One thing to know: `womanclear` at a sample rate of 22,050 Hz and pitch 1.5 has a peak of 0.93 in "Pop, tick, tock, dog." (0.46 before); no clipping. Not tested: Safari, an iPhone.
- 06:12 UTC, **all forms of the man on the 24 new texts** (M):

| form | UTMOS22 | SCOREQ | DistillMOS | DNSMOS P.808 | NISQA (not used) |
|---|---|---|---|---|---|
| michael | 4.276 | 4.314 | 4.242 | 3.944 | 3.901 |
| plain | 3.944 | 3.982 | 3.698 | 3.703 | 3.308 |
| today | 4.107 | 4.203 | 4.162 | 3.835 | 3.438 |
| sharp | 4.123 | 4.253 | 4.250 | 3.883 | 3.681 |
| both | 4.162 | 4.313 | 4.300 | 3.883 | 3.696 |
| today - plain | +0.163 (0.013) 24/24 | +0.221 (0.017) 24/24 | +0.464 (0.050) 24/24 | +0.131 (0.022) 23/24 | +0.130 (0.030) 20/24 | share 0.64 (0.49 0.67 0.85 0.55)
| sharp - plain | +0.180 (0.018) 23/24 | +0.271 (0.018) 24/24 | +0.552 (0.055) 24/24 | +0.180 (0.023) 23/24 | +0.373 (0.039) 24/24 | share 0.78 (0.54 0.82 1.01 0.75)
| both - plain | +0.218 (0.022) 23/24 | +0.331 (0.026) 24/24 | +0.601 (0.064) 24/24 | +0.180 (0.029) 21/24 | +0.388 (0.046) 22/24 | share 0.88 (0.66 1.00 1.11 0.75)

24 texts, 252 words, 2016 words in noise for each form
| form | at 0 dB | many | pink | Whisper | Parakeet | clear |
|---|---|---|---|---|---|---|
| plain | 39.5 % | 47.5 % | 31.5 % | 44.3 % | 34.7 % | 1.0 % |
| today | 39.1 % | 47.9 % | 30.3 % | 43.3 % | 34.9 % | 1.0 % |
| sharp | 29.1 % | 34.5 % | 23.6 % | 31.9 % | 26.2 % | 0.8 % |
| both | 25.8 % | 31.6 % | 20.0 % | 28.3 % | 23.4 % | 1.0 % |
| today - plain | -0.4 (1.2) | +0.4 (1.9) | -1.3 (2.2) | -1.1 (1.9) | +0.2 (1.4) | +0.0 (0.4) |
| sharp - plain | -10.5 (2.0) | -13.0 (2.8) | -7.9 (2.4) | -12.4 (2.6) | -8.5 (2.0) | -0.2 (0.3) |
| both - plain | -13.7 (2.4) | -15.9 (3.1) | -11.5 (2.8) | -16.1 (2.6) | -11.3 (3.0) | +0.0 (0.5) |

  The last column is the part of the loss against am_michael that came back (mean of the judges with a loss over 0.03): first correction 0.64, sharper pulses 0.78, with stops and melody 0.88. The first correction does not help the words in noise (-0.4 (1.2)); the sharper pulses do (-10.5 (2.0)).
- A fault found in question 2: the arm "his lengths" got our melody for OUR times, because the engine copy did not read the times that the program gave (`given.py` of the text-side record was not applied). UTMOS22 3.62 was the warning. The arm is made again with it and scored again; the first number is not used.
- 06:18 UTC, **question 2: what is still lost by the man** (M, 23 of the 24 new texts, four noises; the stops program left one text out; differences to `both`, standard error):

23 texts

| `both` with | UTMOS22 | SCOREQ | DistillMOS | DNSMOS P.808 | NISQA (not used) |
|---|---|---|---|---|---|
| nothing (the level) | 4.156 | 4.305 | 4.293 | 3.887 | 3.708 |
| his lengths | -0.065 (0.022) | -0.212 (0.017) | -0.070 (0.021) | -0.051 (0.038) | -0.223 (0.045) |
| his melody | +0.059 (0.014) | +0.096 (0.031) | +0.029 (0.017) | +0.049 (0.020) | +0.099 (0.042) |
| the true picture | -0.051 (0.024) | -0.059 (0.020) | -0.059 (0.014) | -0.007 (0.027) | -0.076 (0.054) |
| his lengths, melody and levels | +0.089 (0.018) | +0.093 (0.027) | +0.041 (0.021) | +0.019 (0.035) | +0.055 (0.047) |
| all parts of his, in our engine | +0.090 (0.023) | +0.063 (0.026) | +0.005 (0.022) | +0.047 (0.030) | +0.128 (0.054) |
| his own sound | +0.117 (0.029) | +0.011 (0.033) | -0.049 (0.027) | +0.058 (0.039) | +0.210 (0.086) |

**Answer:**
  - **The melody is the part that stays.** Against am_michael `both` still loses 0.117 (0.029) in UTMOS22 and about 0.06 in DNSMOS P.808. SCOREQ and DistillMOS see no loss. His melody alone gives half of the UTMOS22 back (+0.059), and +0.096 in SCOREQ.
  - **Lengths:** his lengths with our melody make our man worse in four of five judges (-0.065 in UTMOS22). So our lengths, from many real readers, are not the loss. But our melody was made for our lengths, so a part of this can be a bad fit of the two (I).
  - **Picture:** the true picture is not better but a little worse (-0.05). The correction learned with other pictures; that can be the reason (I).
  - **Engine:** with all his parts, `both` minus his own sound is -0.027 in UTMOS22, +0.05 in SCOREQ and DistillMOS. For these judges the engine with the sharper pulses loses nearly nothing now. This says nothing on what a person hears.
  - Limit: the text-side record found that UTMOS22 also takes points from another good voice of Kokoro with its own melody. So "his melody is better" can also mean "the judge likes the melody of this teacher".
- **Not done:** no person has listened; Safari and an iPhone; the tilt of the sound at other volumes. The engine files in `geckopeach/` are older than those of the live pages; the full engine is made by `scripts/engine.py` from people-live-17, as in the records before.
