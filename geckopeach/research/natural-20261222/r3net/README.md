# Third round: a better network for the man (started 2026-12-23, 12:57 UTC)

Branch `wip/geckopeach-r3-net`. Start: the networks of `../ctrl/` (best form there: `w574`, 29 outputs). On the page now: `y574`.
`ear` x 100: 0 = real speech, 100 = our old live voices, lower is better (reference without `bdl`, `gate/score.py`). V = 20 held-out sentences. +- 1 SE, paired by sentence. No person has listened.

## 1. Why asp, hf, fr and place do not move (13:03 UTC) [measured, `dead.py`, 6 batches of training speech]

| network, step | output | raw value (median) | slope of the curve | gradient at the raw value (x 1e6) |
|---|---|---|---|---|
| `n400`, step 0 | asp / hf / fr / place | -0.4 / 0.3 / -1.3 / 1.2 | 0.23 / 0.23 / 0.19 / 0.13 | 2,647 / 992 / 1,106 / 412 |
| `n400`, step 3,000 | the same | -17 / -18 / -15 / 17 | 1e-6 or less | 0.0001 or less |
| `y574` | the same | -16 / -16 / -18 / 19 | 4e-6 or less | 0.0016 or less |
| `w574` | the same | -14 / -15 / -18 / 18 | 7e-6 or less | 0.0021 or less |
| `w574`, for comparison | fout / lipAp | 0.0 / -1.7 | 0.23 / 0.13 | 2,006 / 1,113 |

- **The start was NOT at a flat end.** At step 0 the four outputs are near the middle and asp has one of the largest gradients of all outputs. In the first 3,000 steps the training pushed them 15 units out, where the curve is flat (slope under 1e-6), and there they stay: the gradient is a million times smaller. So nothing can bring them back.
- Nothing held them: there was no cost on large raw values.
- At step 0 the loss wanted MORE breath (asp = -2: loss -0.47). Later it wants none (asp = -3: +0.03; under -4 no change). So early in the training another part learned to do the work (`fout`, and in `w574` the five bands), and then small noise was only a cost.
- **The loss prefers too little noise** (`noisebias.py`). Test: the "recording" is our own engine with a known breath; our copy has the same tracks and other noise samples. The loss should be lowest at the correct level:

| error of the breath level, ln | -9 | -1 | -0.5 | -0.25 | 0 | +0.25 | +0.5 | lowest at |
|---|---|---|---|---|---|---|---|---|
| present loss | +0.184 | +0.064 | +0.010 | **-0.006** | 0 | +0.038 | +0.118 | -0.25 (2.2 dB too weak) |
| energy distance (new) | +0.277 | +0.119 | +0.043 | +0.013 | **0** | +0.016 | +0.069 | 0 |

  The reason: two noises with the same spectrum are never equal in one frame, so the present loss counts 2 to 4 dB of "error" for a correct noise, and a smooth sound without noise gets a better number. The hiss outside the lips has the same effect in a weaker form.
- Also: in `y574` the spectrum of the old breath (`ea`) drifted to a very high gain while the breath was at zero, so the breath could not come back slowly.

## 2. The new loss (energy distance)

Two of our sounds, y and y', from the SAME tracks with different noise samples; x = the recording. Loss = mean of |x - y| - 1/2 |y - y'| (in dB of the four spectra, with the same rounding near 0 as before). In the mean this is lowest only when our sound has the same DISTRIBUTION as the recording, so correct noise has no cost.
Known method for speech networks (Gritsenko and others, 2020, "A spectral energy distance for parallel speech synthesis"). The tract filters are computed one time for both sounds. This hears noise in the high bands and between the pulses: the short windows (8 and 16 ms) are part of the spectra.

## 3. Rules, written 13:07 UTC, before any result of a training

All runs start from `w574`, have the same steps, rate, seed and order of the speech, and 4,000 steps, keep the mean of the last weights (about 1,000 steps). No stop rule, so no choice by loss.

| run | the one change |
|---|---|
| `k0` | none (control: only more steps). Replaced by the last state of `v574`, see R4 |
| `k1` | noise repair: the four outputs start again from the planner's values, cost on raw values over 4, the energy distance as the loss |
| `k2` | closure instants repaired with `pros/jitter.py refine()` |
| `k3` | tube of the page: 46 sections, length 1 |

R1. **Main test: from text, by the page's own code** (`join/say.mjs`, the timing and pitch of the page, 8-bit weights), V, n = 20, paired. A change is GOOD if `ear` is lower than `k0` by more than 2 SE and the words wrong are not over 2 points more; BAD if it is higher by more than 2 SE.
    `k3` is a repair of the agreement, so it is taken if it is not BAD.
R2. Second test: recorded (repaired) instants and phone times, Python engine. It is reported and does not decide, except when R1 is not clear (under 2 SE): then a change goes on if the mean of both tests is lower and none is BAD.
R3. The final network has all changes that are taken, and more steps. It replaces `y574` only if, from text on V, `ear` is lower by more than 2 paired SE and the words wrong are not over 2 points more. Then T20 one time (from text, and with recorded times against the gate).
R4. `texts-e.json` is not opened. No sentence after b0148 is used.
    Change at 13:27 UTC, before any result: the controller work now has the control that `k0` was made for (`v574`: 12,000 more steps with no change, `ear` -2 +- 1 at recorded times). So `k0` is not run; the control is the last state of `v574`. The machine is very full, so `k1` gets 4,000 steps and `k2` and `k3` 2,500 each.
R5. More ideas get their own rule here before their result.

## 4. Where fault7 comes from (13:23 UTC) [measured, `fault.py`, `w574`, recorded times, first 12 sentences of V]

fault7 is a straight line on the mean and the spread of layer 7 over the frames, so it can be divided. Our value is +81 +- 8 over the recording: **+77 +- 9 from the mean, +4 +- 2 from the spread over time.** So it is not a lack of movement. By phone class (exact shares of the mean part):

| vowels | L R W Y | hiss sounds and H | nasals | stops | silence |
|---|---|---|---|---|---|
| +35 +- 5 | +12 +- 3 | +12 +- 2 | +10 +- 2 | +8 +- 3 | +1 +- 1 |

That is nearly the share of the time of each class: the fault is **everywhere in voiced speech**, not in one phone.
Exchange of one part of our sound for the same part of the recording, in the WORLD vocoder (files `fault-w574-up.txt`, `-down.txt`):

| part of the recording put into our sound | fault7 | utmos | `ear` |
|---|---|---|---|
| all (= WORLD copy of the recording) | -45 +- 3 | -89 +- 16 | -41 +- 5 |
| **spectrum under 1.5 kHz** | **-25 +- 5** | -54 +- 11 | -25 +- 4 |
| spectrum 1.5 to 4 kHz / over 4 kHz | +12 +- 4 / +11 +- 4 | -5 / -2 | -1 / +2 |
| fine shape of the spectrum (details under about 300 Hz) | -19 +- 4 | -19 +- 8 | -16 +- 3 |
| slow / fast movement of the spectrum (limit 80 ms) | -3 +- 6 / -11 +- 5 | -12 / -15 | -8 / -13 |
| mean spectrum of the sentence | +2 +- 2 | -2 +- 3 | -1 +- 1 |
| level in time | +15 +- 5 | +14 +- 15 | +10 +- 3 |
| vowels / nasals / stops / hiss sounds | -7 / -9 / -5 / -4 (+- 2 to 4) | -25 / -8 / -19 / -13 | -9 / -5 / -8 / -5 |

- **The largest part is under 1.5 kHz in the voiced sounds:** first formant, the voice source at its lowest harmonics, nasal and voice bar. It is not the microphone colour, not the level, and not the high bands.
- The WORLD vocoder itself adds +70 +- 3 to the recording. So 70 of the scale is a loss that also a perfect spectrum has when the source is only pulse + noise. Our sound, not through WORLD, is 34 better than its WORLD copy. The remaining distance is thus in the fine structure of the source (what the recording has between and inside the pulses), and in the low band.
- Test of movement: our fast movements x 1.3: utmos -14 +- 2, fault7 +11 +- 2; x 0.7: utmos +62 +- 6. Our sound is a little too smooth in time for UTMOS22, but this does not repair fault7.

## 5. Our voice is too regular: the errors of the instants hid it (13:29 UTC) [measured, `voicing.py`, `w574`, V, n = 20, vowels, L R W Y and nasals]

Each voice period is stretched to one length; five neighbours give a regular part (their mean) and an irregular part (noise and change from period to period).

| Hz | 70-180 | 180-350 | 350-700 | 700-1500 | 1500-2500 | 2500-4000 | 4000-7000 |
|---|---|---|---|---|---|---|---|
| regular over irregular, recording, dB | 29.4 | 30.0 | 21.7 | 9.5 | 3.9 | **3.0** | -2.5 |
| ours, instants of the training (with picking errors) | 23.4 | 27.5 | 20.8 | 10.0 | 3.4 | 2.5 | -2.6 |
| **ours, repaired instants** | 29.5 | 33.6 | 25.6 | 14.8 | 9.3 | **10.5** | 1.2 |
| irregular part, ours (repaired) minus recording | 0.0 | -2.6 | -3.8 | -4.9 | -4.0 | **-5.3** | -4.2 |

(+- 0.2 to 0.5 dB each.) The picking errors of the training instants shake our pulses. The network was trained with this false noise, so it learned to make 4 to 5 dB too little real noise. With clean pulse times the voice is then too regular from 180 Hz to 7 kHz.
So the repair of the instants and the repair of the noise are one problem: the noise can come back only when the false noise goes.

**The page hides this in another way** (13:35 UTC) [measured, page sounds of `y574` from the V texts, own pitch, n = 20; the filters of the page are 3.2 ms late, corrected]:

| Hz | 70-180 | 180-350 | 350-700 | 700-1500 | 1500-2500 | 2500-4000 | 4000-7000 |
|---|---|---|---|---|---|---|---|
| regular over irregular, page | 29.6 | 29.9 | 21.7 | 11.7 | 5.1 | 2.8 | -3.2 |

This is near the recordings. But the page gets it from the wander of the period lengths (`irr` in `data/prosody-man.json`), which was set with a voice that has no breath. So on the page the QUANTITY of irregularity is right and its KIND can be wrong: moved pulses in place of breath between the pulses.
A network with the correct noise probably needs a smaller wander on the page (to test, with its own rule).

New run, rule written 13:30 UTC, before its result: **`k12`** = `k1` + `k2` (4,000 steps), first in the queue. `k1`, `k2`, `k3` then get 2,500 steps each, to separate the parts. The rules R1 and R2 are the same for `k12`.
The irregular part of `voicing.py` is a check, not a rule: it must come nearer to the recording.

## 6. `k12`: the energy distance makes TOO MUCH noise (14:13 UTC) [measured, V, n = 20]

| from text, page code | near6 | near9 | fault7 | utmos | `ear` |
|---|---|---|---|---|---|
| `y574` (on the page) | 33 | 48 | 46 | 45 | 43 +- 5 |
| `w574` | 35 | 49 | 42 | 43 | 42 +- 5 |
| control (`v574`, last state) | 28 | 47 | 36 | 58 | 42 +- 5 |
| **`k12`** (energy distance, revived outputs, repaired instants) | 25 | 47 | 34 | **194** | **75 +- 5: BAD** |

At the recorded times: `k12` 85, control 58. The held-out energy distance fell from 3.60 to 2.94, so the training did what the loss asked.
**The irregular part of voiced sound is now 5 to 13 dB too STRONG** (`voicing.py`; for example 700 to 1500 Hz: -0.2 dB regular over irregular, recording +9.5).
Reason: the energy distance asks for the same DISTRIBUTION. The network cannot know which of many correct levels and formants the man used, and noise is its only source of chance. So it uses noise to imitate the spread of the man's choices. **This loss is wrong for a network without a random input.** Rejected by R1.

**New idea, rule written 14:16 UTC, before its result: `k4`.** The noise in voiced sound gets its own part of the loss, that cannot be confused with other errors: the irregular part of five neighbouring periods in 7 bands (the same thing that `voicing.py` measures), as a distance in dB to the irregular part of the recording at the same instant (weight 0.5). The rest is the old loss. The four outputs start again, with the cost on raw values.
Test of this part (`noisebias.py`, our own sound as the recording): it is lowest at -0.25 to 0 ln, so its error is under 2 dB. It needs the repaired instants. `k4` is compared with `k2` (only repaired instants) and with the control; rules R1 and R2.
`k1` is not run (the energy distance is rejected).

## 7. `k2`: only the repaired instants (14:24 UTC) [measured, V, n = 20, paired against the control]

`refdata.py`: steps of more than 10 % between neighbouring periods 13.6 % before, 7.3 % after; median step 1.72 and 1.34 %.
From text: `ear` 41 +- 5, **-2 +- 1 (11 of 20 lower)**; parts +5, +1, +2, -15 +- 4. Against `w574`: -1. Recorded times: 57 (control 58, `w574` 59). R1: not over 2 SE; both tests a little lower, none BAD: **taken by R2**, as a small gain.
The irregular part of voiced sound did NOT change (still 4 to 5 dB too weak at recorded times): clean instants alone do not bring the noise back, because the old loss does not hear it.

## 8. `k4`: the correct QUANTITY of noise is not enough (14:43 UTC) [measured, V, n = 20]

The irregular part is now right within 1 to 3 dB in all bands, but `ear` is worse: from text 52 +- 5 (`k2` 41, control 42), recorded times 67 (`k2` 57); fault7 +7 to +9, utmos +32 to +38. **BAD by R1.**
Why (`phase.py`): WHERE in the period is the irregular part? Energy in ten parts from closure to closure, %, 2.5 to 4.5 kHz:

| | regular part | irregular part |
|---|---|---|
| **recording** | **57** 20 9 5 3 1 1 1 1 3 | **38 16** 8 5 3 2 5 5 3 16 |
| `k2` | 36 36 17 4 2 1 1 1 0 1 | 6 5 5 5 5 5 8 13 12 36 |
| `k4` | 20 10 5 4 25 15 6 4 3 7 | 4 3 3 4 19 16 12 10 10 19 |

In the recording the high irregular part is a short burst AT the closure (54 % in the first fifth of the period; 4.5 to 7.5 kHz: 35 %, and a second smaller burst at 60 to 80 %, where the glottis opens). Under 2.5 kHz it is spread over the whole period.
Our noise follows the FLOW of air: it is weakest at the closure and strongest in the middle of the period, in all bands. So it sounds as a separate hiss beside the voice, and not as a part of the voice. The shortest window of the loss is 8 ms, one full period: **no part of the loss can hear this.**

**Next, rule written 14:44 UTC, before its result: `k5`.** (a) The noise bands of the glottis get their own size over the period: 12 values from closure to closure for the three lower bands and 12 for the two higher bands (24 constants of the voice, learned). (b) A part of the loss that hears inside the period: regular and irregular energy in 5 bands x 5 parts of the period, dB, weight 0.5. The rest is as `k4`. Compared with `k2`; R1 and R2.

## 9. What the distance really is: four exchanges in the sound itself (14:48 to 14:57 UTC) [measured, `k2`, recorded times, first 12 of V, paired]

No vocoder here: pieces of the waveform are exchanged. Recording `ear` -2, ours 55.

| exchange (`irrswap.py`, `phaseswap.py`, `segswap.py`) | `ear` | fault7 | utmos |
|---|---|---|---|
| recording WITHOUT its irregular part (five periods averaged) | +10 +- 1 | +19 | +20 |
| ours with the irregular part OF THE RECORDING | +2 +- 2 | -4 +- 3 | +18 +- 3 |
| recording with minimum phase in voiced speech (what WORLD does) | **+38 +- 3** | +43 | +107 |
| recording with OUR phase in voiced speech | +12 +- 2 | +15 | +38 |
| ours with the phase of the recording | -8 +- 2 | -10 +- 3 | -10 +- 7 |
| ours with the magnitude of the recording (voiced) | -5 +- 5 | -16 +- 6 | +5 +- 14 |
| ours, all WITH voice (58 % of the time) recorded | -15 +- 5 | -25 +- 5 | -31 +- 14 |
| ours, all with NO voice (42 %) recorded | **-22 +- 5** | **-31 +- 7** | **-50 +- 12** |
| ours, only P T K (7 % of the time) recorded | **-7 +- 1** | **-14 +- 3** | -13 +- 3 |
| ours, only B D G (6 %) recorded | **-6 +- 1** | -4 +- 2 | -12 +- 5 |
| ours, vowels (35 %) / nasals (9 %) / L R W Y (15 %) recorded | -2 / -5 / -1 | -13 / -13 / -4 | +5 / -3 / 0 |

1. **Perfect breath and jitter would give our voice nothing now** (+2 +- 2). So the dead outputs `asp` and `hf` are a true fault, but not the reason for the score. The quantity of noise is not the next thing to repair.
2. The WORLD copy has 45 mostly because of its phase, not because of its spectrum. Our engine has a better phase than WORLD.
3. **The stops are the largest cause for each second of speech:** 13 % of the time, 13 of the 57 points, and for fault7 the largest single class.

### The cause in the stops: our release is not a release (`burst.py`) [measured, V, n = 69 P T K and 53 B D G]

| energy over 1.5 kHz | rise at the release (4 ms) | 4 ms before | at the release |
|---|---|---|---|
| P T K, recording | **25.8 +- 1.6 dB** | -48 | -21 |
| P T K, `k2` / `y574` | **8.7 / 8.6 +- 0.6 dB** | -36 | -29 |
| B D G, recording / `k2` / `y574` | 21.8 / 10.1 / 9.7 dB | -43 / -33 / -33 | -21 / -24 / -25 |

A real mouth is closed, then it opens in 1 to 3 ms. Our tracks have a value each 10 ms and a smoothing of 30 ms (source) and 70 ms (mouth), so the energy creeps up for 25 ms. No network can repair this with these tracks.

**Next, `k6`: a valve.** Each stop and affricate with a release gets its release instant. Before it the mouth sound (all but the voice bar and the floor) is closed by a valve, that opens in 1.5 ms at the instant. The slow tracks can be ready behind the closed valve. In the training the instant comes from the recording; from text it comes from a table (phone, next phone) made from the training sentences.
Rule (written before the result): R1 and R2, compared with the network that it starts from.

## 10. `k3`: the tube of the page, 46 sections (15:09 UTC) [measured, V, n = 20, paired against the control]

The training tube had 43 sections and a learned length of 1.049 (45.1 sections at 48 kHz); the page makes 45 whole sections from it. So the two tubes were almost equal before.
From text 41, -1 +- 1 (11 of 20 lower); recorded times 60, +2 +- 1. R1 not clear; R2: the mean of both tests is not lower: **not taken.** The present tube stays.

`k5` is not run: the exchanges of §9 show that perfect breath gives our voice nothing now, and the stops are worth more.

`k6` has two changes against `k2`: the valve, and the dead outputs start again (`--revive --rc .01`). The table of releases for text comes from the training sentences only (median error 6 ms, 80 % under 14 ms).
Quick check after 160 steps, V, recorded times: the rise at the release of P T K is 18.6 +- 1.5 dB (before 8.7, recording 25.8), B D G 15.9 +- 1.3 (before 10.1, recording 21.8) [measured].

## 11. `k6`: valve (and the dead outputs started again), 3,000 steps (15:45 UTC) [measured, V, n = 20, paired against `k2`]

Rise at the release now 20.6 +- 1.6 dB for P T K and 16.9 +- 1.4 for B D G (`k2` 8.7 and 10.1, recording 25.8 and 21.8). Held-out loss 4.588 (`k2` start 4.89).
But `ear`: from text **+1 +- 2** (13 of 20 lower), recorded times +2 +- 1. Words wrong 1.1 % for both. **Not taken as it is (R1 not clear, R2 not lower).**
With three more seeds for the wander and the noise (four renders of each text, mean): +0.8 +- 1.4; parts near6 +2, near9 +2, fault7 -5, utmos +4. The same two sentences lose in each of the four renders: b0134 (+18) and b0138 (+17); the other 18 have -1.
Which release costs (`relalone.mjs`, each release away in turn)? In b0138 one release makes the full loss: **the D between two vowels in "steadily"** (0.61 -> 0.44 without it). A real D there is a flap: a short, shallow touch and not a full closure. The valve closed it by 40 dB. In b0134 the loss is spread over B, JH and D.

**Next, rule written 15:45 UTC, before its result: `k8`.** The valve is as deep as the closure in the recording: each stop has its own depth = its rise in dB (training), and from text the median rise of its class (phone, next phone); under 6 dB there is no valve. One feature gives the depth to the network. Start from `k6`, 3,000 steps.
Test: from text, compared with `k2`, each sentence = the mean of four renders (seeds 0 to 3) to have less noise from chance; then R1 and R2 as before.

### The dead outputs after the repair (15:48 UTC) [measured, `k6`, V, median values]
After 3,000 steps with a new start in the middle and the cost on raw values: **`hf` is alive** (-4.2 in vowels, -5.6 in S Z, -6.3 in silence). `asp` (-8.7) and `fr` (-8.7) go down again, but now only to raw -3.5, where the slope is 0.03 and they can return; `place` has no use without `fr`.
So they are now OFF BY CHOICE and not dead: the five noise bands do the work of `asp`, and the hiss outside the lips (`fout`, -0.6 in S Z, -5.8 in silence) does the work of `fr`. The earlier idea "the loss does not hear them" is true for noise between pulses only. For the hiss the network has two outputs for one sound and keeps the easier one.

### Depth and place of the closures from text
`releases.py` now sorts each stop by the phone before, the phone after, the stress of its syllable, and first phone of a word (207 classes, shrunk to the wider class when there are few). D between vowels: 15.6 dB without stress, 38.8 dB at the start of a stressed word. Error on the training sentences: place median 5 ms (80 % under 11 ms), depth median 5 dB.

## 12. `k8`: a valve with the depth of the real closure (16:11 UTC) [measured, V, n = 20, paired; from text each sentence = mean of four renders]

| from text, page's code | near6 | near9 | fault7 | utmos | **ear** | difference to `y574` | words wrong |
|---|---|---|---|---|---|---|---|
| `y574` (on the page) | 33 | 48 | 42 | 46 | **42 +- 5** | | 0.5 % |
| `k2` | 33 | 48 | 34 | 43 | 40 | -2.4 +- 1.2 (13 of 20) | 1.1 % |
| `k6` | 35 | 50 | 30 | 47 | 40 | -1.6 +- 1.9 (15) | 1.1 % |
| **`k8`** | 33 | 48 | **28** | **36** | **37 +- 5** | **-5.5 +- 1.7 (16)**; fault7 -14 +- 4 | 1.1 % |

Against `k2`: **-3.2 +- 1.1 (15 of 20 lower)**. More than 2 SE: **GOOD by R1, taken.** b0138 went from +17 to +3 (the D in "steadily" is now a tap); b0134 still loses 10.
Recorded times (one render): 58, against `k2` +1 +- 1, against `y574` **-6 +- 2 (15 of 20)**. The gain over `k2` is only from text.
`k8` meets R3 against `y574`. V was used for eight comparisons this day, so T20 must confirm it.

With `k8` the exchange of P T K gives -4 (it was -7 with `k2`): a part of the cause is repaired. B D G is still -6, "all with no voice" -22, "all with voice" -16 [measured, n = 12, recorded times].

**Next, rule written 16:16 UTC, before its result: `k9`, chance for each phone.** All networks here give the MEAN of what the man does, so each phone is too smooth and always the same. `k12` showed that the energy distance needs a source of chance that is not noise. `k9` = `k8` + the energy distance + 8 random numbers for each phone (`--ged --z 8`), and the outputs of the noise between pulses are tied to those of `k8` (`--tie`), so that noise cannot do this work. 4,000 steps. The random numbers have size 1, in the test as in the training; no other size is tried.
Test: from text, four renders with other random numbers, compared with `k8`: GOOD only if lower by more than 2 paired SE and words not over 2 points more.

### The page's code and Python agree for `k8` (16:22 UTC) [measured, V, 20 sentences, 4,945 steps]
Tracks (`port/dump.py`, `port/same-tracks.mjs`): largest difference 1.2e-6 of the range with 32-bit weights, 0.04 (ln level of one pulse) with 8 bits. Sound (`tract/live.mjs`, `same-sound.py`): mean difference in six bands -1.0 to +0.2 dB, median 0.3 to 1.6 dB for each frame (noise is by chance in both).

## 13. `k9`: chance for each phone: BAD (16:59 UTC) [measured, V, n = 20, mean of four renders]
From text `ear` 122, **+85 +- 3** against `k8` (lower on 0 of 20); recorded times 133. Rejected.
The energy distance fell much (3.35 -> 2.53), so the training did what the loss asked. Inferred cause: this loss compares each band and frame ALONE. It is content when each band has the correct spread, also when the bands together make no possible mouth. Chance needs a loss that sees the bands together (a trained judge, or a distance over whole spectra). Not tested here.

## 14. What a release still lacks (`relspec.py`) [measured, `k8`, V, recorded times, n = 88 releases]
In the first 4 ms after the release the recording has a click that is 4 to 12 dB stronger than ours, with a spectrum of its own for each stop: K at 1 to 4.5 kHz (-6 to -9 dB), B over 1 kHz (-6 to -12), P over 1 kHz (-3 to -9), G at 1 to 2.5 kHz (-11 to -16, n = 3), D at 2.5 to 4.5 kHz (-4 to -6). After 10 ms the levels agree within 3 dB. Full table: `relspec-k8.txt`.

**Next, rule written 16:59 UTC, before its result: `k10`, the last training of this round.** `k8` + (a) a click at each release: a hiss of 3 ms with 5 levels over the mel scale for each of 8 stops (40 constants of the voice, learned), (b) a part of the loss that hears 4 ms windows each 1 ms from -6 to +14 ms round the releases, 12 bands, weight 0.3, (c) 5,000 more steps.
Test as for `k8`: from text, four renders, compared with `k8`: taken if lower by more than 2 paired SE (or by R2) and words not over 2 points more. The better of `k8` and `k10` is the choice; then T20 one time.

Test of the live click before its result was used: clicks made loud on purpose, page engine and Python agree within about 3 dB in 4 bands from -4 to +30 ms round the releases [measured, V].

## 15. `k10`: clicks and 5,000 more steps: no gain (17:37 UTC) [measured, V, n = 20, mean of four renders]
From text 37 +- 5, **+1.0 +- 1.4** against `k8` (10 of 20 lower; near6 -5, near9 -2, fault7 +1, utmos +10); against `y574` -4.6 +- 1.3. Recorded times +0 +- 2. Words wrong 1.3 % (`k8` 1.1, `y574` 0.5).
R1 not clear, R2 not lower: **not taken.** The clicks learned only 1 to 3 dB of the 4 to 12 dB that are missing: a loss in dB with a random hiss of 3 ms prefers too little (the same fault as in §2). The code stays for a later round (it does nothing without `clicks` in the network file).

**Choice of this round by V: `k8`** (17:37 UTC). Now T20, one time: from text by the page's code (mean of four renders, seeds 0 to 3, against `y574` the same) and with recorded times (gate). No choice follows from it.

## 16. Result: `k8` against `y574` on texts that made no choice (17:55 UTC) [measured, paired, n = 20 each]

| test | `y574` | **`k8`** | difference | lower on |
|---|---|---|---|---|
| T20, from text, page's code, mean of 4 renders | 41 +- 4 | **33 +- 3** | **-8.7 +- 1.6** (near6 -2, near9 -1, fault7 -14, utmos -17) | 18 of 20 |
| T20, recorded times and pitch, Python | 57 +- 5 | **50 +- 4** | **-7.6 +- 1.3** (fault7 -9, utmos -15) | 18 of 20 |
| N, 20 new texts, from text, page's code, mean of 4 renders | 51 | **41** | **-10.5 +- 1.6** (fault7 -18, utmos -20) | 18 of 20 |
| V (made the choice), from text | 42 +- 5 | 37 +- 5 | -5.5 +- 1.7 | 16 of 20 |

- Words wrong (two judges): T20 0.7 % (`y574` 1.7), N 0.2 % (0.0), V 1.1 % (0.5). No difference over 2 SE.
- **fault7 over the recording: 0.75 +- 0.06 from text, 0.77 +- 0.06 with recorded times (`y574` 0.88 and 0.86; limit 0.86).** Gate `measure2/score2.py`, T20 from text: `y574` FAIL (fault7), **`k8` PASS**. With recorded times: NOT SURE (0.77 is under the limit, but not by 1.73 SE).
- With recorded times `k8` is now +5 +- 4 from the WORLD copy of the recording (`y574` +13 +- 4).
- In `measure2` the direct measures of `k8` stay inside the range of people. Lowest: spread of the vowel levels (z -2.3) and of the phone lengths (z -2.2). They did not change in this round.
- Scores with the "old reference" of earlier tables on N: 44 (`y574` 55).
- **No person listened. Not proven: that a person hears the difference.** Inferred: the change that a person can hear most is the stop consonants.

**What made the gain** (V, against `y574`): repaired instants with the wide form -2.4, the valve with the real depth of each closure -3.2 more. Fault7 went down mostly through these two. Not separated: how much comes from the new start of `hf` (it is in `k6` and `k8`, but had no run of its own).

**Page (this branch only):** `data/net-man2.bin` is now `k8` in 8 bits (335,516 bytes; `y574` had 326,996), made from `nets/k8.pkl` by `tools/export-net.py --bits 8`. `tools/net-text-test.mjs` 223 runs, 0 failed; `tools/net-page-check.mjs` all passed (24 % of real time in the audio thread, no gap). To go back: `ctrl/nets/y574.pkl` with the same command.

**Listening file** (25 s): `clips/y574-then-k8-from-text.mp3`: four texts of set N, the first of each kind (a sentence, a question, a number, names); each time `y574`, then `k8`; same loudness. Both voices learned from CMU ARCTIC `bdl` only.

## 17. What is left, largest first
1. Voiced speech: all of it from the recording gives -16, and the magnitudes are too smooth because the network gives the mean of the man. The energy distance on single bands is not the way (§6, §13). A loss that sees all bands together is not tested.
2. The clicks of the releases (4 to 12 dB too weak). A loss in dB with random noise makes them too small; set them from the recordings (`relspec.py`) and test it.
3. Breath inside the period (`k5`, code ready: `--gate --cell`). The exchange test says that it gives little now.
4. One sentence of V still loses 10 with the valve (b0134); in `k6` the B, JH and D had the cost there.
`texts-e.json` was not opened. No sentence after b0148 was used.

Scratch files: `data-r.pkl` was deleted to save disk (`refdata.py` makes it again in some minutes); `data-rel2.pkl` (repaired instants and releases, for `k8`) is kept in the scratch folder.
