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

The bin networks learned without the rule and were not changed. The same 300 practice cases (set Practice) for each cell. Run: https://github.com/danbri/glitchcan-minigam/actions/runs/51265880951.
Files: `rummage/ana/soft-end/`. The dance starts new with the rule, so it has no such test.

| Network, body sense | Wins: without | wrist | both arms | Wins under 3 mm, share: without | wrist | both arms | Wrist or forearm beyond 80 % (time): without | wrist | both arms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `ana-long3` (page), exact | 98.7 % | 98.3 % | 98.3 % | 85.1 % | 84.7 % | 87.8 % | 2.2 % | 0.0 % | 0.0 % |
| `ana-long3`, late | 96.7 % | 95.3 % | 95.0 % | 77.9 % | 76.2 % | 77.5 % | 2.1 % | 0.0 % | 0.1 % |
| `ana-clean`, exact | 97.7 % | 96.0 % | 96.7 % | 94.2 % | 95.8 % | 94.5 % | 3.9 % | 0.0 % | 0.0 % |
| `ana-clean`, late | 94.3 % | 94.7 % | 93.3 % | 91.5 % | 91.2 % | 93.2 % | 2.7 % | 0.0 % | 0.0 % |

She loses at most 1.7 points, and there are no falls. That is within chance for 300 cases. The hard sets (Place, All) were not in this test.

## The orchard teacher on this body

40 practice cases for each set, the teacher that turns the apple off, late sense. Wins (all under 3 mm), and time beyond 80 % of the range:

| Body and script | Practice, Low, High | Wrist or forearm | Shoulder or elbow |
|---|---|---|---|
| Rule only in the script | 32, 32, 36 | 0, 0, 0 % | 2, 0, 18 % |
| Rule only in the body, both arms | 30, 32, 33 | 16, 7, 21 % | 0, 1, 2 % |
| Both | 32, 33, 30 | 0, 0, 0 % | 0, 0, 3 % |

The body rule alone does not stop a controller that pushes hard toward the end: it makes the end soft, it does not choose a good pose. A good teacher and the cost of comfort are still needed.
The two together also solve the shoulder and elbow in the high set.

## Proposal

Use `SOFTEND=arm` as the body for all new practice, starting with the practice of the orchard. The live pages stay as they are. A network goes to a page with this body only after its own final test on it.
