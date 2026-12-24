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
| step 1, man 3 from text | 24 +- 7 | 22 | 49 | 24 | 2 | |
| the recordings | 9 +- 1 | 24 | 52 | -10 | -31 | 0 |

`ear`: 0 = real speech, 100 = our live voices of 2026-12-22. Distance: `dist.py`, mean difference of the spectrum in 80 mel bands; two sounds with other noise but the same controls are 1.5 to 2.1 dB apart.

- **`ear` puts step 1 (usual times, from text) before steps 2, 2b and 3 (times of the recording).** This is known (`../vary/README.md`: this judge likes usual speech; `../r3net/README.md`: 41 from text, 57 at recorded times). So the judge cannot give the order of this ladder. This is the reason for the test by ear.
- Check of the renderer, because 57 looked like a fault: the 29 tracks of `u0` in `sayrec.mjs` are those of the training network (largest difference 0.05 in raw values), and the sound of the training copy has the same high score (78 against 70 on b0147). The page's code is 5 ms later than the training copy; `dist.py` takes this away.
- The training copy of fit B has `ear` 44, the page's code 55. The page moves the tube in time, the training copy takes a still tube for each 5 ms: a fit is a little worse in the page than where it was made.
