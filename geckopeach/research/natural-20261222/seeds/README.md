# Is the gain of the stop repair real, or the luck of one seed? (started 2026-12-23, 20:18 UTC)

Branch `wip/geckopeach-seeds`. `ear` x 100: 0 = real speech, lower is better (`gate/score.py`: the reference without `bdl`, as in `../r3net/README.md`). No person has listened.

## Result in short (05:48 UTC, 24 December)

- **The gain of the stop repair is REAL. It is not the luck of a seed.** `ear` x 100 from text, valve minus the fair control (same start, steps, speech, seed), mean of four renders:

| | V + M, 70 texts (rule) | T20, 20 texts (one time, after the choice) |
|---|---|---|
| **two new seeds (rule S1)** | **-5.9 +- 1.4** (-6.7, -5.1) | **-7.3 +- 1.7** (-8.4, -6.3) |
| four seeds | -7.0 +- 1.0 | -8.1 +- 1.6 |
| **four seeds, strict control** | **-3.8 +- 0.8** (-3.3, -3.3, -5.1, -3.4) | **-4.7 +- 1.4** (-4.3, -5.0, -6.3, -3.1) |

- **What a new training of this recipe gives on average: 4 to 5 points from the valve** (strict control); 5 points against its start `k2` (V + M -4.7 +- 0.8, T20 -5.3 +- 1.5); **8 points against `y574`, the voice on the page** (-7.6 +- 1.1, -8.5 +- 1.5). The larger -6 to -8 against the first controls has a second part: without the valve this recipe moves into a slack, noisy voice in 3 of 4 trainings (section 3).
- All four networks with the valve are equal: V + M 35.6 to 36.6, T20 32.7 to 32.9. From this start the chance of the seed is small (SD 0.4 to 0.8), much smaller than between two trainings from zero (up to 5.5).
- Best for the page by the rule without T20: **`v3`**, but only by 0.7 point (2.06 SE) over `k8`; on T20 they are equal (+0.1 +- 0.7). In practice `k8` and `v3` are the same choice.
- Where the gain is: fault7 (-6) and utmos (-10 to -13); near6 and near9 do not move. The rise at a P T K release goes from 8.7 to 20.9 dB (the man: 25.8).
- One question stays open: no person has listened.

## 1. The question and the recipe (written 20:24 UTC, before any training)

`k8` (valve at the stops) was 3 points better than its start `k2` on V, and 9 better than `y574` on T20. But it had one seed and 6,000 more steps than `k2`, and a restart of the dead outputs. Another seed alone moves `ear` by up to 5.5 points.

| | first 3,000 steps | next 3,000 steps |
|---|---|---|
| **V-nets** `v1`, `v2` (seeds 1, 2); `k8` is this recipe with seed 0 | from `k2`; valve of 40 dB at each release of 12 dB or more; dead outputs start again; cost .01 on large raw values | valve with the real depth of each closure (from 6 dB); cost .01 |
| **C-nets** `c1`, `c2`, `c0` | the same with no valve and no release features | the same |

- The two steps are done exactly as for `k6` and `k8` (not the short form). A pair (V, C) with the same seed has the same order of the speech, the same crops, the same restart values, the same rates and the same 574 sentences. So the only difference is the valve with its features.
- The data of the first step was deleted; `mkdata.py` makes it again. **Check** [measured]: held-out loss at step 0 with seed 0 is 4.8927 (log of `k6`: 4.8927); second step from `k6`: 4.5743 (`k8`: 4.5743); control data with `k2`: 4.6241 (`k2`: 4.6241).
- Order: v1, c1, v2, c2, c0. One process, one thread.

## 2. Rules (written 20:24 UTC, before any training)

**S1 (main).** V + M, 70 texts, from text by the page's code (8 bit, timing of the page), mean of four renders (seeds 0 to 3). Difference V-net minus C-net of the same seed, mean over the two NEW seeds (1 and 2). The SE has the texts and the seeds (`stats.py`): the seed part is the larger of (a) the variance of the differences and (b) the sum of the variances inside the two groups.
- **REAL** if the mean is under -2 SE, both seeds are negative, and words wrong (two judges, render 0, mean of the V-nets minus mean of the C-nets) are not over +1 point.
- **WORSE** if it is over +2 SE. Else **NOT SHOWN**.

**S2.** The same with three pairs (with `k8` - `c0`). Seed 0 was chosen on V, so its number can be a little too good. If S1 is NOT SHOWN but S2 is under -2 SE with three negative seeds, the word is **PROBABLE**, not REAL.

**S3.** The size "that a new training of this recipe gives on average": mean of S1 with its SE; also against `k2` (the start) and `y574` (the page), V-nets 1 and 2.

**S4 (T20).** One time, after S1 to S3 and after the choice S5 are written. All networks together. It confirms or not; it changes no choice.

**S5 (the best network for the page).** Candidates: `y574`, `k2`, `k8`, `v1`, `v2`, `c0`, `c1`, `c2`. Out if `score2.py` on V + M (render 0) says "over" in a direct measure where `y574` does not, or if words wrong on V + M are over 1 point more than `y574`. `k8` is the holder of the place: its page code is tested. Another network takes the place only if its `ear` on V + M is lower than that of `k8` by more than 2 paired SE (texts). If more than one does, the lowest. If S1 or S2 says the valve is WORSE, the holder is the best C-net.
The best of several is always a little too good: its number on V + M is not a forecast.

Also reported, no rule: the four parts of `ear`; rise at the release in dB (`burst.py`, V, recorded times); `score2.py`.
`join/texts-e.json` and sentences after b0148 are not used.

**Forecast** [inferred]: -2 +- 2. The valve gave -3.2 on V against a start with fewer steps; more steps alone gave about -1 (`kold` in `../more/`).

## 3. An accident in `c1`, and one more pair (written 22:57 UTC, before any score of `ear`)

In the second half of its training `c1` (control, seed 1) changed its state between steps 500 and 1,500: the irregular part of its voiced sound at 2.5 to 4 kHz went from -7 dB to +3 dB against the recording, and the held-out loss from 4.628 up to 4.695, at the end 4.653 [measured, `logs/c1.json`]. `v1` and `v2` did not do this.
So `c1` is probably a noisy voice for a reason that need not have to do with the valve. This would make the valve look good in S1.

The rules S1 to S5 stay as they are. Added, before any score:
- **One more pair, seed 3** (`v3`, `c3`), after `c0`.
- **S6.** All four pairs (0 to 3), the same statistic as S1; and the same WITHOUT each pair that has such an accident. Accident = in the last held-out test, one of the seven bands of `irr` is more than 5 dB away from the start `k2`. The same limit for V-nets and C-nets.
- The final word of this record: REAL only if S1 is REAL **and** S6 without the accidents is under -2 SE. If only one of the two holds: NOT SURE. `v3` and `c3` are candidates in S5 too.

### The accident is not rare in the control (written 23:36 UTC, still before any score of `ear`)

`c0` does the same as `c1`, also between steps 500 and 1,500 of the second half. `outs.py` shows the outputs: the noise bands of the glottis n3 and n4 (over 2.5 kHz) go up by 1 to 2 ln; in the nets with a valve they do not move [measured]. So 2 of 3 controls and 0 of 3 V-nets (`k8`, `v1`, `v2`) have it.
Without them S6 has too few pairs. So, before any score:
- **S7, a second try for the control.** Each C-net with an accident gets its second 3,000 steps one more time from its own first half, with the seed + 10 (`c0b`, `c1b`, ...). One try only. If this has an accident too, the pair is out.
- "S6 without the accidents" now uses these second tries in the pairs. This is in favour of the control, so it is the strict test. The final word uses S1 and this S6, as written above. The numbers with the first tries are given too: an accident is a part of what a new training without the valve gives.

**00:56 UTC (24 December), still before any score.** `c3` has the accident too: 3 of 4 controls, 0 of 4 V-nets. Perhaps the second tries have it also. So one more comparison is written now:
- **S8 (information, not in the final word).** V-nets against the first halves of the controls (`c0a` ... `c3a`, all without an accident, but 3,000 steps fewer), 4 seeds. This is in favour of the valve by the value of 3,000 more steps; `../more/` measured that value from `k2` as -0.2 on V and -1.6 on T20 (`kold`), `c2` minus `c2a` measures it here.
- If a second try has an accident, the pair is out of the strict S6. With fewer than 2 pairs left, S6 cannot be decided, and the final word is at most NOT SURE.

### The control recipe itself is unstable (written 01:38 UTC, still before any score)

| | V-nets (`k8`, `v1`, `v2`, `v3`) | controls, first try (seeds 0 to 3) | second tries (`c0b`, `c1b`, `c3b`) |
|---|---|---|---|
| end in the other state | **0 of 4** | **3 of 4** | **3 of 3** |

[measured, `accident.py`; irregular part at 2.5 to 4 kHz +11 dB in each of them.] What changes (first against second half, medians in voiced sounds): `Rd`, the shape of the voice pulse, jumps by +5.4 raw units from a pressed to a slack pulse, and the noise band over 4 kHz goes up by 2 ln. `c2` does not move (0.0).
So this is not a rare accident: after the restart of the noise outputs, the second start with the full rate (.001) moves a network without the valve into another kind of voice (slack and breathy). Why the valve prevents this is not known.

The strict S6 has only pair 2 left. **Change of the rule, before any score:**
- **S9, an equal control that stays in its state.** `d0`, `d1`, `d3`: the second 3,000 steps from `c0a`, `c1a`, `c3a`, the same seed, with a third of the rates (.0003 and .0015). Same steps, speech and seed as the V-net; only the rate of the second half is smaller.
- The strict S6 = pairs `k8 - d0`, `v1 - d1`, `v2 - c2`, `v3 - d3` (each only if its control has no accident; at least 3 pairs, else not decided).
- The final word stays: REAL only if S1 is REAL and the strict S6 is under -2 SE.

## 4. V + M: the gain is there in each seed (03:55 UTC, 24 December) [measured, 70 texts from text, page's code, mean of four renders]

| `ear` | seed 0 | seed 1 | seed 2 | seed 3 |
|---|---|---|---|---|
| with the valve (`k8`, `v1`, `v2`, `v3`) | 36.3 | 36.6 | 35.9 | 35.6 |
| control, first try (`c0` to `c3`) | 43.9 * | 43.3 * | 41.0 | 44.2 * |
| control that stays in its state (`d0`, `d1`, `c2`, `d3`) | 39.7 | 39.9 | 41.0 | 39.0 |

\* = with the accident of section 3. For comparison: `k2` 41.0, `y574` 43.9. SE over the texts: 2.2 for one value alone, 0.7 to 0.9 for a paired difference.

| valve minus control | near6 | near9 | fault7 | utmos | **ear** (each seed) | in SE |
|---|---|---|---|---|---|---|
| **S1**: seeds 1 and 2 | +2.1 | +0.7 | -8.8 | -17.6 | **-5.9 +- 1.4** (-6.7, -5.1) | 4.1 |
| S6, all: seeds 0 to 3 | +3.0 | +0.5 | -10.8 | -20.5 | -7.0 +- 1.0 (-7.5, -6.7, -5.1, -8.6) | 6.7 |
| **S6 strict**: no accident | +0.5 | +0.4 | -5.7 | -10.2 | **-3.8 +- 0.8** (-3.3, -3.3, -5.1, -3.4) | 4.5 |

(The first form of this table, commit `36ccddd70`, had the older reference by an error in `stats.py`: `--ref 0` gave reference 1. Repaired. With the older reference: -6.1 +- 1.4, -7.1 +- 1.0, -4.0 +- 0.8.)

## 5. Words, stops, direct measures, and the choice (04:52 UTC, 24 December, before T20; written 05:02) [measured]

| | words wrong, V + M (two judges, render 0, 570 words) | rise at the release P T K, dB (V, recorded times, n = 69) | B D G (n = 53) | `score2.py`, V + M |
|---|---|---|---|---|
| the man | | 25.8 +- 1.6 | 21.8 +- 1.6 | |
| `y574` / `k2` | 0.5 / 1.1 % | 8.6 / 8.7 | 9.7 / 10.1 | NOT SURE (fault7) / PASS |
| with the valve: `k8`, `v1`, `v2`, `v3` | 0.9, 1.0, 0.8, 0.9 % | **20.9, 20.8, 21.0, 20.9** | **15.8, 16.0, 16.1, 15.9** | PASS x 4 |
| controls `c0` to `c3` | 1.3, 1.3, 1.1, 1.1 % | 8.5, 8.5, 8.8, 8.3 | 9.5, 9.7, 10.2, 9.7 | NOT SURE, PASS, PASS, NOT SURE (fault7) |
| controls `d0`, `d1`, `d3` | 1.2, 1.1, 1.0 % | 8.7, 8.7, 8.7 | 10.1, 10.1, 10.0 | PASS x 3 |

- The valve makes no more wrong words than its control (S1: 0.9 against 1.2 %).
- No network is outside the range of people in a direct measure. The valve changes none of them clearly. Lowest for all: spread of the vowel levels (z -1.7 to -2.0).
- In the three controls with the accident the regular part over the irregular part at 2.5 to 7 kHz is -2.4 dB; all others have +1.4 to +2.5 dB.

**S1: REAL** (-5.9 +- 1.4, both seeds negative, words held). **Strict S6: -3.8 +- 0.8**, under -2 SE. So the final word is **REAL**.

**S5, the choice for the page: `v3`, by a hair.** Against `k8`, paired: `v1` +0.28 +- 0.35, `v2` -0.42 +- 0.40, **`v3` -0.74 +- 0.36 = 2.06 SE**. The limit was 2, words (0.9 %) and `score2.py` (PASS) are held, so the rule names `v3`.
Read this with care: `v3` is the best of three new tries, the difference is less than 1 point, and with three tries a value of 2.06 SE comes easily by chance. In practice the four networks are equal, and `k8` is not a lucky seed: it is the third of the four. No control is near them (the best, `d3`: +2.6 +- 0.7).

T20 now runs one time for the 13 networks. It changes no choice.

## 6. T20, one time (05:48 UTC) [measured, n = 20, from text, mean of four renders, paired]

| | `ear` | fault7 over the recording (limit 0.86) | `score2.py` | words wrong |
|---|---|---|---|---|
| `k8`, `v1`, `v2`, `v3` | 32.7, 32.9, 32.8, 32.8 | 0.75, 0.73, 0.74, 0.75 | **PASS x 4** | 0.7, 0.5, 0.0, 0.5 % |
| `d0`, `d1`, `c2`, `d3` | 37.0, 37.9, 39.0, 35.9 | 0.79, 0.79, 0.81, 0.79 | NOT SURE x 4 | 1.7, 0.5, 2.5, 1.0 % |
| `c0`, `c1`, `c3` (accident) | 42.0, 41.3, 41.1 | 0.86, 0.83, 0.82 | NOT SURE x 3 | 1.5, 0.7, 0.5 % |
| `k2` / `y574` | 38.1 / 41.4 | 0.81 / 0.88 | NOT SURE / FAIL | 1.7 / 1.7 % |

Differences: the table at the top. Each of the eight pairs is negative; the strict one is 3.2 SE. `v3` minus `k8` +0.1 +- 0.7. T20 had been used for `k8`, `k2` and `y574` before; for the others it is new.

**S8** (V + M): V-nets against the first halves of the controls (3,000 steps fewer) -3.6 +- 0.7. More steps without the valve gave nothing: `d` minus the first halves -0.3, -0.1, -0.1 (+- 0.3 each), `c2` +1.2 +- 0.4. So the old comparisons of `k8` with `k2` and `y574` were not unfair because of the steps.

## 7. What this does not say
- The start `k2` is the same for all. The chance of the long chain before `k2` is not in these errors.
- The control `d` has a smaller rate in its second half than the V-nets. The control with the equal rate is `c`, and there the gain is larger, so the strict number is the careful one.
- With recorded times `k8` had no gain over `k2` (`../r3net/README.md` section 12). This was not repeated here: all numbers of `ear` here are from text.
- Why the valve keeps the network out of the slack voice: not known.

Files: `train.sh`, `retry.sh`, `dtrain.sh` (trainings), `mkdata.py`, `accident.py`, `outs.py`, `diag.py`, `eval.sh`, `more.sh`, `stats.py`, `table.sh`; `nets/` (weights; `v3.bin` = 8 bits, the form for the page), `logs/`, `scores/` (each text and render).
