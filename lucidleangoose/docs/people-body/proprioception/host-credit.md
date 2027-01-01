# What is PPO rewarding on the Pixelbook?

On 1 January 2027 the learner resumed from 1008. The [first four rounds](stance-1012.json) kept the original gate. The [next four](stance-1016.json) added continuous hold credit and let a short exercise count an uninterrupted middle hold. The [following four](stance-1020.json) continued at 8 blocks. All use 6 paired bodies per update.

## Check for a conflict between practice and assessment

The same six deterministic assessment trajectories can be cut at 6, 8 or 14 blocks. An 8-block window is about 0.8 s on the reference body. Evaluate discounted reward at each horizon and compare the longest uninterrupted hold. Round 980 holds 400 ms on average. Round 1020 holds 315 ms. At 8 blocks, 980 earns 0.61785 against 0.60272. At 14 blocks the ranking reverses to 0.64124 against 0.65187. The posture and pressure feedback contribution increases from 0.14894 to 0.17678. The sustained support contribution falls from 0.06801 to 0.04950. The shared promotion score still prefers 980.

Before looking at 1024 and 1028, test one alternative on the same recordings. Retain one quarter of the auxiliary feedback bonus, counting the other terms in full. Check whether this prefers longer holds on both 8 and 14 blocks. Report exceptions. Keep training and promotion rules fixed throughout 1013–1028. Rescoring cannot establish how a new training run would respond.

## Replay

Use the local run directory containing the original learner and tape directories. Run from lucidleangoose with the same recorder sources. The audit checks the assignment, tape digest, body clock, activations, recurrent outputs and innovation stream. It performs no update. Only post-foundation rounds recorded with the revised reward are comparable here.

```sh
node scripts/ana-host-credit.mjs "$RUN" 1013 1020
node scripts/ana-host-credit.mjs --assessment "$RUN" docs/people-body/proprioception/deployed.json "$RUN/learner/round-1016.json" "$RUN/learner/round-1020.json"
```

Each training comparison uses the actor before its update. A win is a positive difference in discounted return from the start, explorer minus deterministic control. Opposite signs count decisions where the paired advantage and the observed difference in remaining discounted rewards disagree. These estimates use different horizons and baselines. A disagreement alone cannot identify a faulty gradient. The mean-command calculation prices the recorded neural means with the same observed history. The earlier sampled commands still affect that history.
