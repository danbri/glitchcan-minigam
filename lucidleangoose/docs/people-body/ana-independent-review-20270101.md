# Ana and Holosuite: independent review

1 January 2027. Reviewed at `bb3f2565`, with the stored results of rounds 1016 and 1020 added from `2ed402bc`. All new measurements used Chromium with SwiftShader (software WebGPU). No weights or code were changed.

## Result

The simulator and the muscle-only interface are real. The records are honest. The PPO policy does not balance: it is mainly a fixed muscle pattern that delays the fall. The hand-designed feedback recipe 201 does use its sensors, and is much better, but it also falls.

## Checks

| Check | Result |
| --- | --- |
| Force path, read in `mechanics-gpu.js`, `motor-gpu.js`, `ctrnn-gpu.js` | Muscle and passive moments enter joint rows only. The policy writes only 150 excitations. No hidden support force, pose servo or joint target was found in this path. |
| Lean 4.36.0, `lake build Render` | Pass. No `sorry` and no added axiom found by text search. The proofs cover clocks, bounds and addresses. They do not cover balance, and they do not verify the WGSL. |
| Round 980, six bodies, quiet | Mean hold 0.400 s, same as the record. All six fall at about 1.59 s. |
| Round 1012, six bodies, quiet | Mean hold 0.345 s, same as the record. All six fall at about 1.67 s. |
| No muscle drive, six bodies | Hold 0.054 s. Fall at about 0.61 s. |
| Recipe 201, six bodies, quiet | Mean hold 1.826 s, same as the record. All six fall between 2.94 s and 3.49 s. |
| Published viewer, round 1012 | Head pitch -93 degrees at 0.6 s. On the floor at 1.6 s. |

## The PPO policy does not correct its balance

`ana-balance-controls.mjs` gives a 5 N s push from 200 ms to 300 ms. It compares the live network with the recorded quiet commands (replay), and with the commands frozen at 200 ms (held). Values are the longest hold after the push, in seconds.

| Push | 980 live | 980 replay | 980 held | 201 live | 201 replay | 201 held |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| None | 0.242 | 0.242 | 0.254 | 1.700 | 1.700 | 0.304 |
| Forward | 0.283 | 0.279 | 0.292 | 1.287 | 0.442 | 0.275 |
| Backward | 0.146 | 0.146 | 0.142 | 0.625 | 0.508 | 0.258 |
| Right | 0.225 | 0.225 | 0.246 | 0.671 | 0.450 | 0.296 |
| Left | 0.242 | 0.242 | 0.254 | 0.771 | 0.571 | 0.304 |

For 980, frozen commands are as good as the live network, within about 20 ms. Round 1012 shows the same equality of live and replay, but its frozen commands are slightly worse. For 201, live feedback is better than replay in all four directions. These are single deterministic trials on one body.

## Movement cues have almost no effect

Round 1012, reference body, one cue at full level from reset. Between 0.1 s and 0.5 s the RMS change of the 150 commands was 0.0009 (walk), 0.0015 (dance), 0.0015 (run), 0.0021 (guard) and 0.0027 (rise). The largest joint change was 4.6 degrees. All fell between 1.64 s and 1.70 s. The movement buttons in the viewer are inputs, not skills. The project documents say this. The viewer does not make it clear.

## Why PPO makes slow progress

The first two items are measured. The causes are inference and need an ablation.

- Rounds after 980 are worse on the hold: 0.400 (980), 0.342 (1008), 0.345 (1012), 0.328 (1016), 0.315 (1020). The lesson level went up to 7 in the same period.
- Total practice at round 1020 is 626,040 decisions at 240 Hz. That is 43 minutes of simulated time, for 95,370 weights and 150 outputs. One update uses six explorers.
- Exploration is independent noise on each muscle on each tick (RMS 0.0068). Antagonist pairs and muscle groups are not explored together, and activation dynamics filter fast noise.
- Practice is quiet stance only, without pushes, and most windows end at about the time that balance is lost. A fixed pattern gets most of the reward.

## Faults found

1. Recipe 201 does not load on `bb3f2565`. `materialize()` stops with "Different source policy or recorder". The documented `RECIPE=` commands thus need an older checkout. In a scratch copy without the recorder version test, the source and final weight hashes still matched.
2. The viewer opens the latest round, not the best evaluated round. The latest round is currently worse on the selection score.
3. No GitHub workflow runs the Ana tests. Of 253 tests in the selected files, 12 failed in one shared process. In separate processes, 7 still failed: two in `ana-articulated`, two in `ana-cleanup`, one each in `ana-derived`, `ana-rise` and `ana-stretch`. Most use the older WASM controller, which `push.js` marks as deprecated. The `ana-derived` failure is a changed source hash for `suit-body.js`.
4. `llm-ci.yml` is recorded as a failure on each push examined, and the run examined has zero jobs.

## Recommended order of work

1. Stop PPO from round 1020. It moves away from the best hold.
2. Make the live, replay and held comparison a promotion gate. A policy must be better live than held, after pushes.
3. Start the next learner from recipe 201, not from 980. Learn the small set of feedback gains first.
4. Include pushes at random times, and windows that continue past the loss of balance.
5. Explore in muscle groups with noise that stays correlated for 50 to 100 ms. Use many more bodies for each update.
6. Open the best evaluated round in the viewer. Mark untrained movements as untrained.

## Limits

Body parameters are the project's estimates and were not compared with human data. Hardware WebGPU, the face, clothes, tissue and hands were not reviewed. The older Bin, Orchard and Dance controllers were not reviewed.
