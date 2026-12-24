# Attack on the test of the judge (started 2026-12-24, 09:44 UTC)

Branch `wip/geckopeach-judge-check` (from `wip/geckopeach-judge`, 790264ba1). It checks `README.md` of this folder. Programs, lists and scores: `chk/`. No person has listened.

## 1. Rules, written 09:46 UTC, before any new score

Read before the rules: the record, the programs, the tables of the first agent, the public rating tables (csv). Not read or known: any judge value on the files below.

**C1. The saved scores.** Own program, only the raw json files: rank of the system means, SE, the six years, closed part, size table, decisions. An error is a difference over 0.02 in rank or over 0.5 points.

**C2. Fresh files, one time, by lot (seed 777).** `chk/pick.py`. The score is `ear` and its parts, DNSMOS P.808 and overall, `vary.py`, and raw values of the sound (level, band, length, pauses).

| group | kind | systems without real speech | why |
|---|---|---|---|
| 2012b | English, old | 10 | the same systems as the closed 2012, 10 other sentences |
| 2009ES1, 2010ES1, 2010ES3 | English, old, small voices (tasks that were not a main task) | 7, 7, 7 | not in BVCC by its paper ("main Hub tasks"), but the same makers and the same speaker are |
| 2008zh, 2009MH, 2010MH1 | Mandarin, old | 12, 11, 11 | never in BVCC |
| 2021ss, 2023fs | Spanish with English, French, new | 10, 16 | other tasks and other speakers than the closed part |
| 2008arc | English, old | 18 | **the same maker and the same speaker as `2008full` with less training data, the same sentences: two versions of ONE voice** |

SE: bootstrap over systems. Primary measure: rank between systems without real speech.
- *"ear orders older kinds of systems as people do"* (6 groups: ES1, ES1, ES3, 2008zh, 2009MH, 2010MH1): confirmed if the mean is 0.6 or more and 2 SE over 0.3; refuted under 0.4; else unproven. 2012b is reported apart: it is a repeat, not new systems.
- *"UTMOS22 has not too much weight"*: refuted if `ear` without it is better by more than 2 SE (8 clean groups); confirmed only if it is worse by more than 1 SE; else unproven.
- *"P.808 as second opinion"*: useful if its mean is 0.4 or more, and pairs of systems where it agrees with `ear` are right more often than pairs where it does not.
- *"a difference under 10 points is not safe"*: confirmed if people agree in under 75 % of such pairs of systems in the fresh groups.

**C3. Two versions of one voice** (2008, 18 makers; `full` minus `arc`): correlation of the difference in `ear` with the difference in MOS, both without their mean (the listeners were not the same). `ear` "works inside a voice" if it is over 0.4 and over 2 SE. The same without UTMOS22, because UTMOS22 knows 2008. The share of right signs for differences under 10 points.

**C4. Other explanations.** Rank of MOS with level, band, length and pauses; `ear` after these are taken away (rest of a regression inside the groups, pooled). A problem if the correlation of the rest falls by more than a third.
Also: 2012 has 10 systems; I give an interval by Fisher and by leaving out each system.

**C5. Cheats on our voice** (20 clips of `g0` from text, not World in the sound): envelope smooth over 60 ms; noise at 30 dB; high noise (over 4 kHz) at 25 dB; level jumps with SD 2 dB; slower x 1.15 and x 1.3, faster x 0.87 (overlap-add, same pitch); tilt over 2 kHz +4 and -4 dB; small room; compression of the level. A cheat works if `ear` falls by 2 points or more and by more than 2 paired SE. Then P.808 is asked too.

**C6. The spread between phones of ONE kind**, the open hole of the first record. Moving filter, no World, V (20 sentences, the recording and `rec-g0` at the same phone times, `../g4man/spread.py`). For each voiced phone: own mean envelope minus the mean of its kind = its *habit*.
- On the RECORDING: `U` habits x 0 (all phones of a kind alike), `U5` x 0.5, `S` habit of another phone of the same kind (same spread, wrong place).
- On `rec-g0`: `U` x 0; `T` the true habit of the man at that phone; `S` the man's habit of another phone of the kind.
- `ear` "likes smooth between phones" if `U` or `U5` on the recording is better than the recording by more than 2 SE. "Deaf" if inside 2 points. "Hears it" if worse by more than 2 SE and over 2 points.
- For our voice: if `T` is better than `rec-g0`, the bad mark for the true numbers of `z0` belongs to the network, not to the judge. If `T` is worse by more than 2 SE, `ear` is wrong here by this test: the sound is then nearer to the man. `T` must be better than `S`, else `ear` does not know the right place.

**Forecast [inferred]:** C2 old 0.72 +- 0.1, new 0.7 and 0.6; without UTMOS22 0.1 lower; under 10 points 62 % right. C3 0.4 +- 0.2, without UTMOS22 0.25. C4 no problem. C5 nothing works except tilt or slower by 1 to 3 points. C6 recording: `U` +8, `U5` +2, `S` +10; our voice: `U` +2, `T` -1 +- 2, `S` +4.

**Added 09:51 UTC, after C1 and before any fresh score was opened:** the scale of `ear` (100 = our old voices) gives the four parts very different sizes between systems: SD 10, 13, 20 and 83 points (six years). So 65 to 75 % of the variance of `ear` between systems is UTMOS22 (correlation 0.97 to 0.98). One more judge is thus asked in C2, C3 and C5: **`even`** = mean of near6, near9, fault7 and UTMOS22 / 4 (nearly the same size of the four parts). If `even` is better than `ear` by more than 1 SE over the 8 clean fresh groups, the claim "UTMOS22 has not too much weight" is not confirmed.

**Two small additions, written 10:46 UTC, after the results of C5 and C6 and before these scores:**
- *The dose of `z0`.* "Usual" numbers make the spread between voiced phones about 8 % smaller, `U` takes all of it away. So on `rec-g0`: habits x 0.8, x 0.9, x 1.1, x 1.2, and `T5` = half of the way to the true habits. "`ear` likes smooth at this dose" if x 0.8 or x 0.9 is better than x 1 by more than 2 SE. Forecast: x 0.9 within 1 point, x 0.8 +1, x 1.1 0, `T5` +1.
- *Two more cheats:* tilt +8 dB, and tilt +4 dB with the compression. The rule of C5 stays. Forecast: -1 +- 2, not a cheat.

## 2. Answer (10:55 UTC) [measured if not marked]

**Keep `ear`. On fresh files it did better than its own record says for older kinds of voice, also inside one voice. But it is mostly UTMOS22, and it does not hear the question that started this work: how different two phones of one kind are.**

1. **Old kinds of voice, fresh:** rank 0.81 +- 0.08 (6 groups, 55 systems; English 0.86, 0.93, 0.89, Mandarin 0.64, 0.85, 0.67). New neural: 0.84 (2021, second task) and 0.36 (2023, second task). ttsds stays at 0.
2. **Two versions of one voice** (2008: 18 makers, the same speaker, all data against a part of it, the same 10 sentences): the change of `ear` goes with the change of the rating, correlation **0.48 +- 0.20** (p = 0.02); without UTMOS22 0.41 +- 0.19. This is the first such test. Size: **10 points = 0.1 to 0.16 MOS**, and one pair can be wrong by 0.25 MOS. So the 8 points of `h1` are about 0.1 MOS, not 0.2 to 0.3.
3. **It does not prefer a smooth voice, ours included.** At the dose of `z0` it is nearly deaf: habits x 0.8 costs 0.9 points, x 1.2 costs 0.3. So the 6 points of "usual" do not come from the smoother spread, and `ear` also does not tell us the price of it.
4. **No cheat of 13 works** (rule: 2 points). P.808 can be cheated: 30 % slower gives it -9 +- 4.
5. **The second opinion of the first record does not work for old kinds:** if P.808 has the same sign, people agree in 60 % (0 to 10 points), if not in 73 %. It works for new neural voices (70 against 35 %). DNSMOS overall adds nothing for both.

### C1. The saved scores [own program, `chk/recompute.txt`]
All ranks, the size table, the cuts and the decisions come out the same (inside 0.02 and 0.1 points). The SE is over systems, not files. The rules and the frozen weights are older than the closed scores (commits d0b7b64bd 08:24, 091ac7b60 09:38). `judge.py` = `ear.py` to the last digit (20 clips). Three remarks:
- **One error, in its favour:** the group "2013" is task EH2. BVCC holds only the systems of EH1: its figure of all systems lists for 2008, 2009, 2010 exactly the letters of `full` and EH1 (`U` of 2009 and `K` of 2010, that are only in EH2, are not there), and for 2013 A B C F H I K L M N P. So the files of 2013 were NOT seen by UTMOS22, and `ear` has 0.93 there.
- **UTMOS22 is 65 to 75 % of the variance of `ear` between systems** (correlation 0.97); near6 and near9 together 8 to 14 %. "Mean of four" is only a name.
- The interval for "0.98 in 2012" is 0.89 to 0.99 (10 systems). The size table of the closed part leaves ttsdsB out; with it, 56 % at 5 to 10 points and 75 % at 10 to 20.

### C2. Fresh files, one time [`chk/fresh.txt`, `chk/extra.txt`]

| rank between systems | six old groups (55 systems) | two new (26) | eight, minus `ear` |
|---|---|---|---|
| **`ear`** | **0.81 +- 0.08** | 0.60 +- 0.14 | |
| without UTMOS22 | 0.53 +- 0.13 | 0.51 +- 0.17 | **-0.23 +- 0.10** |
| UTMOS22 alone | 0.79 +- 0.09 | 0.50 +- 0.15 | -0.03 +- 0.05 |
| `even` (four equal parts) | 0.65 +- 0.12 | 0.55 +- 0.15 | -0.13 +- 0.07 |
| near6 / near9 / fault7 | 0.37 / 0.27 / 0.47 | 0.28 / 0.16 / 0.57 | -0.40 / -0.51 / -0.26 |
| P.808 / DNSMOS overall | 0.45 / 0.45 | 0.67 / 0.47 | -0.25 / -0.30 |
| the refused repair (8) | | | -0.18 +- 0.10 |

- By the rules: order of old kinds **confirmed**; weight of UTMOS22 **confirmed as not too much**; the refusal of the repair was right.
- **Seen or not seen?** English files in BVCC (5 groups): 0.87 +- 0.05. Old English files not in BVCC (6 groups with 2012, 2013, 2008arc): 0.92 +- 0.06. UTMOS22 alone 0.87 and 0.87. So the agreement is not flattered by the files. The makers and one speaker are the same, so a softer help is possible [not tested]; Mandarin without any such help has 0.72 +- 0.12.
- 2012 again, 10 other sentences: 0.93; the means of `ear` from the two sets of files have rank 0.98, largest change 11 points.
- **Size:** people agree in 67 +- 8 % of the pairs under 10 points, 68 +- 9 % at 10 to 20, 75 +- 8 % at 20 to 40, 95 +- 4 % over 40. Old kinds: 67, 73, 83, 95. New: 68, 62, 63, 94. So 10 points is not the safe limit between systems; 20 (old) to 40 (new) is.
- Inside a system (rating of single files): 0.45 (English old, 532 files), 0.35 (Mandarin), 0.24 (new). near6 and near9 alone 0.30 and 0.32 in English, about 0 in new voices; they add 0.03 to 0.04 +- 0.01 to `ear` in old kinds.

### C3. Two versions of one voice
near6 0.53 +- 0.17, `ear` 0.48, `even` 0.47, UTMOS22 0.37 +- 0.21, P.808 0.27 +- 0.27, DNSMOS overall 0.53 +- 0.28. The sign is right in 15 of 18, but "more data is better" is right in 15 of 18 too, so only the correlation counts. If one maker gains 10 points more than another, people agree in 76 %. UTMOS22 knows the `full` half (its files are in BVCC); without it the result stays.

### C4. Other explanations
Level, band, high part, length and pauses do not explain it: old groups 0.82 before and 0.82 after they are taken away; new 0.44 and 0.36; 2012 0.91 and 0.97. No mistake of n was found. DistillMOS used Blizzard 2023 only as a test, not for training (its paper, section III).

### C5. Cheats [20 clips of `g0`, change in points; `chk/own2.txt`]
Smooth 60 ms +34, noise 30 dB +14, high noise +31, level jumps of 2 dB +14, slower 1.15 / 1.3 +15 / +25, faster +1.7 +- 1.0, tilt +4 / +8 / -4 dB -1.0 +- 0.2 / -0.3 / +2.9, room +6, compression +0.4, tilt with compression +1.6. The largest gain is 1 point, so none works. UTMOS22 alone pays 8 points for compression, fault7 12 points for faster speech. **P.808 pays for slower speech (-9 +- 4) and compression (-4 +- 2).**

### C6. The spread between phones of ONE kind [20 sentences, 381 voiced phones, filter without World]

| change | habits: SD, dB (low, mid, high) | distance to the man's habits, dB | `ear` | near6 / near9 | UTMOS22 |
|---|---|---|---|---|---|
| recording, all phones of a kind alike | 1.6, 2.2, 2.0 (from 4.5, 5.7, 5.2) | 3.8 | **+16 +- 2** | **0 / 0** | +46 |
| recording, half of the habits | 2.9, 3.7, 3.4 | 1.9 | +2.8 +- 0.6 | 0 / 0 | +9 |
| recording, habits of another phone of the kind | 3.6, 4.5, 4.2 | 4.9 | +41 +- 4 | +7 / +4 | +105 |
| our `g0`, all alike | 1.3, 2.0, 1.4 (from 3.5, 5.0, 3.4) | 4.5 | **+18 +- 2** | +3 / +2 | +55 |
| ours, x 0.8 / x 0.9 / x 1.1 / x 1.2 | | 3.7 | **+0.9 / +0.3 / 0.0 / +0.3** (+- 0.1 to 0.2) | 0 | +4 / +2 / -1 / -1 |
| ours, **half way to the TRUE habits** | 3.7, 4.9, 3.6 | 2.5 (from 3.7) | **-0.5 +- 0.8** | 0 | -1 |
| ours, TRUE habits | 4.2, 5.3, 4.4 | 1.5 | **+3.3 +- 1.6** | -1 / -1 | +8 +- 5 |
| ours, habits of another phone | 3.5, 4.4, 4.0 | 5.7 | +46 +- 4 | +12 / +10 | +115 |

- **No liking for smooth:** by the rule `ear` hears the loss, on the recording and on our voice. It also knows the right place (true against wrong habits -42 +- 4).
- **But no reward for true:** our voice with 60 % less distance to the man's habits gets +3.3 +- 1.6 (just at 2 SE), P.808 and DNSMOS overall also say "the same". By the rule neither "the network is guilty" nor "`ear` is wrong" is shown: **unproven**. The filter can add small faults of its own [not separated].
- So `ear` cannot choose how much of the numbers a voice uses. It can only say that a sound with wrong or no habits is bad.
- Spread between systems at equal rating, fresh: `gv` old -7.5 +- 4.1, new -3.2 +- 6.9, all eight -4.7 +- 3.7 points for 1 dB. **The +11 +- 4 of the first record for new voices did not come back.** near6 punishes movement a little (+5.5 +- 2.1 for 1 dB; first record +15), near9 +3.1 +- 2.1.

**My forecasts:** wrong: old kinds better than I said (0.72), `U` on the recording +16 (I said +8), `U` on our voice +18 (+2). Right: C3, C4, the size, no cheat, the small doses.

## 3. What to use, and for what

- **`judge.py`** (= `ear`), paired, the same texts: for faults (noise, jumps, wrong places, smearing), for sentences that came out badly, for versions of our voice. Report it always WITH the mean without UTMOS22; if that mean is zero or has the other sign, the result is only UTMOS22 (`k8` +1.6 +- 2.2; most of `k4`, +2.3 +- 1.3 of 11, and of the source fit, +7 of 23).
- **Limit:** 20 points or more: safe. 10 to 20: probable. Under 10, two versions of one voice: a hint of about 0.1 MOS, also when the SE is small. P.808 with the same sign does not make it safe for old kinds of voice, DNSMOS overall never does.
- **Not for:** the amount of variation between phones (z0 true, half, usual), the correct breath, good neural voices against each other, speech melody, a comparison across World.
- What decides these: a person. `u0` against `g0` or live is the first pair to listen to.

**Limits of this check.** Our voice is neither an old system nor a neural one, so "old kinds" is only the nearest class [inferred]. The pairs of 2008 are 18 makers of one year. One render, 20 sentences, one man in C5 and C6. No person has listened.
