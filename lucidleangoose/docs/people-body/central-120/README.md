# Ana · 120 central cells

[Holosuite](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?network=spectral) · [Controller pseudocode and reference frames](../ana-clock.md#controller-pseudocode) · [GitHub practice](https://github.com/danbri/glitchcan-minigam/actions/runs/52959475133)

The starting actor matches the deterministic expansion of the smaller direct-muscle round 24. The 25,200 earlier decisions predate expansion. One learner with seed 501 trained six bodies per round on level ground in still air. The four new rounds added 8,040 decisions, bringing the total to 33,240. The saved round 28 includes the actor, critic, optimizer moments and counters. The workflow pins the simulation and trainer to `d5f7a0f6e`. It restores the latest committed round from this directory.

## Paired quiet-stance evaluation

The two assessments used the same six held-out bodies with exploration off. Each trial covered about 1.4 seconds. The standing criterion requires one continuous second satisfying all load, posture, drift, speed and safety bounds. The ground criterion requires low hip and mass centre plus non-foot support. Digit load sums floor contact on both hands' digits, divided by body weight.

| Mean or count | [Expanded 24](assessment-24.json) | [28](assessment-28.json) |
| --- | ---: | ---: |
| Standing at end | 0/6 | 0/6 |
| Longest continuous stable interval | 63.82 ms | 64.51 ms |
| First exit from bounds | 16.65 ms | 16.65 ms |
| Ground criterion | 1.035 s | 1.035 s |
| Mean peak digit load | 0.296 BW | 0.334 BW |
| Command variation | 0.15235 | 0.15316 |
| Activation integral | 0.02194 | 0.02200 |

One body gained one tick of stance. Five of six had higher peak digit load. Keep expanded round 24 in the room. Continue learning from 28. Compare future candidates to the deployed baseline. This test says nothing about recovery, grip or walking.

All five checkpoints passed the revision and digest checks in `decodeLearner`. The first matched the deployed actor exactly. GitHub artifact 18328400811 has SHA-256 `f42e3efc6f89fcccc83bfda2611f77765c9c07c40c9a1ebc15a7d28a847c4825`.

## Continuation before the sensor expansion

[GitHub run 52960158406](https://github.com/danbri/glitchcan-minigam/actions/runs/52960158406)
restored round 28 and reached [round 44](assessment-44.json) with 65,400
decisions and 88 actor updates. All 17 checkpoint hashes and source revisions
verified. Mean longest stance was 64.51 ms and time to ground was 1.028 s.
All six fell. Mean peak digit load rose to 0.355 BW. Archive the optimizer
for reproducibility. Start the new sensor contract from the safer deployed
round 24. The earlier continuation directory is now historical.
