# The gate: a safe measure and baselines for the controller (started 07:30 UTC, 2026-12-23)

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
