# The gate: a safe measure and baselines for the controller (started 07:30 UTC, 2026-12-23)

## 1. T20, the test sentences

File: `../t20.txt` (20 ids, one for each line). Copy: `/home/user/wt-diff-dl/t20.txt`. Script: `pick_t20.py`.

- Source: bdl400 (620 aligned sentences of CMU ARCTIC `bdl`, a0001 to b0148). 483 are at most 3.4 s long.
- Removed: the first 200 usable sentences and the four test sentences of `joint.py`; the last 8 usable sentences (b0141 to b0148), because the two running trainings use them to choose the best pass.
- Removed: each sentence whose number is in a file of `geckopeach/` or `docs/geckopeach*` on master or on a `wip/geckopeach*` branch (also when an older test used only its TEXT). 49 sentences stay.
- T20 = the 20 highest ids of these 49: b0004 to b0131. No sentence after b0148 is used.
- **Do not train on T20.** The controller must also leave out these 20 sentences from its choice set.
