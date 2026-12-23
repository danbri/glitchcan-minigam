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

## A2. Seed 0, V (17:43 UTC) [measured, n = 20, paired]

| `ear` x 100 | from text | recorded times | near6, near9, fault7, utmos (text) | held-out loss |
|---|---|---|---|---|
| `old-s0`, 27.8 min | 43 +- 5 | 63 +- 5 | 27, 47, 39, 61 | 4.645 |
| `all-s0`, 39.1 min | 45 +- 5 | 62 +- 5 | 26, 48, 43, 62 | **4.616** |
| `all` minus `old` | +1.6 +- 1.5 | -0.5 +- 1.1 | | |
| `k2` (long chain, 27.8 min) | 41 +- 5 | 57 +- 6 | 33, 48, 39, 43 | 4.624 |

Mean of both conditions: **+0.5 +- 1.1** (12 of 20 lower). Seed 0 shows no gain in `ear`; only the held-out loss is a little lower. Seed 1 runs as planned.
Both networks from zero are worse than `k2` by utmos (+17 and +18), as `s574` was against `w574`. So from zero is a fair comparison but not the best network.

**M6, new rule, written 17:44 UTC, before its result.** To have also the second design, and a network that can be better than `k2`: `kall` and `kold` = `k2` + 3,000 steps (rate .001 / .005, seed 0) with 826 and with 574 sentences.
`kall` minus `kold`, V, mean of the two conditions, is reported beside M1 and does not change M1 or M2. `kall` can also be the candidate of M5 (the same rule: over 2 paired SE better than `k2` from text, words held). The four networks of M2 stay the same; `kall` and `kold` get T20 in the same single run.

## A3. Seed 1, and rule M1 (19:27 UTC) [measured, V, n = 20, paired]

| `all` minus `old` | from text | recorded times | mean of both | held-out loss |
|---|---|---|---|---|
| seed 0 | +1.6 +- 1.5 | -0.5 +- 1.1 | +0.5 +- 1.1 | 4.616 against 4.645 |
| seed 1 | -3.2 +- 1.4 | -2.8 +- 1.4 | **-3.0 +- 1.2** (16 of 20 lower) | 4.637 against 4.685 |
| **both (M1)** | -0.8 +- 0.9 | -1.7 +- 1.0 | **-1.2 +- 0.8** (13 of 20 lower) | |

**M1: NOT SHOWN** (1.5 SE), and by M3 NOT SURE, because the two seeds have different signs.
The chance of the training is as large as the effect: the same speech with another seed gives, from text, -5.5 +- 1.9 (`all`) and -0.7 +- 1.8 (`old`). So **one seed cannot show a gain of 3**, and the SE over sentences alone is too small as an error of such a comparison.
This is also true for the older results with one seed: a difference of 5 or less between two trainings can be the seed.
`data-rel.pkl` was deleted by its owner during the work; the sounds at recorded times of seed 1 and later use `r3spk/data/bdl.pkl` (the same values; check with `all-s0`: at most 1 unit of 16 bits different).

## A4. The second design: `k2` goes on (19:57 UTC) [measured, V, n = 20, paired]

| | from text | recorded times | mean of both | held-out loss |
|---|---|---|---|---|
| `kall` (826) minus `kold` (574) | +0.5 +- 0.7 | -0.6 +- 0.6 | **-0.1 +- 0.5** | **4.569** against 4.615 |
| `kall` minus `k2` | +0.2 +- 0.7 | -0.6 +- 0.8 | | 4.569 against 4.624 |

No gain in `ear`. The held-out loss is lower with more speech in all three pairs (-0.029, -0.048, -0.047), so the new sentences do help the thing that is trained; the judge does not hear it.
M5: the candidate is `all-s1` (39 from text; `kall` 41). Against `k2` -1.4 +- 1.5: **not recommended in place of `k2`.** (It is chosen as the best of three on V, so also this number is a little too good.)
T20 now runs one time for all networks: `old-s0`, `old-s1`, `all-s0`, `all-s1`, `kold`, `kall`, and `k2` for comparison (written 19:58 UTC, before).

# B. Numbers in the text (15:58 UTC)

## B1. The fault [measured: words that `textToPhrases` gives]

There were two readers. `man 2` (network voice) used `src/spoken.js`, which knew most forms. **The other live voices (man, woman, boy, girl, longer throat) changed only each group of digits to a count:**

| text | live voices before | `man 2` before | now, all voices |
|---|---|---|---|
| 29th | twenty nine th | twenty ninth | twenty ninth |
| 1908 | one thousand nine hundred and eight | nineteen oh eight | nineteen oh eight |
| the 1990s | one thousand nine hundred and ninety s | nineteen nineties | nineteen nineties |
| $5.50 | five. fifty. | five dollars and fifty cents | five dollars and fifty cents |
| 3.5 | three. five. | three point five | three point five |
| 1,200 | one, two hundred | one thousand two hundred | one thousand two hundred |
| 50% | fifty | fifty percent | fifty percent |
| 100-200 | one hundred two hundred | one zero zero, two zero zero | one hundred to two hundred |
| -5 °C | five C | five degrees celsius | minus five degrees celsius |
| 10 000 | ten zero | one zero, zero zero zero | ten thousand |
| 1/2 | one two | one two | one half |
| M25 | M twenty five | Mtwenty five (one word) | M twenty five |
| 1500 seats | one thousand five hundred | fifteen hundred | one thousand five hundred |

## B2. The repair

- New `src/numbers.js` (`sayNumbers`), used by all voices: `g2p.js textToPhrases` for the present voices, `spoken.js` for `man 2`. One set of rules.
- Years (also 1914-18, 1960's, '80s), ordinals (each number, also 1,000th), dates, decimals, thousands, times (also a.m., ranges), money ($ £ € ¥, cents, million, ranges), per cent, ranges, signs, fractions, units, telephone numbers, codes (A4, M25, 007).
- **A text without a digit comes back unchanged**, so nothing else can move.
- Second fault, found by the comparison: the word "constructor" stopped `textToPhrases` with an error, in all voices. Repaired.
- What was right stays: "room 214" is still "two hundred and fourteen", "2000 birds" "two thousand". "12/25/2024" is read as its three numbers, because the order of day and month is not known.
- Rules that can be wrong: a number from 1100 to 2099 without a comma is a year unless a thing to count follows ("1500 seats"). "They sold 1500" gives "fifteen hundred" (correct words, but not a count form). "5'10" without the second mark is not read as feet.

## B3. Tests [measured]

| test | result |
|---|---|
| `tools/number-test.mjs`: 80 texts with their expected words, both readers | all correct |
| odd texts and 100,000 random texts: error, digit left, word without phones | 0 |
| texts without a digit against the front end of `master` (9,129 texts from the test sets, docs and stories, both readers: phrases, words, phones) | 0 different |
| `tools/spoken-test.mjs` | 16 of 16 |
| `tract/same.mjs`, `port/same-song.mjs` against `007b70b31` | all voices the same by the bit |
| `tools/check.mjs` | passes (the known note about the girl stays) |
| `tools/net-text-test.mjs` | 223 runs, 0 failed |
| `man 2`, 8 sentences of V, sound with the code of `master` against the code here (each with its own `say.mjs`) | the same by the byte |
| `tools/net-page-check.mjs` (page in headless Chromium) | all passed |

Two recognisers (Whisper small.en, Parakeet 0.6b) heard 12 number sentences of the present `man`, n = 12, read by me, because the automatic count takes "3.5" and "three point five" as different:
**before: in 7 of 12 sentences at least one number, or a word of it, was lost or wrong for one or both** ("three, five pounds", "60 of the water", "21 street floor", "five degrees" for -5, "thread lesson" for 3rd, 7:30 as "7, 30", $5.50 as "550"). **Now: all numbers in 12 of 12 are correct for both** (one other word is wrong: "they" for "we").
Automatic count: 11.1 % before, 6.0 % now, -5.1 +- 2.4. No person listened.

A first check of `man 2` was not valid: `join/say.mjs` names a key `src=` in its header but does not read it, so both sounds came from the new code. The line above is the repeated check with the old code tree.
