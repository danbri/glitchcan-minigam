# Where does the naturalness get lost? (started 30 December 2026, 06:25 UTC)

Branch `wip/geckospeach-lost`, from `wip/geckospeach-join` (effe53c82). Marks: M measured, R read, I inferred, N not tested.
**No person has judged this. A computer score never proves a good voice.** Sections 1 to 5 were written and pushed before any number of this work.

## 1. The question
The voice is a chain: text -> times and melody -> picture of the sound (40 bands, network T) -> mouth and folds (29 controls, network) -> physical engine -> levels and filters of the person. Which part loses most of the naturalness? Only one part changes from step to step.

## 2. The steps
Woman: teacher Kokoro `af_heart`. Man: teacher Kokoro `am_michael` (synthetic voices, Apache-2.0). The engine is that of the page people-live-8.

| name | sound | what changes against the step before |
|---|---|---|
| `teacher` | the teacher, same band and level as the others | |
| `heard` | our mouth network and engine; it sees the true picture of the teacher's sound; times, pitch and vowel levels of the teacher; the closings of the folds are those found in the teacher's sound | mouth network, folds, tube, noise |
| `even` | the same, but the closings come by rule from the teacher's pitch, as on the page | small irregular changes of the folds |
| `picture` | the same, but the picture comes from network T | picture |
| `times` | the same, with our own lengths and pauses; the teacher's pitch and vowel levels are moved with the sounds | lengths and pauses |
| `melody` | our own pitch and vowel levels too: all from text | melody |
| `folds` | the folds of the person (`folds: 'breath'`; uneven pulses, more breath in weak voice, creak where the person has them) | |
| `person` | `woman8` and `man8` complete (body, hiss, high sounds, filters) | body, levels, filters |

Real readers: the networks of the ten ARCTIC persons (`hear-0`) learned from recordings. For four of them (bdl, rms, clb, slt), with sentences that the network did not learn: `teacher` (the recording), `heard`, `even`. There is no picture network for them.

Texts: 48 sentences for the test and 24 others for choices, from LibriTTS `test.clean` and `dev.clean`; no network learned them (the melody networks learned from `train.clean.100`; I check the words against the texts of the training of T and of the mouth). Each sentence is said alone.

## 3. The measures
All at 16 kHz, 70 to 7200 Hz, one level, the same low noise floor (`../natural-20261222/ear/scripts/norm.py`). **Correction of the check: only the WavLM and HuBERT measures got this preparation; UTMOS22, NISQA-TTS and the physical measures got the raw sound. See section 23.**

| family | measure | better |
|---|---|---|
| opinions 1 | UTMOS22 (wav2vec 2.0, learned from the VoiceMOS 2022 ratings) | higher |
| opinions 2 | NISQA-TTS (convolution network and LSTM on a mel picture, learned from ratings of synthetic speech; no speech model in it); beside it DNSMOS P.808 | higher |
| distance to people | WavLM base+ layers 6 and 9 and HuBERT base layer 6: Frechet distance of the 20 ms frames in 64 main directions, and a kernel distance of whole sentences, to about 450 sentences of about 75 readers of LibriTTS. Scale: each reader alone against all others | lower |
| physical | speed of the picture (modulation spectrum of 40 bands: 1 to 4, 4 to 10, 10 to 25, 25 to 50 Hz); how much a band differs from its mean in the same sound; period and strength changes of the folds; depth between the harmonics in four bands | like the teacher and the readers |

**Known damage first.** Each damage is made on the teachers and on real readers, 24 sentences: vocoder faults (WORLD analysis and synthesis; Griffin-Lim from a mel picture), buzz (WORLD with no noise part), flat melody (Praat PSOLA; control: PSOLA with nothing changed), noise (20 and 30 dB under the voice), smoothed picture (40 bands, over 60 ms and over 120 ms; and all changes in the bands x 0.7). A measure may speak about a step only if it sees the damage of that kind with the correct sign and 3 standard errors.

## 4. Forecasts (I, before any number)

| | woman | man |
|---|---|---|
| UTMOS22 of the teacher | 4.45 | 4.3 |
| loss `teacher` -> `heard` | -0.30 | -0.30 |
| `heard` -> `even` | -0.03 | -0.03 |
| `even` -> `picture` | -0.10 | -0.10 |
| `picture` -> `times` | -0.03 | -0.03 |
| `times` -> `melody` | -0.03 | -0.05 |
| `melody` -> `person` | +0.05 | -0.10 |
| distance to people, share of the whole loss in `teacher` -> `heard` | 60 % | 60 % |

I expect the engine with its mouth network to be the largest loss, and inside it the folds (too regular, too deep between the harmonics) and stops. The old value "hear2: 1.0 dB from the teacher" is a mean distance, and it hides this. I expect NISQA-TTS to hear the picture step more than UTMOS22 does.

## 5. Rules (before any number)
1. A step is the largest loss of a person if it has the largest loss in at least three of the four families (opinions 1, opinions 2, distance to people, physical), each over 2 standard errors of the paired difference. If the families do not agree, I say so and do not name one.
2. A repair is an option, off by default. It is chosen on the 24 choice sentences and tested one time on 24 new sentences, not used before.
3. A repair is good enough to be offered to the ear of the owner if: two families get better by over 2 standard errors, none gets worse by over 2, the wrong words do not grow by more than 1 point, and the physical measure that it repairs comes nearer to the teacher or the readers.
4. If these rules fail, the record says so. No limit changes after a number.

## 6. Clips
`clips/<text>-<woman|man>-<step>.mp3`, list in `clips/LIST.md`: 6 short texts and 1 paragraph, 8 steps, 2 persons (112 files). They were made before any score. Commit: see the next line.
**First clips: commit 7cd588f50, branch `wip/geckospeach-lost`.** Order for listening: 0teacher, 1heard, 3picture, 5melody, 7person.

**Third set (woman: `8trial-lighthiss`): commit 186b0a413.** **Second set of clips: commit bc3f664be** (`1heard-sizes`, `1heard-voice`, `8trial-quick`, `9folds8`; list in `clips/LIST.md`).

## 7. First result: is the picture of network T too smooth? No (measured, 07:00 UTC)
48 test sentences with the teacher's times and pitch. The picture (40 bands, 10 ms) against the teacher's true picture, dB in speech, each sentence at one mean level. Size: spread of ours over spread of the teacher inside one kind of sound; 1.00 is right, under 1 is too smooth. Program `scripts/picture.py`, all numbers in `data/pic-woman.json` and `data/pic-man.json`.

| what | woman | man |
|---|---|---|
| picture of T: error | 4.14 | 3.58 |
| picture of T: size of slow changes (under 5 Hz), quick changes (over 5 Hz) | 1.00, 1.00 | 1.00, 1.01 |
| our sound from the true picture (`heard`): error | 4.09 | 4.38 |
| our sound from the true picture: size of slow, quick changes | 1.06, 1.04 | 1.03, 1.01 |
| our sound from the picture of T: error | 5.10 | 4.96 |

- **Correction (07:22 UTC):** the first push of this table took 11 ms as the delay of our engine. The delay is 5.75 ms (measured: the smallest error is there, for both). The first numbers for our sound were therefore 0.4 to 0.7 dB too large. This table has the correct numbers.
- **The repair "restore the size of the changes" has no object.** T has the right size in each group of sounds and bands (lowest 0.98). It was trained to have it (read).
- The error is in the form of the changes, not in their size. The largest errors are in P T K B D G (5.8 and 5.4 dB in `heard`), and under 1 kHz.
- The mouth and the engine alone make about as much error (4.1 and 4.4) as T alone (4.1 and 3.6). An error of T can be another good reading of the same sentence; an error of `heard` cannot. A part of each error is the chance of the noise and the place of the pulses in the 25 ms window; the vocoder WORLD on the same sounds will show its size.

## 8. Look inside `heard` and `picture` (written before the first score, 07:14 UTC)
`scripts/swap.py` exchanges parts of the teacher's sound and our sound with the same times (48 test sentences):
`sizes` = our sound with the teacher's loudness in each of 40 bands each 5 ms (what stays is the fine form: pulses, noise, phases); `ours_sizes` = the teacher's sound with our loudness; `low`, `mid`, `high` = only the bands to 1 kHz, 1 to 3.5 kHz, over 3.5 kHz are ours; `voiced`, `noise` = only our vowels, nasals and L R W Y, or only our P T K B D G, hisses and H.
Forecast (I): `sizes` gets back 40 % of the loss of UTMOS22 and `ours_sizes` keeps 50 %; `voiced` loses more than `noise`; `mid` is the worst band. A joint between two sounds makes faults of its own, so a part under 2 standard errors counts as nothing.

## 9. The old number of `hear2`, 1.0 dB (measured)
The old distance (`Judge` of `text-20261229/scripts/drive.py`, dB over its floor) for the present page engine, 48 test sentences, error in brackets. Program `scripts/olddist.py`.

| sound | man | woman |
|---|---|---|
| `heard`: true picture, closings from the teacher | **1.21** (0.05) | 1.80 (0.03) |
| `even`: the same, folds by rule | 1.75 (0.08) | 2.35 (0.07) |
| `picture`: picture of T | 2.30 (0.09) | 3.26 (0.07) |

The old value was 0.94 to 1.00 (0.06 to 0.08) on 20 and on the listening texts. With 48 other sentences and the page engine it is 1.2: about confirmed, 0.2 to 0.3 larger. The woman's mouth (`hear-heart`) is 0.6 dB worse than the man's.

## 10. First scores of the steps, the woman (measured, 07:50 UTC; the check of the measures with known damage is not ready)
48 test sentences; in brackets the change from the step before, in standard errors. "Near frame" is the distance of each 20 ms to the nearest frame of 445 real sentences (WavLM layer 6; smaller is nearer).

| step | UTMOS22 | NISQA-TTS | near frame | harmonics over the middle, 1 to 2 kHz, dB | change of the period, % |
|---|---|---|---|---|---|
| teacher af_heart | 4.49 | 4.15 | 2.660 | 13.9 | 2.22 |
| `heard`: engine, all else from the teacher | 4.39 (-5.7) | 3.71 (-8.8) | 2.705 (+9.4) | 18.1 (+23) | 1.57 (-18) |
| `even`: folds by rule | 4.39 (0) | 3.69 (-1.5) | 2.701 (-2.0) | 18.2 | 1.56 |
| `picture`: picture of T | 4.40 (+0.8) | 3.77 (+2.6) | 2.705 (+0.8) | 18.3 | 1.54 |
| `times`: own times | 4.36 (-2.6) | 3.71 (-1.5) | 2.712 (+1.0) | 18.3 | 1.57 |
| `melody`: own melody | 4.27 (-5.0) | 3.52 (-4.9) | 2.694 (-3.0) | 19.4 (+6) | 1.16 (-14) |
| `folds`: repaired folds | 4.21 (-5.3) | 3.62 (+3.1) | 2.711 (+4.3) | 15.5 (-20) | 1.69 (+20) |
| `person`: woman8 | 4.07 (-8.1) | 3.64 (+0.5) | 2.749 (+10.7) | 15.6 | 1.68 |

- **Confirmed:** UTMOS22 of af_heart 4.48 (here 4.49) and of the woman 4.03 to 4.2 (here 4.07 to 4.27).
- The picture of T and our own times cost almost nothing in each measure.
- DNSMOS P.808 was stopped (it used 45 % of the time); only af_heart has a value.

## 11. A fault found inside `heard`: the voiced sounds do not change fast enough (measured, 08:05 UTC, 24 choice sentences)
`scripts/fast.py`: size of the changes at 25 to 50 Hz (faster than one sound: from pulse to pulse and in the noise), ours over the teacher's, same times. 1.00 is right.

| sounds | man: under 1 kHz, 1 to 3 kHz, over 3 kHz | woman |
|---|---|---|
| vowels | **0.46, 0.59, 0.86** | 0.69, 0.66, 0.74 |
| nasals | 0.52, 0.64, 0.70 | 0.65, 0.74, 0.72 |
| L R W Y | 0.56, 0.72, 0.87 | 0.75, 0.86, 0.87 |
| hisses and H | 0.69, 1.00, 0.93 | 0.88, 1.00, 0.92 |
| P T K B D G | 0.99, 0.88, 0.90 | 0.98, 0.83, 0.87 |

So the stops are about right, and the **voiced sounds** are too constant from one pulse to the next. The depth between the harmonics says the same: man 25 dB against 18 dB of the teacher (0.1 to 1 kHz) and 8.7 against 4.7 (1 to 2 kHz); woman 27.5 against 26.6 and 18.1 against 13.9. The slower changes (section 7) have the right size. The true closings of the teacher (`heard`) do not help, so the missing part is in the form, the strength and the noise of the pulses, not in their times.

**Plan of a repair (written before its first score).** Option `rough` of a person, off by default: larger changes of the period and the strength from pulse to pulse, and more breath in ALL voiced sounds (today `leak` works only in weak voice). Choice on the 24 choice sentences: the setting nearest to the teacher in section 11 and in the depth, but not over it, and not worse in UTMOS22, NISQA-TTS and near frame by more than 2 standard errors; if two are equal, the smaller one. Test one time on the 24 new sentences with the rule of section 5. Forecast (I): NISQA +0.2 for the man, UTMOS22 -0.05, near frame nearer by 0.02; for the woman nothing over the error, because `woman8` already has rough folds.

## 12. The loss of each part (measured, 08:15 UTC; all numbers with errors: `data/steps.json`)
48 test sentences; change from the step before; **bold** = over 5 standard errors. Near frame x 100, more is worse. "Quick" = size of the changes at 25 to 50 Hz, dB.

| part that changes | UTMOS22, woman / man | NISQA-TTS, woman / man | near frame (WavLM 6), woman / man | quick, woman / man |
|---|---|---|---|---|
| **mouth network and engine** (teacher -> `heard`) | **-0.09 / -0.25** | **-0.44 / -1.20** | **+4.5 / +8.2** | **-0.34 / -0.43** |
| folds by rule (`even`) | 0.00 / -0.02 | -0.02 / -0.01 | -0.4 / +0.4 | -0.01 / +0.01 |
| picture from text (`picture`) | +0.01 / +0.03 | +0.09 / +0.05 | +0.4 / -2.4 | +0.01 / 0.00 |
| own times (`times`) | -0.04 / -0.03 | -0.07 / +0.09 | +0.7 / +1.2 | -0.02 / -0.03 |
| own melody (`melody`) | **-0.09** / -0.10 | -0.19 / -0.03 | -1.8 / +1.8 | -0.01 / -0.03 |
| folds of the person (`folds`) | **-0.06 / +0.06** | +0.11 / +0.07 | +1.7 / +1.2 | **+0.04** / 0.00 |
| filters and tube of the person (`person`) | **-0.14 / -0.07** | +0.02 / -0.10 | **+3.7 / +2.7** | -0.03 / -0.04 |
| all | -0.42 / -0.39 | -0.51 / -1.12 | +8.8 / +13.1 | -0.36 / -0.52 |

Values at the ends: UTMOS22 4.49 -> 4.07 (woman), 4.25 -> 3.87 (man); NISQA 4.15 -> 3.64, 4.26 -> 3.14. Other real sentences (48 of LibriTTS, not in the reference): UTMOS22 4.03, NISQA 3.62, quick 1.76.

- **The largest loss is between the teacher's picture and the sound: the mouth network and the engine.** It is the largest in each family for the man, and in NISQA, near frame and the physical measures for the woman. In UTMOS22 the woman loses more by `person` (0.14).
- Text side: the picture of T, the times and the folds by rule cost nearly nothing here. The melody costs 0.1 in UTMOS22.
- **What these measures cannot say:** real readers get 4.03 and 3.62, the same as our woman. So a score like that of a real reader does not make our voice natural; UTMOS22 and NISQA mix the quality of the recording with nature. The Frechet and kernel distances to the readers do not fall in the order of the steps at all (the teacher is not nearer than we are: 0.85 against 0.76 to 0.78 for the woman): one person against 79 readers is far for the colour of the voice, not for nature. I do not use them for the decision. One sentence alone says nothing about a tiring melody over minutes.

## 13. The cause of the missing quick changes: two means after the mouth network (measured, 08:12 UTC)
After the network the page takes a mean over 7 steps (70 ms) of the tongue, lips and tube, and over 3 steps (30 ms) of breath, hiss and pulses (`smooth()` in `geckospeach.js`). 12 choice sentences, the man, teacher's times:

| mean over [mouth, breath and pulses] steps | quick changes in vowels, 3 bands, ours over the teacher | all quick, dB (teacher 1.82) | colour in 20 ms (teacher 6.16) | error of the picture, dB | likeness of the quick part |
|---|---|---|---|---|---|
| [7, 3], now | 0.51 0.63 0.87 | 1.38 | 5.58 | 4.68 | 0.81 |
| [7, 1] | 0.81 0.77 1.03 | 1.72 | 5.99 | 4.71 | 0.81 |
| [5, 1] | 0.81 0.79 1.04 | 1.75 | 6.12 | 4.68 | 0.82 |
| [3, 1] | 0.81 0.82 1.06 | 1.79 | 6.25 | 4.69 | 0.82 |
| [1, 1] | 0.81 0.83 1.08 | 1.85 | 6.38 | 4.73 | 0.82 |

The changes get the size of the teacher's, and their likeness to the teacher's does not fall: they are not only noise. Larger changes of the pulses alone (period, strength, form, breath) do not do this: they make the depth right but not the quick changes, or too much shimmer. Real readers of ARCTIC have the same gap (quick 1.99 -> 1.54, 2.08 -> 1.61, 1.71 -> 1.41, 1.78 -> 1.46 for bdl, rms, slt, clb), so it is not a mark of the synthetic teacher.

**The repair `rough.quick`** in `new-voice.js` (off by default). Candidates on the choice sentences, chosen by the rule of section 11: man8 and folds8 with [5, 1], folds8 with [3, 1], folds8 with [5, 1] and small changes of the pulse form (0.2); woman8 with [5, 1], [3, 1], and [5, 1] with the form.

## 14. Look inside the largest loss (measured, 08:30 UTC, 24 test sentences, `data/inside.json`)
Parts of the sounds of the teacher and of `heard` exchanged (section 8). Change against the teacher, in brackets standard errors.

| sound | UTMOS22, woman / man | NISQA-TTS, woman / man | near frame x 100, woman / man |
|---|---|---|---|
| all ours (`heard`) | -0.09 (3.8) / -0.20 (6.0) | -0.46 (6.8) / -1.24 (25) | +5.0 / +8.3 |
| **our fine form, the teacher's loudness in 40 bands each 5 ms** | -0.08 (3.2) / -0.13 (5.1) | **-0.42 (7.8) / -1.09 (21)** | +1.9 / +2.6 |
| the teacher's fine form, our loudness of the bands | -0.01 (3.6) / -0.03 (5.1) | -0.06 (3.4) / -0.27 (6.8) | +0.6 / +0.8 |
| only our **voiced sounds** | -0.05 (4.2) / -0.26 (8.9) | **-0.44 (7.2) / -0.91 (16)** | +2.6 / +4.5 |
| only our stops, hisses and H | -0.07 (3.4) / -0.20 (5.9) | -0.19 (3.9) / -0.25 (5.6) | +1.2 / +3.1 |
| only under 1 kHz ours | -0.08 / -0.09 | -0.21 / -0.53 | +1.4 / +2.7 |
| only 1 to 3.5 kHz ours | -0.04 / -0.07 | -0.05 / -0.13 | +1.7 / +3.4 |
| only over 3.5 kHz ours | -0.02 / -0.08 | -0.19 / -0.51 | +0.5 / 0.0 |

- **The loss is in the fine form of the voiced sounds** (pulses, noise between the harmonics, phases), not in the loudness of the bands. With the teacher's loudness in all bands our sound stays bad for NISQA; with our loudness on the teacher's sound nearly nothing is lost. So the picture and the movements of the mouth are good enough, and the **folds and the noise beside them** are not.
- Forecast check: I said that `sizes` gets back 40 % of the UTMOS22 loss (measured 15 % and 35 %) and that `ours_sizes` keeps 50 % of it (measured 9 % and 15 %): wrong, the fine form weighs more. `voiced` worse than `noise`: right for NISQA in both, in UTMOS22 only for the man. `mid` the worst band: wrong, it is the band under 1 kHz, then over 3.5 kHz.
- So `rough.quick` (section 13) can repair only the small part. I test it all the same, as planned.

## 15. The repair `rough.quick` fails (measured, 08:50 UTC, 24 choice sentences, `data/choice.json`)
| form | UTMOS22 | NISQA-TTS | near frame x 100 | quick changes, dB |
|---|---|---|---|---|
| man8 | 3.83 | 3.05 | 278.6 | 1.35 (teacher 1.85) |
| folds8 | -0.15 (8.9) | -0.09 (2.5) | +1.2 (2.4) | 1.41 |
| **man8, quick [5, 1]** | **-0.08 (4.2)** | **+0.08 (3.1)** | -0.3 (0.5) | 1.67 |
| folds8, quick [5, 1] | -0.22 (10) | +0.06 (1.5) | +0.8 | 1.71 |
| folds8, larger changes of the pulses, quick [5, 1] | -0.35 (13) | +0.03 | +1.3 | 1.75 |
| woman8 | 3.95 | 3.64 | 272.2 | 1.59 (teacher 1.9) |
| **woman8, quick [5, 1]** | **-0.43 (8.9)** | **-0.17 (3.0)** | +2.0 (3.6) | 2.22, too much |

- By the rule no form passes: UTMOS22 is worse by more than 2 standard errors in all. **So nothing goes to the test on the new sentences, and the 24 new sentences stay unused.** The option stays in the code, off by default, only for research. For the man one trial clip exists: an ear can decide between UTMOS22 and NISQA.
- For the woman the means hide noise of her network: without them the changes are larger than the teacher's.
- The physical measure of section 11 alone would have chosen this option. A nearer number is not a better voice.

## 16. Which part of the fine form? (measured, 08:55 UTC, 24 test sentences; programs `form.py`, `still.py`, `opinion.py`)
Frames of two periods with the teacher's closings. Change against the teacher (all with a low-pass at 7.3 kHz); in brackets standard errors.

| sound | NISQA, man | UTMOS22, man | NISQA, woman | UTMOS22, woman |
|---|---|---|---|---|
| ours (`heard`) | -1.10 (25) | -0.21 (6) | -0.55 (8) | -0.12 (4) |
| ours, the teacher's irregular part (what changes from period to period, breath) | -0.93 | -0.41 | -0.63 | -0.13 |
| ours, the teacher's phases | -0.98 | -0.19 | -0.44 | -0.12 |
| **ours, the teacher's size of each harmonic and of the noise between them** | **-0.48** | -0.22 | -0.42 | **-0.06** |
| ours, sizes and phases of the teacher | -0.14 | 0.00 | -0.09 | 0.00 |
| the teacher, our irregular part | -0.85 | -0.31 | -0.53 | -0.07 |
| the teacher, our phases | -0.35 | -0.21 | -0.33 | -0.06 |
| the teacher, our sizes | -0.88 | -0.20 | -0.36 | -0.09 |
| the teacher without an irregular part | -0.58 | -0.19 | -0.59 | -0.03 |
| ours, one fixed filter to the teacher's mean spectrum (60 Hz fine) | -1.06 | -0.23 | not ready | not ready |

- For the man the sizes of the single harmonics are the largest part (they give back 57 % of the NISQA loss); for the woman sizes, phases and irregular part weigh about the same. One fixed filter gives nothing.
- **Network or engine?** Eight old sentences of the reader bdl have all 29 controls fitted to the recording itself (`natural-20261222/ladder2`, fit B, an engine of 24 December). Loss against the recording, UTMOS22: fitted controls -0.47 (error 0.08), network `heard` -0.49 (0.09); NISQA -0.32 and -0.36. ~~With the best controls the loss stays. So it is in the engine: in its pulses and its noise, not in the network~~ **Corrected by the check (section 23): these numbers are the controls played by the page's code of 24 December. In the engine where they were fitted (`fit-copy` in the same file) the loss is only -0.31 in UTMOS22 and -0.08 in NISQA. Network or engine is not decided** (8 sentences of one man only; the fit has the old folds without the sharp closing).

**Next look (written before its numbers).** How many numbers must a pulse have? `pulse.py` moves the sizes of our harmonics to those of the teacher, but only (a) at the harmonics, smooth between them; (b) the same as a mean over 7 pulses; (c) with 4, 8 or 16 fixed curves over frequency, learned on the other half of the sentences, their amounts free for each pulse. Forecast (I): (a) keeps 80 % of the gain of `size`, (b) 50 %, (c) with 8 curves 50 %.

## 17. How many numbers must a pulse have? (measured, 09:05 UTC, 24 test sentences, `data/form-*.json`)
The sizes of our harmonics moved to the teacher's in each frame of two periods. Change against the teacher.

| sound | NISQA, man | UTMOS22, man | NISQA, woman | UTMOS22, woman |
|---|---|---|---|---|
| ours (`heard`) | -1.10 | -0.21 | -0.55 | -0.12 |
| all sizes, also between the harmonics | -0.48 | -0.22 | -0.42 | -0.06 |
| only at the harmonics, new for each pulse | -0.72 | -0.18 | -0.43 | -0.05 |
| the same as a mean over 7 pulses | -0.97 | -0.28 | -0.55 | -0.21 |
| 16 curves, amounts new for each pulse | -0.76 | -0.23 | -0.40 | -0.10 |
| 8 curves / 4 curves | -0.82 / -0.95 | -0.29 / -0.25 | -0.44 / -0.48 | -0.12 / -0.13 |
| one fixed curve | -1.12 | -0.22 | -0.55 | -0.12 |
| only the quick part of the 16 curves, the right one | -1.00 | -0.24 | -0.51 | -0.10 |
| **the quick part of ANOTHER sentence (right size, by chance)** | -1.04 | **-1.30** | **-1.26** | **-1.51** |
| half of that | -1.06 | -0.66 | -0.91 | -0.80 |

- What is lost is a form that **changes with the pulses and follows the speech**. A mean over 7 pulses loses nearly all of the gain; fixed curves give nothing.
- **Changes by chance make the voice much worse**, even with the right size. So a rule with random numbers cannot repair this part. That also explains why `rough`, `folds8` and `quick` cost UTMOS22.
- Forecast check: (a) 80 % of the gain of `size`: measured 61 % (man), 93 % (woman); (b) 50 %: measured 20 % and 3 %, wrong; (c) 8 curves 50 %: measured 46 % and 85 %.
- The rest is in the phases and the noise between the harmonics: sizes and phases together give back 87 % (man) and 83 % (woman) of the NISQA loss and all of the UTMOS22 loss (section 16).

## 18. Which measure sees which damage? (measured, 09:07 UTC, 12 sentences each: af_heart / am_michael / 12 real readers; `data/damage.json`)
Change by the damage. **Bold** = over 3 standard errors in the right direction.

| damage | UTMOS22 | NISQA-TTS | near frame x 100 (WavLM 6) | Frechet, HuBERT 6 | the physical measure that sees it best |
|---|---|---|---|---|---|
| vocoder WORLD | **-0.39 / -0.31 / -0.70** | **-0.26 / -0.22** / -0.14 | **+4 / +4 / +6** | +0.03 / -0.07 / +0.13 | depth 1 to 2 kHz **+4.8 / +3.4 / +3.9 dB** |
| WORLD without noise (buzz) | **-0.89 / -0.88 / -1.22** | -0.18 / **-0.22** / -0.34 | **+8 / +9 / +10** | +0.08 / -0.05 / +0.30 | depth 2 to 4 kHz **+3.4 / +2.3 / +3.6 dB** |
| phases lost (Griffin-Lim) | **-1.96 / -1.96 / -2.74** | **-1.18 / -1.06 / -1.04** | +3 / +2 / +4 | **+0.26** / 0.00 / **+0.37** | strength of the pulses **+0.6 / +0.5 / +0.7 dB** |
| PSOLA, nothing changed | -0.01 / -0.07 / -0.10 | 0.01 / -0.03 / -0.10 | 0 / +1 / 0 | -0.02 | period **-0.55 / -0.91 / -0.52 %** |
| flat melody | **-0.26 / -0.66 / -0.81** | **-0.43** / -0.08 / **-0.55** | +1 / +2 / +3 | **+0.47 / +0.28 / +0.46** | spread of the pitch **-2.7 / -2.9 / -2.9 semitones** |
| noise, 30 dB under | **-0.25 / -0.26 / -0.26** | **-0.37 / -0.32 / -0.85** | +1 / +1 / +1 | 0 | colour spread **-0.8 dB** |
| noise, 20 dB under | **-0.67 / -0.71 / -0.93** | **-1.31 / -1.31 / -1.34** | **+3 / +7 / +9** | **+0.19 / +0.31 / +0.67** | colour spread **-2.4 dB** |
| picture smoothed, 60 ms | **-0.14 / -0.21 / -0.33** | **-0.32 / -0.22 / -0.71** | **+2 / +2 / +3** | +0.15 / **+0.24 / +0.20** | changes at 10 to 25 Hz **-1.8 / -1.5 / -1.3 dB** |
| picture smoothed, 120 ms | **-1.38 / -1.22 / -1.38** | **-1.58 / -1.03 / -1.51** | **+14 / +22 / +20** | **+0.70 / +0.81 / +0.81** | the same, **-2.2 / -1.7 / -1.4 dB** |
| all colours 30 % nearer to the mean | **-0.10 / -0.26 / -0.32** | **-0.24** / -0.13 / **-0.68** | **+3 / +2** / +1 | **+0.16 / +0.15** / +0.12 | colour spread **-2.2 dB** |

- UTMOS22 sees each kind of damage. It is hardest on a buzz and on lost phases.
- **NISQA-TTS nearly misses a buzz** (0.2 of 5) and a flat melody of the man; it is hard on noise. So its large loss for our man is not a loss for "too regular". It fits a wrong form of the harmonics.
- The near frame sees the vocoder, the buzz and strong smoothing, nearly not the melody and not a little noise.
- The Frechet distance sees the flat melody and the smoothing, not the vocoder and the buzz. So its silence in section 12 says: our melody and our movement are not worse than the teacher's for it.
- The vocoder WORLD on the true teacher costs 0.3 to 0.4 in UTMOS22; our engine on the true picture 0.09 to 0.25. By this number our engine is already better than WORLD.
- None of the measures was made for a voice from a physical model. None can say "robot".

## 19. The plan for a training (not started; no paid compute)
**The check changes the first small proof and halves the expected gain: see the end of section 23.**
**Goal:** the engine gets pulses that can change as those of a person, and the mouth network gives their form.

1. **Engine:** today a pulse is a sum of five learned curves, and their amounts come from only three numbers (slackness, level, period). New: 16 curves over one period (sizes and phases to 7 kHz), with 16 amounts from the network for each pulse; and the breath gets 4 bands x 4 parts of the period. The old way stays the start (first five curves; the new amounts begin at zero), so step 0 is the voice of today.
2. **Losses:** those of the arm `hear`, and new: the sizes of the harmonics and of the noise between them in frames of two periods at the known closings (that of section 16, "sizes"), the phases of the first 24 harmonics against the closing, and the arm `band` (regular and irregular part). The means of 70 ms and 30 ms after the network get shorter ([5, 1]) **in the training**, because the network then learns to be quiet itself. A judge network (critic) only in the last leg, on frames of two periods.
3. **Data:** Kokoro-82M (Apache-2.0), af_heart and am_michael, 2 hours each, texts of LibriTTS train.clean.100 (CC BY 4.0) that are in no test; closings with `person.py build`. A real control: slt and bdl of CMU ARCTIC (free licence), 0.5 hours each. Known speed (read): 14.9 hours of Kokoro took 31 minutes on 6 runners.
4. **Time on 4 free GitHub runners (I):** data 1 hour; then two persons x two seeds, one runner each, 3 legs of 3.6 hours: 11 hours; test and clips 1 hour. Together about 13 hours, 50 runner hours.
5. **Expected gain (I, from the exchanges of sections 16 and 17):** for the sound from the true picture NISQA +0.3 to +0.6 (man), +0.1 to +0.15 (woman), UTMOS22 0 to +0.06 with the sizes alone; up to +0.9 / +0.45 and +0.2 / +0.1 if the phases come right too. The network must guess the changes from a picture with 25 ms windows, so I expect half of it.
6. **First small proof, before any runner (2 to 3 hours here):** fit the 16 free amounts of each pulse with gradients to 8 sentences of am_michael and 8 of af_heart, all other controls from today's network. Passed if the NISQA loss falls by a third or more for the man and UTMOS22 does not get worse by 2 standard errors. If this fails, the pulses are not enough, and the noise or the tube must change first: then no training starts.
7. Second proof (1 runner, 1 leg): the network learns the 16 amounts for 40 minutes of speech; on 20 held-out sentences the gain must be half of that of the fit.

This changes the voice in one place only. The melody (0.1 in UTMOS22) and the filters of `woman8` (0.14) are apart from it; the latter can be looked at at once: her tube, hiss and high part, one by one.

## 20. The step `person` of the woman, one part at a time (written before the numbers, 09:10 UTC)
The filters and the tube of `woman8` cost 0.14 in UTMOS22. I take away one part of `woman8` at a time, 24 choice sentences: `notube` (length and throat back to 1), `nohiss` (no list `hiss`), `nohigh` (no noise over 7 kHz from `high`, no `hissTop`), `nofolds` (no `pulses`, no `leak`). Only a report: these numbers were chosen for size, words and clearness, so I change nothing. Forecast (I): the tube costs most.

**Result (measured, 09:12 UTC; change against `woman8`, in brackets standard errors).** woman8: UTMOS22 3.95, NISQA 3.64.

| taken away | UTMOS22 | NISQA-TTS |
|---|---|---|
| tube (length, throat) | +0.03 (2.5) | +0.02 (0.6) |
| **list `hiss`** | **+0.17 (6.7)** | **+0.06 (2.5)** |
| noise over 7 kHz | 0.00 | -0.08 (4.4): keep it |
| folds (`pulses`, `leak`) | +0.09 (4.8) | 0.00 |

The forecast (tube) was wrong: it is the list of the hisses. Both opinion models agree, so this is a candidate for a small repair. **Rule, written before the numbers:** I take away one group of sounds of the list at a time (weak stops `T- K- P- D-`; `S Z SH ZH CH JH`; `TH F V DH HH`; `T K P B D G N`) on the 24 choice sentences. The form that goes to the test keeps as much of the list as possible and gets at least half of the gain. The list was made for clear words, so the test counts the wrong words too. The test runs one time, on the 24 new sentences, with the rule of section 5.

**Choice (measured, 09:25 UTC).** Change against `woman8`: without the weak stops UTMOS22 +0.07 (2.9), NISQA -0.01; without `S Z SH ZH CH JH` +0.04 (4.5), +0.02; without `TH F V DH HH` +0.04 (3.1), +0.03 (2.1); without `T K P B D G N` +0.02 (3.2), +0.01. The parts add up, no single one is the fault. The form with at least half of the gain that keeps the most: **`lighthiss`** = the list without `T- K- P- D- TH F V DH HH`: +0.11 (4.1), +0.02 (1.2). It goes to the one test on the 24 new sentences.

**The one test (measured, 09:33 UTC, 24 new sentences, `data/new-test.json`).** `lighthiss` against `woman8`:

| measure | woman8 | lighthiss | change (standard errors) |
|---|---|---|---|
| UTMOS22 | 4.09 | 4.14 | +0.05 (3.2) |
| NISQA-TTS | 3.71 | 3.72 | +0.01 (0.5) |
| near frame x 100, WavLM 6 / WavLM 9 / HuBERT 6 | 276.3 / 240.2 / 382.3 | 275.1 / 238.7 / 381.9 | -1.2 (3.0) / -1.5 (3.8) / -0.4 (1.1) |
| wrong words (small.en) | 1 of 231 | 1 of 231 | 0 |
| loudness of `T- D- TH F V DH HH` against af_heart, mean size of the error in two bands | 4.0 dB | 3.2 dB | nearer; but the weak T gets worse over 3 kHz (-5.0 -> -8.6 dB) |

It passes the rule of section 5 (two families better, none worse, words equal, the physical measure nearer). **The gain is small** (an eighth of her whole UTMOS22 loss) and half as large as on the choice sentences. It is `woman8light` in `data/forms.json`: an own form, nothing changes for `woman8`. I advise it only after an ear has heard `8trial-lighthiss` beside `7person`, because a weaker last T can make "hat" less clear, and words in noise are not tested.

## 21. The same steps from four real readers (measured, 09:33 UTC, `data/arctic.json`)
CMU ARCTIC, 40 sentences each that the network `hear-0` did not learn, Python engine at 16 kHz. Change against the recording.

| reader | UTMOS22 of the recording | `heard`: UTMOS22 | NISQA | near frame x 100 | quick changes, dB | then `even`: UTMOS22 | NISQA |
|---|---|---|---|---|---|---|---|
| slt (woman) | 4.39 | -0.24 (6.9) | -0.68 (9.9) | +5.9 (9.9) | -0.32 (15) | +0.04 | -0.03 |
| clb (woman) | 4.41 | -0.18 (6.9) | -0.18 (2.6) | +5.9 (13) | -0.32 (13) | +0.03 | -0.02 |
| bdl (man) | 4.31 | -0.50 (15) | -0.80 (10) | +7.2 (11) | -0.44 (17) | +0.09 | -0.01 |
| rms (man) | 4.42 | -0.23 (14) | -0.55 (6.6) | +11.7 (15) | -0.47 (26) | +0.03 | -0.04 |

**The same place, with persons and not with a synthetic teacher:** mouth network and engine lose in all four readers and in each family; folds by rule cost nothing in these measures. The men lose more than clb, as am_michael does. Here the Frechet distance (WavLM 6) also gets worse, by 0.03 to 0.11 (2.3 to 5.4 standard errors).

## 22. Answer
**Read section 23 first: the independent check corrects points 1 and 2 (the woman; "engine"; the size of the NISQA loss).**
1. The naturalness gets lost **between the picture of the sound and the sound: in the pulses and the noise of the engine in voiced sounds**, more for the man than for the woman. Three families of measures and four real readers agree.
2. Of the UTMOS22 loss of the whole chain this part is 64 % for the man (0.25 of 0.39) and 22 % for the woman (0.09 of 0.42); of the NISQA loss 107 % (1.20 of 1.12: later steps give a little back) and 86 % (0.44 of 0.51). For the woman UTMOS22 puts the filters of her person (0.14) and the melody (0.09) at the same height or over it.
3. It cannot be repaired by a rule: fixed curves do nothing, chance makes it worse. The plan of section 19 comes next, first its small proof.
4. Forecasts of section 4: `heard` -0.30 (measured -0.09 and -0.25: too dark), `even` -0.03 (0.00 and -0.02), `picture` -0.10 (+0.01 and +0.03: wrong), `times` -0.03 (right), `melody` -0.03 and -0.05 (-0.09 and -0.10: too bright), `melody` -> `person` (folds and filters together) woman +0.05 (-0.20: wrong), man -0.10 (-0.01: too dark). "The folds, too regular" was right as a place, but making them less regular by rule does not help.
5. Nobody has listened. The owner's ear decides if `1heard-voice` is really nearer to a person than `1heard`. **If the owner hears no large difference there, the plan of section 19 repairs the wrong thing.** (Check: compare `1heard-voice` with `1heard-7k`, not with `1heard`, which has a wider band.)

Deviations from the plan: DNSMOS P.808 was stopped; the exchanges have 24 of the 48 test sentences; the damage has 12 sentences for each voice; the quick opinions of sections 16 and 17 use only the two opinion models. Test sentences were used for the look inside, so they are not new for a later choice. The 24 new sentences are now used (woman, one test).

## 23. Independent check (started 30 December 2026, 09:34 UTC, by another agent)
Marks as above. Written before the new numbers: I say the 48 sentences of both teachers again, make the steps `heard`, `picture`, `times`, `melody`, `folds`, `person` again, and calculate the two opinion models with and without the common preparation of section 3 (`norm.py`: 70 to 7200 Hz, silence cut, one level, one floor). I also turn the order round: our times and our melody on the TEACHER's own sound (Praat PSOLA; control: PSOLA with his own times and pitch), because a loss on a sound that is bad already can be hidden. Forecast (I): the preparation takes 0.1 to 0.3 from the NISQA loss of the man and changes no order; the melody costs more on the natural sound (UTMOS22 -0.2) than on ours (-0.1).

**Faults found before the new numbers:**
1. **Preparation (R, `scripts/score.py`).** Section 3 says that all measures get the common preparation. Only the WavLM and HuBERT measures get it. UTMOS22, NISQA-TTS and the physical measures got the raw sound: the teacher with his silence and the band to 8 kHz.
2. **The clips of the decisive pair have different bands (M).** `1heard-voice` ends at 7.3 kHz, `1heard` at 11 kHz. New clips `0teacher-7k` and `1heard-7k` have the band of `1heard-voice`.
3. **"With the best controls the loss stays. So it is in the engine, not in the network" (section 16) is not supported by its own file.** `data/fit.json` has a third version that the text does not name: `fit-copy`, the sound of the engine in which the 29 controls were fitted. Eight sentences of bdl, against the recording: UTMOS22 -0.31, NISQA **-0.08 (error 0.08)**. Against `heard`: UTMOS22 **+0.18 (0.04; better in 8 of 8)**, NISQA **+0.28 (0.09)**. Only the same controls played by the page's code of 24 December (`fit-page`) lose as much as the network. So in this small sample better controls take away about a third of the UTMOS22 loss and most of the NISQA loss, and the way from the controls to the page costs a part. The network is not cleared.
4. **The rule of section 5 was not kept to the letter.** Its family "distance to people" is the Frechet and the kernel distance (section 3). They do not show a loss at `heard`: WavLM 6 woman -0.089 (7.6 standard errors, NEARER to people), man -0.016. The near frame took their place after the numbers, and "Deviations" did not say it. By the rule as written the man keeps three of four families (so his result stands), **the woman has two of four, and no largest loss may be named for her**.

**The new numbers (M, 10:20 UTC; `data/check.json`, programs in `scripts/check/`).** The steps made again give the values of section 12 (man `teacher` 4.25 and 4.26, `heard` 4.00 and 3.06; woman 4.49 and 4.15, 4.39 and 3.71; ends 3.87 and 4.07). The committed clips come from the committed code (likeness of the waves 0.96 to 0.99, k1 to k6, six steps, both persons).

Change from the step before, 48 test sentences, in brackets standard errors:

| step | UTMOS22 raw | UTMOS22 prepared | NISQA raw | NISQA, equal band and cut | NISQA, equal floor too |
|---|---|---|---|---|---|
| man, teacher -> `heard` | -0.25 (8.2) | -0.26 (9.7) | -1.20 (28) | -0.76 (13) | **-0.62 (12)** |
| man, `heard` -> `melody` (picture, times, melody) | -0.13 (4.5) | -0.09 (3.1) | +0.10 | +0.05 | +0.02 |
| man, `melody` -> `person` | -0.01 | 0.00 | -0.01 | -0.16 (6.8) | -0.17 (7.6) |
| man, all | -0.39 | -0.36 | -1.10 | -0.87 | -0.77 |
| woman, teacher -> `heard` | -0.09 (5.7) | -0.11 (7.0) | -0.44 (8.8) | -0.33 (5.6) | **-0.30 (5.6)** |
| woman, `heard` -> `melody` | -0.13 (6.1) | -0.12 (5.7) | -0.19 (4.0) | -0.14 (2.9) | -0.09 (2.1) |
| woman, `melody` -> `person` | -0.20 (10) | -0.23 (13) | +0.12 (2.5) | +0.02 | +0.03 |
| woman, all | -0.42 | -0.46 | -0.51 | -0.45 | -0.36 |

- **The place of the largest loss of the man stays, also with equal band, silence, level and floor.** But half of his NISQA loss (1.20 -> 0.62) was the preparation. UTMOS22 does not change.
- **The woman: not decided.** UTMOS22 puts her own tube, hisses and folds (0.23) before the step `heard` (0.11). NISQA says the opposite (0.03 against 0.30). The near frame has 4.5 against 3.7 (+1.7 for the folds), nearly equal.
- **Parts of the pulse (section 16), prepared, 24 sentences:** the teacher's size of each harmonic gives back 34 % of the man's NISQA loss (-0.60 -> -0.40; raw: 57 %), and **nothing in UTMOS22** (-0.24 -> -0.27). For the woman 48 % and 30 %, but only 9 % of NISQA without the noise floor. Only sizes AND phases together give nearly all back (man -0.11 and -0.02, woman +0.02 and -0.01). That is nearly the teacher's own sound, so it shows the place and is no proof that a new engine can reach it.
- **"Not the loudness of the bands" is true for the opinion models, not for WavLM.** In the table of section 14 the teacher's loudness takes the near frame from +5.0 to +1.9 (woman) and from +8.3 to +2.6 (man): two thirds of that loss. And in UTMOS22 the woman's stops and hisses lose as much as her voiced sounds (0.07 and 0.05).
- **The other order: our times and melody on the teacher's own sound.** Against PSOLA with nothing changed: man UTMOS22 -0.27 (9.4), NISQA -0.17; woman -0.21 (9.1), -0.27. On our sound the same two parts cost 0.10 to 0.13. But the control (changed and changed back, so the melody is the teacher's again) loses even more: man -0.38, woman -0.25. So the method itself makes most of this loss. **It gives only an upper limit: times and melody cost 0.1 to 0.27 of UTMOS22 on a natural sound.** My forecast (0.2) is not proved.
- **No other person changed (M):** all 16 persons of people-live-8 give the same samples with the engine before and after this work (one sentence, `folds: 'breath'`).
- The known damage was measured after the steps, not before them as section 3 says.

**What this changes in the plan (section 19).**
1. The small proof needs **two arms** on the same sentences of am_michael, with today's engine: (a) only today's 29 controls and closings, fitted with the new losses (sizes, phases, noise between the harmonics); (b) the same and the 16 free amounts for each pulse. If (a) gives most of the gain, no new pulse is necessary: a longer training of the mouth network with these losses is (it learned from less than one hour of each teacher). If only (b) gives it, the engine must change. If neither, stop.
2. The gain must be measured on prepared sound, in the page's code and in the training copy, because the way between them costs 0.15 in UTMOS22 and 0.24 in NISQA (8 old sentences).
3. Expected gain for the man from the sizes alone: NISQA +0.2 at most, UTMOS22 0. The phases must come right too; then at most +0.5 and +0.2. The numbers of point 5 in section 19 are about two times too high.
