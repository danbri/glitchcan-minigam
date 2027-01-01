# Proprioceptive muscle policy

[Pixelbook training through 1028 and reward audit](host-credit.md) · [Independent review of live and replayed control](../ana-independent-review-20270101.md)

[Quiet stance review at rounds 980 and 1008](stance-review.md) · [Local sensory experiments and paired checks](feedback-search.md) · [Manual WebMCP trials](../webmcp-ctrnn-manual-mode.md)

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

The original [trainer](../../../scripts/ana-direct-ppo.mjs) started with 3 blocks of 24 physics samples and uses 71 complete transitions per body. Balance feedback covers rotation, motion, slip, support, alignment and impact. A matched run without exploration supplies a time-dependent baseline for each body. Only sampled muscle commands contribute to the policy gradient. No external support, joint commands or resets within trials. Increase the duration through 5, 8, 12, 16, 22 and 31 blocks when all six deterministic bodies meet the full standing criteria throughout the final half and average at least 0.7 on continuous balance quality. The one-second definition of standing stays unchanged.

The [workflow](../../../../.github/workflows/ana-direct.yml) compares every fourth round against the deployed actor on six fixed comparison bodies for at least 14 blocks. These repeated comparisons are for selection. They are not fresh generalization tests. At each batch boundary, retain the latest continuation and [publish](../../../scripts/ana-stance-results.mjs) qualifying improvements with the built room. The run count is bounded. A failed check stops the chain. This original schedule used trainer revision c9a333533 through round 236. The earlier central-120 experiment also reached a round numbered 44 and has a different sensor layout.

## Learning balance before locomotion

Round 236 is the handoff from the original schedule. Keep its actor, critic, both Adam histories, seed and decision count together. The three foundation exercises ask for 75, 100 and 125 ms of continuous support anywhere in the same three-block recording. Each requires both feet loaded at the end and mean balance quality of at least 0.67, 0.68 and 0.69 respectively on all six deterministic practice bodies. Reward uninterrupted balance and compare [discounted physical returns](../ana-clock.md#what-the-current-stance-learner-credits) between matched sampled and deterministic runs. No per-muscle targets. A fall still counts as a fall.

After foundations, require quality of at least 0.70 on each of six deterministic bodies. From round 1013 the 3, 4, 5, 6 and 8 block exercises accept one uninterrupted hold covering at least half the observed transitions anywhere in the trial, with both feet still carrying load and the other contact checks passing at the finish. The 10, 12, 14, 16, 19, 22, 26 and 31 block exercises still require support throughout the final half. The formal standing criterion remains a full second. The six comparison trials always use 14 blocks, even if practice advances within the batch.

### Local Chrome continuation, 1 January 2027

The round 1008 checkpoint matched the last file in GitHub run 53041099203, artifact 18361776519. Using the Pixelbook Intel gen-9 GPU, [1009–1012](stance-1012.json) added 3,432 training decisions. The old level 6 pass count was 0/24 controls. All 24 retained bilateral loading, reached quality 0.744–0.764 and held continuously for 332–354 ms. All had zero uninterrupted hold at the finish. Rotation exceeded the limit at the end of the longest hold in 22 cases. Re-scoring the same observations gives 24/24 short lesson passes. This is a change in the practice rule. It establishes no physical improvement.

End the first batch at 1012. Preserve both optimizers, critic, seed, actor, level and decision count. The [revised reward](../ana-clock.md) keeps building through each uninterrupted hold after foundations. A slip or failed standing check resets the bonus. The training reward can improve even when a lesson fails. Compare held-out physical performance on the same six bodies with the same score and impact checks as before.

To run locally, use the exact trainer revision pinned in `.github/workflows/ana-direct.yml` with a clean checkpoint directory containing the latest shared round. Check active jobs and the most recent artifact first. Use a fresh tape directory. Keep the regular Chrome recording tab open and never overlap learners. The host records six explorers, then their six controls using the same frozen weights. Only the parent updates weights after verifying both tapes. The learner saves every round and evaluates every four.

```sh
# From lucidleangoose, with RUN set to a fresh directory and the checkpoint in "$RUN/learner"
node scripts/ana-hardware-host.mjs "$RUN/tapes" 8141 2
# In a second terminal on ChromeOS
/opt/google/cros-containers/bin/garcon --client --url http://localhost:8141/
ANA_RECORD_DIR="$RUN/tapes" node scripts/ana-direct-ppo.mjs "$RUN/learner" 16
```

Keep the job files, tape hashes, adapter and learner log together. For publication the local run ID is `local-` followed by the final learner digest. A local result has no GitHub Actions run number. Check for a stale base and compare the evaluated actor before publishing. Send the recorder a STOP file only after the last assessment has been read.

The [promotion rule](../../../scripts/ana-stance-results.mjs) prioritizes more standing finishes and fewer falls. For ties, a positive gain in hold duration or either continuous quality measurement must also improve a combined score. The score adds hold seconds, full quality × 1.4, early quality × 0.3 and time to ground × 0.1, then subtracts effort × 0.3, variation × 0.02 and mean peak digit load × 0.01. There is no minimum gain. Reject increased mean head load, landing over 100 ms earlier or an increase in mean peak digit load above 0.5 body weights. These are engineering choices for stance, not injury thresholds.

Reviewing the comparisons through 236 recovered [round 64](assessment-64.json) from [run 52969410411](https://github.com/danbri/glitchcan-minigam/actions/runs/52969410411), artifact 18331532304, SHA-256 43fd5ba6746885878edcf29ce61033398d987afe349f23b602036ebd2b93beee. Its paired [results](stance-76.json) beat [round 44](assessment-44.json) by 0.00714 score units. One body gained one stable tick and five tied. Mean peak finger load and command variation increased slightly. All six fell. The continued learner and deployed actor are tracked separately. The archived actor digests cover the JSON object with kind and weights.

## Composable goals

In Holosuite open Motion → Intent mix. A caller can also use `studio.state.direct({walk:.8,left:.25,slow:.45,careful:.75})` and `studio.state.direct()` to release. Each request replaces the previous one. All 25 values default to zero on every body. They add unit-gain currents to central cells 96–120 (one-based) before the existing tanh and time integration. Each cell retains all its learned inputs, recurrent connections and readouts. The Network inspector shows the fixed incoming edges under Cues → Intent mix. There are still 494 physical sensors, 120 central cells and 150 muscle actuators.

No high-level response has been learned yet. Quiet practice rejects extra cues. Future lessons should require controlled weight shifts, one step and a stop, repeated walking, steering and speed changes, then running. Compare requests against absent and swapped cues on identical bodies and score actual displacement, stability and stopping. Do not reward the mere presence of a cue.

[The deployed learner](deployed.json) stores the exact training state of the selected actor, including its critic, random seed and optimizer moments. Each qualifying promotion replaces it in the same commit as the app weights. Git history retains the previous copy. Automatic practice reads only the rolling round file. This prevents both an accidental rewind and losing an intermediate winner when a GitHub artifact expires.

### Restart after round 268

[Round 268](stance-268.json) gained early balance quality over 64 but held for 63.13 ms versus 65.90 ms and hit the floor about 43 ms earlier. All six comparison bodies fell in both cases. The original [motif learner at 268](https://github.com/danbri/glitchcan-minigam/blob/89f2f19ed/lucidleangoose/docs/people-body/proprioception/round-268.json) is preserved at commit 89f2f19ed. Its state digest matches the uploaded artifact from run 52982649478.

After that batch, [restartStance](../../../scripts/ana-stance-restart.mjs) took the full deployed round 64 state, before motif seeding, into the short exercises. This is a single learner. The global round and decision counters continue from 268 and 135,480 for accounting and fresh trials. They do not count the ancestry of these weights. Their parent had 48,576 decisions. The restart record identifies both checkpoints. The first new practice round is 269.
