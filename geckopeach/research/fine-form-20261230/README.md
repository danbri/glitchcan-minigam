# Which part of the fine form makes the machine sound? (started 30 December 2026, 08:50 UTC)

Branch `wip/geckospeach-fine`, from `wip/geckospeach-join`, with `wip/geckospeach-lost` merged in. Marks: M measured, R read, I inferred, N not tested.
**No person has judged this. A computer score never proves a good voice.** Sections 1 to 6 were written and pushed before any number of this work.
This file is the diagnosis. The two repairs have their own files: `physics.md` (rules in the engine) and `learned.md` (learned from sound).

**State, 17:50 UTC:** ready and checked. The independent check of this file and of the two repairs is in section 11. **State, 11:10 UTC:** ready. The answer is in section 8, the goals for the builders in section 9, the limits in section 10. The controls fail by rule 3; read this first.

## 1. The question
`../where-lost-20261230/README.md`, sections 10 to 14 (M): the largest loss is between the picture of the teacher and our sound, in the fine form of the voiced sounds: pulses, noise between the harmonics, phases. Which of these parts makes the loss, and what does a real source have that ours does not have?
I had seen the file of scores `form.log` of that work before I wrote this (exchange of irregular part, phase and size of frames, 08:50 UTC). It says for the man: NISQA -1.10, of which our irregular part alone costs 0.85, our sizes of the harmonics 0.88, our phases 0.35; with sizes and phases of the teacher the loss is only 0.14. So my forecasts are not blind.

## 2. Sounds
| who | sound | sentences |
|---|---|---|
| woman `af_heart`, man `am_michael` (Kokoro, Apache-2.0) | teacher, and `heard` = our engine with the picture, the times and the closings of the folds of the teacher | 24 for choices, 24 of LibriTTS `test.clean` for the test |
| real readers bdl, rms (men), slt, clb (women) of CMU ARCTIC, on this machine only | recording, and `heard` (Python engine, `hear-0`) | 10 for choices, 10 others for the test |
| many readers: LibriTTS `test.clean` and `dev.clean`, about 79 readers | recording, only for the numbers of section 6 | about 6 each |

All at 16 kHz. Sounds without voice always come from the teacher or the recording. So only the voiced sounds change.

## 3. The method (`scripts/source.py`)
1. **Cut.** Each voiced pulse k has a window of two periods round the closing of the folds. All windows add up to the sound again, sample by sample.
2. **Take the tube away.** The envelope H(k) comes from three periods (CheapTrick of WORLD), mean over the pulse and its two neighbours (1 2 1), minimum phase. Source of the pulse = spectrum of the window / H(k).
3. **Parts of the source.**
   - P(k), the mean form: weighted mean of 3 pulses before and 3 after (weights of a bell, 1.2 pulses), without the pulse itself, after a small correction of the closing time (0.4 ms at the most; bands that are the same from pulse to pulse count more). It has a size and a phase at each frequency.
   - C(k), the change from pulse to pulse: one complex number in each of about 10 bands (strength, form), against its own mean over the neighbours. The period: time of the closing against a smooth line through the neighbours.
   - N(k), the noise: all that stays.
   - source = C x P + N, exactly.
4. **Put together again** with H(k) of the teacher. In 24 bands the power over about 8 pulses is held at the power of the teacher (6 dB at the most), so the loudness of the bands is equal in all forms.

## 4. The forms
| task | name | what changes in the voiced sounds |
|---|---|---|
| a | `true` | nothing: all parts cut, taken from the tube, put together (control of the method) |
| | `chance` | control: the changes of period, strength and form come from another pulse near (2 to 5 pulses away): same size, other chance |
| | `othernoise` | control: the noise comes from another pulse near |
| b | `soundform` | P is one mean for the whole sound (each vowel, nasal, L R W Y of the sentence) |
| | `oneform` | P is one mean for the whole voice |
| c | `eventime`, `evenstrength`, `evenform`, `evenall` | no quick change of the period, the strength, the form, all three |
| d | `nonoise`, `flatnoise` | no noise; noise of the same power in each band, constant in the period |
| e | `beatnoise`, `opennoise` | as `flatnoise`, but with the mean form in the period that this voice has (measured in 6 bands); only in the open part of the period (a rule) |
| f | `minphase`, `ourphase` | P with minimum phase; P with the phase of our engine |
| g | `ours` | our source of today (`heard`), the envelope of the teacher |
| h | 16 mixtures | size of P, phase of P, change C, noise N: each from us or from the teacher. From all 16 comes the share of each part (mean of its effect over all orders, "Shapley value") |

## 5. Measures, forecasts, rules
**Measures:** NISQA-TTS, UTMOS22 (higher is better); near frame of WavLM layer 6 x 100 (lower); peak of the cepstrum, dB; depth between the harmonics in four bands, dB; quick changes (25 to 50 Hz), dB. The last three must be like the teacher. All paired by sentence, with standard errors.
**What the measures cannot say:** real readers get 4.03 and 3.62, less than Kokoro. A measure says only that something is different from what its listeners liked. The physical numbers say how far we are from people, not if a person hears it. The sum of parts is not the whole: they work together.

| forecast (I) | woman | man |
|---|---|---|
| `ours` against `true`, NISQA | -0.4 | -1.1 |
| share of size, phase, change, noise | 35, 20, 10, 35 % | 45, 15, 10, 30 % |
| `evenall` | -0.10 | -0.15 |
| `flatnoise`; `beatnoise` | -0.15; -0.08 | -0.20; -0.10 |
| `soundform`; `oneform` | -0.05; -0.25 | -0.05; -0.30 |
| `minphase` | -0.10 | -0.20 |
| `chance`, `othernoise` | under 0.05 | under 0.05 |

**Rules:**
1. A form counts only if its loss is larger than the loss of its control by 2 standard errors.
2. A part is a cause if its share is 25 % or more in NISQA and in one more of UTMOS22 and near frame, for this person.
3. If the controls lose over a third of `ours`, the method is too rough and I say so.
4. Settings of the method are chosen on the choice sentences. The test sentences are used one time.

## 6. Numbers for the builders
For each reader (LibriTTS), then the middle and the range (10 to 90 %) of the readers, women and men apart (by pitch, border 160 Hz): change of the period, %, of the strength, dB, of the form in bands, dB; how each is related to loudness (steps of 4 dB under the loud voice), to pitch, to the place in the phrase (first 0.15 s, middle, last 0.3 s before a pause) and to the change of the pulse before; power of the noise against the pulses by band; form of the noise in the period by band. The same for af_heart, am_michael and our own sounds.
**Test of the numbers first:** the same program on made sounds with known changes and known noise. A number that does not come back within 25 % is not used as a goal.

## 7. Log
- 09:00 UTC, before any opinion score. Settings chosen on 3 to 5 choice sentences of the man, the woman and bdl, by the depth between the harmonics of the controls and by the likeness of N from pulse to pulse (it must be near 0): neighbours 3 in place of 4, and more weight for the sure bands in the correction of the time.
- A fault repaired: the first trial read our sound (24 kHz) as if it was 16 kHz. All forms `mix...` were wrong then. No number of it is used.
- The rebuilt sound `true` is equal to the original (error -233 dB).
- **Clips: commit e4ed5d9b3** (176 files, `clips/LIST.md`; 4 texts, woman and man, 22 forms). Made before any score.
- 09:15 UTC, **addition after the first number** (two controls, no other rule changes): `chance` costs the man 0.45 in UTMOS22, more than our whole source (0.21). `chance` takes each change from another pulse by lot, so it also takes away the order of the changes (one change and the next are related). New controls `laterchance` and `laternoise`: the changes, or the noise, of the pulse 4 places later, in their order. Rule 1 uses the better of the two controls; rule 3 is told for both.
- 09:25 UTC, addition, written before any number of it: the same parts by band, border 1 and 3.5 kHz. `flatlow`, `flatmid`, `flathigh`: the noise is made noise only in this band. `ourslow`, ...: our whole source only in this band. `truelow`, ...: our source, but the true one in this band. Reason: `othernoise` costs the man more (NISQA -0.51, UTMOS22 -0.75) than our whole source does. So N is not only chance: it belongs to its place. The bands show where. Forecast (I): the loss of `flatnoise` is under 1 kHz for the most part; over 3.5 kHz made noise costs under 0.05.
- 09:55 UTC, addition, written before any number of it (`scripts/more.py`): what in N is not chance? `flat2` (as `flatnoise`, closings found by `real.py`), `pulsenoise` (made noise with the power of N of each single pulse in 24 bands), `sizenoise` (the size of N of each pulse at each frequency, phases by chance), `halfnoise` (half N, half made noise). Forecast (I): `pulsenoise` gets back a third of the loss of `flat2`, `sizenoise` two thirds. If both give back under a quarter, the phases of N against the pulse carry it.
- Another agent deleted the inputs (`lost/in-*`, our sounds `heard`) at about 09:38 UTC, after all forms of this plan were made. Nothing is lost here.
- **10:35 UTC, a fault in the closings of the folds, and a second run.** All forms of the first run used the closings of the teacher that `text-20261229/scripts/person.py` finds (they hold the period to 1 % and the place to 0.5 ms). With the closings of `real.py` (Praat pitch, then `epochs.py`, nothing held) the noise share of the same sounds is much smaller: man under 800 Hz -12.6 dB (first -9), at 0.8 to 1.5 kHz -5.3 (-2.3); woman -22.7 (-12.7) and -13.5 (-5). So a large part of what I called noise in the first run was a wrong place of the closing. The first run (`data/forms-1.txt`, `data/forms-1.json`) shows too much noise and too little pulse. **The second run** makes everything again with the better closings, also our own sound (the engine gets the better closings). Same sentences, same rules, same forecasts; no form is chosen, so nothing is fitted to the test. In addition: is our whole sound `heard` better with the better closings? Forecast (I): NISQA +0.05 man, +0.05 woman; the share of the noise falls to 35 %, the share of the change grows to 25 %.
- **10:50 UTC, correction of the entry of 10:35.** The smaller noise share came mostly from a choice of pulses, not from better closings: `real.py` keeps only the pulses that Praat calls voiced (44 % of the time against 60 %), and these are the regular half. On the same pulses both closings give the same noise under 1.5 kHz (man -15.7 and -15.3 dB, woman -24.3 and -24.6); over 2.5 kHz the first run shows 1.8 to 2 dB too much noise. A wider search for the closing (up to 1.5 ms) changes nothing. **So the first run stands**, and it holds more of the weak and irregular voice. The second run stays as a check on the regular half, with fewer forms.

## 8. Results (24 test sentences; change against `true`; standard errors in the data files)
Data: `data/forms-1.txt` (first run, 60 % of the time is exchanged), `data/forms-2.txt` (second run, only the regular part, 44 %), `data/people.txt` (four ARCTIC readers, 10 sentences each). No person has listened to these forms before this text.

**Answer in short.**
1. (M) Our source, put into the true envelope of the teacher, costs the man 0.55 NISQA and the woman 0.31. The whole engine sound costs 1.10 and 0.55. So the source in the voiced sounds explains about half of the NISQA loss. The near frame says less: 2.5 of 9.4 (man), 1.3 of 4.7 (woman), about a quarter. The rest is in the envelope, the edges and the sounds without voice (I).
2. (M) For the man the largest share is in N, the part that is not the same from pulse to pulse. For the woman N and the changes from pulse to pulse have about equal shares.
3. (M) N is not noise by chance. Made noise with the same power in each band, in each single pulse, or with the same size at each frequency, does not repair it. The phases of N against its pulse carry it.
4. (M) One true part in our source does not repair the voice. For the woman no single part gives back a clear amount.
5. **The controls fail (rule 3), so items 2 to 4 are an indication, not a proof.** See below.

### Shares of the loss of our source (mean over all orders of exchange)
| | man, first run | man, regular part | woman, first run | woman, regular part |
|---|---|---|---|---|
| Loss of `ours`: NISQA; UTMOS22; near frame | -0.55; -0.21; +2.5 | -0.21; -0.22; +1.9 | -0.31; -0.06; +1.3 | -0.31; -0.08; +1.0 |
| Size of the pulse, share of NISQA; UTMOS22; near | 10; -14; -7 % | 22; -6; -10 % | 15; -104; -2 % | 10; 0; 6 % |
| Phase of the pulse | 24; 8; 13 % | 61; 18; 24 % | 23; 3; 25 % | 13; 8; 38 % |
| Changes from pulse to pulse | 14; -1; 22 % | -1; 10; 24 % | 34; 18; 11 % | 38; 52; 16 % |
| N, the irregular part | **52; 107; 72 %** | 18; 78; 62 % | **28; 182; 65 %** | **39; 40; 40 %** |

A share under 0 or over 100 % is possible: a part of ours can be better with our other parts than with true ones. The woman loses only 0.06 to 0.08 in UTMOS22, so her shares of UTMOS22 say little.
**Rule 2 applied:** N is a cause for the man in the first run (not in NISQA in the regular part) and for the woman in both. The changes are a cause for the woman only in the regular part. Size and phase do not pass (the phase of the man in the regular part misses by 1 % in the near frame).

### One change at a time, first run (NISQA; UTMOS22; near frame x 100)
| | form | man | woman |
|---|---|---|---|
| a | `true`, absolute | 4.13; 4.28; 267.3 | 3.86; 4.50; 266.4 |
| b | `soundform`: mean form for each sound | -0.12; -0.21; 0.0 | -0.48; -0.12; +0.5 |
| b2 | `oneform`: one form for all | -0.14; -0.41; +0.6 | -0.24; -0.12; +0.9 |
| c1 | `eventime`: no change of the period | -0.03; -0.03; +0.3 | -0.09; -0.01; +0.2 |
| c2 | `evenstrength` | -0.03; -0.01; -0.5 | -0.06; -0.01; -0.1 |
| c3 | `evenform` | -0.05; -0.02; 0.0 | -0.12; 0.00; +0.1 |
| c | `evenall` | -0.09; -0.05; +0.2 | -0.22; -0.02; +0.1 |
| d | `flatnoise`: made noise, constant in the period | -0.21; -0.87; +1.1 | -0.25; -0.54; +0.7 |
| d2 | `nonoise`: without N | -0.55; -0.72; +10.9 | -0.24; -0.38; +6.0 |
| e | `beatnoise`: made noise with the measured form in the period | -0.20; -0.87; +1.9 | -0.29; -0.59; +0.1 |
| e2 | `opennoise`: made noise in the open phase | -0.25; -0.69; +1.3 | -0.21; -0.33; -0.5 |
| f | `minphase` | -0.14; -0.18; +0.8 | -0.28; -0.07; +0.5 |
| f2 | phase of our pulse | -0.19; -0.30; +0.3 | -0.23; -0.13; +0.3 |
| g | `ours` | -0.55; -0.21; +2.5 | -0.31; -0.06; +1.3 |
| h1 | ours with the true size | -0.43; -0.43; +3.3 | -0.26; -0.22; +1.6 |
| h2 | ours with the true phase | -0.35; -0.50; +1.9 | -0.34; -0.19; +1.2 |
| h3 | ours with the true changes | -0.39; -0.30; +1.4 | -0.29; -0.09; +1.0 |
| h4 | ours with the true N | -0.25; -0.28; +1.2 | -0.36; -0.15; +0.7 |
| | only N is ours | -0.41; -0.47; +2.1 | -0.29; -0.32; +0.8 |
| | only the changes are ours | -0.09; -0.08; -0.3 | -0.26; -0.05; +0.1 |
| control | `laterchance`: true changes, 4 pulses late | -0.16; -0.36; +0.3 | -0.39; -0.11; -0.3 |
| control | `laternoise`: true N, 4 pulses late | -0.45; -0.83; +3.1 | -0.50; -0.36; -0.2 |
| control | `chance`; `othernoise` (by lot), NISQA; UTMOS22 | -0.22; -0.45 and -0.51; -0.75 | -0.33; -0.08 and -0.46; -0.34 |

### The controls (rules 1 and 3)
- (M) The controls keep each number of the source and only move the irregular part to another pulse. They lose more than a third of `ours`, for the man and the woman, with both kinds of control. **By rule 3 the method is too rough to judge a single form.** By rule 1 almost no single form counts: the losses of (b) to (f) are not clearly larger than those of the controls. The clear exception is `nonoise` in the near frame.
- `true` passes with no loss, but this form is equal to the original, so it does not test the roughness.
- Two explanations are possible. (I) N and the changes belong to their pulse, as a real movement of the folds does. Or the division into P, C and N leaves true pulse in N, and each exchange breaks a sound that was whole. These data do not separate them. In both cases the result for a builder is the same: a mean pulse with irregular parts added by chance is not a natural source.

### By band
- (M) NISQA: our source only under 1 kHz costs the man 0.29 and the woman 0.21, the largest of the three bands. The true source only under 1 kHz gives back 0.39 of 0.55 (man) and 0.23 of 0.31 (woman). In UTMOS22 this same repair makes the man worse (-0.33 against -0.21). The measures do not agree.
- (M) Made noise only over 3.5 kHz costs little: -0.07 and -0.10 (man), +0.03 and -0.01 (woman).

### What in N is not chance
| form (NISQA; UTMOS22) | man | woman |
|---|---|---|
| `flat2`: made noise, constant | -0.22; -0.71 | -0.28; -0.10 |
| `pulsenoise`: power of each single pulse, 24 bands | -0.21; -0.69 | -0.30; -0.09 |
| `sizenoise`: true size at each frequency, phases by chance | -0.33; -0.62 | -0.39; -0.09 |
| `halfnoise`: half true, half made | -0.09; -0.21 | -0.16; -0.02 |

Both repairs give back under a quarter. By the forecast of 09:55 UTC the phases of N against the pulse carry the loss.

### Better closings for the engine
(M) The engine with the closings of `real.py` (`heard2`) is not better: man -1.09 (before -1.10), woman -0.77 (before -0.55). UTMOS22 falls for both.

### Real readers (bdl, rms, slt, clb)
(M) Mean of the four, NISQA; UTMOS22: `ours` -0.16; -0.16. `flatnoise` -0.16; -0.32. `evenall` -0.09; -0.05. `oneform` -0.09; -0.13. `minphase` -0.13; -0.19. Controls -0.18; -0.37 and -0.23; -0.43. The controls lose more than `ours` here also. So the pattern is not only a property of Kokoro.

### Forecasts against results
| forecast | result |
|---|---|
| `ours` -0.4 woman, -1.1 man | -0.31; -0.55: the man was wrong by half |
| shares size, phase, change, N: 35, 20, 10, 35 woman; 45, 15, 10, 30 man | 15, 23, 34, 28; 10, 24, 14, 52: wrong for the size, which is small |
| `evenall` -0.10; -0.15 | -0.22; -0.09 |
| `flatnoise` -0.15; -0.20 | -0.25; -0.21 |
| `beatnoise` better than `flatnoise` | wrong: no gain |
| `soundform` -0.05 | wrong: -0.48 woman, -0.12 man |
| controls under 0.05 | wrong: 0.16 to 0.51 |
| `flatnoise`: most of the loss under 1 kHz; over 3.5 kHz under 0.05 | man wrong (most at 1 to 3.5 kHz), woman right |
| second run: `heard2` +0.05; N 35 %, changes 25 % | wrong: 0.00 and -0.22; N 18 and 39 %, changes -1 and 38 % |

## 9. The goals for the two builders
The full table is in [data/goals.md](data/goals.md): 72 readers, five steps of loudness, women and men apart.
- **Man (man8), too regular (M; the values of the form and of N are in the units of the program).** Change of the period 0.29 % in the loud voice; real men 0.68 (0.51 to 1.07). At -8 to -12 dB 0.51; real men 1.76 (1.06 to 3.49). Change of the strength 0.11 dB; real men 0.26 (0.18 to 0.42). Change of the form at 1 to 2 kHz 0.24 dB; real men 0.68 (0.33 to 1.15). N under 0.8 kHz at -8 to -12 dB is -21.4 dB; real men -12.5 (-17.2 to -9.8).
- **folds8 (M):** the period changes too much in the loud voice (1.35 %) and too little in the weak voice (2.8 %; real men 6.0). A real voice becomes 6 to 9 times less regular from loud to weak.
- **Woman (woman8, M):** inside the range in most rows. Outside: N under 0.8 kHz too low in the loud voice (-26.3; real women -22.5, -25.5 to -18.8) and too much noise over 5 kHz (13.1; 4.6, 1.0 to 9.6).
- **Order (M, with made sounds as the scale):** changes of the period are nearly independent from pulse to pulse (relation about 0.0). Changes of the strength are slower than independent ones (-0.38; independent changes read -0.72). man8 is too slow in both (+0.18; -0.09).
- **Place in the phrase (M):** period of men 1.66, 1.30, 1.53 % at the start, inside, at the end (women 1.26, 1.03, 1.19). N under 0.8 kHz of men -13.7, -15.8, -11.8 dB (women -17.6, -18.2, -16.0). The relation to pitch is weak; the relation to loudness is strong.
- **Do not add these numbers by chance (M here and in where-lost).** The controls have the correct numbers and lose. The irregular part must come with its pulse: from a model of the folds (physics) or from the parts of whole pulses that a network gives (learned). To reach the numbers is necessary for a person-like source (I); it is not sufficient.
- **For both:** give the size, the phase, the changes and N together, and test the whole source in the true envelope first (`scripts/make.py`, `ours` in place of the new source). Work under 1 kHz first; made noise is sufficient over 3.5 kHz.
- am_michael is less regular than about 90 % of the real men. Do not use him as the goal for the folds.

**Limits of the numbers (M, `data/made-test.txt`):** period and strength come back within 17 % (noise at -10 dB alone reads as 0.7 dB of strength). The form reads about 0.75 of its true value. The noise reads 1 dB too high under 0.8 kHz, 5 to 7 dB too high over 0.8 to 3.5 kHz at -20 dB, and more above. A man without any noise reads -22.5 dB under 0.8 kHz and -13 to -17 dB over it, and changes of the pulse alone also raise the value (2 % of period and 2 dB: -15.5 dB). By the 25 % rule of section 6 only the value under 0.8 kHz is a goal, down to about -19 dB. Over 0.8 kHz the number is only good to compare two sounds with this program. The form of the noise inside the period does not come back from made sounds; **there is no goal for it.** The task asked for it.

## 10. Limits and open items
- Computer scores only. The owner has not judged. The clips (commit e4ed5d9b3) are for that; they come from the first run.
- The first run was read more than one time and forms were added after the first numbers (log). The test sentences are used up for this question.
- NISQA gives the woman about -0.25 for nearly any change, so it does not order the forms of the woman.
- The mixtures use the true envelope and only the time with voice. They say nothing about the other half of the loss.
- The two runs differ in the closings, in the time that is exchanged and in our source (made again). The fall of the man from -0.55 to -0.21 can be the weak voice (I); it is not separated.
- Not tested: whether the phases of N are a movement of the folds or a rest of the division.

## 11. Independent check of the diagnosis and of the two repairs (started 16:20 UTC)
Another agent does this check. `physics.md` and `learned.md` are merged into this branch. Texts: `check/texts.json` (24 new sentences) and `check/clip-texts.json` (6 texts). I wrote them for this check; no five words in a row are in an older text of the project (`check/overlap.py`, 5230 files, M).
**Sections 11.1 to 11.4 were written and pushed before the first number of the check. A computer score never proves a good voice.**

### 11.1 Forms (woman and man, all at the same loudness, -23 LUFS)
| form | what |
|---|---|
| now | `woman8`, `man8` |
| physics | `woman8fine`, `man8fine`, as frozen |
| learned | `woman10`, `man10`, as frozen |
| only noise (control) | now, with more breath in all voiced sounds, the same in all bands. Nothing else changes |
| only random periods (control) | now, with a chance in each period that does not depend on the loudness. No change of strength, form or breath |

Size of the controls: as much as is necessary for the same peak of the cepstrum as `physics`, chosen on 8 old choice sentences (used up before), then fixed.

### 11.2 Measures
The measures of the builders: NISQA-TTS, UTMOS22, near frame, peak of the cepstrum, depth between the harmonics, 50 numbers of the pulses (`learned/compare.py`), hoarse frames, clicks, level over 3.5 kHz in the vowels, words with Parakeet and small.en (clear, speech noise at 5 and 0 dB), likeness to readers, cost, equal samples of other persons, clips against the committed code.
Measures that no builder used for a choice: DNSMOS (signal, whole), and trembling: changes of the pitch at 3 to 12 Hz inside voiced pieces of 0.25 s or more, in cents, beside real readers.
**Distance to real readers:** for each of the 50 numbers of the pulses, the 4 depths, the harmonics to noise and the trembling: difference to the middle reader of that sex, divided by half of the 10 to 90 % range, without sign, 4 at the most; then the mean. Range of 90 % from sentences that are drawn again.

### 11.3 Rules
1. A measure **rewards roughness** if a control gets as good a value as a repair (inside 2 standard errors). A gain of the repair in this measure is then no evidence for nature.
2. One way is nearer to real voices than the other only if its distance is smaller and the 90 % range of the difference does not hold 0. The builders used most of these numbers as goals, so a small distance shows that the goal was reached, not that the voice is natural.
3. A new fault: more than 1.5 dB more level over 3.5 kHz in the vowels; trembling or hoarse frames over the 90 % reader; one click more than now; 2 % more wrong words in noise with both judges, or with one judge and the 90 % range over 0; 1 % more clear.
4. The 24 sentences are used one time. No form changes after them.

### 11.4 Forecasts (I)
| | man | woman |
|---|---|---|
| NISQA against now: physics; learned; noise; periods | 0.00; -0.08; -0.05; -0.05 | +0.03; -0.03; -0.05; -0.05 |
| UTMOS22, the same | -0.04; -0.09; -0.08; -0.12 | -0.02; -0.14; -0.05; -0.10 |
| pulse numbers inside, of 50: now; physics; learned; noise; periods | 26; 40; 46; 30; 32 | 44; 44; 44; 42; 40 |
| the nearer way by distance | learned, a little | no difference |

### 11.5 Log of the check
- 16:16 UTC, controls fixed before any number of the new sentences (`check/persons.json`): more breath 18 dB (man), 9 dB (woman); random periods 2.25 % (man), 1.2 % (woman). Peak of the cepstrum on 6 old choice sentences (the plan said 8), dB, man: now 24.5, physics 21.8, learned 21.5, noise with 16 dB 22.2, periods 21.9; woman: 23.1, 22.2, 21.4, 22.4, 22.1 (M).
- 16:24 UTC, clips for a blind test in `clips-check/` (36 files; the key is `check/clips-key.json`), before any score was read.
- 16:33 UTC, first scores (M): the control with only random periods gets as good a NISQA (man) and UTMOS22 (both) as `physics`, and both controls bring the peak of the cepstrum as far down as the repairs.
- **A fault in a program (M):** `scripts/real.py` cut five letters from the name of each file. For `.wav` files this leaves one name for ten sentences. So the row "change of the period: steps of loudness" in the test of `physics.md`, and `data/physics/loud.txt`, come from **5 of the 40 sentences**. The program is repaired. The goals of section 9 stay: the readers are `.flac` files, where the name is right.

### 11.6 Results of the check (M; 24 new sentences; difference to now, standard error in brackets; complete table: `data/check-table.txt`)
| | physics | learned | only noise | only random periods |
|---|---|---|---|---|
| **man:** NISQA (now 3.11) | -0.01 (0.03) | +0.05 (0.04) | -0.19 (0.06) | -0.02 (0.03) |
| UTMOS22 (3.89) | -0.06 (0.01) | -0.07 (0.03) | -0.24 (0.02) | -0.04 (0.02) |
| near frame, lower is nearer (279.0) | -0.4 (0.3) | +1.7 (0.8) | +1.5 (0.4) | -0.8 (0.4) |
| DNSMOS, signal (3.52) | -0.05 (0.01) | -0.03 (0.01) | +0.01 (0.00) | -0.03 (0.01) |
| peak of the cepstrum, dB (now 24.1; men 17.0 to 21.6) | 21.7 | 21.5 | 21.4 | 22.0 |
| pulse numbers inside, of 50 (now 26) | 42 | 45 | 30 | 33 |
| distance to real men, 56 numbers (now 1.02) | 0.60 | 0.52 | 0.92 | 0.81 |
| distance, only depths, harmonics to noise, trembling (now 1.09) | 0.61 | 0.73 | 0.92 | 0.55 |
| **woman:** NISQA (3.75) | +0.02 (0.04) | +0.04 (0.04) | -0.06 (0.02) | -0.11 (0.04) |
| UTMOS22 (4.12) | +0.01 (0.01) | -0.09 (0.03) | -0.01 (0.01) | +0.01 (0.01) |
| near frame (273.5) | +0.1 (0.3) | +2.6 (0.5) | -0.1 (0.2) | -0.2 (0.2) |
| DNSMOS, signal (3.33) | -0.04 (0.01) | -0.10 (0.03) | -0.01 (0.00) | -0.07 (0.02) |
| peak of the cepstrum, dB (now 22.8; women 18.0 to 22.4) | 22.0 | 21.5 | 22.2 | 21.8 |
| pulse numbers inside, of 50 (now 44) | 44 | 44 | 43 | 46 |
| distance to real women, 56 numbers (now 0.49) | 0.43 | 0.44 | 0.44 | 0.49 |
| distance, only depths, harmonics to noise, trembling (now 0.51) | 0.43 | 0.54 | 0.46 | 0.52 |


**What rewards roughness (rule 1).** The peak of the cepstrum: noise alone or random periods alone give the same fall. The count of numbers inside, for the woman. For the man random periods alone get NISQA, UTMOS22 and the near frame as good as `physics`. So no score shows that the loudness law, the softer closing and the moved breath of `physics` are better than a simple chance in the periods; only the table of the pulses shows it (0.60 against 0.81), and this table was its goal.
**Which way is nearer (rule 2).**
- Man: `learned` is nearer in the 56 numbers (-0.08; 90 % range -0.11 to -0.02), but `physics` is nearer in the part that is not from the pulse table (`learned` +0.13; +0.07 to +0.19) and in the near frame (2.0, 2.4 standard errors). With only period, strength and the noise under 0.8 kHz, the numbers that section 9 calls safe goals, the difference is not certain (-0.13 to +0.02). So `learned` has the better pulses, and `physics` disturbs the rest of the sound less.
- Woman: no difference in the 56 numbers (-0.03 to +0.04). `physics` is better in UTMOS22 (0.10, 2.9 standard errors), the near frame (5 standard errors) and DNSMOS.
- Both ways lose a little in DNSMOS (signal), a measure that no builder used (its P.808 value goes up and down).
**Not repeated:** the loss of NISQA of man10 (-0.10 in `learned.md`) is +0.05 (0.04) here. The loss of words of the man in noise (+3.9 % in `physics.md`) is -0.4 % here.
**New faults (rule 3).** Level over 3.5 kHz in the voiced frames: at most +0.8 dB (woman, learned). Trembling: under the 90 % reader for all. Hoarse frames: 11 to 17 %, under the middle reader for all. Clicks: 0. The largest changes (99 % of the pulses) are inside the range of readers or under it. The polarity of the learned pulses is right in all 8 sounds that I tested.
**Words, Parakeet (247 words):** clear and at 5 dB no difference over 0.4 %. At 0 dB: woman now 5.3 %, physics 5.3, **learned 7.7 (+2.4; +0.4 to +4.9)**; man 9.7, 9.3, 8.9.
**Clips and code:** 36 clips of the builders, made again from the merged code, are equal to the files in the repository (likeness 0.9998 or more; mp3 takes the rest). Nine persons without the new options give the same samples as before in 27 of 27 cases (sha256). No code and no person changed after the freeze; two lines of comment and one rougher man were added. No test sentence of a builder is in an older list. The limits of both builders did not change after their numbers.
**Words, small.en (247 words; new minus now, 90 % range):** clear +0.4 % at most. At 0 dB: woman physics +2.0 (-2.8 to +7.4), learned -0.4 (-4.0 to +3.3); man physics -1.6 (-7.3 to +3.6), learned -4.9 (-12.4 to +2.8). So the loss of the learned woman with Parakeet does not come back with the second judge: not proved. No other loss of words is more than chance. The lower, the higher and the less regular man are not in this check.
**Likeness to one reader (76 readers, three recognisers):** woman now 0.48, 0.41, 0.44; physics 0.48, 0.40, 0.46; learned 0.47, 0.38, 0.44; men 0.28 to 0.38. A real reader to the nearest other: middle 0.43, 0.40, 0.42; 95 % 0.57, 0.52, 0.50. No new form comes nearer to a reader by more than 0.02. The woman is a little over the middle reader, as before.
**Cost (Node, forms in turn, least of 6 runs, load 4):** audio thread now 179 to 189 ms for 1 s of sound; physics x 1.02; learned x 1.07. Networks in the page: physics x 0.98 to 1.05; learned x 1.35 (woman), 1.25 (man). First piece after 59 to 69 ms. So both are cheap beside the voice of today. **Not tested: a real phone.**

### 11.7 Check of the diagnosis (sections 8 and 9)
- (M) I calculated the shares again from `data/forms-1.json` and `data/forms-2.json`: they are right.
- (M) **"N is the largest part" is not sure for the man.** In the second run his share of N in NISQA is -0.04 with a standard error of 0.03, so not different from 0; there the phase of the pulse is the largest part (-0.13, standard error 0.03). In UTMOS22 and the near frame N is the largest in both runs.
- (M) For the woman N and the changes are equal inside the standard errors.
- With the controls that fail (section 8), the diagnosis says only: the source as a whole costs about half of the NISQA loss. It does not say which part to repair. Both repairs put in the correct amounts of the irregular part, and no score of quality went up. This agrees with the warning in section 9 (do not add the numbers by chance).
- (I) The order of work that section 9 gives (under 1 kHz first) has one measure for it (NISQA) and one against it for the man (UTMOS22).

### 11.8 Verdict of the check
1. **No way is clearly nearer to real voices.** Man: `learned` has the pulses that are a little nearer to real men (0.52 against 0.60), `physics` is nearer in the depth between the harmonics, the trembling and the near frame. Woman: `physics` is a little better, or no change at all. Both ways repair the same measured fault (the man was too regular), and both leave the quality scores where they were or a little lower.
2. **What a listener will probably notice first (I, from the numbers, nobody has listened):** in the loud vowels, noise over 5 kHz that does not go with the pulses, as a thin layer of breath on the voice. It is the largest distance to real readers in both persons with `learned` and in the woman with `physics` (1.5 to 2.2 half ranges), and the woman of today has it too. For the man, the rest of the buzz: his peak of the cepstrum is still at the limit of the 90 % reader (21.7 and 21.5; limit 21.6).
3. **Smallest next step:** the owner listens to `clips-check/t5-man-A.mp3`, `B` and `C`, without the key: which one is least like a machine, or is there no difference? If there is no clear difference, stop the work on the vocal folds and go to the other half of the loss (envelope, edges, sounds without voice).
4. **Forecasts:** wrong for the man in NISQA with `learned` (-0.08 expected, +0.05 measured) and for the noise control (-0.05; -0.19). Right that `learned` is a little nearer for the man by the 56 numbers, and that the woman has no difference.

**Repairs of the check:** `scripts/real.py` (names of `.wav` files), a note at the table in `physics.md`, `scripts/physics/page.mjs` (after the merge it left out `whole-pulses.js` and the page did not start; now both page programs pass `page-check.mjs` in Chromium at phone size, M), both ways together in one engine (`new-voice.js`: the merge had one conflict; the two options are not made to work together in one person, N).
**Limits:** 24 sentences, two persons, one speed, no person has listened. The readers have noise of rooms. The distance counts many numbers that depend on each other, and I chose its form.
