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

**Two small additions, written 10:52 UTC, after the results of C5 and C6 and before these scores:**
- *The dose of `z0`.* "Usual" numbers make the spread between voiced phones about 8 % smaller, `U` takes all of it away. So on `rec-g0`: habits x 0.8, x 0.9, x 1.1, x 1.2, and `T5` = half of the way to the true habits. "`ear` likes smooth at this dose" if x 0.8 or x 0.9 is better than x 1 by more than 2 SE. Forecast: x 0.9 within 1 point, x 0.8 +1, x 1.1 0, `T5` +1.
- *Two more cheats:* tilt +8 dB, and tilt +4 dB with the compression. The rule of C5 stays. Forecast: -1 +- 2, not a cheat.
