# Check of round 4: the next man `u0` and the new mixes (man 3, woman 2) (started 2026-12-24, 12:04 UTC)

Branch `wip/geckopeach-g4-check`. The task is to refute the two results, if possible: `../g4man/` (branch `wip/geckopeach-g4-man`, 7dbbc43d3) and `../g4four/` (branch `wip/geckopeach-g4-four`, 297f66c9a). No person has listened.
`ear` x 100: 0 = real speech, lower is better. +- 1 SE, paired by text.

## 1. Rules (written 12:06 UTC, before any sound of the new texts)

**Texts G**: `texts-g.json`, 20 everyday texts written for this check (statements, questions, lists, orders, one long sentence). `leak.py` compares them with all earlier sets and the training lists; a text with an equal sentence is removed before the render. `join/texts-e.json` is not opened.
**Voices, each from text by the page's code of master (timing file of master), 8 bits, seeds 0 to 3, the mean of the four:**

| name | what |
|---|---|
| `live` | man 2 of the page (`data/net-man2.bin` of master) |
| `h1`, `u0`, `u1` | `u0` = the file of the branch, the others exported from `nets/` |
| `m3old`, `w2old` | man 3 and woman 2 of the page (`data/net-voices.bin` of master) |
| `m3new`, `w2new` | the same names in the file of the branch (mixes M5, `wr7`) |
| `k6new` | the old mix of woman 2 with the new network |
| `bdl`, `slt` | the two real speakers of the same new network (`h1t`) |

**Main score:** `ear` with the reference `none4` for all voices, because the other references hold speakers of the training. For `live h1 u0` also the usual reference (without bdl).

| # | claim | confirmed if |
|---|---|---|
| M1 | `u0` is better than `live` | `ear` lower by more than 2 SE and words wrong (two recognisers, renders 0 and 1) not over 2 points more |
| M2 | `u0` is better than `h1` | the same |
| M3 | "usual values" are better than the same training without them | `u0 u1` minus `g0 g1`, renders 0 and 1: both seeds negative, mean under -2 SE (texts and seeds, as `../signal/stats.py`) |
| M4 | the breath is held | `voicing.py --text` on G and the numbers of the record made again on V: irregular part at 2.5 to 4 kHz inside 1.5 dB of the man |
| F1, F2 | `m3new` is better than `m3old`; `w2new` than `w2old` | as M1 |
| F3 | the mixes cost nothing against the real speakers of the same network | `m3new` minus `bdl`, `w2new` minus `slt`: not over +2 SE |
| F4 | `w2new` copies nobody; `m3new` does not meet the limit | likeness on 80 clips of G with the timing of the page, all three recognisers under the strict limit; a margin of 0.03 = "clear". And single clips (`../r3chk/verify.py`): 10 % or less pass as any of ten speakers |
| F5 | the new goal helps all four speakers | recomputed from the score files; the search counts all voices |
| X | the gain of `u0`, `m3new`, `w2new` is general | see below |

**X, twelve changes of the sound (render 0):** three small loudspeakers (A = that of the earlier check; B and C are new), three rooms (A earlier; B, C new), loudspeaker and room together A, B, C, MP3 at 48 kbit/s, noise at 35 dB, a smooth all-pass filter with 1 ms (the phase test that `h1` did not pass). New minus the voice of the page:
- **general** = lower in each of the twelve, by more than 2 SE in ten or more, and the mean of the twelve gains is half or more of the clean gain;
- **weak** = no change where the new voice is worse by more than 2 SE, but not "general";
- **turns round** = worse by more than 2 SE in one or more.
The old rule ("half in each case") is reported. It is almost a coin when the true value is near a half, so I do not use it alone.

**Faults that the judges do not hear.** Limits against the voice of the page with the same name (`live`, `m3old`, `w2old`), four renders:
1. value not finite, or peak after the gain of the page over 0.99;
2. S and SH (`../speakers/hiss.py`): a band from 7.8 to 14 kHz more than 3 dB louder or duller, 14 to 20 kHz more than 6 dB;
3. level over 8 kHz in vowels or in all speech, or sound in pauses: more than 3 dB louder;
4. a fixed tone more than 3 dB higher;
5. short high peaks and level steps more than 1.5 times as many AND more than the recordings of real speakers have;
6. **hoarse voice** (`hoarse.py`, vowels, recordings of bdl and rms, slt and clb with the same program): harmonics against noise, cepstral peak, difference of neighbour periods (one long, one short; one strong, one weak). Fault if two of the four measures are outside the range of the real speakers of that sex on the bad side AND worse than the voice of the page by more than 2 SE;
7. **more even** (nobody measured this for the mixes): SD between phones of one kind, movement in vowels or SD of the vowel levels more than 10 % under the voice of the page. This is a warning, not a fault.
8. The other voices of the page: files and code not changed (git), and one render of each the same bytes.
9. Both results together on master (that is what a release would be): page tests pass, and an old file in the cache of a browser is not mixed with a new one.

**Safe for the page as a trial** = M1 (or F1, F2) confirmed, "general" or "weak", no fault 1 to 6 and 8. With "weak" or a warning: safe as a trial, but the page and the record must say it. Not safe: "turns round" or a fault.

**Forecast [inferred]:** M1 -12 +- 2, M2 -6 +- 1.5, M3 -5 yes, F1 -12, F2 -13; F3 yes; F4 margin +0.02 (the search takes the best of many, so less than its +0.04); X: `u0` weak, `m3new` general, `w2new` weak. Risk: both branches use the same version name for different files.

## 1b. Addition to the rules (written 14:07 UTC, after the results of section 2, before any sound of this part)

At 14:05 UTC master got a new page (131158537): **man 3 is now the main voice, with rate 1.3 and pitch 0.8**, set by the owner by ear. Section 1 and both records measure him at rate 1 and pitch 1 only. So:
- **F1b**: `m3new` minus `m3old`, both at rate 1.3 and pitch 0.8, texts G, seeds 0 to 3, code of master 131158537. Rule as F1; faults 1 to 7 as in section 1, against `m3old` at the same rate and pitch. The closeness of both is reported (the owner uses it at this pitch already).
- **Cause of the sound at 11 to 16 kHz of `w2new`**: her page file with one change, the breath filter (`breath`) of the old woman 2, render 0. If the level at 11 to 16 kHz comes back to 1.5 dB of `w2old`, the cause is this filter.
- Forecast [inferred]: F1b -10, no new fault; the filter is the cause.
