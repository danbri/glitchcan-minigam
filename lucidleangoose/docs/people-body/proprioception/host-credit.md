# What is PPO rewarding on the Pixelbook?

On 1 January 2027 the learner resumed from 1008. The [first four rounds](stance-1012.json) kept the original gate. The [next four](stance-1016.json) added continuous hold credit and let a short exercise count an uninterrupted middle hold. The [following four](stance-1020.json) continued at 8 blocks. All use 6 paired bodies per update.

## Check for a conflict between practice and assessment

The same six deterministic assessment trajectories can be cut at 6, 8 or 14 blocks. An 8-block window is about 0.8 s on the reference body. Evaluate discounted reward at each horizon and compare the longest uninterrupted hold. Round 980 holds 400 ms on average. Round 1020 holds 315 ms. At 8 blocks, 980 earns 0.61785 against 0.60272. At 14 blocks the ranking reverses to 0.64124 against 0.65187. The posture and pressure feedback contribution increases from 0.14894 to 0.17678. The sustained support contribution falls from 0.06801 to 0.04950. The shared promotion score still prefers 980.

Before looking at 1024 and 1028, test one alternative on the same recordings. Retain one quarter of the auxiliary feedback bonus, counting the other terms in full. Check whether this prefers longer holds on both 8 and 14 blocks. Report exceptions. Keep training and promotion rules fixed throughout 1013–1028. Rescoring cannot establish how a new training run would respond.

## Replay

Use the local run directory containing the original learner and tape directories. Run from lucidleangoose with the same recorder sources. The audit checks the assignment, tape digest, body clock, activations, recurrent outputs and innovation stream. It performs no update. Only post-foundation rounds recorded with the revised reward are comparable here.

```sh
node scripts/ana-host-credit.mjs "$RUN" 1013 1028
node scripts/ana-host-credit.mjs --assessment "$RUN" docs/people-body/proprioception/deployed.json "$RUN/learner/round-1016.json" "$RUN/learner/round-1020.json" "$RUN/learner/round-1024.json" "$RUN/learner/round-1028.json"
```

Each training comparison uses the actor before its update. A win is a positive difference in discounted return from the start, explorer minus deterministic control. Opposite signs count decisions where the paired advantage and the observed difference in remaining discounted rewards disagree. These estimates use different horizons and baselines. A disagreement alone cannot identify a faulty gradient. The mean-command calculation prices the recorded neural means with the same observed history. The earlier sampled commands still affect that history.

## Outcome through 1028

The Intel gen-9 hardware run used trainer `bb3f2565628891adb2dd908ca8b70157adb57259`, seed 501 and the single learner continued from 1012. These 16 updates used 96 explorers and 96 deterministic controls, adding 18,048 scored training decisions. Including rounds 1009–1012 gives 21,480 new decisions and 635,208 cumulative. All six controls passed the revised short task in 1013. None passed the 8-block exercise in the remaining rounds. The initial 16-round command on the old schedule ended after four updates to switch at 1012. The recorder finished the 1012 assessment after the stop signal. Replaying that completed tape through the pinned measurement function recovered the assessment without another update.

The [quiet measurements](host-comparisons.csv) use the same six bodies and no exploration. The hold column is the mean of the six longest uninterrupted holds. An assessment cut at 14 blocks covers about 1.4 seconds. Scores used for promotion are separate from the discounted training returns below. No actor finished the comparison standing.

| Actor | Hold (ms) | Promotion score | 8 blocks | 8 blocks, quarter feedback | 14 blocks | 14 blocks, quarter feedback |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 980 | 399.6 | 1.58957 | .61785 | .52484 | .64124 | .52953 |
| [1016](stance-1016.json) | 328.1 | 1.55758 | .60108 | .49342 | .64765 | .51795 |
| [1020](stance-1020.json) | 314.9 | 1.55498 | .60272 | .49294 | .65187 | .51928 |
| [1024](stance-1024.json) | 310.8 | 1.54871 | .60428 | .49331 | .64927 | .51726 |
| [1028](stance-1028.json) | 324.7 | 1.55643 | .60899 | .49899 | .64822 | .51809 |

Compare the ten possible actor pairs by mean hold duration. At 8 blocks, reducing the auxiliary bonus to a quarter reduced reversals from 4 to 2. At 14 blocks they fell from 9 to 3. The smaller bonus correctly preferred 980 over both later checkpoints at both horizons. At 8 blocks it still preferred 1024 over 1020 and 1028 over 1016. At 14 blocks it preferred 1020 over 1016 and 1028, and 1028 over 1016. Both later checkpoints came from the same training sequence and test bodies. Small differences are descriptive. Hold time is only one part of a useful score.

Across [96 paired trials](host-credit.jsonl), 57 explorers held longer than their control. None had higher discounted total return. The mean difference was −0.04225. Command variation contributed −0.01886, auxiliary feedback −0.01533, balance quality −0.00795, spin −0.00087, activation −0.00011 and support +0.00086. The head and digit impact penalties were zero over these short windows. Removing the variation penalty alone would give 10 wins. Pricing the recorded pre-noise command means instead would give one win. Feedback through the history persists even when pricing those means.

The advantage difference and the observed difference in remaining return disagreed in sign on 6,262 of 18,048 decisions. The sample as a whole can lose while individual actions have positive credit. The raw return comparison does not establish that PPO applied the wrong gradient.

**Next comparison.** Keep 980 as the best evaluated reference, and the complete 1028 state for continuation. Compare a smaller auxiliary bonus on fresh on-policy recordings. Include a live versus replayed command test after shoves as in the [independent review](../ana-independent-review-20270101.md). A higher lesson level or a better training objective alone does not show recovery. The 201 recipe remains an experimental intervention with a different weight history.
