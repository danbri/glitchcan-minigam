# More speech of the same man, and numbers in text (started 2026-12-23, 15:43 UTC)

Branch `wip/geckopeach-more`. `ear` x 100: 0 = real speech, 100 = our old live voices, lower is better. No person has listened.

# A. 39.1 minutes in place of 27.8 minutes of `bdl`

## A1. Plan and rules, written 15:45 UTC, before any result

**The two trainings are FROM ZERO, not from `k2`.** Reason: the weights of `k2` had about 33,000 steps on the old 574 sentences. A control that goes on from there starts at its best point, and a network with new speech must first leave that point.
So a small gain would be hidden. From zero the start is equal for both. `../ctrl/README.md` shows that 12,000 steps from zero come to the level of the long chain (`s574` against `w574`: V -1 +- 2, T20 +2 +- 2).

- Form: that of `k2` (29 outputs, repaired closure instants, tube of 43 sections, old loss). `train4.py`. 12,000 steps, the settings of `s574`. Result = mean of the last weights, no choice by loss.
- `old` = 574 sentences, 27.8 min. `all` = 826 sentences, 39.1 min (the task says 827; the loader has 826). Same start weights, steps, rates and seed. Two seeds: 0 and 1.
- The same number of steps gives `old` 35 passes over its speech and `all` 25.

Rules:
- **M1 (main).** V, n = 20. For each sentence: `ear` of `all` minus `old`, mean over the two seeds and over the two conditions (from text by the page code; recorded times). GAIN if the mean is under -2 SE; LOSS if it is over +2 SE; else NOT SHOWN.
- **M2.** T20 one time, at the end, all four networks together, the same number. The sentence in the report is M2 with its SE; if M1 and M2 do not agree, the result is NOT SURE.
- **M3.** The SE over sentences does not contain the chance of the training. So the difference of each seed is given too. If the two seeds have different signs, the result is NOT SURE.
- **M4 (words).** From text, V: `all` must not have more than 2 points more wrong words than `old`.
- **M5 (use).** The `all` network with the lower `ear` from text on V is the candidate. It is recommended in place of `k2` only if it is lower than `k2` by more than 2 paired SE from text on V and M4 is held.
- Gate: `measure2/score2.py` on T20 from text, for the candidate and its control; reported, it decides nothing.

Forecast [inferred]: 8.5 to 27.8 minutes gave -10 +- 2. If the gain follows the logarithm of the minutes, 27.8 to 39.1 gives **-3**. The paired SE was 2 to 3 for one seed. So this test can miss a true gain of this size; "not shown" would not mean "no gain".
