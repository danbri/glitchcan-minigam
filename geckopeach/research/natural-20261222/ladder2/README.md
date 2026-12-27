# Listening ladder 2: where does the robot enter? (started 2026-12-24)

Page: https://danbri.github.io/glitchcan-minigam/geckopeach/ladder.html (after the merge). Branch `wip/geckospeach-ladder`.
**Do not read this file before you listen: it says what the clips are.**

## 1. Question

The machine judges say that the voice is near to a person. The owner says "good but not so natural yet". Nobody knows by ear which part makes the difference.
So one person hears the same sentence in steps from text to a real person, without names, and says for each clip: Machine, In between, Person.

| step | what it is | what comes from the recording |
|---|---|---|
| 1 | man 3 of the homepage, from text | nothing (only the total length and the middle pitch are set to be equal) |
| 2 | man 3, same network | the time of each sound and the pitch |
| 2b | the network `u0`, which learned only this one speaker | the time of each sound and the pitch |
| 3 | the engine of the page with all its controls fitted to the recording | everything that the controls can take |
| 4 | the recording | it is the recording |

Step 2b is the one additional step. Reasons: (a) without it a listener hears two voices, man 3 in the machine clips and the speaker in clips 3 and 4, and can use the voice as a sign;
(b) it divides "the network" into two parts: the mix of speakers, and what one network of this size can learn.

## 2. The sentences: rule (written before any sound of this test was made or scored)

- Pool: the test sentences T20 of CMU ARCTIC `bdl`. No network and no timing model learned from them, and no setting was chosen with them.
- Out: the four sentences that are already in listening files (b0004, b0006, b0013, b0016), and sentences with a name of a person or a town.
- The rest in the order of length, in four equal groups. From each group the first one after a shuffle with the seed 20261224. In the third group only sentences with a comma count, in the others only sentences without.
- `pick.py` does this. I had read a table with old scores of T20 (`../ctrl/README.md`) before I wrote the rule; the shuffle decides, not I. The result stays, also if a clip is bad.
- The same rule on the set V gives four other sentences. The way of the fit (step 3) is chosen with them only.

## 3. The clips: rules (before any sound)

- **Rate and pitch.** All clips have the register of the recording, because the recording must not be changed. Step 1: the pitch of man 3 is set so that the middle pitch (median) is that of the recording; the rate is set for each sentence so that the speech is as long as in the recording.
  So man 3 is higher here than on the homepage (pitch 0.8, about 89 Hz), and slower or faster than its rate 1.3. The test does not judge the owner's own setting.
- Steps 1, 2, 2b and 3 come from the code of the page (`src/`, the same sound as the homepage), one render, seed 0.
- Band: all five clips of a sentence go through the same low-pass filter. The recording has 16 kHz, so nothing over 8 kHz can be in it.
- Same loudness, same number of samples, same silence, same file size, names by chance, no tags. Nothing else is done to the recording.
- **Choice of the fit:** some ways to fit are tried on the four sentences of V. The one with the lowest mean `ear` (reference without the four training speakers) after the render by the code of the page is used. If two are less than 2 points apart: the one with the lower distance to the recording.
- No clip is left out or made again for its sound or its score. If a clip has a technical fault (not finite, clipped, cut), the record says so.

## 4. What the result will mean (written before any clip was made, and before anybody listened)

Points: Machine 0, In between 1, Person 2. Four answers for each step, so 0 to 8.
**"Heard as a person"** = 6 points or more and no more than one "Machine". **"Heard as a machine"** = 2 points or less. Else **"in between"**.
One listener with four sentences gives a direction, not a proof. A difference of 1 or 2 points between two steps means nothing.

First look at step 4, then go down:

| result | meaning | next work |
|---|---|---|
| 4 is not heard as a person | the test did not work (loudspeaker, band, this speaker's reading style) | no decision. Listen again with headphones, or use wider recordings |
| 4 is a person, 3 is not | the engine, or our way to fit it, is the limit. No network and no timing model can repair this | the sound engine: pulse of the folds, noise in the period, the band over 2.5 kHz; then fit again and ask again. Test a free tube shape first, because it needs no new physics |
| 3 is a person, 2b is not | the engine is good enough; the network does not reach its controls | the network: more speech, other loss, larger model. The fits of step 3 show how far it can go |
| 2b is a person, 2 is not | one speaker can be learned; the mix of speakers (or the longer tube) costs the naturalness | a voice from one speaker with a licence that permits it, or a better mix. The likeness rule for the owner's decision |
| 2 is a person, 1 is not | timing and melody from text are the limit | rhythm and melody: length of the sounds, pauses, pitch movement. No work on the sound |
| 1 is a person | the voice passes for short sentences, one at a time, at this register | longer texts, the homepage setting (lower pitch), other listeners |
| all of 1, 2, 2b, 3 are machine and equal | as in line 2: the engine or the fit | as in line 2 |
| the steps are not in order (for example 2 lower than 1) | chance, or a fault of the step (for example real times that the network handles badly) | read the points of each sentence; do not decide from this alone |

If more than one step falls, the first work is at the largest fall between two neighbours; if two falls are equal, at the one nearer to the recording, because it limits all steps below it.
A fall of less than 3 points is not counted.

## 5. Limits known before the test

- Clips 2b, 3 and 4 are the same speaker; 1 and 2 are man 3. A listener can learn both voices during the test.
- Step 3 can be worse than the engine must be: a fit can stop in a bad place. Earlier fits came nearer to the recording and were less liked by the machine judge (`../ctrl/README.md`, half tests).
- The recording has a small noise of its room; the machine clips have not the same noise.
- Band limited to 8 kHz: the test says nothing about the sound over it.

## 6. The fit of step 3: candidates (written 2026-12-24, before any of them had a score)

`fitrec.py`: the engine of the training (a copy of the page's engine with gradients), the recorded times and pulses, start from the output of `u0`. It moves the 29 control tracks (corrections with steps of 10, 40 and 160 ms).

| name | what is moved | what it must come near to | steps |
|---|---|---|---|
| A | tracks | spectrum only | 800 |
| B | tracks, constants of the voice (for each sentence its own), each closure of the folds by up to 0.5 ms | spectrum, HuBERT layer 7, regular and irregular part (the losses of `u0`) | 400 |
| C | tracks | as B | 400 |

The start itself (`u0` with real times, step 2b) is scored with them. If no fit is better than the start by the rule of section 3, the record says so, and the best fit is used all the same: step 3 is "fitted", not "the lowest score".

### Result on the four sentences of V [measured; rendered by the page's code, one render, seed 0; n = 4, so the errors are large]

| | `ear` | near6 | near9 | fault7 | utmos | distance to the recording, dB |
|---|---|---|---|---|---|---|
| step 2, man 3 | 50 +- 8 | 30 | 52 | 59 | 57 | 5.51 |
| step 2b, `u0` (the start of the fits) | 57 +- 8 | 35 | 55 | 82 | 56 | 4.80 |
| fit A | 78 +- 5 | 36 | 55 | 92 | 127 | 2.82 |
| fit B | 55 +- 9 | 34 | 54 | 56 | 76 | 2.70 |
| fit C | 62 +- 6 | 37 | 55 | 83 | 72 | 2.94 |
| step 1, man 3 from text | 24 +- 7 | 22 | 49 | 24 | 2 | |
| the recordings | 9 +- 1 | 24 | 52 | -10 | -31 | 0 |

`ear`: 0 = real speech, 100 = our live voices of 2026-12-22. Distance: `dist.py`, mean difference of the spectrum in 80 mel bands; two sounds with other noise but the same controls are 1.5 to 2.1 dB apart.

- **`ear` puts step 1 (usual times, from text) before steps 2, 2b and 3 (times of the recording).** This is known (`../vary/README.md`: this judge likes usual speech; `../r3net/README.md`: 41 from text, 57 at recorded times). So the judge cannot give the order of this ladder. This is the reason for the test by ear.
- Check of the renderer, because 57 looked like a fault: the 29 tracks of `u0` in `sayrec.mjs` are those of the training network (largest difference 0.05 in raw values), and the sound of the training copy has the same high score (78 against 70 on b0147). The page's code is 5 ms later than the training copy; `dist.py` takes this away.
- The training copy of fit B has `ear` 44, the page's code 55. The page moves the tube in time, the training copy takes a still tube for each 5 ms: a fit is a little worse in the page than where it was made.

**Choice by the rule: B** (lowest `ear`, 7 points under C; also the lowest distance). Step 3 = `fitrec.py --steps 400 --const --times`. B and C differ only in the constants and the closures, which B also moves; the two were not tried apart. With 4 sentences the difference between B and C is not significant.

## 7. The clips as they are [measured 2026-12-24]

| sentence | step 1: rate, pitch | median pitch, clip and recording | length of the speech |
|---|---|---|---|
| bdl-b0070 | 1.136, 1.012 | 110.0, 110.1 Hz | 2.10, 2.10 s |
| bdl-b0019 | 1.062, 0.968 | 117.6, 118.2 Hz | 2.20, 2.19 s |
| bdl-b0017 | 1.178, 1.225 | 127.2, 127.5 Hz | 2.73, 2.73 s |
| bdl-b0048 | 1.074, 1.056 | 116.9, 116.8 Hz | 3.13, 3.13 s |

- `rate` and `pitch` are factors on the normal values of man 3; on the homepage the sliders start at 1.3 and 0.8. So these clips are 9 to 18 % slower and 21 to 53 % higher than the homepage at its start values.
- All 20 clips: -24.4 or -24.3 LUFS in the MP3 (one value for all; the loudest peak of the recording b0048 sets it, no limiter), 60 Hz to 7.3 kHz, mono, 48 kHz, 128 kbit/s. In a sentence: equal number of samples, equal number of bytes. Values: `clips.json`.
- The speech starts and ends inside 30 ms at the same place in the clips of a sentence. Nothing of a recording is cut: the sound before the marked start of b0017 (20 ms) is in the clip.
- **A small sign that stays:** the last 0.1 s of the recordings has the noise of their room (about 35 to 40 dB under the speech); the machine clips have the breath of the engine there. It was not removed, because the recording must not be changed.
  Independent check [measured on the MP3 files]: from 20 to 100 ms after the last sound the level is -20 to -59 dB against the speech, and the machine clips and the recordings are in the same range. Before the first sound the recordings are the quietest (about -60 dB; steps 1 and 2 about -46 dB, breath of the engine, 50 ms). So the room noise is no sign at a normal level, and no repair is necessary.
  In the pause at the comma of b0017, steps 1 and 2 have more breath noise (quietest parts -36 to -39 dB) than step 3 and the recording (-53 dB). This is the voice itself, not the preparation of the clips.
- The voice constants of step 3 go through a file in the format of the page (`tools/export-net.py --bits 8`). Fits and waves: `/home/user/wt-diff-dl/ladder2/` (not in the repository).

### Machine scores of the MP3 clips (n = 4 for each step)

| step | `ear` | near6 | near9 | fault7 | utmos | distance, dB | words wrong of 40: Whisper small.en, Parakeet |
|---|---|---|---|---|---|---|---|
| 1 from text | 19 +- 9 | 19 | 45 | 0 | 12 | | 0, 0 |
| 2 real times and pitch | 37 +- 12 | 27 | 47 | 14 | 61 | 5.42 | 2, 0 |
| 2b one speaker | 45 +- 11 | 33 | 47 | 42 | 56 | 4.63 | 0, 0 |
| 3 fitted | 33 +- 13 | 31 | 45 | 28 | 28 | 2.66 | 2, 0 |
| 4 recording | -4 +- 5 | 23 | 42 | -46 | -38 | 0 | 2, 0 |

- The two wrong words are the same in steps 2, 3 and 4 ("would pass" for "had passed"): the reading of the speaker, not a fault of the voice.
- **Forecast [inferred], so that the result can surprise us:** the judge puts step 1 next to the recording. The owner said "not so natural yet" about step 1. If the owner hears step 1 as a machine and steps 2 or 3 as better, `ear` cannot be used for timing and melody.

## 8. The page, the test, how to count

- `../../../ladder.html`, `../../../ladder/` (`code.js` the order, the code and the rule of section 4; `key.js` the key; `count.mjs`; `test.mjs`; `clips/`).
- Order: sentence after sentence, five clips by chance; it comes from the number of the visit, which is in the code. So the count can also show the order.
- **Stop here** (from the second clip): the last question, then the code with the answers up to there. Before the answers are shown, "Go on with the clips" leads back. A test that is not complete has no result; `count.mjs` reads its code.
- An answer is possible after the clip was heard to its end one time. After an answer the next clip starts by itself (the tap permits it on an iPhone [inferred, not tested]); the second start button does not do this.
- Read a code: `node geckopeach/ladder/count.mjs GL2-XXXXX-XXXXX-XXXXX`.
- Tests, all passed: `ladder/test.mjs` (phone size, 320 px with text of 200 %, keyboard, tree for a screen reader, back, reload, double tap, copy and its faults, 2,000 codes and orders, the rule of section 4, a sound that does not load), `tools/a11y-check.mjs ladder.html`, `tools/details-check.mjs`. One pass with the full sound takes 69 s without the time to think.
- **Not tested:** a real iPhone, Safari, VoiceOver, a person. Nobody has listened to the clips: no person, and not the maker of the page. Only programs measured them.

## 9. Licence

The notice on the page is the one that the earlier records of this project use: "CMU ARCTIC databases, Copyright (c) 2003 Carnegie Mellon University, Language Technologies Institute", free use and redistribution with the notice. The copy that we use (https://huggingface.co/datasets/MikhailT/cmu-arctic) states MIT on its card (read by earlier work).
**Open: the licence file in the ARCTIC package itself was not read, also not in this work.** Read it before the merge (`COPYING` in the package `cmu_us_bdl_arctic` of http://festvox.org/cmu_arctic/), because this page has four whole recordings. No other real person is on the page.
Added by the independent check: `ladder/LICENSE-CMU-ARCTIC.txt`, linked on the page. It is the licence that Debian records for the speaker slt of the same databases (from `packages/geckospeach/NOTICE`): use, copy and change without fee; keep the notice, the conditions and the names; mark changes. The file of bdl is still not read.
Added by the second check: the copy of KTH (https://huggingface.co/datasets/kth-tmh/cmu_arctic , read 2026-12-24) has a file LICENSE for the databases as one set. I did not see if this copy has the speaker bdl (seen: ksp, lnh, slt, clb, eey). The text has the same conditions as `ladder/LICENSE-CMU-ARCTIC.txt` ("license" for "licence", the copyright line in another order). The text in Debian's package `festvox-us-slt-hts` was read again: the same. So two sources that do not come from this project agree [measured]. The original file on festvox.org is still not read.

## 10. Independent check (2026-12-24, evening)

- **The clips are what the key says.** Steps 1, 2, 2b and 3 were rendered again from the text, the weights and the fits: equal to the first renders. Each MP3 correlates 1.000 with its own step and at most 0.83 with each other one; step 4 is the training file `bdl` with the filter and the level only.
- **No training text:** the four sentences are T20 for all four speakers (`r3spk/split.json`), and no other training sentence has the same words. The timing file was trained without T20 (`../pros/README.md`).
- **Files:** -24.3 or -24.4 LUFS, DC under 7e-6, digital silence before and after the speech, no energy over 7.4 kHz, 128 kbit/s, equal bytes in a sentence, no tags.
- **Order:** all 65,536 visits counted: 24 orders of sentences and 120 orders in each block equally often; the same step at the border of two sentences in 20 % (chance 20 %).
- **Time:** the sound of 20 clips is 63 s; one pass by program 70 s; with about 2 s for each answer and the first screen about 2 minutes. Taps: 23 (Start, 20 answers, the last question, Copy).
- Added: Stop here, Go on with the clips; the result says that the homepage voice is slower and higher in this test; no "his" for the speaker.
- Not possible: the licence file in the ARCTIC package (the network of this machine refuses festvox.org). Not tested: a real iPhone, VoiceOver, a listener.

### Second independent check (2026-12-24, 20:15 UTC, after the result of section 11; no clip was changed)

- **The key is right** [measured, own program]: steps 1, 2, 2b and 3 were rendered again with the code of `master`; step 4 was compared with the original file of the Hugging Face copy, not with our training data. Each of the 20 MP3 files correlates 1.000 with the step that the key names, and at most 0.83 with each other step.
- **Codes:** all 65,536 visits give back their number, device and answers. Each step comes at each of the 20 places 12,876 to 13,371 times (expected 13,107). One wrong letter was not found in 1 of 27,900 cases.
- **Files:** equal number of samples in a sentence, no step at the ends, -77 dB or less over 7.5 kHz.
- **A small sign that the record did not name:** the loudness is equal over the full band, but not over 500 Hz, and a phone loudspeaker plays mostly this part. There (`over500Hz` in `clips.json`) steps 3 and 4 are 1.3 to 1.4 dB louder than steps 1 and 2 in the mean, and at most 2.2 dB in one sentence. The cause is the sound itself (steps 1 and 2 have more low sound), not the preparation. It helps steps 3 and 4 a little. In section 11 no step was heard as a person, so it does not change that result [inferred].
- Changed: the page said that step 3 copies the recording "as well as it can". This is the best of three fits, not the limit of the engine, so the page now says "as well as we could". The codes and the clips did not change.
- **Page tests**, run again on this branch, all passed: `ladder/test.mjs` (59 checks), `listen/test.mjs`, and in `tools/`: home-check, details-check, a11y-check with axe-core, lab-check (full), song-check, net-text-test, compact-check. Also the build and `npm test` of `packages/geckospeach`. Not tested: a real iPhone, Safari, VoiceOver, a person.

## 11. First result (2026-12-24, about 19:00 UTC, the owner, phone loudspeaker) [measured, one listener]

| step | Machine | In between | Person | points of 8 |
|---|---|---|---|---|
| 1 text | 4 | 0 | 0 | 0 |
| 2 real times and pitch | 4 | 0 | 0 | 0 |
| 2b one speaker | 3 | 1 | 0 | 1 |
| 3 fitted | 3 | 1 | 0 | 1 |
| 4 the recording of the real person | 3 | 1 | 0 | 1 |

By the rule of section 4, line 1: **the recording is not heard as a person, so the test gives no decision about our steps.** No clip of 20 got "Person".
What it does say: a perfect copy of this speaker, in this band and on this loudspeaker, would still be called a machine by this listener. `ear` gives the recording -4 (better than real speech), so `ear` does not measure what this listener hears.
Three possible causes, not separated yet [inferred]: (a) the reading: CMU ARCTIC is single sentences, read evenly for a machine, and all our networks learn from it; (b) the sound: 8 kHz band, quiet clips, a phone loudspeaker; (c) the listener expects machines after many machine clips and answers strictly.
Next: a test with real recordings of other kinds, which separates (a), (b) and (c), before any new training.
