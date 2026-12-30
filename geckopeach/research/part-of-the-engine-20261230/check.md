# Independent check of `constants.md` and `groups.md` (started 30 December 2026, 17:21 UTC)

By a second assistant that did not write the two works. Marks: M measured, R read, I inferred, N not tested. **No person has judged this. A computer score never proves a good voice.** Sections 1 to 4 were written and pushed before any number of the check. I had read both records with all their numbers.

## 1. What I checked by reading only (R)
- Limits, rules and forecasts of both records: no line of the first commit (cd4ac5ef7, e8b94f11c) was changed later. Rules for new questions were added before their numbers (by the times of the commits).
- `constants.md` compares arms on three sentences. Its synthetic test for constants is missing (it says so).
- `groups.md` makes the dose from two sounds whose phases differ. Halfway between two different voices can be a damaged sound. Its control 4 mixes two sounds of OURS, which have equal pulses, so it cannot see this damage.
- The two answers do not fit together at first sight: at half of the way in the spectrum loss the free filter gets back 0.48 of the opinion loss, but in the dose half of the way gives 16 % (NISQA) and 24 % (UTMOS22). The axes are different.
- An older test (`../where-lost-20261230/README.md`, section 14) gave our sound the teacher's loudness in 40 bands each 5 ms: NISQA got back only 12 %, UTMOS22 35 %. This speaks against the free filter as the missing part.

## 2. Tests
All sounds go through the same preparation (`norm.py`: 70 to 7200 Hz, silence cut, one level, one floor). Opinion = mean of four noises, paired by sentence. Loss = teacher minus `now`. Share = part of the loss that comes back.

**A. Do the files give the sounds?** From the committed constants and controls I make `d` of f5 to f7 again, compare with the clips, and score `now`, `a`, `d` with four NEW noises (11 to 14).

**B. New sentences.** Two sentences that I write now, and f8, which no fit used:
- h1: "Her sister bought two tickets for the evening train."
- h2: "Please move your bags, because the floor is still wet."

Arms `now`, `a`, `d` (400 steps, the constants of f1 to f4 fixed), then `none` and `filter` (150 steps), with the programs of the record.

**C. Known constants.** The target is our own engine with OTHER constants, drawn by lot inside the limits (seed 1: each single number anywhere in the middle 60 % of its limits; curves by lot with a size of 0.3 of the limit), and with the controls of `d`. The common search starts from the constants of today and from the start controls of the network, on f1, f2 and f3. Then f5 is the held-out sentence: controls fitted with the constants of today, and with the found constants.

**D. A natural pair as control of the dose and of the exchange.** Kokoro says the same sentence with equal times, pitch and energy but with the timbre of another man. Both ends are good voices. If the way between them costs much, the method makes the damage. Then the dose curve of `groups.md` does not say that the judges need three quarters of the way. The same pair for the exchange of parts: strong vowels, weak vowels, nasals, changes, each beside the time by lot.

**E. Which part of the sound carries the loss?** In frames of two periods (as the dose), 12 sentences of `groups.md` and f5 to f7, both directions:
- `size`: size of each harmonic from the teacher, phase ours. `phase`: the opposite.
- `cover`: only the smooth cover of the size (24 slow curves over the scale of the ear) in each period from the teacher. It is what a perfect free filter could do. `slowcover`: the same through a mean over 70 ms.
- `fine`: the size without the cover.
Each also with the natural pair, to see what the operation itself costs.

**F. One axis for both works.** Spectrum loss, size and phase error (the losses of `fit.py`) of the dose sounds of f5 to f7, beside those of the arms.

**G. Statistics of the groups again** from `data/scores.json`: correction for all tests together (Holm), and the gain for each second against the time by lot, so that no group wins by its length.

## 3. Rules (before any number)
1. `constants.md` is wrong if `d` gets a share of 1/3 or more on the three new sentences and on all six. It holds if the six stay under 1/3.
2. The search for constants is good enough if the held-out sentence of test C goes 60 % or more of its way with the found constants, and clearly more than with those of today. Under 1/3: the main answer of `constants.md` has no ground. Between: said as it is.
3. The dose is damaged by its method if halfway between the natural pair lies under the mean of its two ends by 1/3 or more of our loss (man: 0.07 in UTMOS22 or 0.2 in NISQA).
4. A part of the sound (`size`, `phase`, `cover`, `fine`) is named as the limit only if the teacher's part in ours gives back half of the loss or more in both opinion models, ours in the teacher costs half or more, and the same exchange in the natural pair costs under a quarter of our loss.
5. Groups: a place holds if it passes Holm at 5 % in both directions.

## 4. Forecasts (I)
| test | forecast |
|---|---|
| A | equal sound; scores within 0.03 and 0.06 |
| B | `d` share 0.1 (six sentences); `a` -0.1; `filter` 0.35 over `none` |
| C | 65 % of the way with the found constants, 30 % with those of today |
| D | halfway of the natural pair costs 0.1 in UTMOS22 and 0.3 in NISQA: the method makes a good part of the "only near the end" |
| E | `size` gives back 25 %, `phase` 40 %, `cover` 15 %; none passes rule 4 |
| F | the free filter is at 30 % in size and at 10 % in phase, the half dose at 50 % in both |
| G | under half of the named places pass |

## 5. Log
- 17:24 UTC, test C, before any fit: the first draw (curves with 0.3 of their limits) gave a sound that is 20 dB too loud and no voice. The curves now move by lot as far as the real search moved them (0.2, 0.16 and 0.09 for the pulse curves, 0.15 for breath and microphone). All single numbers (tube, losses, walls, nose) stay in the middle 60 % of their limits.
