# A training goal whose gain also holds behind a loudspeaker and in a room (started 2026-12-24, 08:25 UTC)

Branch `wip/geckopeach-device`. `ear` x 100: 0 = real speech, 100 = our old live voices, lower is better (reference without `bdl`). V = 20 held-out sentences, M = 50 held-out texts, T20 one time after the choice. +- 1 SE. No person has listened.
Networks, all from `k8`, 3,000 steps, seeds 0 and 1: `a0 a1` spectral loss; `h0 h1` with HuBERT (../signal); `g0 g1` with HuBERT and the breath held (../g4man).
The problem: `h` minus `a` is -9.5 on clean sound, but -2.6 behind a phone loudspeaker, -0.3 in a room, +7.7 with both (../sigchk section 4).

## 0. What the test of the judge says (read 08:27 UTC, before any choice here)

`judge/README.md` on `origin/wip/geckopeach-judge`, open part ready, closed part not yet scored. In the three open groups that UTMOS22 did not see in its training the order of systems is only half right (`ear` 0.48 +- 0.17, UTMOS22 0.49, near6 0.19, near9 0.33, fault7 0.43, DNSMOS P.808 0.71 +- 0.13); inside one system (our case) `ear` has 0.14 +- 0.07 there and 0.40 +- 0.05 in the years that UTMOS22 saw.
For me: (1) no part alone is a proof, so all four parts, DNSMOS P.808 and the direct measures are always reported; (2) UTMOS22 behind a device is weak evidence, but a gain that holds in all judges and devices is better evidence than one that does not, so the goal of this record stays; (3) my rule uses `ear` as the task says, and it will not change if the judge changes.
**Read again when the judge record was complete (12:16 UTC, during the training of `m0`; no rule changed):** the closed test keeps `ear` (rank 0.98, 0.92, 0.70 on English, Spanish, French systems that UTMOS22 never saw). Its advice: a difference under 10 points between two versions of one voice counts as "not decided" if no judge of another family says the same. So I put DNSMOS P.808 next to each `ear`. No rated group had sound behind a loudspeaker or in a room, so nothing says that `ear` agrees with people THERE.

## 1. Cheap tests before a training (written 08:29 UTC, before any result)

a. **Does the training distance itself turn round behind a device?** HuBERT distance (`dist.py`, layer 7 = the one of the training) on V at recorded times, both sounds through the same device: clean, the three devices of the check, 8 random ones. Two cases:
 - the gain `h` minus `a` in the distance gets much smaller or turns round: the training heard only one condition, so random devices in the training are the correct repair;
 - it stays: HuBERT does not hear what UTMOS22 hears, so random devices will help little. I train them anyway (the task), but my forecast is then low.
b. **The lowest harmonics.** Level and phase of harmonics 1 to 8 against the man at the same pulses, Rd (form of the pulse), change from period to period, for `h a g`. A clear fault = `h` is farther from the man than `a` by more than 2 SE in a measure under 400 Hz, on both seeds.
Forecast [inferred]: a: the gain in the distance stays, but smaller (half); b: `h` has a longer open time (Rd up) and thus more H1.

## 2. The random device (written 08:36 UTC)

`rdev.py`: one linear filter for each crop, new in each step; probability 1/3 no change, else a random choice of (each with 1/2): high-pass 100 to 500 Hz (order 1 to 4, minimum phase), smooth equaliser (SD 1 to 5 dB, minimum phase), smooth all-pass (delay SD 0 to 1.5 ms, mean 0), room (reverberation time 0.1 to 0.5 s, direct sound 0 to 12 dB over it). The same filter and the same gain for our sound and the recording. The crops of a seed are the same as those of `g`.
Checks (`gradtest.py`, `gradtest.txt`) [measured]: a recording against itself = the floor of the distance (0.0010) and a gradient about 0.1 % of ours, behind each kind; the gradient agrees with the finite difference within 1.5 %; sound of another crop does not come in (difference 0.0); the largest peak of the filter stays within 0.6 ms in 90 % of the draws.
**Seen in this check:** the way from our sound straight to the recording lowers the distance by only 0.006 for each unit, the gradient by 7.8. So the distance is very steep in a direction that is not the direction to the recording. The engine cannot follow it freely (its outputs change each 10 ms, and pulse and tube filter them), but it is a reason to change the condition in each step [inferred].

## 3. Rule for the training (written 08:39 UTC, before any training here)

Runs `d0 d1`: `train7.py`, all as `g0 g1` (start `k8`, 3,000 steps, data-rel2, seeds 0 and 1, layer 7, 2 of 4 crops heard, `--band .23`, the same crops; checked in the files of the networks), only the random device is new. Weight of the HuBERT part = ratio of the gradient sizes at `k8`, median of 12 batches, with the device (section 4).
Measured: V + M, 70 texts, from text by the page code of this branch (master 816aa9490) in 8 bits; clean = mean of four renders, behind each device of `../sigchk/device.py` = mean of two renders. `table.py`, SE over texts and seeds.

**Accepted if all are met**, mean of the two seeds, `d` minus `a`:
1. `ear` clean -5 or lower;
2. `ear` behind the loudspeaker, in the room and with both: each at least half of the clean gain;
3. no one of near6, near9, fault7, UTMOS22 worse than `a` by more than 2 SE, clean or behind any device;
4. words wrong (two recognisers, render 0) not over +1 point;
5. irregular part at 2.5 to 4 kHz inside +- 1.5 dB of the man (`voicing.py`, V, recorded times).
Reported, no rule: `g` minus `a` and `d` minus `g`, DNSMOS P.808 everywhere, S sounds (`hiss.py`), `score2.py`, the harmonics (section 4).
**Early stop:** after `d0` (one seed): if `d0` minus `a0` is over -2 on clean sound or over +5 behind both, the rule cannot be met in practice; then no `d1`, but the repair round.
**Forecast [inferred]:** clean -7 +- 2, loudspeaker -5 +- 2, room -3 +- 2, both 0 +- 3; UTMOS22 behind both is still worse than `a`. I give 20 % that all points are met; point 2 for "both" is the hard one.

## 4. Results of the cheap tests

### a. The training distance loses its gain behind a device too (08:39 UTC) [measured, V, recorded times, n = 12 of 20 sentences (stopped there to save time), two seeds, `dist.py`, `dist.txt`; x 1000]

| HuBERT distance to the recording | `a` | `h` | `g` | `h` minus `a` (seeds 0, 1) | `g` minus `a` |
|---|---|---|---|---|---|
| clean | 779 | 764 | 756 | **-14.5 +- 1.9** (-14.6, -14.5) | -22.7 +- 2.2 |
| loudspeaker of the check | 772 | 763 | 756 | -9.2 +- 2.1 | -16.4 +- 2.6 |
| room of the check | 739 | 734 | 732 | -5.0 +- 1.5 | -7.5 +- 1.4 |
| both | 724 | 722 | 720 | **-1.6 +- 1.6** (-2.5, -0.6) | -3.5 +- 1.7 |
| 8 random devices, mean | 760 | 753 | 747 | -7.5 +- 1.7 | -13.8 +- 1.5 |

- It does not turn round, but it goes from 100 % (clean) to 63 % (loudspeaker), 34 % (room) and 11 % (both). `ear` has 27 %, 3 % and -80 %. **The same order.** So a large part of the loss is in the training goal: it learned things that count only on the clean wave. UTMOS22 adds the turn round.
- This is the case for which random devices in the training are the correct repair.

### b. The lowest harmonics (08:44 UTC) [measured, V, recorded times, n = 20, two seeds each, `harm.py`, `rdstep.py`, `voicing.py`; tables in `harm.txt`, `rdstep.txt`, `voicing.txt`]

| | man | `a` | `h` | `g` (breath held) |
|---|---|---|---|---|
| level of H1, H2, H3 against the man, dB | | -0.6, 0.0, +0.4 | -0.7, +0.1, +0.4 | -0.8, 0.0, +0.3 |
| phase of H2, H3, H4, H6 against the man (relative to H1), degrees | | +16, +33, +42, +70 | **+8, +12, +19, +39** | **+4, +7, +13, +26** |
| Rd at the pulses: median (limits 0.3 and 2.7) | not known | **0.47** | **2.62** | 2.1 |
| share of pulses within 0.05 of a limit | | 12 % | **43 %** | 17 % |
| step of Rd from pulse to pulse | | 0.025 | 0.043 | **0.139** |
| step of the phase of H2 from pulse to pulse, degrees | **3.1 +- 0.2** | 3.5 +- 0.1 | 4.3 +- 0.2 | **8.5 +- 0.4** |
| step of the level of H1, dB | 0.45 +- 0.02 | 0.42 | 0.40 | **0.53** |
| irregular part at 70 to 180 Hz against the man, dB | | +0.1 | +0.2 | **+2.7** |

- **The HuBERT goal turned the source round.** All networks start with a pressed pulse (Rd 0.5). With HuBERT the pulse goes to the other end (Rd 2.6, nearly a sine, at the limit), and the voice constants repair the level. The levels under 400 Hz do not change by more than 0.2 dB; **the phase does, and it goes TO the man.** So the UTMOS22 gain on clean sound is a real approach of the wave form, not a false one. Behind a high-pass or in a room the phase is changed for both, and this gain is not heard there. This explains why the gain gets small, but not why UTMOS22 turns round.
- **Fault of `h` under 400 Hz by the rule of section 1b:** the phase steps from pulse to pulse are larger than in `a` (H2 4.3 against 3.5 and 3.1 for the man, both seeds). It is small.
- **Fault of `g`, large:** Rd moves up and down between 0.4 and 2.7 inside a sentence (SD 0.78), and the phase of H2 glides 8.5 degrees for each period, 2.7 times the man. The breath loss does not see it: it takes away smooth glides and starts at 700 Hz. `d` has the same loss, so I expect it there too.
- **Second candidate (for the repair round): hold the source** = a cost on the step of Rd from pulse to pulse, or on the phase steps of H2 to H4 against the man.

Weight (08:41 UTC): size of the gradient 10.11 (spectral) and 1.79 (HuBERT with the device), so **w = 5.6** (`h`, `g`: 5.7).

## 5. `d0`: the early stop is met, no `d1` (11:20 UTC) [measured, V + M, n = 70, one seed, SE over the texts only, `table.py`, `vm.json`]

| `d0` minus `a0` | near6 | near9 | fault7 | UTMOS22 | **ear** | DNSMOS P.808 x 100 (higher is better) |
|---|---|---|---|---|---|---|
| clean | -5.0 | -2.7 | -4.9 | -6.4 +- 1.5 | **-4.7 +- 0.6** (61 of 70 lower) | +4.2 +- 1.2 |
| loudspeaker | -5.1 | -2.1 | -4.7 | **+12.6 +- 2.2** | +0.2 +- 0.8 | +3.4 +- 1.1 |
| room | -1.8 | -0.6 | -1.9 | **+9.2 +- 2.0** | +1.2 +- 0.7 | +6.2 +- 1.3 |
| both | -2.2 | -1.1 | -0.6 | **+25.7 +- 2.9** | **+5.5 +- 1.0** | +2.9 +- 0.9 |

- Over +5 behind both: the rule cannot be met, so `d1` was not trained. My forecast for this point (0 +- 3) was wrong.
- **The random device did not even help its own measure:** HuBERT distance on V behind two fixed sets of random devices: `a0` 0.763 and 0.759, `h0` 0.757 and 0.753, **`g0` (never heard a device) 0.752 and 0.751, `d0` 0.757 and 0.753**; clean 0.785, 0.770, 0.763, 0.773. So another filter in each step makes the gradient less steady, and the network learns less, also for devices. What `g` learned on clean sound goes through a device in the ear of HuBERT.
- Breath of `d0` at 2.5 to 4 kHz: +1.5 +- 0.4 dB (at the limit). Phase step of H2 8.4 degrees, as `g`.
- UTMOS22 is the only judge that turns round, in each device; WavLM and P.808 stay better.

## 6. The physical fault that is left: the high band does not beat with the pulse (11:15 UTC) [measured, V, recorded times, n = 20, `peaks.py`, `peaks.txt`]

Energy of the voice inside the period (from closure to closure), against the man, dB +- 0.1 to 0.3:

| 2.5 to 4.5 kHz | first 10 % after the closure | 10-30 % | 30-60 % | 60-90 % (glottis open) | last 10 % | peak over rms |
|---|---|---|---|---|---|---|
| the man himself | +6.3 | +1.1 | -4.8 | -7.2 | -2.4 | 11.2 |
| `a0` minus the man | -1.4 | +2.5 | +0.1 | -1.1 | -3.7 | +0.1 |
| **`h0` (`h1` the same) minus the man** | **-5.0** | -1.2 | +3.8 | **+6.4** | +2.3 | **-2.5** |
| `g0` minus the man | -3.1 | -0.5 | +2.6 | +3.4 | +1.9 | -1.4 |
| `d0` minus the man | -3.8 | -1.0 | +3.4 | +4.7 | +2.4 | -1.8 |

- The same at 4.5 to 7.5 kHz (`h` -4.4 at the closure, +7.1 at 30-60 %, peak -2.6). Under 2.5 kHz all networks are within 2 dB.
- In a man the high band comes as one short burst for each closure. **HuBERT made it nearly even over the period.** With Rd at 2.6 the pulse has no sharp closure any more, and the noise fills the open phase. The distances of the training hear windows of 10 to 25 ms = more than a period, so they do not hear this. A judge that hears the wave can.
- Is this the cause of the turn round? Test (rule written 11:20 UTC, before its result): at recorded times the voices have the same pulses, so bands can be exchanged (`bandswap.py`). `h1` with its band over 2.5 kHz from `a1`, and the opposite, clean and behind the three devices, V, n = 20. **The high band is the cause** if `h1` with the high band of `a1` loses at least half of the UTMOS22 turn (in the mean of the three devices), and `a1` with the high band of `h1` gets at least half of it. Also crossed at 1000 and 400 Hz, to find the band if it is another one.

### `g0` holds better, and the random device made it worse (11:45 UTC) [measured, V + M, n = 70, one seed, SE over the texts]

| `ear` minus `a0` | clean | loudspeaker | room | both |
|---|---|---|---|---|
| `h` (record sigchk, 20 texts S, two seeds) | -9.8 | -2.6 | -0.3 | +7.7 |
| **`g0`, breath held, no device** | **-8.8 +- 0.5** | **-4.9 +- 0.9** | **-3.6 +- 0.6** | **-0.6 +- 1.0** |
| `d0`, breath held, random device | -4.7 | +0.2 | +1.2 | +5.5 |
| `d0` minus `g0` | +4.1 +- 0.4 | +5.1 +- 0.4 | +4.8 +- 0.5 | +6.1 +- 0.6 |

UTMOS22 part of `g0` behind both: +5.8 +- 2.7 (`d0` +25.7). The order `h`, `d0`, `g0`, `a0` behind both is the order of the fault of section 6 (-5.0, -3.8, -3.1, -1.4 dB at the closure).

### The cause is the band over 2.5 kHz: the rule of section 6 is met (11:47 UTC) [measured, V, n = 20, recorded times, one render, paired against `a1`; `swap.txt`, `swap.json`]

| `ear` (UTMOS22) minus `a1` | clean | loudspeaker | room | both |
|---|---|---|---|---|
| `h1` | -10.2 (-19) | -1.3 (+17) | +2.0 (+17) | **+15.3 (+61)** |
| **`h1` under 2.5 kHz with `a1` over it** | **-10.5 +- 1.3 (-20)** | **-9.5 +- 0.9 (-16)** | **-5.8 +- 1.1 (-12)** | **-4.3 +- 1.0 (-13)** |
| `a1` under 2.5 kHz with `h1` over it | -0.3 (+3) | +8.0 (+37) | +7.8 (+31) | **+22.6 (+84)** |
| the same, `h1` under 1 kHz only | -8.2 (-18) | -7.0 | -4.5 | -3.2 |
| `h1` under 400 Hz only | -4.5 (-10) | -2.0 | -1.7 | -1.2 |
| the man himself | -58 | -42 | -41 | -20 |

- **All of the gain of the HuBERT goal is under 2.5 kHz, and there it holds in all three devices, also for UTMOS22. All of the damage is over 2.5 kHz**, and it is hidden on the clean wave. More than the whole turn goes away, so the rule is met.
- So the low harmonics are not the fault. What HuBERT did there is good. What it did over 2.5 kHz is an error: a high band that does not beat with the pulse.

### More exchanges (11:56 UTC) [measured, V, n = 20, recorded times, minus `a0`; `swap.txt`]

| `ear` minus `a0` | clean | loudspeaker | room | both |
|---|---|---|---|---|
| `h0` under 2.5 kHz, `a0` over it (second seed of the test above) | -11.9 +- 1.3 | -10.2 +- 0.9 | -5.6 +- 1.3 | -4.4 +- 1.0 |
| `g0` under 2.5 kHz, `a0` over it | -7.7 +- 1.2 | -6.1 +- 1.4 | -0.5 +- 0.9 | -1.6 +- 0.9 |
| `a0` with THE MAN over 2.5 kHz | +0.3 +- 1.7 | +0.3 +- 2.6 | +0.1 +- 2.0 | +4.6 +- 2.1 |
| the man himself (what a perfect voice would keep) | -58.6 (100 %) | -43.7 (**74 %**) | -42.1 (**72 %**) | -20.9 (**36 %**) |

- The low band of `g` is 4 to 5 points worse than that of `h` in each condition: the gliding phase of the low harmonics (section 4b) costs. It must be held.
- A correct high band gives nothing in `ear` (the mean of the four parts does not hear it as better). So a correct high band is wanted for the man and the ear of a person, not for the score.
- **Behind "both" even the man himself keeps only 36 % of his distance to `a0`.** So "at least half stays behind each device" cannot be met there by a perfect voice, if the clean gain is real. This is a fault of the rule of section 3, found after its use; it did not decide anything about `d0`, which fails with each limit.

And the irregular part inside the period (`cellcheck.py`, `cellcheck.txt`) shows WHY the high band is even: the breath of the man at 2.5 to 7.5 kHz is strongest at the closure (+3.6 to +5.2 dB) and weakest when the glottis is open (-4.4). **In our engine the breath follows the air flow, so it is strongest when the glottis is open: the opposite.** `h` at 30 to 60 % of the period: 6 to 7 dB too much; at the closure 3 dB too little. The page code has a switch for this (`gates`: 12 sizes over the period), never used by a trained network.

## 7. The repair round: `m0 m1` (rule written 11:58 UTC, before the training)

`train7.py --hub 6.0 --layers 7 --hcut 2500 --gate --cell .333 --pstep 6.3`, all else as `g` (start `k8`, 3,000 steps, seeds 0 and 1, the same crops). No random device. The parts, each from a measured cause:
1. `--hcut 2500`: the speech model hears our sound only under 2.5 kHz, over it the recording. So HuBERT has no gradient where it did the damage. Weight 6.0 = equal gradient size.
2. `--gate --cell`: the breath bands get their own size over the period (24 constants of the voice), and the loss hears the regular and the irregular part in 5 bands (70 Hz to 7.5 kHz) x 5 parts of the period. It takes the place of the breath loss of `g`. Weight 0.333 = equal gradient size.
3. `--pstep`: the step of the phase of H2 to H6 from pulse to pulse against the man. A guard, so half of the equal size (12.6): 6.3.

**Accepted (repair rule), mean of two seeds, `m` minus `a`, V + M from text as in section 3:**
points 1, 3, 4 and 5 of section 3 without change (clean -5 or lower; no part worse than `a` by over 2 SE anywhere; words; breath inside 1.5 dB). Point 2 becomes: behind each device lower than `a` by more than 2 SE, and at least half of what the man himself would keep of this clean gain (loudspeaker 37 %, room 36 %, both 18 % of it).
**I also report if point 2 is met as it was given (half behind each).** If only the repair rule is met, the record says so in the first lines, and the network goes only into the files of this branch.
Early stop after `m0`: clean over -3, or any device over 0.
**Forecast [inferred]:** clean -9 +- 2, loudspeaker -7 +- 2, room -4 +- 2, both -2 +- 2; 50 % that the repair rule is met, 10 % for the first form. Risk: a breath that is nearer to the man costs points in UTMOS22 behind "both" (row 3 of the table).

## 8. `m0`: the early stop is met, so no `m1` (13:12 UTC) [measured, V + M, n = 70, one seed, SE over the texts only; `table.py`, `vm.json`]

| `m0` minus `a0` | clean | loudspeaker | room | both |
|---|---|---|---|---|
| `ear` | -6.2 +- 0.7 | -4.4 +- 1.1 | -1.0 +- 0.8 | **+2.7 +- 1.0** |
| near6 | -6.5 +- 0.6 | -7.2 +- 0.6 | -2.2 +- 0.5 | -3.3 +- 0.6 |
| near9 | -4.6 +- 1.0 | -6.6 +- 1.9 | -3.2 +- 1.0 | -3.1 +- 1.2 |
| fault7 | -4.4 +- 1.6 | -6.1 +- 1.6 | +0.6 +- 1.0 | 0.0 +- 1.3 |
| UTMOS22 | -9.2 +- 1.6 | +2.1 +- 2.2 | +0.8 +- 2.2 | **+17.3 +- 2.7** |
| DNSMOS P.808 x 100 (lower is better here) | -5.9 +- 1.3 | -5.8 +- 1.1 | -2.2 +- 1.2 | -5.0 +- 1.1 |

Behind "both" it is over 0: early stop. It would fail both forms of the rule. My forecast (clean -9, both -2) was wrong. `m0` minus `g0`: +2.7, +0.5, +2.6, +3.4 (+- 0.5 to 0.9); only P.808 likes `m0` more (-9 to -12).
**What it did reach** (V, recorded times): the low harmonics are good: Rd step 0.023 for one period (`g0` 0.139), phase step of H2 2.3 degrees (man 3.1, `g0` 8.5); breath under 2.5 kHz 1.5 to 2 dB from the man (`a0` 4 to 5). **What it did not:** breath at 2.5 to 4 kHz +2.1 +- 0.5 dB (limit 1.5); the regular part at 4 to 7 kHz -3.2 +- 0.4 dB; the peak at the closure over 2.5 kHz still 2 dB too low, the peak over the mean level 1.4 to 2.1 dB too low.

### Where the fault of `m0` is (13:21 UTC) [measured, V, n = 20, one render, minus `a0`, `swap.txt`]

| `ear` (UTMOS22) minus `a0` | clean | loudspeaker | room | both |
|---|---|---|---|---|
| `m0` | -7.2 (-10) | -5.2 (-2) | +3.0 (+12) | +10.3 (+34) |
| **`m0` under 2.5 kHz, `a0` over it** | **-11.4 +- 1.6** (-20) | **-11.3 +- 1.8** (-15) | -1.6 +- 1.3 (-2) | -1.8 +- 1.1 (-3) |
| `a0` under 2.5 kHz, `m0` over it | +5.3 (+12) | +9.7 (+22) | +8.8 (+26) | **+18.8 +- 1.8** (+57) |
| `m0`, breath follows the air flow again (`nogate.py`) | -4.2 (0) | +3.4 (+31) | +8.1 (+33) | **+25.3 +- 2.5** (+91) |
| `m0`, breath 6 dB weaker in all bands | -6.0 (-8) | -4.8 (-1) | +3.6 (+14) | +13.6 (+48) |

- **Again all the damage is over 2.5 kHz**, though HuBERT did not act there. So HuBERT is not the only way to it: the loss on the parts of the period (`--cell`) or the spectral loss also led there. Which of the two: not tested.
- **The moment of the breath counts:** with the same mean size, breath that follows the air flow costs 15 points more behind "both" (UTMOS22 +57) than breath in 12 learned sizes over the period.
- **The amount of breath is not the fault of `m0`:** 6 dB less does not repair it.
- What is left is the **regular part over 2.5 kHz: too weak at the closure and spread over the period.** In six sounds (`a0 g0 m0 h0` and the two forms of `m0`; `why.py`, `why.txt`) the damage in UTMOS22 behind "both" goes with a smaller peak over the mean level at 2.5 to 4.5 kHz (rank -0.93) and with less regular against irregular sound at 2.5 to 4 kHz (-0.89). This is a look after the result, n = 6, not independent: a sign, not a proof.
