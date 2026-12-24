# The next step of the one man: hold the breath, then a less smooth voice (started 2026-12-24, 03:03 UTC)

Branch `wip/geckopeach-g4-man` (from `wip/geckopeach-signal`). Start: `k8`; control: `h0`, `h1` of `../signal/` (HuBERT and spectral loss, 3,000 steps, seeds 0 and 1).
`ear` x 100: 0 = real speech, 100 = our old live voices, lower is better (reference without `bdl`). V = 20, M = 50 held-out texts; T20 one time after the choice. +- 1 SE. No person has listened, if the text does not say so.

## A. Hold the breath

### A1. The change and the rules (written 03:10 UTC, before any result of a training)

**One addition to the training of `h0`, `h1`:** `bandloss.py`, the regular and the irregular part of voiced sound (five neighbouring periods at the known pulse times, as `../r3net/voicing.py`) in 5 bands: 0.7, 1.5, 2.5, 4, 5.7, 7.7 kHz. Loss = mean distance in dB to the recording at the same moment, both parts and all bands with the same weight.
**Weight 0.23:** the size of its gradient in the network at `k8` is then equal to that of the spectral loss (10.1 against 43.1 for weight 1, median of 12 batches; the rule of `../signal/` section 4) [measured]. Its direction is new: cosine 0.14 with the spectral loss.
Runs: `g0`, `g1` = the same start, data, seeds, order of the crops, steps (3,000) and rates as `h0`, `h1`.

**Rule A (all four, mean of the two seeds):**
1. irregular part at 2.5 to 4 kHz: inside +- 1.5 dB of the man (`voicing.py`, V, recorded times; `h1` +4.1);
2. regular part at 4 to 7 kHz: not weaker than in `h` (`h1` -2.7 dB), with 1 SE;
3. `ear`, V + M, from text, page code of this branch, four renders: not over 1.5 points worse than `h`;
4. S sounds (`speakers/hiss.py`, up to 24 kHz): not farther from the recordings than `h` by more than 1 dB, because no judge hears this. Words wrong: not over +1 point.

If A passes, the better `g` is the start of part B. If not, `h1`.
**Forecast [inferred]:** 1 yes (+0.5 +- 1 dB), 2 yes (-1 dB), 3 `ear` 0 +- 1. Risk: more hiss at 0.7 to 2.5 kHz (there `h1` has 2 to 3.5 dB too little); in `k4` of `../r3net` this cost 11 points, because our hiss follows the air flow and not the closure.
