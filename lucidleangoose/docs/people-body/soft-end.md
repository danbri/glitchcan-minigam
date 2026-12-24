# The soft end of the joint range

Proposal, 23 December 2026. Accepted by the coordinator on the same day: both arms, for all new practice. No live page uses it yet.

## Why

The orchard teacher held its wrist at the end of the range for up to 41 % of the time. One rule stopped this, with no loss of wins (`orchard-pick.md`). Real joints do something like it: tissue resists before the bone stops the movement. So the rule belongs in the body and not only in one script.

## The rule

| Part | From | Effect |
|---|---|---|
| Muscle torque toward the end | 70 % of the range | falls in a straight line, zero at 100 % |
| Tissue pulls back | 60 % of the range | 5 N m for a full range at forearm and wrist, 20 N m at shoulder and elbow |

The range is counted from the resting angle. The numbers are my choice and not from a source. The teacher is stricter: its torque fades from 0 to 70 %.

Body 2 has no wrist joint on the left, so the wrist part is only on the right. Code: `soft_end`, `fade` and `advance` in `rummage/src/d3/world.rs`.

## The body version is in the network file

| Version | Name in `body.rs` | Body |
|---|---|---|
| 0 | `HARD_END` | as before; a file without a version means this one |
| 1 | `SOFT_END` | the rule above for forearm, wrist, both shoulders and both elbows |

- The network file starts with the word BODY and the version (`Net::save`, `Net::load`). In a policy of the bin or the orchard the main network carries it. Files for version 0 do not change by one byte.
- `Brain::act` compares the version of the network with the version of the body at each step and stops the program on a difference. An unknown version stops too.
- Tests take the body from the file (`exam3`, `honest3`, `chance3`, `state3`, `same3`: `ana().with(pi.body())`, or `bodies_on(pi.body())`). The WebAssembly does the same when it gets a network or a new person;
  `bin_body()` tells the page the version. Other test programs use the hard body, so they stop with a new network until they do the same.
- Only practice and lessons can change the body: `BODY=soft` or `BODY=hard`. Without it the body of the start network stays. The log says it.
- The dance has its own network calls. It must call `agree(&net, &model)` at each new dance, build its people with `bodies_on(net.body)` or `.with(net.body)`, and set `net.body = practice_body(net.body)` in the practice.
- An old program that gets a new file stops: it reads the word BODY as a number of layers.

Checks: `body3 checkpoints/ana-long3.pi` (13 lines or more, all ok) and `same3 checkpoints/ana-start.pi` (43094cee32f5e0f1, 75320cbb6b1b6a7d, 4fb9e12fc263978c: bit-identical with hard ends).

The test below was made with an environment variable (`SOFTEND`, commit f7600e89), which is gone. The rule of the wrist alone has no version.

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

## Decision

Version 1 is the body for all new practice, starting with the orchard. The comfort cost stays. The live pages stay on version 0. A network goes to a page only after its final test on the body that the page has.
High apples: 30 of 40 wins is an accepted price for a good posture. An apple that needs an extreme pose is one that she should leave or reach with a step, later.
