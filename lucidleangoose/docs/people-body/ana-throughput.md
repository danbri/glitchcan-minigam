# Ana rollout throughput

## More bodies increase both throughput and latency on GitHub

[Run 52996542123](https://github.com/danbri/glitchcan-minigam/actions/runs/52996542123) used Chrome 159 with SwiftShader on a single four-vCPU AMD EPYC 9V74 runner. [Measured samples](captures/stance-throughput-336.json) use the frozen round 336 actor, quiet stance, three blocks per rollout and three repeats per batch size. The six-body case ran twice, bracketing the two larger sizes. Pooling both observations gives the six-body row below.

| Bodies per batch | Seconds per batch | Body-steps/s | Short rollouts/hour |
| ---: | ---: | ---: | ---: |
| 1 | 1.13 | 63.6 | 3,178 |
| 3 | 1.99 | 108.4 | 5,422 |
| 6 | 3.18 | 135.8 | 6,790 |
| 12 | 5.71 | 151.4 | 7,569 |
| 24 | 10.92 | 158.3 | 7,913 |

Relative to six bodies, twelve yielded 11.5% more steps per second and twenty-four yielded 16.5% more. A single 24-body batch took 3.43 times as long. The two six-body trials differed by 1.7% in throughput. This one-run comparison measures the short recording path. CPU model, active contacts, rollout duration and load from other jobs can shift the results.

## Paired practice

Each stance training round now submits **twelve bodies together**. Slots 0–5 explore. Slots 6–11 are deterministic controls matched by body parameters, terrain, task, seed and starting state. Each lane has its own physical state, neural history and recording ID. The six controls use zero exploration noise. They supply the baseline and curriculum checks. Only the six exploratory trajectories contribute actions to PPO. Each round still makes one shared update, with 426 training transitions on short rounds or 2,010 on long rounds. Evaluation uses six lanes in the same allocation.

The original benchmark used exploration in every lane. Its 5.71 seconds for twelve bodies versus an estimated 6.36 seconds for two six-body recordings suggests roughly 10% less collection time. Optimizer and evaluation time limit the overall savings. To check the actual pairings, run `node scripts/ana-paired-check.mjs`. This compares all decoded fields across sequential and paired collection at both horizons and verifies neural replay and exploration streams. Timings from that check include warm-up effects.

## Workload and units

Each environment contains an independent articulated body, contacts, local terrain, sensory state and muscle dynamics. The controller weights are shared. Each body advances once per model tick. The reference body uses 240 ticks per simulated second. Body variations slightly change that clock. Training can advance at any wall-clock rate.

A block records 24 ticks. A three-block rollout gives 72 observations and 71 usable transitions. The last observation supplies the physical successor of the final scored action. Throughput is the sum of body ticks divided by elapsed wall time. Divide this by 72 for short rollouts per second or roughly 240 for simulated reference-body seconds per second.

The benchmark uses the deployed policy and its exploration scale. It times resetting and instantiating bodies, running the WebGPU simulation, recording neural and physical data, transferring it through Chromium and decoding the tape in Node. It excludes browser setup, shader compilation, one warm-up block, PPO optimization, deterministic control rollouts, evaluation and publication. Rates here describe the recording stage only. The regular learner continues to pool six exploratory bodies per update.

## GPU allocation and transfer limits

The [mechanics solver](../../src/engine/ana/mechanics-gpu.js) reserves 109,248 float32 words per body in one scratch buffer. The [batch allocator](../../src/engine/ana/motor-gpu.js) checks the binding size before it builds the pipelines. A 128 MiB storage binding allows floor(134,217,728 / 436,992) = **307 bodies**. The current device request uses default limits. Larger requested limits, where supported, or separate buffers and dispatches can raise this ceiling.

Counting the requested buffers for the audited recorder gives 962,276 bytes per body plus 381,480 shared weight bytes. That is about 276 MiB for 300 bodies, excluding dynamic contact spill, shader and driver overhead, CPU-side allocations and rendering. These are allocation sizes, not a measurement of dedicated GPU memory. The tape alone transfers 164,544 bytes per body every 24 ticks, 47.1 MiB per block for 300 bodies before base64 expansion. A large VRAM budget says little about the throughput of this path. A dedicated GPU could benefit from keeping rollouts on device and transferring packed training data less frequently.

## Reproduction

Run from lucidleangoose with Node 24, dependencies installed and CHROMIUM set to the browser executable. The default mode requests a high-performance WebGPU adapter, rejects software adapters and runs in a desktop browser. Check the adapter identity in the result. The --software flag selects headless SwiftShader.

```sh
node scripts/ana-throughput.mjs --software --bodies=1,3,6,12,24,6 --blocks=3 --repeats=3
node scripts/ana-throughput.mjs --bodies=6,24,48,96,192,300 --blocks=3 --repeats=3
```

For longer trials use --blocks=14 and start with small batches. Each row reports measured seconds per repeat and aggregate rates. Repeat with representative loads before resizing the learner. Updating once per larger batch changes both gradient variance and the number of policy updates for the same amount of experience.
