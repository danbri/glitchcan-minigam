# Independent check of `constants.md` and `groups.md` (started 30 December 2026, 17:21 UTC)

By a second assistant that did not write the two works. Marks: M measured, R read, I inferred, N not tested. **No person has judged this. A computer score never proves a good voice.** Sections 1 to 4 were written and pushed before any number of the check. I had read both records with all their numbers.

## 1. What I checked by reading only (R)
- Limits, rules and forecasts of both records: no line of the first commit (cd4ac5ef7, e8b94f11c) was changed later. Rules for new questions were added before their numbers (by the times of the commits).
- `constants.md` compares arms on three sentences. Its synthetic test for constants is missing (it says so).
- `groups.md` makes the dose from two sounds whose phases differ. Halfway between two different voices can be a damaged sound. Its control 4 mixes two sounds of OURS, which have equal pulses, so it cannot see this damage.
- The two answers do not fit together at first sight: at half of the way in the spectrum loss the free filter gets back 0.48 of the opinion loss, but in the dose half of the way gives 16 % (NISQA) and 24 % (UTMOS22). The axes are different.
- An older test (`../where-lost-20261230/README.md`, section 14) gave our sound the teacher's loudness in 40 bands each 5 ms: NISQA got back only 12 %, UTMOS22 35 %. This speaks against the free filter as the missing part.

## 2. Tests
All sounds go through the same preparation (`norm.py`: 70 to 7200 Hz, silence cut, one level, one floor). Opinion = mean of four noises, paired by sentence. Loss = teacher minus `now`. Share = part of the loss that comes back.

**A. Do the files give the sounds?** From the committed constants and controls I make `d` of f5 to f7 again, compare with the clips, and score `now`, `a`, `d` with four NEW noises (11 to 14).

**B. New sentences.** Two sentences that I write now, and f8, which no fit used:
- h1: "Her sister bought two tickets for the evening train."
- h2: "Please move your bags, because the floor is still wet."

Arms `now`, `a`, `d` (400 steps, the constants of f1 to f4 fixed), then `none` and `filter` (150 steps), with the programs of the record.

**C. Known constants.** The target is our own engine with OTHER constants, drawn by lot inside the limits (seed 1: each single number anywhere in the middle 60 % of its limits; curves by lot with a size of 0.3 of the limit), and with the controls of `d`. The common search starts from the constants of today and from the start controls of the network, on f1, f2 and f3. Then f5 is the held-out sentence: controls fitted with the constants of today, and with the found constants.

**D. A natural pair as control of the dose and of the exchange.** Kokoro says the same sentence with equal times, pitch and energy but with the timbre of another man. Both ends are good voices. If the way between them costs much, the method makes the damage. Then the dose curve of `groups.md` does not say that the judges need three quarters of the way. The same pair for the exchange of parts: strong vowels, weak vowels, nasals, changes, each beside the time by lot.

**E. Which part of the sound carries the loss?** In frames of two periods (as the dose), 12 sentences of `groups.md` and f5 to f7, both directions:
- `size`: size of each harmonic from the teacher, phase ours. `phase`: the opposite.
- `cover`: only the smooth cover of the size (24 slow curves over the scale of the ear) in each period from the teacher. It is what a perfect free filter could do. `slowcover`: the same through a mean over 70 ms.
- `fine`: the size without the cover.
Each also with the natural pair, to see what the operation itself costs.

**F. One axis for both works.** Spectrum loss, size and phase error (the losses of `fit.py`) of the dose sounds of f5 to f7, beside those of the arms.

**G. Statistics of the groups again** from `data/scores.json`: correction for all tests together (Holm), and the gain for each second against the time by lot, so that no group wins by its length.

## 3. Rules (before any number)
1. `constants.md` is wrong if `d` gets a share of 1/3 or more on the three new sentences and on all six. It holds if the six stay under 1/3.
2. The search for constants is good enough if the held-out sentence of test C goes 60 % or more of its way with the found constants, and clearly more than with those of today. Under 1/3: the main answer of `constants.md` has no ground. Between: said as it is.
3. The dose is damaged by its method if halfway between the natural pair lies under the mean of its two ends by 1/3 or more of our loss (man: 0.07 in UTMOS22 or 0.2 in NISQA).
4. A part of the sound (`size`, `phase`, `cover`, `fine`) is named as the limit only if the teacher's part in ours gives back half of the loss or more in both opinion models, ours in the teacher costs half or more, and the same exchange in the natural pair costs under a quarter of our loss.
5. Groups: a place holds if it passes Holm at 5 % in both directions.

## 4. Forecasts (I)
| test | forecast |
|---|---|
| A | equal sound; scores within 0.03 and 0.06 |
| B | `d` share 0.1 (six sentences); `a` -0.1; `filter` 0.35 over `none` |
| C | 65 % of the way with the found constants, 30 % with those of today |
| D | halfway of the natural pair costs 0.1 in UTMOS22 and 0.3 in NISQA: the method makes a good part of the "only near the end" |
| E | `size` gives back 25 %, `phase` 40 %, `cover` 15 %; none passes rule 4 |
| F | the free filter is at 30 % in size and at 10 % in phase, the half dose at 50 % in both |
| G | under half of the named places pass |

## 5. Log
- 17:24 UTC, test C, before any fit: the first draw (curves with 0.3 of their limits) gave a sound that is 20 dB too loud and no voice. The curves now move by lot as far as the real search moved them (0.2, 0.16 and 0.09 for the pulse curves, 0.15 for breath and microphone). All single numbers (tube, losses, walls, nose) stay in the middle 60 % of their limits.

## 6. Results (M)
### A. The files give the sounds: yes
`now`, `a` and `d` of f5 to f7, made again from committed files with a kernel compiled from the committed source, are equal to the sounds of the record (-200 and -145 dB). The controls of `a` for f6 and f7 were not committed; I added them (`data/controls-a-f6-f7.npz`). With four new noises (11 to 14) and the same preparation:

| f5 to f7, against `now` | UTMOS22 | NISQA | near frame | mean share |
|---|---|---|---|---|
| teacher | +0.21 (0.00) | +0.81 (0.18) | -7.8 (2.1) | 1 |
| `a` | -0.11 (0.06) | +0.02 (0.04) | -2.8 (1.7) | -0.26 (record -0.32) |
| `d` | +0.01 (0.05) | +0.14 (0.05) | -3.2 (1.1) | **0.12** (record 0.12) |

So the scores do not hang on one noise.

### B. New sentences: `d` stays without gain, `filter` holds
Three sentences that no fit and no choice used (h1, h2, f8), four noises, against `now`:

| | UTMOS22 | NISQA | near frame | mean share, new three | mean share, all six (16 to 84 %) |
|---|---|---|---|---|---|
| teacher | +0.10 (0.05) | +0.69 (0.13) | -10.1 (1.3) | 1 | 1 |
| `a`, controls, constants of today | -0.11 (0.05) | +0.12 (0.11) | -3.7 (3.2) | -0.44 | -0.35 (-0.49 to -0.25) |
| **`d`, controls, new constants** | -0.06 (0.07) | +0.20 (0.09) | -5.1 (1.9) | **-0.13** | **0.04** (-0.11 to 0.15) |
| `none`, `d` with 150 steps more | -0.10 (0.11) | +0.26 (0.07) | -4.5 (2.2) | -0.30 | -0.05 (-0.27 to 0.12) |
| **`filter`** | +0.08 (0.04) | +0.40 (0.06) | -8.6 (1.7) | **0.70** | **0.56** (0.48 to 0.65) |

By rule 1 `constants.md` holds: new constants give 0.04 of the loss on six sentences. They did not learn f1 to f4 by heart either; they simply do not help. The gain of the free filter is no luck of three sentences: all six sentences gain in both models. Over `none` it is UTMOS22 +0.14 (0.04) and NISQA +0.22 (0.06). (The share of UTMOS22 is uncertain for the new three, because their loss is only 0.10.)

### C. The search does find constants that exist
Target: our engine with other constants (section 5). Way of each loss from the start to the lowest value (true constants and controls, other noise):

| | spectrum | size | phase | noise |
|---|---|---|---|---|
| f1, f2, f3 (the constants heard them) | 93 to 95 % | 94 to 95 % | 96 to 97 % | 98 to 99 % |
| **f5, held out, found constants** | **94 %** | 96 % | 98 % | 99 % |
| f5, constants of today | 41 % | 36 % | 23 % | 86 % |
| the real teacher, held out, `d` / `a` (R) | 18 % / 17 % | | | |

By rule 2 the search is good enough (over 60 %, and far over today's constants). **This closes the largest open point of `constants.md`:** a voice of this engine with wrong constants would show 94 % against 41 %. The teacher shows 18 % against 17 %. So he is not a voice of this engine with other constants.

The sound is found, but not each constant (`scripts/known.py compare`). Found well: length (81 % of the error gone), loss that grows with the root of the frequency (83 %), echo at the nostrils (81 %), pockets' length, equal loss, phase and size of the microphone (about half or more). Not found: air mass and resistance at the lips, mass of the walls, area and length of the nose, the gap between the folds (true 1.54, found 0.02), the widths. So from `constants.md` one may read the length and the root loss as physics, but not the other numbers.

### G. The places of the groups do not hold
With Holm over all 96 places (2 voices, 3 models, 16 groups and bands; both directions), **none passes** (`data/check/holm.txt`). Nearest: the woman's nasals in UTMOS22 (corrected p 0.12) and the man's band under 1 kHz in NISQA (0.24). "Strong vowels, loud voice, weak vowels" of `groups.md` are hints, not places. Its main sentence, no single sort of sound carries the loss, gets stronger by this.

### D. The dose curve of `groups.md` is made by its method
Kokoro said 12 sentences again with equal times, pitch and energy and another timbre: 40 % on the way from am_michael to am_fenrir ("near voice"; likeness of the waves 0.68), am_puck (0.38) and am_fenrir (0.34). Ours against the teacher has 0.51, so it lies between them. Every end is a good voice (UTMOS22 4.10 to 4.43, NISQA 3.68 to 3.94). Then the same program goes a part of the way from one to the other. **Distance of the score from the straight line between both ends:**

| part of the way | ours to teacher (24 sentences, R) | near voice to teacher | am_puck to teacher | am_fenrir to teacher |
|---|---|---|---|---|
| NISQA, 25 % | -0.11 (0.02) | -0.10 (0.03) | -0.24 (0.04) | -0.33 (0.07) |
| NISQA, 50 % | -0.21 (0.03) | -0.20 (0.04) | -0.33 (0.07) | -0.49 (0.07) |
| NISQA, 75 % | -0.17 (0.03) | -0.12 (0.03) | -0.23 (0.06) | -0.34 (0.07) |
| UTMOS22, 50 % | -0.06 (0.02) | -0.07 (0.01) | -0.22 (0.02) | -0.24 (0.03) |

By rule 3 the method makes damage (all three pairs are over 0.2 in NISQA at half of the way, the near voice only just). Halfway between two GOOD voices sounds as much worse to the judges as halfway between ours and the teacher. When this is taken away, nothing is left of the bend: **"the opinion rises only near the end of the way" is not shown, and also not "these models can hardly see a small repair".** The curve cannot say how the opinion rises.

The exchange of parts has the same cost. For the man with half of the time by lot, NISQA lies 0.15 and 0.13 under the straight line; for the natural pairs 0.09 to 0.20. So "the parts do not add up" and "half of the time by lot gives back only 26 %" are mostly the price of the changes between two voices, not a property of our sound. The comparison with the time by lot, which `groups.md` uses for its groups, stays fair.

### E. No single part of the period is the limit
12 sentences, four noises. Loss: UTMOS22 0.205, NISQA 0.636. Part of the loss in %, UTMOS22; NISQA:

| part | the teacher's part in ours gives back | our part in the teacher costs |
|---|---|---|
| size of each harmonic | 16; 48 | 66; 80 |
| phase | 34; 20 | 83; 52 |
| smooth cover of the size, each period | -5; 38 | 66; 61 |
| the same as slow as the mouth (70 ms) | -10; 9 | 43; 33 |
| size without the cover | -37; 7 | 49; 46 |

By rule 4 nothing passes. The teacher's exact cover in each period, the most that a filter free in time can copy, does not give back half in either model. The natural pairs lose 0.07 to 0.31 in UTMOS22 by such hybrids, so the operation costs too much to name a part. What stays: size and phase of the pulses are both wrong, and a repair of one alone is not enough. This agrees with `../where-lost-20261230/README.md`, section 14.

### F. Both works on one axis (f5, f6, f7, four noises)
Losses of `fit.py`; "gone" = part of the error of `now` that is gone.

| sound | spectrum | size gone | phase gone | mean share of the opinion loss |
|---|---|---|---|---|
| `a` | 2.37 | 9 % | 18 % | -0.32 |
| `d` | 2.36 | 13 % | 25 % | 0.12 |
| `pulse` | 2.22 | 22 % | 33 % | 0.36 |
| `slow` | 2.20 | 23 % | 32 % | 0.24 |
| **`filter`** | 2.01 | **35 %** | **32 %** | **0.48** |
| **dose, half of the way** | 1.91 | **35 %** | **61 %** | **0.16** |
| dose, three quarters | 1.40 | 69 % | 90 % | 0.58 |
| the teacher's cover on `now` | 2.03 | 30 % | 0 % | -0.03 |
| the teacher's sizes on `now` | 1.73 | 47 % | 0 % | 0.12 |
| the teacher's phases on `now` | 2.20 | 22 % | 92 % | 0.27 |

A fitted sound at the same distance gets three times the opinion of the mixed sound, although its phases are farther away. So the judges do see a repair of a third. **The test that `groups.md` proposes ("fit a model, stop if it is under half of the way") would have stopped the best form, `filter`. Do not use it.**
And the gain of `filter` is not only "a better cover of the spectrum": the teacher's exact cover on our sound gives nothing. The fit moves the filter, the pulses, the noise and the controls together (I).

### Test H, added 18:11 UTC, before its numbers: can the free filter be known?
The next step of `constants.md` is to ask if a network can know the filter. A first look costs little: (1) the same fit with other noises in the search: how equal are the two filters? What is not equal nobody can know. (2) A linear prediction from the controls and the speech sounds (now, 30 and 70 ms before and after), each of six sentences left out once. (3) The sound with the known filter, beside the same controls with no filter, with the fitted filter, and with the fitted filter 400 ms late.
Rule: under 10 % of the power known, and a gain under a quarter of the gain of the fitted filter: this data gives no ground for a network. Six sentences are few, so a good result would count more than a bad one. Forecast (I): two searches 60 % equal; known 10 %; gain nothing.

**Result (M, 19:11 UTC, six sentences, four noises).**
1. Two searches with other noises find nearly the same filter: likeness 0.83 in f5, f6 and f7; one explains 54 to 67 % of the power of the other (forecast 60 %). So most of the filter is a property of the recording, not chance.
2. From the controls and the speech sounds the best linear prediction knows **5 %** of its power (forecast 10 %).
3. Against the same controls with no filter: the fitted filter gives UTMOS22 +0.14 (0.04) and NISQA +0.25 (0.05). **The predicted filter gives 0.00 (0.01) and -0.03 (0.02): nothing.** The fitted filter 400 ms late: UTMOS22 -1.03, much worse than none.
4. The mean over 70 ms holds 41 % of the power. So more than half is faster than the mouth.

By the rule this data gives no ground for a network that makes the filter from today's controls. The same was found for the free pulses (5 %, `constants.md`, section 9). Limits: six sentences, a linear prediction, no picture as input. A large network with much speech is not tested.

## 7. Answer
**Verdict on `constants.md`: it holds.** The numbers come back from the files, with other noises, and on three new sentences. The test that it missed (known constants) now supports it. Not to be read from it: single constants of the lips, the walls, the nose and the gap.
**Verdict on `groups.md`: half of it holds.** True: no single sort of sound and no band carries the loss. Not shown: the named places, and that the opinion rises only near the end of the way. That curve is the price of mixing two voices.

**Which part of the engine limits the voice?** The step from the controls to the wave: the pulses of the folds and the tube with their few slow controls make a voiced sound that is too simple. In the teacher the size and the phase of the harmonics change from period to period, in all voiced sounds, in ways that our 29 controls cannot make and do not know.

| statement | how sure |
|---|---|
| It is not the constants | very sure for this man, this teacher and these losses (M: known constants 94 % against 41 %; teacher 18 % against 17 %; `d` 0.04 of the loss on six sentences) |
| It is not one sort of sound or one band | sure (M) |
| It is the model from controls to wave, mostly in voiced sounds | sure as the part that stays (I from M) |
| Which physical piece (folds, side spaces, walls) | not known. Tube form, side spaces and gap that move slowly bring little (M, three sentences, R); size alone or phase alone do not repair it (M) |

**Do the two works agree?** In the main point yes: the loss is spread over all voiced sounds, no constant and no single repair brings it back. They did not agree on how the opinion rises; there `groups.md` was wrong.

**Can this kind of engine reach the teacher?** Not with these controls, by all that is measured. The best case so far, 24 free numbers each 10 ms fitted to the teacher's own sound, brings back about half of the opinion loss (0.56). Nobody can say these numbers from the text or from our controls yet (5 %). So the other half is lost even in the best case.

## 8. One next step
**The owner listens to the best case, before any more work on this engine for naturalness.** Three sentences that no choice used, in this order: `clips/check/h1-man-now`, `h1-man-filter`, `h1-man-teacher`, then the same with `h2` and `f8`. One question: is `filter` clearly nearer to a person than `now`?
- **Cost:** 2 minutes of the owner, no computing.
- **Expected gain:** none in the voice itself. It decides.
- If no: stop repairs for naturalness in this engine. It stays what it is: real time, physical, small. A natural voice then needs another kind of engine.
- If yes: the only open way is a learned part that makes the fast detail from the text. My honest guess (I) is 0 to 0.1 of the opinion loss from today's controls, because the first look gives zero. It needs much teacher speech, and it is no longer pure physics.

Not worth hearing for a decision: the clips `g07-man-9-half-way` and `three-quarters`, which `groups.md` names first. Mixing damages them. To hear that: `clips/check/g07-man-near-voice.mp3` and `g07-man-near-voice-half-way.mp3` are a good voice and the halfway to another good voice.

## 9. Forecasts against results
| test | forecast | result |
|---|---|---|
| A | equal sound, scores within 0.03 and 0.06 | right |
| B | `d` 0.1, `a` -0.1, `filter` 0.35 over `none` | 0.04, -0.35, about 0.6: `filter` better than I expected |
| C | 65 % and 30 % | 94 % and 41 %: the search is much better than I expected |
| D | halfway costs 0.1 and 0.3 | 0.07 to 0.24 and 0.20 to 0.49: right |
| E | `size` 25 %, `phase` 40 %, `cover` 15 %; none passes | 32, 27, 16 % (mean of both models); none passes: right |
| F | `filter` at 30 % in size, 10 % in phase; half dose 50 % in both | 35 and 32 %; 35 and 61 %: half wrong |
| G | under half of the places pass | none passes |

## 10. Limits
- No person listened. One man, one synthetic teacher, six sentences for the arms, 12 for the mixing. The woman was only in test G.
- Everything in tests A to C, F and H comes from the training copy at 16 kHz, not from the page.
- Test C used one draw of constants and one held-out sentence, and its target has the controls of `d`, so it lies near to what the engine can do. Its opinion scores were not measured, only the losses.
- The natural pairs have other pulses than ours against the teacher. The near voice is nearer to the teacher (0.68) than ours (0.51), the two others farther, so ours lies between them.
- UTMOS22 in tests D and E with 8-bit weights, in the other tests with full weights. The natural pairs have no noise of the engine, so they have one value for each sentence.
- A fit of `filter` again gave nearly the same score (mean share 0.51 against 0.56 on six sentences).
- The controls and closings of the free forms of f5 to f7 (`tube`, `pulse`, `filter` and so on) were not saved with their closings, so those clips cannot be made again from files, only by the 2-minute fit. `freedom.py` saves the closings now. The sounds of `now`, `a` and `d` (test A) and five clips of `groups.md` were made again and agree.

## 11. Files
Programs: `scripts/known.py` (C), `newnoise.py` (A, B), `parts2.py` (D, E), `axis.py` (F), `holm.py` (G), `knowfilter.py` (H). Numbers: `data/check/`. Clips (17, 70 Hz to 7.2 kHz, -23 LUFS, mp3 128 kbit/s): `clips/check/`.
