# Arm "hear": can our network drive the engine if it hears the answer? (written 29 December 2026, before any long run)

Step 1 of https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckospeach-plan-20261229.md . Marks: M measured, R read, I inferred.
**This is not text to speech.** The network needs a recording of the sentence. No person has listened to anything of this arm.

## 1. What is different from the arm control
Only one thing: one more input of the network, the sound picture of the recording.
- Same start (`h1t.pkl`, man 3 of the homepage), engine, loss, speech, crops and their order, random numbers, learning rate, running mean. With the same seed, `hear` and `control` get the same crops (M, section 4).
- The new layer: 5 frames x 40 bands -> 128 values (tanh) -> added to the first layer of the network. Its last weights are zero, so step 0 is the voice of today, sample by sample (M: largest difference 0).
- Size: 304,275 values (ten persons) + 58,496 new ones. I took 128 and not a smaller number, so that a narrow layer is not the reason of a bad result (I).
- Two repairs of the engine are in for all arms: `lf()` in `diff/scripts/model.py` (closing time exactly 1: 0/0) and `tract.c` (four closed places: overflow). They change a value only at or very near that fault, but for rounding (R). The old control runs did not have them; they lost 209 and 237 steps of about 700,000 by this fault.

## 2. The picture, and what it must not hold
40 mel bands from 60 Hz to 7.9 kHz, windows of 25 ms, one frame each 10 ms. Frame k has its centre at the time of step k of the network. dB, a fixed floor, minus the mean and divided by the spread of the training sentences (`hear.json`).

| choice | reason |
|---|---|
| 5 frames: the step itself and 2 on each side (+-20 ms) | The second layer of the network looks at the steps -4, 0 and +4. So all frames from -6 to +6 are used one time without a hole. With the smoothing of the outputs a control hears +-90 ms (M). A closure or a release needs its neighbours; more than this would let the network recognise the sentence and not the sound (I) |
| not over the margin of the crops | A crop has 12 steps on each side. 9 are used (M), so an edge of a crop never makes a false picture |
| 40 bands, 25 ms | About as fine as the measure (32 bands, 20 ms), and not finer than a picture that a network can make from text later (I) |
| **no phase and no samples** | The network must not get the wave. It gets only sizes of bands, and it gives only 29 slow controls. There is no way from the picture round the engine: the constants of the engine do not see it |
| **no finer time than the window** | The fine time (pulses, releases) comes from the old inputs, the same as in control |
| **no mean or spread of the held-out sentences** | The numbers for the scale come from training sentences only and are fixed in a file |
| **no name or number of the sentence, no other sentence** | Set V (20 sentences) and T20 are in no training set, for no person (checked in each start). T20 is not on the runner at all |

What stays the same in both arms: the network also gets the recorded times, the pitch and the pulse instants. So a small distance here says nothing about a voice from text.

## 3. Limits, fixed before the first run
Measure: `bdl_level_dB` (`measure.py`, 20 sentences of set V, never trained). Today 3.49, control at the end 3.24, full copy of the engine 0.50 (8 other sentences). One part = one leg of about 3.6 hours of training.

| result | what the program does |
|---|---|
| after part 1: over 3.1 dB in **both** runs | no more parts. State "stopped" |
| after part 1: all other results | part 2 and part 3, then the end |
| after part 3: 1.9 dB or less in both runs | state "listen": a blind listening test |
| after part 3: over 2.9 dB in both runs | state "road": this road stops |
| after part 3: all other results | state "larger": one test with a larger network |

The limits are in `../jobs.json` ("rules"), the program is `verdict()` in `../lib.mjs`, and `node geckopeach/ci/rule-test.mjs` checks it. Each run waits after part 1 until the other one has its part 1. The state is in `verdicts` of `index.json` on `ml/geckospeach-results`.
A part without a value of the measure stops both runs until a person looks. More stops: the loss is not finite again after a lower rate; 6 failed legs one after the other; 10 January 2027.
Nobody may change a limit after the first number of a long run.

**Forecast (I), written before any run:** after part 1 about 2.4 dB, after part 3 about 2.0 dB. So "larger" is the most probable state.

## 4. What is measured
- `bdl_level_dB` and the three other distances of `measure.py`, as for control. Compare at the same number of steps.
- `wrong_level_dB`: the same network gets the picture of another sentence. If this number is not much worse, the network does not listen.
- `training_spectral` beside `heldout_spectral`, both without dropout; for each person in `persons` of `result.json`. The 20 training sentences are the same in all runs. `heldout_minus_training_ten_first` is the difference at step 0; only a change against it can show learning by heart.
- `crops_not_finite`: crops that the test left out. A missing value gives an empty field and the mark "value missing", never 0.
- man3 is not measured: he would hear the picture of another man.
- `heard/`: eight sentences of set V as `recording-`, `today-` and `hear-<id>.flac`, 16 kHz, one loudness, same times, pitch and noise; `clips.json` has the texts. b0126, b0143, b0146 and b0147 also have `copy-<id>.flac`, the full copy by the engine from 24 December (`copy/`). The sentences were chosen before any sound was made. They are not on the progress page, because that page plays other texts.
- `net/hear.npz`: the weights, float32, on the results branch, so they do not expire.

## 5. Checks
(M, 29 December 2026; the limits and the forecast above were pushed before these numbers: commits c032599fb and 7e41c07e0)

`hear-test.py`, on the data of the runner:
- No sentence number is in the training set and in a test set: 581 numbers to train, 20 held out, none of T20.
- Step 0 against today: 0 difference in each sample (bdl, slt).
- Time: a click is loudest in its own frame. The recording against our copy of 4 sentences fits best at a shift of 0 (correlation 0.88; 0.84 at -10 ms, 0.83 at +10 ms).
- One changed frame moves the controls from step -9 to +9 only; the margin of a crop is 12.

`train.py`: 4 steps at once and 2 + 2 steps through the state files give equal weights, optimiser and order (difference 0). `hear` and `control` with the same seed have the same order of crops; the first loss is equal but for the effect of the first step.

**Two short tests, both seed 90.** The first on this machine, started as on the runner (`leg.mjs run sound/hear-90`; then a second leg from its state). The second on GitHub: https://github.com/danbri/glitchcan-minigam/actions/runs/52452916457 , results in `sound/hear-90/leg-1` of `ml/geckospeach-results`.

| | step 0 | here, 924 | here, leg 2, 1,363 | GitHub, 4,298 (23 minutes) | control-0 at the end, 677,926 |
|---|---|---|---|---|---|
| `bdl_level_dB` (error +-0.04 to 0.07) | 3.49 | 2.17 | 2.00 | **1.62** | 3.25 |
| `wrong_level_dB`, picture of another sentence | 3.49 | 12.2 | 13.2 | 15.7 | - |
| loss held out, ten persons | 4.249 | 3.447 | 3.373 | 3.179 | 4.057 |
| loss on training sentences, no dropout | 4.124 | 3.432 | 3.370 | 3.185 | 3.831 |
| held out minus training | +0.124 | +0.014 | +0.003 | -0.006 | +0.226 |

Training loss with dropout on GitHub: 4.14 (steps 1 to 250), 3.89, 3.78, 3.73, then 3.48 at step 4,250. The control runs stay at 4.45 to 4.53 in their first 3,000 steps.
- The network listens, and at once: with a false picture it is far away. For each of the ten persons the held-out loss fell by 1.0 to 1.2.
- **My forecast (2.4 dB after part 1) was too careful.** This one test with another seed is not a run of the rule, and it changes no limit. But it makes a stop after part 1 very improbable (I).
- 10,000 steps in an hour on this runner, so part 1 is about 35,000 steps. State 7.0 MB, `net/hear.npz` 1.4 MB.
- Wrong words of base.en on the eight clips (80 words): recording 2, today 1, hear 3. Too few words for a statement.
- **It does not say that the sound is natural. Nobody listened.** It is not text to speech.

**What the new look at the training sentences says about control (M, weights of both ends, no dropout):** held out 4.057 and 4.061, training 3.831 and 3.830. The difference grew from 0.12 to 0.23 (bdl 0.49, slt 0.11).
So the plan's comparison of 4.13 with 4.06 was wrong by the dropout: control did learn its training sentences better than new ones. But it is also far from good on its own training sentences, so the main point of the plan stays.

## 6. Start and stop
Start, two commands (the first part starts only by hand, then it goes on by itself):

    gh api -X POST repos/danbri/glitchcan-minigam/actions/workflows/geckospeach-practice.yml/dispatches -f ref=master -f 'inputs[job]=sound/hear-0'
    gh api -X POST repos/danbri/glitchcan-minigam/actions/workflows/geckospeach-practice.yml/dispatches -f ref=master -f 'inputs[job]=sound/hear-1'

It ends by the rule of section 3, after three parts, or on 10 January 2027. To stop it by hand: `"paused": true` in both jobs of `../jobs.json` on this branch (no new part), and `gh api -X POST repos/danbri/glitchcan-minigam/actions/runs/<run id>/cancel` for a part that runs.

## 7. A second look: tries to prove this experiment wrong (29 December 2026, before the long runs; made by another session than the one that wrote the arm)
All M, if there is no other mark. Program: `attack.py`; numbers: `attack-hear-90.json`. Network: `hear-90` after 4,298 steps, 20 sentences of set V of bdl, `level` in dB.

| sound | level | what it says |
|---|---|---|
| today | 3.49 | as in section 5 |
| today, and each 20 ms gets the loudness of the recording | 2.75 | **loudness alone gives 0.74 dB** |
| control-0 at its end / the same with the loudness of the recording | 3.25 / 2.51 | |
| hear hears only the loudness of the recording, the colour is that of today's voice | 2.69 | |
| hear / the same with the loudness of the recording | 1.62 / 1.55 | the gain of hear is mostly colour, not loudness |
| today, constants of the engine from hear | 3.62 | the constants alone give nothing |
| today + from hear only: loudness (`logA`) / tube / noise / voice and noise | 3.15 / 2.81 / 3.10 / 2.50 | the tube moves to the correct places; the source also |
| the picture moved by -2, -1, 0, +1, +2 frames of 10 ms | 5.45, 2.88, **1.62**, 2.83, 5.17 | the picture is aligned |
| noise with the levels of the recording in 32 bands (a whisper, no voice) | 0.77 | **`level` does not hear if there is a voice** |

Breath (irregular over regular part of the voice, 100 Hz to 1 kHz, minus the recording): today -3.0 dB, control-0 -2.3, hear -2.7, the whisper +18.0. So hear did not become a whisper.

What follows for the limits of section 3 (they are not changed):
- 3.1 dB after part 1 and 2.9 dB after part 3 are weak limits: loudness alone gives about 2.7 dB. A run that stops there did not even learn the loudness.
- 1.9 dB cannot come from loudness alone. But read it with the two new numbers of `measure.py`: `bdl_colour_dB` (each sound first gets the loudness of the recording; today 2.75, control-0 2.51, hear-90 1.55) and `bdl_breath_dB`. If `bdl_breath_dB` is more than about +5 dB over the recording, the network makes hiss in place of voice, and a small `level` has no value (the +5 is I, not a limit of the program).
- hear-90 is already under 1.9 dB after 23 minutes. So the long runs will very probably end with the state "listen" (I). They do not decide the question of step 1 again; they show how near the network can come to the 0.50 dB of the full copy, and they give the sound for the blind test.

No fault found in these points:
- Leak: 581 numbers to train, 20 held out, none in both; also no equal text, no four equal words in a row, no equal wave. `hear.json` made again from the training sentences only: difference 5e-5 dB. 60 crops of control and hear with one seed are equal, and the random numbers after them also.
- Step 0 equals today (difference 0 in each sample, bdl and slt). The rate depends only on the step number, the same for both arms. Compare at equal steps, not at equal parts: hear made about 10,000 steps in an hour, control 7,000 in its first part (another runner).
- Repairs of the engine: on three real crops the sound is equal and the gradient differs by 3e-8 (relative). With six closed places the old tube gives values that are not finite, the new one does not. With four it was finite in my test also before.
- Old arms and results: the state of control-0 goes on from step 677,926; the 239 old rows of `index.json` are unchanged; the measures of control-0 are the same as before (3.2506).
- Weights: the job writes only `ml/geckospeach-weights`; no token in the files or in the log (GitHub shows `***`).

Repaired:
- A part that was trained but got no result (a fault in the measures) has no number 1. The rule then waited for ever, for both runs. Now the next part of that run counts in its place; `rule-test.mjs` checks it.
- `leg.mjs get` took any artifact with the correct name, also one that a pull request from a copy of the repository could make. A state is read with pickle, so that is a program from outside. Now it takes only artifacts of runs of this repository.
