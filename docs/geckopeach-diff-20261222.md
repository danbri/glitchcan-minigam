# Geckopeach: is the machine sound in the control or in the physics? (2026-12-22 and 2026-12-23)

A differentiable copy of the engine was fitted with exact gradients to ten sentences of one real man (CMU ARCTIC, bdl). Data, scripts, clips:
https://github.com/danbri/glitchcan-minigam/tree/wip/geckopeach-diff/geckopeach/research/natural-20261222/diff
`geckopeach/src` did not change. **No person listened to these sounds.** All verdicts are from `ear.py` (branch `wip/geckopeach-ear`; 0 = real recordings, 1 = our live voices),
UTMOS22, four recognisers and a spectral distance.

## 1. Answer

1. **Mostly the control.** The present mouth (4 shape modes and the articulators) and the present type of voice pulse can come much nearer to the recording than our voice does. Live man from text: ear 1.10 +- 0.05.
   The same space with fitted controls: **0.56 +- 0.08**. The recording after the WORLD vocoder: 0.36 +- 0.06. (measured, ten sentences)
2. **The FORM of our planner is good enough for the mouth. Its VALUES are wrong.** One fitted target for each phone and articulator, with its own time and a smooth path between, is as good as free tracks:
   0.56 +- 0.07, difference 0.00 +- 0.04. The sources were free in this test. (measured, ten sentences)
3. **More freedom of shape helps a little.** A free area function: 0.45 +- 0.08, better by 0.11 +- 0.04. More anatomy (sinuses, trachea, open glottis, moving length) gives nothing here: +0.04 +- 0.01 (worse) with short fits,
   +0.11 +- 0.05 (worse) with long fits in three sentences.
4. **The voice source needs its own learned control.** A fitted mouth with a flat source (one pulse shape for each sentence, smoothed levels, no breath noise, regular pulses) goes back to 1.04 +- 0.08.
   And a fitted source on the mouth of our planner is 1.43 +- 0.09 (four sentences), worse than the live voice. Both parts are necessary.
5. **NOT shown: that a learned controller will find these values from text.** The first simple one failed. One table of mouth targets for all sentences (48 training sentences) gives 1.46 +- 0.17 on four new sentences, the same as our
   planner (1.43), and it is as bad on its own training sentences (1.65 +- 0.14, six sentences). It is too simple or was trained for too short a time; the test does not tell which.

To the owner's question about reinforcement learning: we use none, and the sound part does not need it. The gradient goes through the whole engine, and it gives more in 4 minutes for a sentence than our searches gave.
RL is useful only for a reward without a gradient, for example a list of the words that a person hears.

## 2. The differentiable engine

- **Not PyTorch.** The CPU build of torch comes from download.pytorch.org and the network of this session refuses that host (PyPI has only the large CUDA build). JAX 0.12.2 (CPU) does the same work. The tract is a C kernel with a hand-written adjoint.
- **Tract:** the same Kelly-Lochbaum line as `src/tract-core.js`, in closed form, for each frame of 5 ms: walls, lip radiation, nose, side pocket. The pieces are 10 ms long, overlap by half and are added, as in diffTLM (arXiv 2609.36737).
- **Source:** one LF pulse for each period with its own Rd, level and closure time; breath noise in two bands; noise at a constriction and outside the lips, with level, place and colour.
- **Check against the JavaScript engine** (28 static shapes, 112 resonances): formants differ by 0.25 Hz at most, bandwidths by 0.23 % at most. The adjoint agrees with automatic differentiation to 3e-5.
- **Known difference:** when the noise source is directly in front of a very narrow place (the /s/ shape), the model gives 13 dB less than the engine, and /sh/ has 2.4 dB of scatter. The cause is not found. The fit can hide it with the noise level;
  it is one reason why the render through the live tract is worse (section 3).

**From diffTLM** (literature; their numbers): 32 sections, frequency domain, Adam; forward 71.5 times real time on an RTX 4090; a network encoder on 11 languages gives 5.3 % word errors in English (recording 3.9 %). They also found that free sections compete
with each other and that a network that shares weights avoids this. They did not report a naturalness score of the type that we need, and they do not make speech from text.

## 3. Four spaces, all parameters fitted together

Loss: log-mel spectra at four resolutions, plus a cost over the speed limits of the articulators. 750 Adam steps for "long", 250 for "short". SE over sentences.

| space | n | ear | distance, speech / vowels (dB) | UTMOS22 | word errors (%) |
|---|---|---|---|---|---|
| recording | 10 | -0.10 +- 0.05 | 0 | 4.32 | 3.8 |
| recording through WORLD | 10 | 0.36 +- 0.06 | 2.39 / 1.69 | 3.78 | 4.0 |
| d: b + c + free filter and noise (not physical), short / long | 10 / 3 | 0.39 +- 0.08 / 0.26 +- 0.23 | 1.83 / 1.62; long 1.57 / 1.34 | 3.60 | 3.9 |
| c: b + more anatomy, short / long | 10 / 3 | 0.66 +- 0.08 / 0.60 +- 0.27 | 2.66 / 2.38; long 2.40 / 2.06 | 3.31 (short) | 4.0 |
| b: free area function (32 places), long | 10 | 0.45 +- 0.08 | 2.52 / 2.31 | 3.62 | 3.8 |
| **a: control space of the engine, long** | 10 | 0.56 +- 0.08 | 3.05 / 2.94 | 3.49 | 4.4 |
| **a, ONE target for each phone, long** | 10 | 0.56 +- 0.07 | 3.16 / 3.06 | 3.50 | 4.3 |
| the same through the time-domain tract of the live engine | 10 | 0.72 +- 0.07 | 3.77 / 3.56 | 3.35 | 5.1 |
| our planner at the recorded times and pitch | 10 | 1.13 +- 0.06 | 10.37 / 9.88 | 3.37 | 16.7 |
| live man from text | 10 | 1.10 +- 0.05 | not comparable (other times) | 3.64 | 13.3 |

- Compare only the same number of sentences. On the three sentences of c long and d long: c - b = +0.11 +- 0.05, d - b = -0.24 +- 0.09.
- **The scale of the distance:** two renders of ONE fit with different random noise are 2.0 dB apart. So b is already near the floor of this measure. Another real man who reads the same sentence is 6.8 to 7.5 dB away (after alignment and the best equaliser);
  our planner 8.5 dB on that measure.
- **Error by band in vowels** (dB; under 1 / 1 to 2.5 / 2.5 to 4.5 / over 4.5 kHz): a 2.75 / 2.40 / 2.98 / 4.16; b 2.47 / 2.17 / 2.15 / 2.81. So the freedom that a does not have is mainly over 2.5 kHz.
- The 6 dB in the vowels from the record of 2026-12-20 was a limit of that greedy search with its few source values, not of the engine.
- **The parts of `ear`:** fitted controls close 82 to 92 % of the gap in the two envelope parts (near6 and near9, measured without the speaker bdl in the reference). UTMOS22 is not better than for the live man (3.50 against 3.64). The recording itself loses 0.54 through
  WORLD, so part of this is the price of the noise and of the 16 kHz resynthesis, but not all.

## 4. How much must a controller give?

Ear, against 0.56 for the full fit (ten sentences) or 0.60 (the four sentences a0001 a0003 a0004 a0010):

| what is simplified | n | ear |
|---|---|---|
| mouth: one fitted target for each phone | 10 | 0.56 +- 0.07 |
| mouth: 20 times more cost on acceleration (slow) | 4 | 0.67 +- 0.17 |
| mouth and all sources: two targets for each phone | 4 | 0.79 +- 0.22 |
| mouth and all sources: one target for each phone | 4 | 0.95 +- 0.22 |
| source after the fit: regular pulses / no breath noise / one Rd / levels smoothed over 9 periods | 10 | 0.60 / 0.61 / 0.68 / 0.84 (+- 0.08) |
| all four together | 10 | 1.04 +- 0.08 |
| mouth after the fit: one value read for each phone | 10 | 1.43 +- 0.08 |
| mouth: one table for all sentences, new sentences | 4 | 1.46 +- 0.17 |
| mouth: the same table with a term for the phone before and after | 4 | 1.50 +- 0.14 |
| mouth: our planner, sources fitted | 4 | 1.43 +- 0.09 |

- **Do not read values out of a free fit** (0.56 becomes 1.43). Fit the targets themselves through the engine. This is the reason why "learn from the copied tracks" failed before.
- With one target for each phone for all controls, the envelope parts stay good (near6 0.31, near9 0.29), but `fault7` is 1.16 and UTMOS22 falls: the source sounds flat. The level of the pulses is the largest single part.
- **The fitted movement is not the real movement of the tongue.** The main shape mode moves 3 times faster than in our planner. But in the control test, where the true movement is known, the fit also moves it about 2.4 times too fast, with a correct sound.
  Many shapes give one sound. Use a prior, or shared weights, before you say anything about anatomy.

## 5. Can the optimiser make these results?

- **Control test, our own render as the target** (four sentences): 1.54 dB in speech, 0.86 dB in vowels: under the floor of two random noises. So the optimiser can find a known answer. But `ear` rises by 0.24 +- 0.06 against its target, so about 0.2 of every ear value here
  can come from the method and not from the space (inferred).
- **New random starts** (three sentences): loss 2.62 against 2.65 (the same); ear 0.89 against 0.82, so a start can move ear by about 0.07.
- **More steps still help:** two sentences, space a: 0.68 with 250 steps, 0.41 with 750, 0.27 with 2250. So the values for a and b are upper limits.
- Long runs could fail with a source shape that has no solution. A guard is in `model.py`; all runs in the table are clean.
- **How sure:** (1) and (2) of section 1: high for this speaker and these measures. That b is a little better than a: high; that it matters to a listener: not known. That more anatomy does not help: medium (few long fits, 8 kHz band, one speaker; the values of
  the trachea and the sinuses are rough). That a learned controller works: **open**.
- Limits: one man, ten sentences, recorded pitch and times, 16 kHz, no listener. The ear reference has other sentences of bdl; the near values without him give the same order.

## 6. Speed

- **Training on this machine** (measured): one step (forward, gradient, update) for 3.4 s of sound takes 0.22 to 0.33 s in each of two parallel processes, with about 1.2 cores each. This is **20 to 31 seconds of speech for each second**. With all 4 cores free: about 40 (estimate).
  One hour of speech, 50 times: 1.3 to 2.5 hours. A small controller does not need a GPU.
- **GPU** (estimate from operation counts, not run): the tract and its gradient need about 0.6 GFLOP for each second of speech (43 sections, 257 bins, 200 frames). An RTX 4090 has 82 TFLOP/s; if 1 to 5 % is used, because of the FFTs, memory and the network, the result is
  1,000 to 6,000 seconds of speech for each second. The C kernel must then be written for the GPU.
- **In the browser: yes.** The fitted controls are values for the engine that we have. Its time-domain tract with 40 to 44 sections runs 9 to 10.7 times faster than real time on one core in Node (measured). One target for each phone adds almost nothing. Not tested in a worklet
  with a new controller. A free area function costs the same.

## 7. What to do next

1. **Train a controller through this engine**, not on copied tracks: phones, stress and context in, targets, times and the source curves out. The loss is the sound (spectrum, then near6 and near9 of `ear.py`), plus the words. Use all 1,132 ARCTIC sentences of one man
   and a network with enough size. `scripts/joint.py --net` is a first form; one run was stopped at 10 of 80 passes, so there is no result.
2. **First gate, cheap:** the controller must fit its own TRAINING sentences to an ear of about 0.6. The table did not (1.65). When this passes, test new sentences.
3. Give the source as much care as the mouth: level and Rd of the pulses inside a phone, and breath noise. Two or more values for each phone are necessary.
4. Do not spend time on more anatomy now. A few more shape modes for the range over 2.5 kHz are the only physical change with a measured gain (0.11).
5. **The owner can check the direction in 34 seconds:** `live-targets-real.mp3`. If the second version of each sentence still sounds like a "dalek" to him, then `ear.py` is wrong and the physics must be opened again.

## 8. Listening files

- `live-targets-real.mp3` (34 s): three sentences; in each: the live man from text, one fitted target for each phone through the live tract, the recording.
  https://github.com/danbri/glitchcan-minigam/raw/wip/geckopeach-diff/geckopeach/research/natural-20261222/diff/clips/live-targets-real.mp3
- `real-a-b-c-d-long.mp3` (34 s): two sentences; in each: recording, a, b, c, d.
  https://github.com/danbri/glitchcan-minigam/raw/wip/geckopeach-diff/geckopeach/research/natural-20261222/diff/clips/real-a-b-c-d-long.mp3

Each fitted version copies one recording. It cannot speak a new text. Recording: CMU ARCTIC, speaker bdl, Carnegie Mellon University (Kominek and Black 2004); from https://huggingface.co/datasets/MikhailT/cmu-arctic (card: MIT; the CMU release has a free licence of the BSD type).

## 9. Not done

PyTorch; a GPU run; a second speaker or a woman; a listening test; c and d with long fits for all ten sentences; the cause of the 13 dB difference for /s/; a network controller.
