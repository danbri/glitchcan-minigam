# Keeping the core during a lift

28 December 2026 · Follow-up to [independent finger control](ana-finger-policy.md)

**Keep the deployed Bin controller unchanged.** Contact was the most reliable continuation on the new cases for holding a lifted core. It still made fewer grasps than the deployed policy. Keep the starting Refine weights and [Contact checkpoint](rummage/checkpoints/ana-fingers-contact.pi) separate.

## Lessons

Each run continued from the same Refine policy and critic with a fresh optimiser and replay bank. Training seed 3891, 12 environments, 64 decisions per update, 80 PPO updates per run. The four runs total 245,760 decisions. All use the existing arm network, independent right digit commands, muscle allocator and 49-link solver. Only training and evaluation changed. The actor sees external and internal pressure separately. The judge alone knows which object is the core.

- **Control** continued the old reward. Brief opposition below the rim could earn 0.03 per frame plus contact credit and then lose 0.5 on a slip. The old hold bonus could also be earned above the rim without completing the app's lift.
- **Oppose** adds a one-time acquisition payment after four consecutive opposed samples for starts without a grip. It measures how evenly the thumb and fingers oppose each other on the core. Support credit saturates at twice the core's weight on the weaker side. Relative motion of the core in palm coordinates reduces that credit. A slip before a win costs 0.055, a later loss costs 0.55. The new reward also discourages wrist bends past 35° and internal pressure during a miss. Oppose keeps the old intermediate above-rim bonus and adds a separate strict hold bonus.
- **Precision** pays only the strict hold bonus. Exploration noise falls from 0.08 to 0.035 when both the thumb and a finger feel external pressure. The actor learning rate is halved. The same observation-dependent noise is used in the PPO probability ratio and its gradient.
- **Contact** uses Precision with the actor update restricted to the six external pressure inputs to the 64 hidden units, with a learning rate of 0.001. A byte comparison confirmed exactly these 384 weights changed. For identical observations with zero external pressure the resulting command is unchanged. Earlier contact may still alter later motion through the physical state.

The new lessons reduce miss replay probability from 35% to 15% and shorten practice episodes while allowing time after a win. These changes move training towards acquisition. Comparisons between lessons reflect the combined changes. Each used only one training seed.

## Standing starts

All four final checkpoints were evaluated on the same 24 cases, seeds 47001–47024. These were new to this series. The results informed the design of later lessons. No falls occurred during these Bin trials.

| Controller | Grips | 4 frames | Lifts | Kept | Empty squeeze | Wrist >45° | Thumb extension | Mismatch | Reach | Wrist acceleration |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Deployed | 14 | 9 | 2 | 2 | 17.15% | 3.7% | 17.7% | 0.22 | 0.582 m | 4.58 m/s² |
| Start | 9 | 5 | 3 | 3 | 0.00% | 7.6% | 7.0% | 0.21 | 0.580 m | 5.01 m/s² |
| Control | 6 | 1 | 0 | 0 | 0.00% | 7.5% | 1.0% | 0.36 | 0.566 m | 5.17 m/s² |
| Oppose | 9 | 6 | 3 | 0 | 0.02% | 8.0% | 16.1% | 0.35 | 0.582 m | 5.04 m/s² |
| Precision | 11 | 8 | 3 | 1 | 0.02% | 6.8% | 9.8% | 0.16 | 0.577 m | 5.05 m/s² |
| Contact | 7 | 5 | 3 | 2 | 1.19% | 6.2% | 12.6% | 0.22 | 0.585 m | 4.96 m/s² |

Grip means any opposing thumb and finger pressure verified by the solver on the core. The next column requires four consecutive 30 Hz samples. Kept requires the first app win followed by 90 uninterrupted opposed samples at or above the rim. Empty squeeze is the fraction of frames above 20 N internal pressure with no grip and the wrist over 21 cm from the core. Mismatch counts fingers per frame with disproportionate curl using the previous screening rule. Lower pressure alone does not establish a natural hand.

In Oppose, seeds 47010, 47011 and 47023 lost opposing contact 63, 32 and 4 ticks after the win. The core was still 305, 187 and 188 mm above the rim respectively. The evaluator now records the first failed sample even if the hand later recovers. Replaying the starting policy with this instrumentation preserved all previous scores on these cases.

On the previous 24 cases, Contact kept one of two lifts and Start kept neither of its two. Across the combined 48 trials both controllers kept three of five lifts. Contact had 17 grips versus 19 for Start. The deployed network made 32 grips and kept four of seven lifts. Contact reduced heavy empty squeezing to 0.6% of samples compared with 19.7% for the deployed controller. Start had none on either set. There is no consistent advantage over Start.

The shared actor check ran Bin, Orchard, Dance, Run, Box and Breakfall for 180 frames each. The five non-Bin activities retained their previous numerical results. This comparison does not test rendering or prove visual naturalness.

[Per-case results, checkpoint hashes and failure reasons](rummage/checkpoints/ana-lift.json) include the separate eight-case validation totals. The training logs distinguish fresh starts, approach states, starts holding the core and recovery starts. For example, Contact recorded 15 strict holds from 42 starts already holding it, four from 111 fresh starts and none from 42 recovery starts. Counts include ongoing starts and exploratory actions. They cannot substitute for evaluation from standing.

For the next round, keep the approach fixed and collect pre-slip states from successful lifts. Compare finger loading and relative core motion in the half-second before loss with matched continuous holds. Recovery training still needs to produce retained lifts from a dropped core.

## Reproduction

Run from `lucidleangoose` with Rust, wasm32-unknown-unknown and Node. Use distinct new output directories. A gate rejection leaves all scores and checkpoints in place and returns a nonzero exit code. No candidate is deployed.

```sh
start=docs/people-body/rummage/checkpoints/ana-fingers-refine
PINCH=contact DEMONSTRATIONS=1 REFINE=1 bash scripts/ana-finger-ppo.sh /tmp/ana-contact 3891 80 "$start"
cargo test --locked --features hands --manifest-path rummage/Cargo.toml --bin finger_ppo --test hand_audit
export HAND_WASM=/tmp/ana-contact/fingers.wasm
export FINGER_POLICY=docs/people-body/rummage/checkpoints/ana-fingers-contact.pi
node scripts/ana-hand-skills.mjs
node scripts/ana-grip-eval.mjs lift docs/studies/rummage/people-policy.bin
```

For the other runs use `PINCH=0`, `PINCH=1` or `PINCH=precision`. For the original control the wrapper defaults to the older comparison set. Use the final command above with the trained file for the 24 lift cases. Unset `FINGER_POLICY` to check the deployed network.

## Rehearsal before a slip · 28 December

[GitHub run 52309114734](https://github.com/danbri/glitchcan-minigam/actions/runs/52309114734) trained 14 workers in seven pairs, starting from Contact with the arm network frozen. Each performed 320 × 768 decisions. Total 3,440,640. The seed for each pair was 5101–5107. The odd slot was the control. The even slot used PRE_SLIP=1. Same initial seed within pairs, although the replay choices change the subsequent random sequence. All 42 actor/critic pairs, evaluations and rejection reasons are on [ml/results](https://github.com/danbri/glitchcan-minigam/tree/4ecd003d/52309114734-ana-slip). The app keeps its current policy.

The extra bank takes a snapshot 4–15 ticks before losing an opposed grip, after at least four consecutive samples above the rim immediately before loss. The snapshot itself can be from just below the rim. Replay replaces up to half the ordinary post-miss replays when both banks are available. These starts are counted separately, pay no acquisition bonus and never seed further retries. Full simulator state includes tendon activation, object velocity and the arm network's belief. The judge can see core identity. The policy has no extra sensory inputs.

On 32 new standing starts per actor (58101–58132), averaged over training seeds, at update 320:

| Actor | Grips | Lifts | Kept | Empty squeeze | Wrist >45° | Reach | Wrist acceleration RMS |
|---|---:|---:|---:|---:|---:|---:|---:|
| App | 20 | 8 | 4 | 12.45% | 4.24% | 58.2 cm | 4.82 m/s² |
| Contact before training | 12 | 3 | 1 | 0.43% | 8.09% | 59.2 cm | 5.04 m/s² |
| Control | 12.00 | 2.43 | 1.00 | 0.16% | 8.12% | 58.7 cm | 5.02 m/s² |
| Before slip | 12.57 | 3.29 | 1.86 | 0.19% | 7.85% | 58.9 cm | 4.98 m/s² |

No falls. The late replay advantage did not repeat on the eight familiar validation cases (1 retained across seven replay workers versus 6 across controls) or at 80 or 160 updates on the new set. None of the 42 checkpoints cleared the screening criteria on the 32 cases. The local pair (seed 4481, 120 updates) kept 2/24 for control and 0/24 for replay on the existing lift set. Leave reserve seeds 69401–69448 untouched. Acquisition is already weak in the Contact starting network. The next comparison should target approach, prior to pressure, and keep reporting continuous retention from standing.

Run from lucidleangoose with bash scripts/ana-slip.sh /tmp/slot-1 1 45 and a separate directory for slot 2, or dispatch muscle-practice.yml with job ana-slip on wip/ana-anatomical-paths. Pass an even slot count up to 14. The training timeout does not include build or evaluation.
