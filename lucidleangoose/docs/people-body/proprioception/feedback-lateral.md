# Sideways lean and yaw feedback for Ana

Status: **first standing result in development trials; held-out test running.**

[CMA-ES on 20 gains](feedback-cma.md#what-ends-the-hold) showed that pelvis yaw and a sideways trunk lean end the holds, and that no gain used either signal. This experiment adds them.

- [Connections](../../../scripts/ana-feedback-lateral.mjs): four more central cells (51, 49, 33, 8) carry the trunk roll sensor, the side-bend rate, a yaw signal from the two hip rotation rates, and the trunk twist rate. Eight gains connect them, and the sideways speed and offset, to the trunk side muscles and hip muscles. These four cells lose their earlier connections.
- [Search](../../../scripts/ana-feedback-lateral-search.mjs): CMA-ES on all 28 gains from recipe CMA-ES 2. The score is the longest hold, half of the total time inside the stance limits and half of a smooth stance measure, minus a small cost for head impact. There is no separate reward for a late fall.
- Practice: three quiet bodies and three pushes of 2 to 5 N s, new in each generation.

Only muscle excitations reach the body. The live page and the PPO learner do not use this.

## Probe

One gain at a time, added to CMA-ES 2, on one set of six bodies for 4 s ([log](cma/lateral-probe.txt)). `tilt` (trunk roll sensor to the trunk side muscles) at -0.16 raised the mean hold from 1.09 to 3.10 s, with no falls. With the opposite sign the hold was 0.69 s. No other single gain gave more than 1.32 s.

Six combinations, 10 s, two other sets of conditions ([log](cma/lateral-combo.txt)). Two of them kept 12 of 12 bodies in the strict stance at 10 s: `tilt` with `tiltRate`, and [stand-1](feedback-stand-1.json) with six new gains. `tilt` at -0.28, and `tilt` at -0.10 with rate and yaw, fell in 12 of 12. So the working range of this gain is narrow. The sets share the reference body, and the choice was made on them, so they are development results only.

## Held-out protocol

Written before the test. Recipe stand-1 against CMA-ES 2 with [ana-stand-evaluate.mjs](../../../scripts/ana-stand-evaluate.mjs).

1. Primary: 24 new varied bodies (conditions 930001 to 930004, no reference body), 10 s, half of them pushed with 2 to 5 N s. Count falls and bodies inside the strict stance at the end.
2. Six more bodies for 30 s.
3. Pushes of 5, 7, 9 and 12 N s in six directions on the reference body, 4 s after the push.
4. Recompute the network from the recorded sensors. Every applied muscle command must match.
5. Live against replayed and frozen muscle commands, with the separate recorder of `ana-balance-controls.mjs`.
