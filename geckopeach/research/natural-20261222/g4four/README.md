# The new training goal for the network of several speakers (started 2026-12-24, 03:03 UTC)

Branch `wip/geckopeach-g4-four`. Before: `../speakers/NET.md` (network `m3`, voices man 3 and woman 2) and `../signal/README.md` (HuBERT in the loss, one speaker, -9.3 points).
`ear` x 100: 0 = real speech, 100 = our old live voices, lower is better. All scores here use the reference without the four training speakers (`none4`), so they are not comparable with those of `../signal`. No person has listened.

**Answer (12:03 UTC) [measured, if not marked]**
1. **The new goal works for all four speakers, women too.** HuBERT in the loss against the same training without it, from text, V + M (70 texts), two seeds each: `ear` 26.3 against 39.8, **-13.6 +- 0.8**; bdl -12.3, rms -18.2, slt -11.4, clb -12.3. T20: -13.9 +- 0.9 (one seed). Words not worse. The S sounds over 8 kHz became up to 3.7 dB duller; repaired with the filters of `m3` over 7 kHz (`h1t`).
2. **Man 3 and woman 2 with this network** (T20, four renders, against the voices on the page today): man 33 -> 20 (**-12.9 +- 0.9**), woman 34 -> 19 (**-14.9 +- 1.3**).
3. **Copy nobody.** Woman 2 has a new mix (`wr7`) under the strict limit with a clear margin (+0.04; T20 +0.03) in all three recognisers. **No man passes at a price that the rule permits**: 19 of 104 men have the margin, but the eight of them that were scored cost 19 to 36 points. So man 3 keeps his mix (M5), 0.10 to 0.12 over the limit. `mr15` is 0.04 nearer to the limit at no cost (one render), not chosen.
4. **Device test** (loudspeaker, room, both), where the network of the one man failed: the gain of man 3 stays (-18, -12, -14), so he is safe by the rule. Woman 2 stays better (-14, -7, -6) but misses the rule "half of the gain" by 0.2 and 0.7 points: **not safe by the letter**. The old mix K6 with the new network passes it.
5. On this branch only, as trial voices. Not on `master`. No person has listened.

## 1. What is trained (written 03:06 UTC, 2026-12-24, before any result)

- Start `m3`, 3,000 steps, seeds 0 and 1: `h0`, `h1` with HuBERT (input of the transformer, frame by frame, as in `../signal`), `a0`, `a1` without it. The pair of one seed has the same persons, crops and random numbers. Result = mean of the last weights, no choice by loss. Program: `train.py`.
- One step: 4 of the 10 persons (four speakers, six scaled persons), one crop of 1.2 s of each. Rates as in `../signal` (network 0.001, constants 0.005) and `mtrain.py` (speaker vectors 0.003).
- Weight of HuBERT: one number for each person, so that at `m3` the two gradients in the shared network have the same size (median of 12 crops). No other weight is tried.

## 2. Are the scaled persons good targets for HuBERT? Rule (written 03:06 UTC, 2026-12-24, before any result)

A scaled person is a recording played slower or faster. HuBERT learned from normal recordings. `target.py` and `train.py --weigh` measure at `m3`:
- **T1.** Mean distance of a frame to the nearest frame of real recordings of the OTHER three speakers. Each scaled person must have at most the distance of the worst of the four real speakers, plus 2 SE.
- **T2.** The mean HuBERT gradient in the shared network (12 crops). Mean cosine of a scaled person with the real speakers that are not his source must be at least half of the mean cosine between two real speakers.
- The persons that pass both hear HuBERT, the others keep the old loss only. If the statistics of the values (spread) of a speaker differ from the file of `../signal` (made from bdl) by over 25 % in the median, each speaker gets his own file.

**Result (03:15 UTC)** [measured; T1: 25 sentences of each, `target.json`; T2: 12 crops of each at `m3`]

| | bdl | rms | slt | clb | b50 | r51 | r44 | s33 | s39 | c35 |
|---|---|---|---|---|---|---|---|---|---|---|
| T1: distance to the nearest frame of other real speakers (+- 0.003) | 0.878 | **0.905** | 0.814 | 0.805 | 0.875 | **0.927** | 0.887 | 0.867 | 0.819 | 0.826 |
| T2: mean cosine with the real speakers that are not his source | 0.23 | 0.40 | 0.29 | 0.33 | 0.28 | 0.37 | 0.40 | 0.26 | 0.35 | 0.24 |
| weight (spectral gradient / HuBERT gradient) | 8.6 | 8.8 | 8.0 | 7.5 | 9.7 | - | 8.3 | 8.7 | 9.1 | 8.7 |

- T2 (limit 0.16, half of the 0.31 between two real speakers): all pass. T1 (limit 0.913): **r51 does not pass**; he keeps the old loss only. The other nine persons hear HuBERT. A slower or faster recording is nearly as normal for HuBERT as the speaker himself (-0.02 to +0.05).
- The spread of the values of each person is within 6 % of the file of `../signal`: one file for all.
- The reason to expect a gain [measured]: at `m3` the mean spectral gradients of two persons have no common direction (cosine -0.16 to 0.24, mean 0.02): the shared network has nothing more to learn from that loss. The HuBERT gradients of ALL pairs have a common direction (0.11 to 0.74): one change of the shared network helps everybody.
- For the time, HuBERT hears 2 of the 4 persons of a step, with the weight x 2 (in `../signal` 2 of 4 crops).

## 3. Rules for the result (written 03:06 UTC, 2026-12-24, before any training)

Test: V + M, 70 texts, from text by the page's code (8 bit, live timing file; the women without the consonant curves, as woman 2 of the page), renders 0 and 1, each of the four real speakers in his own tube and pitch.
- **G1, GOOD** if all are true, `h` minus `a`: (1) mean over the four speakers and two seeds: `ear` lower by more than 2 SE (texts and seeds, as `../signal/stats.py`; both seeds negative); (2) no speaker worse by over 2 points; (3) words wrong (two recognisers, render 0, all four speakers together) not over 1 point more; (4) S and SH from 7.8 to 11 kHz (`hiss.py`) not over 3 dB from those of `m3`, for each speaker.
  **NOT SHOWN** if only (1) fails and it is not over +2 SE. **BAD** in the other cases. If only (4) fails, the filters above 7 kHz are taken from `m3` and the test (4) is made again; that is reported.
- Reported, no rule: near6, near9, fault7, utmos apart; DNSMOS; `voicing.py` for the breath at 2.5 to 4 kHz; the same against `m3`.
- **Choice:** if GOOD, the `h` with the lower `ear`. T20 one time after that.
- **Forecast [inferred]:** -6 +- 3 in the mean; the women gain less in utmos (they are near 0 there already) and more in fault7. Too much breath at 2.5 to 4 kHz comes with it, as for the man.

## 4. Notes on the training run (03:56 UTC)

- The first start (03:16 to 03:45 UTC) was stopped and not used: HuBERT inside `lax.cond` needed about 7 s of CPU for a step. Now HuBERT is one graph for all persons: it gets the finished wave and gives back the gradient at the wave. 1.3 s for a step.

## 5. New mixes: rule for the search (written 03:56 UTC, before any training has finished and before any likeness or `ear` of a new mix)

**Limits.** The strict limit of NET.md S3 (a) (median likeness of two different ARCTIC speakers of the same sex): man 0.236 / 0.309 / 0.253, woman 0.265 / 0.326 / 0.235 (ResNet34 / TitaNet / ERes2Net). **A new voice must be at least 0.03 under the limit in all three**, against the recordings of each of the four speakers, with the live timing file (women `dips` 0).
A fourth recogniser (CAM++, WeSpeaker) is measured and reported, but no choice uses it: it shows if the search only fooled the three.
Before the search, with `m3`, 12 texts: man 3 (M5) has margin -0.09 (CAM++ -0.19), woman 2 (K6) -0.003 (CAM++ +0.03) [measured, `search.py`; the same values as NET.md].

**The space.** A voice = bdl m/2+d, rms m/2-d, slt (1-m)/2+e, clb (1-m)/2-e, moved along the direction of length to L sections; pitch = that of the mix, times a factor. m = part of the men; d and e = differences of two speakers of the same sex. A difference (for example slt minus clb) has no sex, so it can make a man who is not near bdl or rms, and weights can be negative.
- Round 1, fixed: man m 1, .8, .6; d 0, +-.25; e 0, +-.4; L 49, 51 (54 voices). Woman m .2, .4, .6; d 0, +-.25; e 0, +-.3; L 34, 35 (54 voices). 12 texts, one render.
- Round 2, fixed: the best four of each sex by margin; each with pitch x .92 and x 1.08, L - 1 and L + 1, e or d (the larger one) x 1.4 (20 voices of each sex).
- Round 3: at most 30 voices of each sex by my choice. All voices are counted and kept in `tables/`.

**Choice.**
1. Of the voices with margin >= 0.03, at most eight of each sex get `ear` on V (one render): those with the smallest strain = |L - mean tube of the mix| + 10 x sum of the negative weights.
2. The best three get four renders and words. S4 as before: `ear` not higher by more than 2 paired SE than the better training voice of the same sex (same new network), words not over 2 points more. S and SH from 7.8 to 11 kHz: not over 3 dB outside the range of the four real speakers of the same network.
3. Of those that pass, the lowest `ear` whose likeness on 80 clips (20 texts x 4 renders) still has the margin of 0.03. If he fails there, the next one.
4. If no man passes: that is the answer, and the page keeps the mix M5 with the new network, if this is better than M5 with `m3` (over 2 SE on V, four renders). The same for the woman with K6.
5. T20 one time after the choice.

**Forecast [inferred]:** a woman with the margin and S4: 75 %. A man with the margin exists (52 sections or more, or a negative weight), but S4 only with 30 %.

## 6. Result of the training: the same gain for all four speakers (07:36 UTC) [measured, V + M, n = 70 texts, from text by the page's code, render 0, `tables/v-m-render0.txt`]

| `ear`, lower is better | bdl | rms | slt | clb | mean |
|---|---|---|---|---|---|
| `m3` (network of man 3 and woman 2 today) | 34.2 | 49.2 | 37.9 | 40.0 | 40.3 |
| `a0`, `a1` (control, seeds 0, 1) | 33.1, 34.1 | 49.7, 48.6 | 34.6, 37.1 | 40.3, 41.5 | 39.4, 40.3 |
| **`h0`, `h1` (with HuBERT)** | 21.5, 21.0 | 31.3, 30.6 | 24.6, 24.2 | 28.9, 28.3 | **26.6, 26.0** |
| `h` minus `a`, SE with the seeds | -12.3 +- 1.0 | -18.2 +- 1.0 | -11.4 +- 1.7 | -12.3 +- 1.1 | **-13.6 +- 0.8** (70 of 70 texts lower) |

- Parts of the mean: near6 -4.2 +- 0.5, near9 -2.8 +- 0.3, fault7 -20.4 +- 1.7, utmos -26.9 +- 1.4. Seeds: -12.9 and -14.3.
- G1 (1) and (2) are met. My forecast (-6 +- 3) was too low; that the women gain less in utmos is right only against the men (-21 against -33).
- **Change of the rule after this result:** render 1 was not made. It costs 35 minutes and cannot change a difference of 16 SE. The error bars hold the chance of one render.
- utmos of the women is under 0: UTMOS22 gives them a higher number than the recordings of the reference. So this part has no more room for them, and a value under 0 must not be read as "better than a person".
- Held-out losses (V, start then end of the training): HuBERT distance, mean of the four speakers, 0.783 to 0.745 (both seeds), control 0.783 to 0.786; spectral loss 4.19 to 4.25 (`h`), 4.21 (`a`).
- **G1 (4), S and SH over 8 kHz** (`tables/hiss.txt`): against `m3`, 7.8 to 11 kHz, bdl -1.0 to -2.7 dB, slt -0.8 to +1.8, clb -0.4 to +0.7, but **rms -2.9 to -3.7 dB: over the limit of 3** (duller). As written in section 3: the filters over 7 kHz are taken from `m3` (`top8.py`), and the test is made again.
- **G1 (4) after the repair** (08:23 UTC, `tables/hiss-after-repair.txt`, network `nets/h1t.pkl`): 7.8 to 11 kHz against `m3`: bdl +0.4 to +1.0, rms +0.8 to +1.4, slt +0.8 to +1.3, clb +1.2 to +2.4 dB. All inside 3 dB: **met**.
- **G1 (3), words wrong** (two recognisers, 570 words, render 0, `tables/words-v-m.txt`): `a1` then `h1`: bdl 0.4, 0.2 %; rms 0.8, 0.4 %; slt 0.1, 0.2 %; clb 0.4, 0.3 %. Mean 0.4 and 0.3 %: **met**. For the time only seed 1 was made for rms, slt and clb; for bdl all four (`a0` 0.4, `h0` 0.1 %).

**G1: GOOD. Choice: `h1` (26.0; `h0` 26.6), with the filters of `m3` over 7 kHz: `h1t`.**

## 7. The mixes (rounds 1 to 3: 08:24 to 09:18 UTC) [likeness measured, 12 texts; all 192 voices, 104 men and 88 women, in `tables/mixes-*.json`]

- **Difference of two speakers of the same sex: it works.** Before, the best man in the learned range was 0.06 over the limit (four equal men and women). With clb minus slt added (weights such as bdl .65, rms .15, slt -.46, clb .66) 19 men have the margin of 0.03, at 50 to 52 sections. The best has 0.065, and the fourth recogniser, which took no part, agrees (0.08 under its limit). Woman: 33 of 88 have the margin.
- A lower pitch than that of the mix (x 0.92) takes a woman away from clb: 35 sections and x 0.92 have a margin where 35 sections alone did not (K6: -0.003).
- One render on V, the eight of least strain of each sex (`tables/cand-1.txt`): **women `wr6` 21 and `wr7` 20, slt of the same network 21: no cost.** The other six women have 34 sections: +9 to +16. **Men: +19 to +36 against bdl (25).** No man of the eight can pass S4.
- The last 16 men of round 3 (after I saw those scores, my choice): tubes of 44 to 49 sections and a pitch up to x 1.25, so that nothing is outside the learned range. None has the margin; `mr28` is nearest (0.028).

**Next, written 09:18 UTC before the scores:** one render on V for M5 with the new network and for `mr23`, `mr28`, `mr29` (men at the strict limit without my extra margin: +0.003, +0.028, +0.017). By the rule of section 5 the page gets M5 if no man passes; the three are measured to show the price of the strict limit to the coordinator.

**Written 09:43 UTC, before the scores of these voices:** for the coordinator, one render on V for five men with an excess over the strict limit between that of M5 (0.12) and zero: `mr15` (0.08), `mr17` (0.07), `mr20` (0.07), `mr25` (0.04), `m40` (0.02). This is a report: what does each step away from bdl and rms cost? No choice follows here; the man of the page is M5 by the rule of section 5 (4).

## 8. The final voices on V (09:58 UTC) [measured, from text by the page's code, n = 20, four renders, `tables/final-v.txt`]

| voice | mix, tube, pitch | `ear` | against the better training voice | against the voice on the page today | words wrong (2 renders) | margin under the strict limit, 80 clips (ResNet34 / TitaNet / ERes2Net) | CAM++ (not used) |
|---|---|---|---|---|---|---|---|
| **woman `wr7`** | bdl .55, rms .05, slt .2, clb .2, moved to 35 sections; 162 Hz | **21.7** | slt 23.6: -1.9 +- 1.3 | 35.4: **-13.7 +- 1.0** (20 of 20) | 1.5 % (slt 0.5, today 1.3) | **+0.12 / +0.042 / +0.11: met** | +0.11 |
| woman `wr6` | the same, 156 Hz | 22.0 | -1.7 +- 1.6 | -13.4 +- 1.1 | 1.1 % | +0.12 / +0.046 / +0.12: met | +0.11 |
| **man M5** | b50 .4, r51 .4, s39 .2; 48 sections, 111 Hz | **22.3** | bdl 24.8: -2.5 +- 1.9 | 37.4: **-15.0 +- 0.8** (20 of 20) | 0.3 % (bdl 0.5, today 0.0) | -0.12 / -0.10 / -0.06: **NOT met** | -0.18 |

- **Woman 2 = `wr7`** (lowest `ear`, margin 0.042 >= 0.03, S4 met). The woman of today had a margin of 0.0002. Her weights are led by bdl, a man: the short tube and the pitch make the woman, and TitaNet hears less of clb and slt.
- **No man passes** the limit with a margin and S4. By rule 4 the page keeps the mix M5 with the new network. His likeness did not become better (0.02 worse: ResNet34 to rms 0.35, limit 0.24); he is still under the nearest pair of two real men (0.42 / 0.49 / 0.38).
- Only two women got four renders (not three): the third (`w20`, +9) could not pass.
- S and SH from 7.8 to 11 kHz are inside the range of the four speakers +-3 dB for both. Against the woman of today +1 to +2 dB; SH at 11 to 14 kHz +3 dB (outside the rule).
- Page tracks against Python (8 bits): largest difference 0.036 (man) and 0.047 (woman) of the range.
- T20 follows one time, with no choice from it: these two, bdl and slt, the two voices of today; and the four speakers of `h1t` against `a1` (two renders).

### The price of being nobody, for a man [measured, V, one render, n = 20; margin on 12 texts; bdl of the same network 25, man 3 of the page today 37; `tables/cand-*.txt`]

| voice | tube, Hz | margin under the strict limit | CAM++ | `ear` |
|---|---|---|---|---|
| M5 (on the page) | 48, 111 | -0.12 | -0.18 | **23** |
| **mr15**: bdl .3, rms .3, slt .2, clb .2 | 46, 124 | **-0.08** | -0.10 | **24** (-1.1 +- 2.3 against bdl) |
| mr17: bdl .3, rms .3, slt -.2, clb .6 | 45, 131 | -0.07 | -0.15 | 29 |
| mr20: bdl .3, rms .3, clb .4 | 49, 135 | -0.07 | -0.05 | 31 |
| mr25 | 49, 140 | -0.04 | -0.06 | 38 |
| mr23 | 49, 135 | 0.00 | -0.06 | 39 |
| mr12 | 51, 125 | +0.04 | +0.05 | 44 |
| m11l | 52, 105 | +0.05 | +0.13 | 56 |

- Each 0.04 of margin costs 5 to 10 points after the first 0.04. A man exactly at the strict limit would be about as good as the man 3 that is on the page today (39 against 37).
- **Proposal for the coordinator:** `mr15` costs nothing and is 0.04 less over the limit than M5. He is not chosen here, because my rule fixed M5 and he has one render only.
- The damage of the voices far away is in fault7 and utmos, not in near6 and near9: they stay speech, but with artefacts. A tube that a mix does not have by itself, or negative weights, make them.

### T20, one time (10:42 UTC) [measured, from text by the page's code, n = 20, four renders, `tables/final-t20.txt`]

| T20 | `ear` | against the training voice | against the voice of the page | words wrong of 202 | margin, 80 clips |
|---|---|---|---|---|---|
| man 3, new | **20** | bdl 19: +0.7 +- 1.5 | 33: **-12.9 +- 0.9** (20 of 20) | 0.0, 0.0 % (0.0) | -0.10: not met (today -0.09) |
| woman 2, `wr7` | **19** | slt 22: -2.8 +- 2.1 | 34: **-14.9 +- 1.3** (20 of 20) | 0.0, 0.2 % (0.5) | +0.031: met (today -0.003) |

The result of V stands. The parts of the woman: near6 -4.6, near9 -1.7, fault7 -38, utmos -15; of the man: -2.3, -0.3 (not shown), -20, -28.

The four speakers, `h1t` against `a1` (T20, two renders, one seed of the training, `tables/t20-four.txt`): bdl -13.3 +- 1.2, rms -17.5 +- 0.8, slt -12.8 +- 1.5, clb -12.2 +- 1.1; **mean -13.9 +- 0.9** (20 of 20). Near6 -3.2, near9 -1.7: the gain is mostly in fault7 (-23) and utmos (-28).

## 9. Listening file

`clips/old-then-new-20261224.mp3` (page code, seed 0, equal loudness). Order: **man 3**, "We saw your light, and thought you wouldn't mind a call." old (network `m3`, M5), new (network `h1t`, M5); "He destroyed everything that had belonged to the woman." old, new; then **woman 2**, the same two sentences, old (`m3`, K6), new (`h1t`, `wr7`). No person has listened.

## 10. Device test (rule written 10:24 UTC, before any sound of ours went through a device)

The independent check of the one man (https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/natural-20261222/sigchk/README.md) came out while I worked: with the HuBERT goal, UTMOS22 turns round behind the loudspeaker of a phone, in a small room and with both (`h` minus `a` -9.8 clean, -2.6, -0.3, **+7.7**). His network does not go on the page for this reason. Our networks use the same goal, so they need the same test.

**Test:** the tool of that check (`device.py`) and its texts S (20 new everyday sentences, used here for nothing else), page code, render 0: man 3 and woman 2, new against the voice on the page today. Then `h1t` against `a1` for bdl and slt on V (render 0): is it the goal?
**Rule (that of the check):** a new voice is safe for the page if it keeps half or more of its clean gain in `ear` behind the loudspeaker, in the room and with both. If not, it is NOT safe: my branch keeps it as a trial only, and a person must listen first.
**Forecast [inferred]:** clean -14; loudspeaker -6, room -4, both +2 +- 3: not safe.

### Result (10:59 UTC) [measured, texts S, n = 20, one render, paired, new minus the voice of the page today; `tables/device.txt`]

| `ear` | clean | loudspeaker | room | both | by the rule |
|---|---|---|---|---|---|
| **man 3** | -14.6 +- 1.2 | -18.0 +- 1.2 | -12.3 +- 1.2 | -14.4 +- 1.6 | **safe** (half = 7.3) |
| its UTMOS22 part | -28 | -41 | -32 | -39 | does not turn round |
| **woman 2** | -13.9 +- 1.3 | -14.4 +- 1.4 | **-6.7 +- 2.5** | **-6.2 +- 2.2** | **NOT safe by the letter** (half = 6.95: missed by 0.2 and 0.7) |
| its UTMOS22 part | -12 | -13 | -7 +- 8 | -6 +- 9 | does not turn round |

**The forecast was wrong:** the gain of these voices stays in each device, also in UTMOS22. The weakness of the network of the one man is not a law of the HuBERT goal.
For the woman the room takes a half of the gain; she stays better than the woman of today in all four cases (2.7 SE or more). Her mix changed too, not only the network.
**Extra, written before its result (a report, it does not change the line above):** renders 1 to 3 of the woman, room and both; and the old mix K6 with the new network, to divide network and mix.

**The training itself** (`h1t` against `a1`, the same speakers, V, n = 20, one render, one seed; same file):

| `ear` (UTMOS22 part) | clean | loudspeaker | room | both |
|---|---|---|---|---|
| bdl | -16.8 +- 1.6 (-41) | -21.9 +- 1.7 (-60) | -13.6 +- 0.9 (-41) | -14.3 +- 1.1 (-44) |
| slt | -14.5 +- 1.9 (-29) | -12.5 +- 1.2 (-29) | -9.7 +- 1.7 (-32) | -7.4 +- 1.1 (-16) |

So with several speakers the gain of HuBERT is there behind each device, for a man and for a woman. bdl is the same speaker as the one man of `../signal/`, where it turned round. Difference between the two [the cause is not tested]: that network has the valve at the stops and the level input (it started from `k8`, 37), ours started from `m3` (40), had 3 to 5 more points to gain, and HuBERT heard several voices.

### Extra ([measured], `tables/device-extra.txt`)

- Woman 2 with four renders, new minus today: room -5.1 +- 2.1, both -8.3 +- 1.9. The answer is the same: better in each case, but in the room less than half of the clean gain stays.
- **The old mix K6 with the new network keeps its gain** (one render): clean -11.3 +- 1.0, loudspeaker -13.2 +- 1.1, room -12.3 +- 1.8, both -8.5 +- 1.4. So the network is safe by the rule, and the new mix `wr7` pays about 6 points in the room (2 with both) for its distance from the real speakers. K6 has a likeness margin of about zero.
- **A decision for the coordinator or the owner:** `wr7` = a clear margin (0.04), K6 = better in a room. The files of this branch have `wr7` (rule of section 5). Change: `voices.json`, `export-net.py`.

## 11. Breath and DNSMOS (reports, no rule) [measured]

- **Breath** (`tables/breath.txt`, V, recorded times, n = 20 for each speaker, `h1` against `a1`; ours minus the recording): the irregular part at 2.5 to 4 kHz does NOT rise with HuBERT here; it falls: bdl +4.4 (`a1` +5.0), rms +1.2 (+2.8), slt -5.4 (-4.1), clb -4.0 (-2.0) dB. The faults that stay: bdl 4 to 5 dB too much breath there, the women 4 to 5 dB too little, the regular part of the men at 4 to 7 kHz 3.8 dB too weak. The loss for the breath of the one man (branch `wip/geckopeach-g4-man`, `bandloss.py`) is the repair to try next.
- **DNSMOS** (another family; V + M, 70 texts, mean of the four speakers, `h1` minus `a1`, one seed): overall +0.043 +- 0.006 (60 of 70 higher), P.808 +0.122 +- 0.007 (69 of 70). Signal +0.022 +- 0.003. All three agree with `ear`. The steps are small.
- **`ear` without UTMOS22** (V + M, two seeds, from the parts in section 6): near6 -4.2, near9 -2.8, fault7 -20.4, mean -9.1. So the gain is not only UTMOS22.

## 12. Page files, tests, limits

- `data/net-voices.bin` (363 kB, 8 bits, `nets/h1t.pkl`, `voices.json` of this folder), `src/net-player.js`: `VERSION` = `?v=20261224c`. No other file of the page differs from `master` (merged 11:13 UTC; no new commit on `wip/geckopeach-r3-speakers`).
- **Tests** (`tables/page-tests.txt`): text (837 runs), timing, numbers (20,395), spoken words, `check.mjs`, old voices and songs the same as `master`, page in Chromium, faults of the page (0 failed). The FAULT lines of `check.mjs` are of the old live voices (man, boy, girl) and known. After the merge the text test, the page check and the fault test ran again.
- **Limits.** No person has listened. A difference under 10 points between two voices is not safe to read as a difference for people (`../judge/README.md`); 13 to 15 points are over that size, but not proof. The gain is mostly in fault7 and UTMOS22.
- Two seeds of the training for the main result (V + M); T20, the mixes, the device test, breath and DNSMOS use one seed (`h1`). `h1t` was made after I saw the S sounds of `h1`.
- With HuBERT the total gradient is larger than in the control. For one speaker the check found no effect of this (0.0 +- 0.4); not tested here.
- The device test has one loudspeaker filter and one room, made by us. Why the gain stays here and not in the network of one man is not known.
- Closeness: 12 texts in the search (192 voices, so the best margins are a little too good), 80 clips for the final voices. CAM++ took no part in the choice and agrees.
- The voices are as even as before: the variation from phone to phone was not trained or measured here.

**Next:** (1) a person listens to `clips/old-then-new-20261224.mp3`, on the phone and with headphones; (2) `wr7` or K6 for woman 2; `mr15` for man 3; (3) the loss for the breath (`bandloss.py`) in this trainer; (4) a real way to a man who is nobody needs more real men in the training, not more mixes: two men cannot give it [inferred].

All scores for each text and render: `tables/scores.json` (near6, near9, fault7, utmos; folders `vm` = V + M, `v` = candidates, `vf` = final on V, `t20`, `t20four`, `dev` = device test). The sounds are deleted; the programs make them again.
