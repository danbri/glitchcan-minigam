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

## 2. Results (written 14:32 UTC; tables in `tables/`, scores in `scores-g.json`, `scores-r.json`)

| # | claim | verdict | measured (texts G, n = 20, four renders, paired) |
|---|---|---|---|
| M1 | `u0` better than `live` | **confirmed** | 23.8 against 39.0: -15.2 +- 1.9 (19 of 20); without UTMOS22 -11.7 +- 1.7; words 0.9 against 1.0 %; DNSMOS overall +0.042 +- 0.018 |
| M2 | `u0` better than `h1` | **confirmed** | -5.9 +- 1.1 (17 of 20) |
| M3 | usual values help | **confirmed** | u - g -6.1 +- 1.2, seeds -7.0 and -5.2 |
| M4 | the breath is held | **confirmed** | V, recorded times, 2.5 to 4 kHz: `u0` +0.3 +- 0.4 dB (`h1` +4.1). From text on G the regular part is only 0.3 dB over the irregular part (`live` 2.3; recording on V 3.0, other texts): a rest of the fault |
| F1 | man 3 new better than old | **confirmed** | 18.8 against 30.5: -11.7 +- 0.9 (20 of 20); without UTMOS22 -6.6 +- 0.6 |
| F1b | the same at rate 1.3, pitch 0.8 (main voice of the page) | **confirmed** | 33.5 against 50.0: -16.6 +- 0.8 (20 of 20); without UTMOS22 -7.7 +- 0.7; words 1.4 against 1.3 % |
| F2 | woman 2 new better than old | **confirmed** on `ear`, but see fault 3 | 21.1 against 34.2: -13.0 +- 1.5 (20 of 20); words 1.2 against 1.0 %; DNSMOS shows no gain (-0.012 +- 0.021). `k6new` -10.6 +- 1.2 |
| F3 | the mixes cost nothing | **confirmed** | `m3new` - bdl +1.5 +- 1.4; `w2new` - slt -3.3 +- 1.9 |
| F4 | closeness | **confirmed** | `w2new` +0.119, +0.037, +0.108 (three recognisers): clear. `k6new` smallest +0.011. `m3new` -0.083, -0.090, -0.028: over the limit, like `m3old` (-0.088). At rate 1.3 and pitch 0.8: new -0.137, old -0.126. No single clip of the mixes passes as one of ten speakers |
| F5 | the goal helps four speakers; all mixes counted | **confirmed** | -13.6 +- 0.8 comes again from the files; 192 mixes, all in the tables |

`m3new` is the best man on these texts: 5.0 +- 1.4 under `u0` (one training seed of each).

**X, twelve changes** (new minus voice of the page, render 0):

| voice | lower in | by more than 2 SE | worse by 2 SE | mean gain, part of the clean gain | result |
|---|---|---|---|---|---|
| `u0` | 12 | 10 | 0 | 70 % | general |
| `m3new` | 12 | 12 | 0 | 112 % | general |
| `w2new` | 12 | 10 | 0 | 76 % | general |
| `k6new` | 12 | 12 | 0 | 94 % | general |
| `h1` (five changes only) | 3 | 3 | 1 | 20 % | turns round |

Weak places: room B alone and with a loudspeaker (`u0` -1.6 +- 1.4 and -0.6 +- 2.3; `w2new` -2.4 +- 2.8 and -1.3 +- 2.0). There all voices have 180 to 207, far outside the range where the judge was tested.

**Faults not heard by the judges**

- 1 (peaks, not finite), 2 (S and SH), 4 (fixed tone), 5 (clicks): none. Largest difference in S and SH inside 3 dB: +2.6 dB (`w2new`, 11 to 14 kHz). `u0` has short peaks (0.27 each second, `live` 0) and level steps (0.76 against 0.28), but the man has 53 and 4.1.
- **3: `w2new` fails.** Vowels, against woman 2 of the page: +8.2 +- 0.2 dB at 11 to 16 kHz and +6.0 +- 0.3 at 16 to 23 kHz. `k6new` fails too: +5.0 and +3.0. It is a steady wide rise at 11 to 14 kHz in all vowels. It is still about 9 dB under the limit from real women in `tools/check.mjs`, so possibly a person hears little of it [inferred, no person listened]. Neither record reported it, because `hiss.py` looks only at S and SH and the training hears nothing over 8 kHz.
- Cause of 3: **not** the constants. Breath filter, equaliser, pulse and tube length of the old voice in the new file, one at a time and all together: the rise stays (+8.1 to +8.7 dB, `tables/top.txt`; my forecast was wrong). So it comes from the tracks of the network, probably the shape of the tube [inferred].
- 6 (hoarse): no fault by the rule. But **all network women are more hoarse than real women, the old one too**: harmonics to noise 15.5 (`w2new`), 15.9 (`w2old`) against 21.6 and 22.7 dB of slt and clb. On V, slt from the network has 16.5, and 18.9 without the irregular periods of `prosody-man.json`: the timing of a man is about half of the difference (one voice, one render, no rule before it).
- **7 (warning, more even):** SD of the vowel levels, four renders: `u0` -12 % against `live` (2.75 against 3.12 dB; the man 3.78), `w2new` **-17 %** (2.79 against 3.37), `k6new` -5 %, `m3new` -2 %. SD between voiced phones: `u0` -6 to -9 %, the others -6 to +2 %. The record of the four speakers has no measurement of this.
- 8: other voices: same bytes of speech and song.
- 9: with both files on the master of 14:05 UTC (new page) and one new version name: `net-page-check.mjs` and `home-check.mjs` all passed. Three lines of the two older tests fail only because the new page has another text when a file is missing ("The older man speaks").

**Equal controls, leaks, changed rules:** none found. Same start, steps, rates and seeds in the logs; no text of V, T20, M, G in the training list; the last recording is b0148; no rule text changed after its result in git. Two things the records say themselves: the second render of G1 was not made, and the rule for "usual values" was written after the first seed (the second seed and texts G confirm it).

**One number is wrong in the report of the man:** "5 to 9 % more even" is true for the voiced phones, not for the vowel levels: there it is 9 % (`u0`) and 12 % (`u1`) in the author's own table, and 12 % here.

## 3. Verdict

- **Safe as trial: man 2 = `u0`** (with the warning "more even"), and **man 3 = M5 with `h1t`** (also at rate 1.3 and pitch 0.8). Man 3 stays too near to bdl and rms, as before; the page must continue to say it.
- **Not safe by the rule: woman 2, `wr7` and also K6 with the new network**, only because of the sound over 11 kHz. Keep the present woman 2 until this is repaired and measured again (`top.py`).
- The file `net-voices.bin` of the branch holds man 3 and woman 2 of ONE network, so man 3 new with woman 2 old needs a new export or two files (`FILES` in `src/net-player.js`).

**Must be repaired before a release**
1. Both branches use the name `20261224c` for different files. Use one new name in `VERSION`, in the imports of `net-player.js` and in `index.html` (the branch of the four speakers does not change `index.html`).
2. Woman 2: see above.
3. The page plays clips "made by the code of this page": make them again after the change (`tools/make-home-clips.mjs`).
4. A merge on master has conflicts in `skills/geckopeach/SKILL.md` and in four files of the `g4man` record folder.

**Limits:** one training seed of `u0` and `h1t` for the page voices; all texts by one writer; devices are filters; `ear` is a measure, no person has listened in this check.

**Listening files:** `clips/men-then-women.mp3` (34 s): g01 and g02, each man 2 of the page, `u0`, man 3 new; then g01 and g02, each woman 2 of the page, `wr7`, K6 new. `clips/man3-page-old-then-new.mp3` (23 s): g01 to g04, each man 3 of the page then new, both at rate 1.3 and pitch 0.8. Equal loudness.
