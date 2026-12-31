# Ana direct PPO · quiet stance

One seed (501), six bodies, one actor and critic. The first four rounds ran locally.
[GitHub practice](https://github.com/danbri/glitchcan-minigam/actions/runs/52952900225)
continued that exact checkpoint through round 20 (17,160 decisions).
Each trial began upright without a shove on level ground.
The table shows means over the six matched evaluation bodies without exploration.

| Round | Longest continuous stance | Time until grounded | Peak digit load in body weights | Still standing |
| --- | ---: | ---: | ---: | ---: |
| 0 | 62.4 ms | 1.059 s | 0.149 | 0/6 |
| 4 | 63.1 ms | 1.061 s | 0.164 | 0/6 |
| 20 | 64.5 ms | 1.032 s | 0.329 | 0/6 |
| 24 | 63.8 ms | 1.037 s | 0.329 | 0/6 |

The hold duration counts only samples passing the full stance criteria. It is
independent of cue latency. No actor here has earned promotion.

Through round 20, training stopped at 144 ticks, well before a typical
landing. Assessments used 336 ticks. For subsequent training the runner
also records 336 ticks to include the existing contact penalties. Only the
runner duration changed in source and scripts between 484afc6a6 and
fd659512c0edac6c9ce284f4dc6741d1f633b192. The round 20 checkpoint
was re-encoded for that revision with identical weights, optimizer moments,
seed and counters. The original is in commit fd659512c.

[Four longer rounds](https://github.com/danbri/glitchcan-minigam/actions/runs/52953932498)
continued through round 24 (25,200 decisions). The same six test bodies
reproduced the round 20 baseline. The longer horizon did not resolve the
high digit load. Keep the original hold criteria and inspect early spin,
foot loading and excess impact before scaling up further. Repeated
comparisons on this cohort are for tuning. Use a fresh set for validation.

The smaller direct policy is archived. [Expansion](../../../scripts/ana-expand.mjs)
uses round 24 to initialize 120 central cells, retaining existing direct muscle
weights, critic and Adam history. The [new trainer](../../../scripts/ana-direct-ppo.mjs)
continues from the separate central-120 directory.
