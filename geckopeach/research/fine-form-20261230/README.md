# Which part of the fine form makes the machine sound? (started 30 December 2026, 08:50 UTC)

Branch `wip/geckospeach-fine`, from `wip/geckospeach-join`, with `wip/geckospeach-lost` merged in. Marks: M measured, R read, I inferred, N not tested.
**No person has judged this. A computer score never proves a good voice.** Sections 1 to 6 were written and pushed before any number of this work.
This file is the diagnosis. The two repairs have their own files: `physics.md` (rules in the engine) and `learned.md` (learned from sound).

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
