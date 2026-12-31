# Proprioceptive muscle policy

[One-time motif initialization after round 172](motifs.md) · [Paired measurements](motif-comparison.json)

[Inspect a live sensor](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?network=physical) · [Input units and frames](../ana-clock.md#reference-frames)

This learner starts with the deployed round 24 direct-muscle actor and 120 central cells. It adds 447 sensor channels with small nonzero input weights. The earlier 25,200 decisions predate those channels. The previous [round 44](../central-120/) increased peak digit load and reduced time to ground. It remains archived separately. Use this directory only for the 494-sensor model. Retain the actor, critic and both optimizer histories together.

## Signal checks before training

Run `npm run audit:ana-direct -- --landing` from lucidleangoose. Chromium with SwiftShader observed 32,184 new sensor values across six bodies and twelve steps. The maximum filtered error against the CPU calculation was 9.63 × 10⁻⁸. Reconstructing gravity moments from the SI link ledger gave a maximum absolute discrepancy of 2.91 × 10⁻⁶ N·m across 5,904 joint samples. The four mobile tissue coordinates all moved. Single ticks with lane reordering and grouped ticks agreed exactly. Maximum recurrent replay discrepancy over the landing trajectory was 6.38 × 10⁻⁷. Lean checked distinct coefficient addresses and row isolation for all 150 muscle pulses.

The filter comparison checks routing and numerical agreement. Only the gravity moments were independently reconstructed from the link ledger. Estimated inertial moments and specific force depend on the simulated motion. These tests establish no improvement in balance.

The same WebGPU audit also compared two copies of the reference body at reset, both with silent muscle commands. Fitting a 3 kg boot to the right foot changed the right knee gravity moment by +0.290224 N·m and its first filtered signal by +0.0241305. Both changes on the left knee were zero. This tests sided sensing in that initial posture. After motion begins both legs can respond to the load.

## First six-body PPO comparison

[Run 52962088943](https://github.com/danbri/glitchcan-minigam/actions/runs/52962088943) used the pinned simulation at `5838445d6`, seed 501, one learner and 6 bodies per round. Four rounds added 8,040 on-policy decisions, bringing the inherited count to 33,240. The artifact SHA-256 was `2e01e16951b66bd9d92fc05f430acc758868603aadb2fb80a9414d16e6ed76e7`. All five checkpoint digests and source revisions verified. The initial weights match Holosuite exactly. All 53,640 added sensor-to-central coefficients changed during training.

The assessment used the same six held-out bodies at both endpoints, with no exploration, shoves, wind or uneven ground. Each trial lasted about 1.4 seconds with both thigh and palm motion enabled. These comparisons cannot isolate the effect of the input change from the change in thigh mechanics.

| Measure | [New baseline](assessment-24.json) | [Round 28](assessment-28.json) |
| --- | ---: | ---: |
| Standing at end | 0/6 | 0/6 |
| Mean longest continuous stable interval | 59.66 ms | 58.96 ms |
| Mean time to ground | 1.031 s | 1.031 s |
| Mean peak digit load in body weights | 0.427 | 0.270 |
| Mean command variation | 0.15224 | 0.15273 |

One body lost one tick of stance and five were unchanged. Digit load fell on five bodies. Most of the difference came from a single landing. Keep the new baseline in Holosuite, save round 28 for continuation and inspect the common first loss of stability before extending the lesson. None of these measurements establish successful standing or recovery.

## Quiet stance curriculum

[Run 52967577191](https://github.com/danbri/glitchcan-minigam/actions/runs/52967577191) continued round 28 with the same six-body learner, actor, critic, optimizer moments and seed. [Round 44](stance-44.json) added 6,816 sampled decisions over 16 rounds. Mean longest continuous support rose from 59.66 to 65.21 ms relative to the round 24 default. Four bodies improved and two tied. All six reached the floor, on average after 1.054 s versus 1.031 s. Mean peak finger load dropped from 0.427 to 0.177 body weights. Pelvic spin still crossed the standing limit first. The actor remains at level zero.

The [trainer](../../../scripts/ana-direct-ppo.mjs) starts with 3 blocks of 24 physics samples and uses 71 complete transitions per body. Balance feedback covers rotation, motion, slip, support, alignment and impact. A matched run without exploration supplies a time-dependent baseline for each body. Only sampled muscle commands contribute to the policy gradient. No external support, joint commands or resets within trials. Increase the duration through 5, 8, 12, 16, 22 and 31 blocks when all six deterministic bodies meet the full standing criteria throughout the final half and average at least 0.7 on continuous balance quality. The one-second definition of standing stays unchanged.

The [workflow](../../../../.github/workflows/ana-direct.yml) compares every fourth round against the deployed actor on six fixed comparison bodies for at least 14 blocks. These repeated comparisons are for selection. They are not fresh generalization tests. At each batch boundary, retain the latest continuation and [publish](../../../scripts/ana-stance-results.mjs) qualifying improvements with the built room. The run count is bounded. A failed check stops the chain. Only this curriculum uses trainer revision c9a333533. The earlier central-120 experiment also reached a round numbered 44 and has a different sensor layout.
