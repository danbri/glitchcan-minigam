# The soft end of the joint range

Proposal, 23 December 2026. It is an option of the body and it is off. No live page uses it.

## Why

The orchard teacher held its wrist at the end of the range for up to 41 % of the time. One rule stopped this, with no loss of wins (`orchard-pick.md`). Real joints do something like it: tissue resists before the bone stops the movement. So the rule belongs in the body and not only in one script.

## The rule

| Part | From | Effect |
|---|---|---|
| Muscle torque toward the end | 70 % of the range | falls in a straight line, zero at 100 % |
| Tissue pulls back | 60 % of the range | 5 N m for a full range at forearm and wrist, 20 N m at shoulder and elbow |

The range is counted from the resting angle. The numbers are my choice and not from a source. The teacher is stricter: its torque fades from 0 to 70 %.

`SOFTEND=wrist`: right forearm and wrist. `SOFTEND=arm`: also both shoulders and elbows. Body 2 has no wrist joint on the left. Code: `advance` in `rummage/src/d3/world.rs`. Without the option the bin is bit-identical (`same3`).

## Test

The bin networks learned without the rule. Job `soft-end`, practice cases only. The first run was stopped to give its places to the dance; the dance starts new with this rule and needs no test. The bin part runs later. Result: not ready.
