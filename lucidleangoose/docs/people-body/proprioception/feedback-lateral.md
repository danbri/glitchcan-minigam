# Sideways lean and yaw feedback for Ana

Status: **in preparation**. The eight new gains are in a first probe. No search has started.

[CMA-ES on 20 gains](feedback-cma.md#what-ends-the-hold) showed that pelvis yaw and a sideways trunk lean end the holds, and that no gain used either signal. This experiment adds them.

- [Connections](../../../scripts/ana-feedback-lateral.mjs): four more central cells (51, 49, 33, 8) carry the trunk roll sensor, the side-bend rate, a yaw signal from the two hip rotation rates, and the trunk twist rate. Eight gains connect them, and the sideways speed and offset, to the trunk side muscles and hip muscles. These four cells lose their earlier connections.
- [Search](../../../scripts/ana-feedback-lateral-search.mjs): CMA-ES on all 28 gains from recipe CMA-ES 2. The score is the longest hold, half of the total time inside the stance limits and half of a smooth stance measure, minus a small cost for head impact. There is no separate reward for a late fall.
- Practice: three quiet bodies and three pushes of 2 to 5 N s, new in each generation.

Only muscle excitations reach the body. The live page and the PPO learner do not use this.
