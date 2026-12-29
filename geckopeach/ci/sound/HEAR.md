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

**Short test on this machine, started as on the runner** (`leg.mjs run sound/hear-90`, 25 minutes, 924 steps; the machine was busy):

| | step 0 | after 924 steps |
|---|---|---|
| training loss with dropout, steps 1 to 250, to 500, to 750, to 924 | 4.14, 3.89, 3.78, 3.74 | control in the long runs: 4.47, 4.50, 4.49 and no fall in 3,000 steps |
| loss held out, ten persons, no dropout | 4.249 | 3.447 (control after 678,000 steps: 4.057) |
| loss on training sentences, ten persons, no dropout | 4.124 | 3.432 |
| `bdl_level_dB` | 3.49 | 2.17 |
| `wrong_level_dB` (picture of another sentence) | 3.49 | 12.2 |

So the network listens, and it does it at once. The held-out sentences gain as much as the training sentences: no learning by heart in this short time.
This is one short run with seed 90. The limits of section 3 do not use it. **It does not say that the sound is natural; nobody listened.**
