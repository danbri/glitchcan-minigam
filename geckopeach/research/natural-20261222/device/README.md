# A training goal whose gain also holds behind a loudspeaker and in a room (started 2026-12-24, 08:25 UTC)

Branch `wip/geckopeach-device`. `ear` x 100: 0 = real speech, 100 = our old live voices, lower is better (reference without `bdl`). V = 20 held-out sentences, M = 50 held-out texts, T20 one time after the choice. +- 1 SE. No person has listened.
Networks, all from `k8`, 3,000 steps, seeds 0 and 1: `a0 a1` spectral loss; `h0 h1` with HuBERT (../signal); `g0 g1` with HuBERT and the breath held (../g4man).
The problem: `h` minus `a` is -9.5 on clean sound, but -2.6 behind a phone loudspeaker, -0.3 in a room, +7.7 with both (../sigchk section 4).

## 0. What the test of the judge says (read 08:27 UTC, before any choice here)

`judge/README.md` on `origin/wip/geckopeach-judge`, open part ready, closed part not yet scored. In the three open groups that UTMOS22 did not see in its training the order of systems is only half right (`ear` 0.48 +- 0.17, UTMOS22 0.49, near6 0.19, near9 0.33, fault7 0.43, DNSMOS P.808 0.71 +- 0.13); inside one system (our case) `ear` has 0.14 +- 0.07 there and 0.40 +- 0.05 in the years that UTMOS22 saw.
For me: (1) no part alone is a proof, so all four parts, DNSMOS P.808 and the direct measures are always reported; (2) UTMOS22 behind a device is weak evidence, but a gain that holds in all judges and devices is better evidence than one that does not, so the goal of this record stays; (3) my rule uses `ear` as the task says, and it will not change if the judge changes.

## 1. Cheap tests before a training (written 08:29 UTC, before any result)

a. **Does the training distance itself turn round behind a device?** HuBERT distance (`dist.py`, layer 7 = the one of the training) on V at recorded times, both sounds through the same device: clean, the three devices of the check, 8 random ones. Two cases:
 - the gain `h` minus `a` in the distance gets much smaller or turns round: the training heard only one condition, so random devices in the training are the correct repair;
 - it stays: HuBERT does not hear what UTMOS22 hears, so random devices will help little. I train them anyway (the task), but my forecast is then low.
b. **The lowest harmonics.** Level and phase of harmonics 1 to 8 against the man at the same pulses, Rd (form of the pulse), change from period to period, for `h a g`. A clear fault = `h` is farther from the man than `a` by more than 2 SE in a measure under 400 Hz, on both seeds.
Forecast [inferred]: a: the gain in the distance stays, but smaller (half); b: `h` has a longer open time (Rd up) and thus more H1.
