# The next step of the one man: hold the breath, then a less smooth voice (started 2026-12-24, 03:03 UTC)

Branch `wip/geckopeach-g4-man` (from `wip/geckopeach-signal`). Start: `k8`; control: `h0`, `h1` of `../signal/` (HuBERT and spectral loss, 3,000 steps, seeds 0 and 1).
`ear` x 100: 0 = real speech, 100 = our old live voices, lower is better (reference without `bdl`). V = 20, M = 50 held-out texts; T20 one time after the choice. +- 1 SE. No person has listened, if the text does not say so.

**Answer (10:43 UTC) [measured, if not marked; judges and direct measures, no person has listened].**
- **A, yes:** a loss on the regular and the irregular part of the voice holds the breath: 2.5 to 4 kHz from +4.0 to **+0.4 dB** of the man; the voice at 4 to 7 kHz from -2.8 to **-1.1 dB**; `ear` +0.6 +- 0.5 (two seeds). It also repairs the weakness of the HuBERT goal behind a loudspeaker and in a room (C3).
- **B, no:** the voice is not less smooth. Numbers from real phones, drawn by chance, do not bring the spread of the man, and with full size `ear` is 5.4 worse.
- **By-product of B, yes:** a network that learned with these numbers and speaks with their usual values is **-5.8 +- 0.6** better in `ear` than the same training without them (two seeds). Its price: 6 to 9 % more even than the live voice.
- **C: the next man is `u0`** (A and the by-product). T20 one time: `ear` **20.8** against `h1` 27.2 (**-6.3 +- 1.1**), man 3 30.3 (-9.5 +- 2.0) and the live man 2 34.3 (**-13.5 +- 1.6**, 20 of 20). It is in the page files of this branch, all page tests pass, it is not live.

## A. Hold the breath

### A1. The change and the rules (written 03:06 UTC, before any result of a training)

**One addition to the training of `h0`, `h1`:** `bandloss.py`, the regular and the irregular part of voiced sound (five neighbouring periods at the known pulse times, as `../r3net/voicing.py`) in 5 bands: 0.7, 1.5, 2.5, 4, 5.7, 7.7 kHz. Loss = mean distance in dB to the recording at the same moment, both parts and all bands with the same weight.
**Weight 0.23:** the size of its gradient in the network at `k8` is then equal to that of the spectral loss (10.1 against 43.1 for weight 1, median of 12 batches; the rule of `../signal/` section 4) [measured]. Its direction is new: cosine 0.14 with the spectral loss.
Runs: `g0`, `g1` = the same start, data, seeds, order of the crops, steps (3,000) and rates as `h0`, `h1`.

**Rule A (all four, mean of the two seeds):**
1. irregular part at 2.5 to 4 kHz: inside +- 1.5 dB of the man (`voicing.py`, V, recorded times; `h1` +4.1);
2. regular part at 4 to 7 kHz: not weaker than in `h` (`h1` -2.7 dB), with 1 SE;
3. `ear`, V + M, from text, page code of this branch, four renders: not over 1.5 points worse than `h`;
4. S sounds (`speakers/hiss.py`, up to 24 kHz): not farther from the recordings than `h` by more than 1 dB, because no judge hears this. Words wrong: not over +1 point.

If A passes, the better `g` is the start of part B. If not, `h1`.
**Forecast [inferred]:** 1 yes (+0.5 +- 1 dB), 2 yes (-1 dB), 3 `ear` 0 +- 1. Risk: more hiss at 0.7 to 2.5 kHz (there `h1` has 2 to 3.5 dB too little); in `k4` of `../r3net` this cost 11 points, because our hiss follows the air flow and not the closure.

### A2. First seed (04:37 UTC) [measured, V, n = 20, recorded times, `voicing.py`; ours minus the man, dB, +- 0.3 to 0.4]

| | irregular part: 0.7-1.5 kHz | 1.5-2.5 | **2.5-4** | 4-7 | regular part: 0.7-1.5 | 1.5-2.5 | 2.5-4 | **4-7** |
|---|---|---|---|---|---|---|---|---|
| `h0` / `h1` | -3.5 / -3.5 | -2.4 / -2.2 | **+4.0 / +4.1** | -0.2 / -0.1 | +0.6 / +0.6 | +1.2 / +1.3 | -0.4 / -0.3 | **-2.8 / -2.7** |
| **`g0`** | -2.3 | -2.2 | **+0.3** | -0.9 | +0.7 | +1.4 | +0.8 | **-1.1** |

Both faults are repaired at once: the breath is right and the voice over 4 kHz is stronger. From text (V + M, 70 texts, four renders) `ear`: `g0` against `h0`: see A3. S and SH differ from `h0` by less than 0.8 dB in each band up to 14 kHz (`hiss.py`).

### A3. Result: rule A is MET (08:42 UTC) [measured; recorded times: V, n = 20; `ear`: V + M, n = 70, from text, four renders; two seeds]

| | `h0`, `h1` (control) | **`g0`, `g1`** | rule |
|---|---|---|---|
| 1. irregular part 2.5-4 kHz minus the man | +4.0, +4.1 dB | **+0.3, +0.4 +- 0.4** | inside 1.5: yes |
| 2. regular part 4-7 kHz minus the man | -2.8, -2.7 dB | **-1.1, -1.1 +- 0.4** | not weaker: yes, 1.6 dB better |
| 3. `ear` | 28.8, 28.7 | 29.6, 29.1: **+0.6 +- 0.5** (seeds +0.8, +0.4) | not over +1.5: yes |
| 4. S and SH, each band to 20 kHz | | less than 0.9 dB from `h` | yes |

- Words wrong: 0.5 and 0.6 % (`h` 0.5 and 0.8). HuBERT distance on V 0.763 (`h` 0.770): the new loss does not work against the speech model.
- Irregular part at 0.7 to 2.5 kHz: 2.2 dB too weak (`h` 2.2 to 3.5). A new small fault: at 70 to 180 Hz it is now 2.8 dB too strong (`h` 0.2); the loss does not hear under 700 Hz.
- The faults do not come back in the `ear` as a gain: a judge at this level does not pay for the correct breath. The reason for this change is the man, not the score.

## B. A less smooth voice: habits of real phones

### B1. How large is the fault? (03:10 UTC) [measured, V, n = 20, recorded times and pitch, `spread.py`; `zdata.py`]

| SD between phones of one kind, dB | voiced, 0.1-1.2 kHz | 1.2-3.4 | 3.4-7.6 | no voice, 0.1-1.2 | 1.2-3.4 | 3.4-7.6 | movement in vowels, dB in 20 ms |
|---|---|---|---|---|---|---|---|
| the man | **6.3** | **7.9** | **6.4** | 8.4 | 6.7 | 6.4 | 4.14 +- 0.09 |
| `a1` (spectral loss) | 4.7 | 6.9 | 5.0 | 8.4 | 6.8 | 5.7 | 3.01 +- 0.08 |
| `h1` (with HuBERT) | 4.7 | 7.0 | 5.2 | 8.3 | 6.7 | 6.0 | 3.31 +- 0.09 |

- The fault is in the VOICED sounds: two vowels of one kind differ too little, most under 1.2 kHz (a missing part of 4.2 dB) and over 3.4 kHz. Sounds without voice are right.
- The text cannot give it: neighbours, stress, place, length and pitch give 0.49 of the variance inside a phone kind (5 folds of the training sentences). What is left is 3.5 dB for each band, and **8 numbers for each phone hold 79 % of it**. It is nearly free from phone to phone (correlation 0.02 to 0.25 with the next phone).

### B2. The choice of the idea (written 03:12 UTC, before any result)

- **Not `train5j.py`** (random numbers, energy distance over whole patches) [inferred]: for a vector with many values the energy distance is lowest when our TOTAL spread is equal to that of the man; it hardly sees in which direction the spread goes (for wide vectors all distances become sums of variances). So a wrong combination of bands costs almost nothing. `k9` failed by this, and the norm over more bands together makes it stronger, not weaker. The same for the layer of HuBERT (768 values).
- **Not a loss on the variance over a sentence** as the first choice: the network has no input that tells it which vowel must be different, so it can only make larger what it does already. `../r3net` section 4: movement x 1.3 gives UTMOS22 -14, fault7 +11.
- **Chosen: "habits".** The network gets, for each phone, 8 numbers that say what the man did THERE and that the text does not give (`zdata.py`, from the recordings; no network in it). So the losses do not pay for a mean any more: the reason for the difference is an input, and the network learns which mouth and source belong to it. From text, each phone gets the 8 numbers of ONE real phone of the same kind (one of the 12 nearest in length, pitch, stress, place, neighbours; `src/net-voice.js` `habitsOf`, bank of 4,450 real phones). It is the same way as the level input of `../vary` (one number for each vowel), where the true level gave `ear` -3.0 +- 1.1 and the wrong place +4.9.

### B3. Rules (written 03:12 UTC, before any training)

Runs `z0`, `z1`: the recipe of the winner of part A, start `k8`, seeds 0 and 1, 3,000 steps, and 24 new inputs (phone before, this, next) with zero weights at the start. Control: the two networks of the winner of A (the same seeds, crops and steps).
1. **Aim.** From text, V: the SD of voiced phones comes nearer to the man in all three bands, and the mean of the three distances gets smaller by a third or more (both seeds).
2. **Guard.** `ear`, V + M, from text, four renders, mean of two seeds: not over 1.5 points worse than the control. Words wrong not over +1 point. S sounds as in rule A.4, breath as in rule A.1.
3. Amount of the numbers: 1.0; if the guard fails 0.7, then 0.5; the first that passes is taken. If none passes: NO.
4. Only a report: the same with the numbers of any phone of the same kind (`bank.py --shuffle`), and the voice at recorded times with the TRUE numbers of the recording.
5. **Early stop:** state at step 1,500 of `z0`, V, recorded times, true numbers: if the spread is not nearer to the man by a quarter of the distance, the network does not follow the numbers and the idea stops.

**Forecast [inferred]:** the network follows; aim met with 1.0 (half of the distance). `ear` with the true numbers -4 +- 3; from text +2 +- 3 at 1.0. I give 50 % that an amount passes.

### B4. Order of the runs (04:37 UTC)
`g0` (seed 0 of part A) meets rule A on its seed, see A2. So `z0` runs before `g1`: if the numbers do not work (rule B3.5), the time of `z1` is saved. The limits do not change.

### B5. State at step 1,500 of `z0` (05:03 UTC) [measured, V, n = 20; one seed of the training]

Recorded times and pitch, one render. true = the numbers of the recording itself; mix = those of any phone of the same kind; zero = the usual value.

| | loss on V | SD between voiced phones, dB (man 6.3, 7.9, 6.4) | near6 | near9 | fault7 | utmos | **ear** | DNSMOS overall (man 3.17) |
|---|---|---|---|---|---|---|---|---|
| `g0` | 4.62 | 4.75, 6.96, 5.15 | 35 | 53 | 32 | 79 | **50** | 2.91 |
| `z0`, **true** | **4.16** | **5.24, 7.56, 5.65** | 36 | 52 | 39 | 85 | **53** | 2.96 |
| `z0`, mix | | 4.39, 6.62, 5.12 | 39 | 56 | 47 | 93 | **59** | 2.99 |
| `z0`, zero | | 4.29, 6.32, 4.67 | 32 | 51 | 30 | 75 | **47** | 2.95 |

- **The network follows the numbers.** The loss on sentences that it never saw falls from 4.62 to 4.16 (all gains of the last two days together: 0.3), the error between voiced phones is halved (15 to 8 dB squared under 1.2 kHz). A third to two thirds of the missing spread is there. Rule B3.5 is met, the training goes on.
- **But the `ear` does not like it:** the true numbers of the man make the voice nearer to the man in each direct measure, and `ear` says +6 against the usual value. DNSMOS sees no difference. This is the same as with the two fits of `../signal` section 3: nearer to the recording, worse for WavLM and UTMOS22.
- From text (two renders): amount 0 / 0.5 / 1 = `ear` 23.5 / 27 / 36, `g0` 28; SD of voiced phones 4.62 / 4.72 / 4.91 under 1.2 kHz, `g0` 4.97. So drawn numbers cost much and only bring back the spread that `g0` has. Reason: the part that the text gives moved in part from the network to the numbers, and a drawn number does not agree with the text.
- **Not expected:** the network that LEARNED with the numbers and speaks with their usual value is better for the `ear` than `g0` (about -4 from text). It is a little smoother.

### B6. `z0` ready (05:56 UTC): the aim of rule B3 is NOT met; a second effect is large [measured, one seed; from text, V + M, 70 texts, four renders, paired against `g0`; spread and movement: V, one render]

| amount of the numbers | near6 | near9 | fault7 | utmos | **ear minus `g0`** | SD between voiced phones, dB (man 6.3, 7.9, 6.4) | movement in vowels (man 4.14) |
|---|---|---|---|---|---|---|---|
| 1.0 | +2 | +3 | +7 | +10 | **+5.4 +- 0.7** | 4.92, 6.37, 4.57 | 3.63 |
| 0.7 | -1 | 0 | -1 | +1 | **-0.4 +- 0.6** | 4.79, 6.15, 4.38 | 3.61 |
| 0.5 | -3 | -1 | -5 | -4 | **-3.2 +- 0.5** | 4.71, 6.03, 4.28 | 3.60 |
| **0 (usual values)** | -4 | -2 | -9 | -9 | **-6.2 +- 0.5** (67 of 70 lower) | 4.61, 5.86, 4.19 | 3.60 |
| `g0` (control) | | | | | 0 (29.6) | 4.97, 6.47, 4.59 | 3.67 |
| live voice | | | | | | 4.87, 6.43, 4.49 | 3.34 |

- **Aim B3.1: NO.** With full numbers of real phones the spread is only that of `g0`, and nearer to the man in no band. "Both seeds" is thus not possible any more. With 1.0 the guard fails too. So numbers drawn by chance are not the repair of the smooth voice.
- At recorded times the TRUE numbers give a third to two thirds of the missing spread (5.30, 7.53, 5.67) at the same `ear` as `g0` (49 against 50), but the usual values have 43. Only 3 to 10 % of the numbers can be predicted from the text by a stronger method (trees, 5 folds), so the text cannot give the true ones.
- **The second effect:** a network that learned WITH the reasons as an input and speaks with their usual values is 6 points better than the same training without them. Inferred cause: without the numbers, the training must explain differences that the text does not contain, and this spoils what it learns from the text; with the numbers, that part goes there.

### B7. New rule for this second effect, called **"usual"** (written 05:58 UTC; `z0` with amount 0 is known, `g1` and `z1` are not)

Runs as planned: `g1`, `z1` (seed 1). Compared: `z0`, `z1` with amount 0 against `g0`, `g1`.
1. `ear`, V + M: lower by more than 2 SE (with the seeds), both seeds; fault7 and UTMOS22 not worse; words wrong not over +1 point.
2. The breath: rule A.1 and A.2 at the usual values. S sounds: rule A.4 against `h`.
3. DNSMOS (another family), V + M: not lower than the control by more than 2 SE.
4. **The price is a smoother voice, and `ear` does not hear that.** Limit: SD between voiced phones not more than 10 % under the LIVE voice, movement in vowels not under the live voice. `measure2/score2.py`: PASS.
5. If all are met, "usual" is the next man, the seed with the lower `ear`; T20 one time then. If not, the winner of A.
Forecast [inferred]: `z1` -6 +- 1; all met.
The amount 0.5 is not chosen, also if it passes: its gain in spread against 0 is 0.1 dB and it costs 3 points. But a listening file will have both, because DNSMOS and the direct measures do not agree with `ear` about variation.

### B8. Result of "usual": rule B7 is MET (two seeds, 09:41 UTC) [measured; from text by the page's code, V + M, 70 texts; `ear` four renders, the rest render 0]

`u0`, `u1` = `z0`, `z1` with the usual values. The inputs are folded away (`usual.py`), so the file and the code of the page stay as they are.

| | live (`J1`) | `h0`, `h1` | `g0`, `g1` | **`u0`, `u1`** | the man |
|---|---|---|---|---|---|
| `ear` | | 28.8, 28.7 | 29.6, 29.1 | **23.4, 23.8** | 0 |
| paired | | | control | against `g`: **-6.2, -5.3; mean -5.8 +- 0.6** (67 of 70 lower); against `h`: -5.2 +- 0.7 | |
| parts, against `g` | | | | near6 -4.3, near9 -2.4, fault7 -9.2, utmos -7.3 | |
| words wrong of 570, two recognisers | 0.7 % | 0.5, 0.8 | 0.5, 0.6 | **0.1, 0.3 %** | |
| DNSMOS overall, +- 0.03 | | | 2.822, 2.820 | 2.836, 2.824 (no difference) | |
| breath: irregular 2.5-4 kHz minus the man (V, recorded times) | | +4.0, +4.1 | +0.3, +0.4 | **+0.3, +1.0** +- 0.5 dB | 0 |
| regular 4-7 kHz minus the man | | -2.8, -2.7 | -1.1, -1.1 | -1.3, -1.6 +- 0.4 dB | 0 |
| S; SH, all bands | -10.6; -12.5 | -9.8, -10.0; -11.7, -11.6 | -9.8, -9.9; -12.0, -11.6 | -9.2, -9.5; -11.6, -11.4 dB | -9.5; -11.8 |
| **SD between voiced phones**, 3 bands, dB | 4.87, 6.43, 4.49 | 4.87, 6.55, 4.69 | 5.00, 6.47, 4.60 | **4.58, 5.86, 4.17** | 6.29, 7.90, 6.44 |
| movement in vowels | 3.34 | 3.62 | 3.66 | 3.59 | 4.14 |
| SD of the vowel levels, dB | 2.93 | 2.80 | 2.87 | **2.63** | 3.78 |
| change from period to period (mean step) | 1.61 | 1.62 | 1.62 | 1.62 | 1.91 |
| `score2.py` | PASS | | PASS (`g1`) | PASS, PASS | |

- S sounds: the largest step away from the recordings against `h` is 1.0 dB (SH, 7.8 kHz band), just at the limit; 9 to 20 kHz inside 0.4 dB.
- **What is not better: the voice is as even as before, and between phones and in vowel levels a little MORE even** (6 to 9 % under the live voice; limit 10 %). `ear` does not see this. It is the reason why a person must decide.
- **Choice: `u0`** (lower `ear`, rule B7.5). `u1` is not different.

**T20, one time (written 09:42 UTC, before the render):** `u0` against `h1`, `live` and man 3 of the live page, texts of T20 from text by the page's code, four renders. The choice stays, also if T20 is not significant; but if `u0` is not lower than `live`, the answer is "not better". Forecast [inferred]: against `h1` -4 +- 2, against `live` -11 +- 2.5, against man 3 -6 +- 3.

## C. The next man: `u0` (T20 one time, 10:01 UTC) [measured; from text, 20 texts, four renders, paired]

| T20 | near6 | near9 | fault7 | utmos | **ear** | words wrong of 202 |
|---|---|---|---|---|---|---|
| **`u0`** | 24.7 | 42.3 | 7.5 | 8.8 | **20.8 +- 3.3** | 0.7 % |
| `h1` | 27.9 | 43.4 | 17.4 | 19.9 | 27.2 +- 3.7 | 0.2 % |
| man 3 (live page) | 19.9 | 40.4 | 27.6 | 33.4 | 30.3 +- 3.0 | 0.0 % |
| man 2 (live page, `J1`) | 32.7 | 45.6 | 24.6 | 34.4 | 34.3 +- 3.3 | 1.5 % |

- **`u0` minus the live man 2: -13.5 +- 1.6 (20 of 20 lower). Minus `h1`: -6.3 +- 1.1 (18 of 20). Minus man 3: -9.5 +- 2.0 (17 of 20)**, but man 3 is nearer to real speech in the two WavLM distances (near6 -4.8 +- 1.1). The forecasts (-11, -4, -6) were a little too small.
- One seed of the training on T20 (the choice). The effect itself has two seeds on V + M (B8).
- SE of words: about 0.7 points. No difference is shown.

### C2. Faults that the judges do not hear (list of the check, `wip/geckopeach-signal-check`, `sigchk/unheard.py`), V + M, 4 x 70 renders [measured]

| | live man 2 | `h1` | `u0` |
|---|---|---|---|
| peak after the gain | 0.87 | 0.88 | 0.83 |
| speech, 8-11, 11-16, 16-23 kHz, dB | -43.1, -52.4, -61.9 | -44.0, -53.2, -62.0 | -43.9, -53.3, -62.6 |
| pauses; start, dB | -48.7; -49.2 | -46.0; -47.4 | -46.7; -47.9 |
| fixed tone (12.5 kHz), dB | 3.5 | 3.8 | 4.0 |
| short high peaks, each second | 0.000 | 0.008 | **0.227** |
| level steps over 6 dB, each second of vowel | 0.16 | 0.13 | **0.40** |

By the letter of that list, the last two rows are a fault (more than 1.5 times the live voice). So I looked (after the result): the peaks are the closures of the vocal folds, one for each period, that stand out because the breath between them is weaker. **The man himself has 53 of them and 4.1 level steps in each second of vowel** (V, same tool; his file has 16 kHz). `crest.py`: the peak over the median of 17 ms in vowels at 2.5 to 4 kHz is **12.5 dB for the man (V), 6.4 for `h1`, 8.4 for `u0`, 8.8 for `g0`, 10.8 for the live man 2** (V + M); at 4 to 6 kHz 9.6, 4.7, 5.5, 5.8, 6.1. So:
- not a fault of `u0`, but a step to the man; the list must compare with the recording, not only with the live voice;
- **`h1` had lost 4 dB of the sharpness of the pulses. The breath loss gives back a half; `u0` is still 4 dB too soft, and at this point the live man 2 is nearer to the man.** The total power of the two parts is now right (A3), but the irregular part of the man comes in bursts with the pulses, and ours fills the time between them [the second half inferred].

### C3. Device test (rule written 10:08 UTC, before any sound of these texts from `u0`)

The independent check of `h1` (branch `wip/geckopeach-signal-check`, `sigchk/README.md`) came out while I trained. It says: the gain of the HuBERT goal is there on the clean wave, but UTMOS22 turns it round behind the loudspeaker of a phone, in a small room and with both (`h1` minus live man 2: -8.2, -3.7, -0.8, **+6.9 +- 1.7**). `g` and `u` use the same goal, so they can have the same weakness.
**Test:** the same tool (`sigchk/device.py`), the same new texts S (20 everyday sentences, render 0): `u0`, `u1`, `h1`, `live`, `k8`, clean and three devices; `ear`, its parts, DNSMOS.
**Rule (that of the check):** `u0` is safe for the page if `u0` minus `live` keeps half or more of its clean gain behind the loudspeaker, in the room and with both. If only UTMOS22 turns round and WavLM and DNSMOS do not, this is a warning and a person must decide; then the network goes to the page only as a trial.
Forecast [inferred]: clean -13; loudspeaker -8 +- 2, room -5 +- 2, both +2 +- 3: not safe by the rule, but better than `h1` in all four.

**Result (10:36 UTC) [measured, texts S, n = 20, render 0, paired; `device.txt`, `device.json`].** The tool gives the same numbers for `h1` as the check.

| `ear` minus the live man 2 | clean | loudspeaker | room | both |
|---|---|---|---|---|
| `h1` | -8.2 +- 1.7 | -3.7 +- 2.1 | -0.8 +- 1.5 | **+6.9 +- 1.7** |
| **`u0`** (page files of this branch) | **-14.8 +- 1.9** | **-12.6 +- 2.3** | **-9.4 +- 1.2** | **-7.1 +- 1.6** |
| `u1` | -14.8 +- 2.2 | -11.6 +- 2.3 | -6.3 +- 1.7 | -5.0 +- 1.8 |
| `u0`: three WavLM parts | -10, -7, -20 | -10, -6, -20 | -6, -5, -9 | -8, -5, -7 |
| `u0`: UTMOS22 part (`h1`) | -23 (-11) | -15 (+9) | -18 (+8) | -10 (**+37**) |
| `u0`: DNSMOS P.808 | +0.11 +- 0.03 | +0.08 | +0.12 | +0.10 +- 0.03 |

- **The weakness of `h1` is gone: no part turns round behind any device, in both seeds.** My forecast (+2 with both) was wrong, in the good direction.
- **By the letter of the rule `u0` misses it in one of the three cases:** it keeps 85 % and 64 % of the gain, and with both devices 48 % (rule: half). `u1` keeps 78, 43 and 34 %. All these values are still 2.8 SE or more better than the live voice.
- Against `k8`, the base that the check calls safe: -17.4, -12.8, -10.5, -7.8 (+- 1.2 to 2.3).
- This is one loudspeaker filter and one room, made by a program. No person has listened.

**Which change repairs the devices? (10:41 UTC, a look without a rule before) [measured, two seeds]** The breath loss: `g` against `h1` is only -1.4, -2.5 on the clean wave, but -2.9, -3.3 (loudspeaker), -5.2, -5.4 (room) and **-11.3, -11.0 +- 1.6 (both)**, almost all in UTMOS22 (-43, -41). `u` against `g`: clean -5.2, -4.2; loudspeaker -6.0, -4.6; room -3.4, -0.1; both -2.7, -0.9 (+- 1). So the gain of the usual values is sure for the clean wave and the loudspeaker, and not proven in a room (one seed of two).
The check found that the breath tracks alone are not the cause. The breath loss also holds the regular part and gives back a part of the sharpness of the pulses (C2); this is probably the cause [inferred].

### C4. Page files and listening files

- `data/net-man2.bin` = `u0` (335 kB, as before), new `VERSION` and new code names `20261224c` in `src/net-player.js` and `index.html`. No other page code changed: `src/net-voice.js` is that of master (the code for the numbers is kept in `habits-net-voice.patch`). **Not live; only on this branch.**
- JS = Python [measured, 20 sentences]: largest difference of a track 1.0e-6 (32 bits), with the numbers at full size.
- Page tests (10:01 to 10:14 UTC, `logs/page-tests.log`): net-text-test 837 runs, 0 failed; prosody-test; number-test 20,395 checks; check (its one FAULT, the girl over 5 kHz, is old and known); same and same-song: all other voices give the same bytes as master; net-page-check all passed; stress 0 failed.
- `clips/h1-u0.mp3` (27.4 s): four new everyday sentences (`clips/texts.json`), each **`h1`, then `u0`**; the same loudness, first render, no choice.
- `clips/u0-varied.mp3` (27.4 s): the same sentences, each **`u0`, then `z0` with numbers of amount 0.7** (more varied; `ear` as `g0`). A question to a person: is the more varied one better? `ear` says no.

## D. Limits

- No person has listened. All words "better" are those of the judges and measures.
- The voice is still as smooth as before; between phones and in the vowel levels it is 6 to 9 % more even than the live voice. Part B did not repair the fault that it was made for.
- The rule "usual" (B7) was made after the result of its first seed; the second seed and T20 came after the rule.
- The breath is held at recorded times on 20 sentences of V. The pulses are still 4 dB less sharp than those of the man, the breath under 200 Hz is 2.8 dB too strong.
- "With both devices" `u0` misses the half of the rule by 2 % of the gain.

## E. What comes next

1. The owner listens: `clips/h1-u0.mp3` and `clips/u0-varied.mp3`, on the loudspeaker of the phone and with headphones.
2. The breath in bursts with the pulses (C2): the loss must compare the irregular part inside the period, not only its sum.
3. The smooth voice: the numbers must be chosen for the sentence as a whole (one state for a sentence or phrase, as a person speaks it), not one by one by chance; the test with the true numbers shows that the network can use them.
4. Four speakers: the trainer of man 3 with the HuBERT goal, the breath loss and the numbers. Man 3 is nearer to real speech in WavLM (T20, near6 -4.8), and `u0` in fault7 and UTMOS22 (-20, -25), so the two gains can add [inferred].
