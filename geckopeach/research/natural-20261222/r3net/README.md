# Third round: a better network for the man (started 2026-12-23, 12:57 UTC)

Branch `wip/geckopeach-r3-net`. Start: the networks of `../ctrl/` (best form there: `w574`, 29 outputs). On the page now: `y574`.
`ear` x 100: 0 = real speech, 100 = our old live voices, lower is better (reference without `bdl`, `gate/score.py`). V = 20 held-out sentences. +- 1 SE, paired by sentence. No person has listened.

## 1. Why asp, hf, fr and place do not move (13:15 UTC) [measured, `dead.py`, 6 batches of training speech]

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

All runs start from `w574`, have the same steps, rate, seed and order of the speech, and keep the mean of the last weights (about 1,000 steps). No stop rule, so no choice by loss.

| run | the one change |
|---|---|
| `k0` | none (control: only more steps) |
| `k1` | noise repair: the four outputs start again from the planner's values, cost on raw values over 4, the energy distance as the loss |
| `k2` | closure instants repaired with `pros/jitter.py refine()` |
| `k3` | tube of the page: 46 sections, length 1 |

R1. **Main test: from text, by the page's own code** (`join/say.mjs`, the timing and pitch of the page, 8-bit weights), V, n = 20, paired. A change is GOOD if `ear` is lower than `k0` by more than 2 SE and the words wrong are not over 2 points more; BAD if it is higher by more than 2 SE.
    `k3` is a repair of the agreement, so it is taken if it is not BAD.
R2. Second test: recorded (repaired) instants and phone times, Python engine. It is reported and does not decide, except when R1 is not clear (under 2 SE): then a change goes on if the mean of both tests is lower and none is BAD.
R3. The final network has all changes that are taken, and more steps. It replaces `y574` only if, from text on V, `ear` is lower by more than 2 paired SE and the words wrong are not over 2 points more. Then T20 one time (from text, and with recorded times against the gate).
R4. `texts-e.json` is not opened. No sentence after b0148 is used.
R5. More ideas get their own rule here before their result.
