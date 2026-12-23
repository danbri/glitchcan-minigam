# The gate: a safe measure and baselines for the controller (started 07:30 UTC, 2026-12-23)

**CORRECTION, 2026-12-23 14:40 UTC** (from `../attack2/verdict.md`): the gate does NOT stop a monotone voice. It fails the constant pitch made with WORLD only because of the damage of WORLD; the same recordings with a constant pitch by PSOLA get PASS (35 +- 4). And "a controller cannot pass before the live tract and the source are better" (section with the copies) is refuted: `w574` has all four means under the limits. The text below is the original record.

## 1. T20, the test sentences

File: `../t20.txt` (20 ids, one for each line). Copy: `/home/user/wt-diff-dl/t20.txt`. Script: `pick_t20.py`.

- Source: bdl400 (620 aligned sentences of CMU ARCTIC `bdl`, a0001 to b0148). 483 are at most 3.4 s long.
- Removed: the first 200 usable sentences and the four test sentences of `joint.py`; the last 8 usable sentences (b0141 to b0148), because the two running trainings use them to choose the best pass.
- Removed: each sentence whose number is in a file of `geckopeach/` or `docs/geckopeach*` on master or on a `wip/geckopeach*` branch (also when an older test used only its TEXT). 49 sentences stay.
- T20 = the 20 highest ids of these 49: b0004 to b0131. No sentence after b0148 is used.
- **Do not train on T20.** The controller must also leave out these 20 sentences from its choice set.

## 2. Rules, fixed at 07:32 UTC, before any score of T20 and before the new reference existed

**Reference without bdl.** `near6` and `near9`: 9,000 frames of the six other speakers (rms aew clb slt ljm lnh) from the same 60 sentences. `fault7`: the detector fitted again with the same method, on these six speakers and the
faults of rms, clb and slt only. Scale: 0 = mean of the six speakers, each scored without himself and on the other half of the sentences; 1 = mean of the live man and the live woman (commit 88346a67e, as before), also on the other half.
- The order "stays" when on the 12 sentences of the attack: Kokoro < live man, Kokoro < live woman, both live voices < eSpeak, each real speaker < both live voices, all in the mean and by more than 2 paired SE.

**Value for the gate.** For each part and sentence: the value of the system minus the value of the recording of the SAME sentence. This removes what the judges like or dislike in the man himself. n = 20, paired.

**Limits.** W = WORLD unchanged, L = live man from text, R = 30 Hz ring modulator, F = constant pitch (all minus the recording, mean of T20).
- near6, near9 (they do not hear the source): limit = middle between W and L.
- fault7, UTMOS22: limit = middle between W and the smallest of L, R, F that is over W by more than 2 paired SE. If none is, the part has the limit of near6 (middle of W and L), and the record says that the part does not see the controls.
- A system is **PASS** when all four means are under their limits and stay under them with +1.73 SE (one-sided 95 %, 19 degrees of freedom). It is **FAIL** when at least one mean is over its limit. Else **NOT SURE**: more sentences.

**The gate is accepted** when WORLD and the recording are not FAIL, and R and F are FAIL, on T20; and when the same limits, not changed, do the same on another real man on other sentences (rxr of the attack set, 12 sentences; he is not in the reference).
Sureness: bootstrap over the sentences (10,000 draws, the limits are calculated again in each draw): the share of draws in which WORLD passes and the share in which each control fails. Goal: 95 % for each.
If the gate is not accepted, the record says so, and I add direct measures of the two faults (pitch movement; 30 to 60 Hz modulation) with limits by the same middle rule, again tested on rxr.

**Change at 07:35 UTC, before any score with the new reference:** I had read the origin of the old scale wrongly. Its 0 is the mean of three speakers that are in NO reference (ahw, eey, jmk; 30 clips each) and its 1 is the live man and woman (30 clips each); see
`ear/results/calibration.json`. The new scale uses exactly these clips too, not the six speakers on the other half. Thus the old and the new scale differ only in the reference. The scale of UTMOS22 never held bdl and does not change.

## 3. The reference without bdl (measured, 07:55 UTC)

`ear.py --ref nobdl` (files `ear-ref-nobdl.npz`, `ear-scale-nobdl.json`, made by `ear/scripts/makeref_nobdl.py`). The default of `ear.py` did not change. The script gave the old calibration values again to 4 digits, so the method is the same.
The PCA axes are the old ones; bdl was one of about 15 systems in their fit (not removed; I expect a very small effect, not tested).

**What changes for bdl** (x 1.00 = live voices, T20, n = 20):

| his recording | near6 | near9 | fault7 | UTMOS22 | ear |
|---|---|---|---|---|---|
| old reference | 0.20 | 0.42 | -0.32 | -0.33 | -0.01 |
| without bdl | 0.27 | 0.44 | -0.44 | -0.33 | -0.01 |

- The reference gave him only 0.07 (near6) and 0.02 (near9). The mean does not change. So the forecast "10 to 20 points too low because he is in the reference" is not correct. His low values have another cause: he is a clear US speaker.
- **fault7** still calls him very clean (-0.44 +- 0.07) when it never saw him. The old detector was harder on WORLD copies of him (0.46 against 0.22 now), probably because it had seen WORLD copies of him as faults (inferred).
- **UTMOS22** cannot be changed by us. On the same 20 sentences he is equal to the mean of six other ARCTIC speakers (difference -0.01 +- 0.04). The spread between speakers is large: rms -0.59, clb -0.52, slt -0.49, aew -0.43, **bdl -0.33**, lnh -0.17, jmk +0.27.
  So no favour for bdl, but an absolute limit depends on the speaker. The gate uses the value minus his own recording.

**The order stays: YES, by the rule** (12 sentences of the attack, each pair more than 2 paired SE; the same with both references):
Kokoro 0.11 < real speakers -0.04 to 0.46 (bdl, rxr, awb, gka, slp) < live man 1.05, live woman 1.08 < eSpeak NG 2.03. (Kokoro is between the real speakers.) File: `second-man.json`.

## 4. Baselines on T20 (measured, n = 20, mean +- SE, reference without bdl)

| system | near6 | near9 | fault7 | UTMOS22 | ear | gate |
|---|---|---|---|---|---|---|
| recording | 0.27 +- 0.03 | 0.44 +- 0.03 | -0.44 +- 0.07 | -0.33 +- 0.04 | -0.01 +- 0.02 | |
| WORLD unchanged | 0.30 +- 0.03 | 0.45 +- 0.03 | 0.22 +- 0.08 | 0.81 +- 0.13 | 0.45 +- 0.04 | PASS |
| 30 Hz ring modulator | 0.25 +- 0.03 | 0.46 +- 0.03 | 0.01 +- 0.08 | 1.84 +- 0.08 | 0.64 +- 0.03 | FAIL |
| constant pitch (WORLD) | 0.30 +- 0.03 | 0.48 +- 0.03 | 0.61 +- 0.08 | 1.25 +- 0.12 | 0.66 +- 0.04 | FAIL |
| constant pitch + ring modulator | 0.29 +- 0.03 | 0.50 +- 0.03 | 0.63 +- 0.08 | 2.83 +- 0.12 | 1.06 +- 0.04 | FAIL |
| live man from text | 1.06 +- 0.03 | 1.25 +- 0.04 | 0.84 +- 0.07 | 1.04 +- 0.08 | 1.05 +- 0.04 | FAIL |
| planner: our rules at the recorded times and pitch | 1.05 +- 0.03 | 1.21 +- 0.04 | 0.78 +- 0.06 | 1.66 +- 0.11 | 1.17 +- 0.04 | FAIL |

- The planner is **worse** than the live man: +0.12 +- 0.03, all of it in UTMOS22 (+0.62 +- 0.08).
- **Two different "planners" are in the records.** The one here is condition B of `tools/ceiling.mjs` (`planB`; 113 +- 6 in the plan). The number 143 is another one: the mouth of the planner with sources FITTED to the recording. For a controller that gives the mouth and the source, the one here is the correct comparison.
- With the old reference the mean values differ by 0.05 or less (`baselines.json` holds both).
- Sounds: `/home/user/wt-diff-dl/gate/base/`. Made by `baselines.mjs` (engine of master 21c5655ff; sample for sample equal to the older live man on two sentences) and `controls.py`.

## 5. The gate

Value minus the recording of the same sentence, mean of T20. **All four must hold.**

| part | limit | set by | WORLD | ring | constant pitch | live man |
|---|---|---|---|---|---|---|
| near6 | **0.41** | middle of WORLD and live man | 0.03 | -0.02 | 0.02 | **0.79** |
| near9 | **0.41** | middle of WORLD and live man | 0.01 | 0.02 | 0.04 | **0.81** |
| fault7 | **0.86** | middle of WORLD and constant pitch | 0.66 | 0.46 | **1.05** | **1.28** |
| UTMOS22 | **1.36** | middle of WORLD and constant pitch | 1.14 | **2.17** | **1.58** | **1.37** |

PASS: all four under the limit, also with +1.73 SE. FAIL: one mean over its limit. Else NOT SURE. A system exactly at all limits has `ear` = 0.75 on T20.

**Accepted by the rule of section 2.** The same limits, not changed, on two more men that are not in the reference:

| | WORLD | ring | constant pitch |
|---|---|---|---|
| rxr, 12 other sentences | PASS | FAIL | FAIL |
| jmk, T20 sentences (added after the rule; he set a part of the zero of the scale) | PASS | FAIL | FAIL |

**How sure with 20 sentences** (bootstrap over sentences):
- Both controls, both together, the live man and the planner: FAIL in 100 % of the draws, also on rxr and jmk (controls).
- WORLD: all means are under the limits in 100 % of 10,000 draws when the limits are made again in each draw; with fixed limits 97.5 %. But the strict word PASS comes in only 59 %, and NOT SURE in 39 %. WORLD of bdl is near the UTMOS22 limit (1.14 +- 0.11 against 1.36).
- So 20 sentences are enough to say "this is a dalek or a monotone voice", but not always to say PASS for a voice as good as WORLD. For a PASS in 9 of 10 tests, a system must be about 0.3 under the UTMOS22 limit, 0.1 to 0.2 under fault7, and 0.1 under near6 and near9.
- Against the goal of section 2 (95 %): reached for FAIL of both controls and for "WORLD is not FAIL"; **not reached** for the strict PASS of WORLD (59 %).
- The bootstrap covers the choice of sentences only. It does not cover other faults, other men or the owner's ears. The best SE for the final test needs the 40 sentences of the plan.

**Weaker faults** (`doses.py`, limits not changed): ring modulator mixed at 25 %: FAIL (UTMOS22 +1.64), although its mean `ear` (0.44) equals WORLD. Mixed at 50 %, which is a full 30 Hz tremolo: FAIL (+5.65).
Pitch movement at 25 %: FAIL, but only just (90 % of the draws). **Pitch movement at 50 %: NOT SURE. The gate does not see half of the pitch movement.** Give the pitch range as a separate number.

**Weak points**
1. Only UTMOS22 sees the ring modulator; fault7 calls it cleaner than WORLD (0.46 against 0.66). If a training uses UTMOS22 as its loss, the gate has no protection against this fault. Do not put UTMOS22 or fault7 in a loss.
2. The words are not checked.
3. The limits come from one man (bdl). The constant pitch control is made with WORLD, so it holds the fault of WORLD too.
4. No person listened.

## 6. Can our engine pass? (measured after the limits; ten OLD sentences a0001 to a0011, each a COPY of the recording)

| copy | near6 | near9 | fault7 | UTMOS22 | result |
|---|---|---|---|---|---|
| a-long (749 steps, training copy) | 0.12 | 0.06 | 0.77 +- 0.07 | **1.48** +- 0.17 | FAIL |
| b-long (free area function) | 0.08 | 0.04 | 0.61 +- 0.06 | 1.29 +- 0.16 | NOT SURE |
| td-a-long (live time-domain tract) | 0.23 | 0.14 | **1.09** +- 0.05 | **1.88** +- 0.17 | FAIL |
| td-a-ph1 (one target for each phone, live tract) | 0.23 | 0.14 | **1.00** +- 0.05 | **1.69** +- 0.13 | FAIL |
| WORLD | 0.02 | 0.01 | 0.67 | 0.95 | PASS |

**Our best copies through the live tract FAIL this gate today.** Near6 and near9 pass easily; fault7 and UTMOS22 do not. A controller, also a perfect one, cannot pass before the loss of the live tract is repaired and the source is better.
So use the gate for the milestone, and use the paired differences (planner, live man, WORLD) for each step on the way. I did not make the limits softer after I saw this. Longer fits (2,250 steps) are not tested here.

## 7. Use

    nice -n 10 python3 /home/user/wt-gate/geckopeach/research/controller-20261223/gate/score.py <folder of T20 renders> [--json out.json]

About 30 s of CPU and 15 s to load for 20 sentences. Exit code 0 PASS, 1 FAIL, 2 NOT SURE, 3 sentences missing. `--sets <dir>` scores each sub-folder without the gate. Other files: `gate.py` (limits and bootstrap), `extra.py` (gate of a saved set),
`copies.json doses.json jmk.json spk.json second-man.json` (all values of each clip, first without bdl, then with the old reference).
