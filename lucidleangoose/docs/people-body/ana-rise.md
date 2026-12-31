# Getting up and running Ana's motor on WebGPU

**29 December · Training stopped.** Read [the current WebGPU actor and momentum tests](ana-momentum.md) first. Earlier training and preview instructions below are historical.

Open the studio at `#ana?do=push&solver=walk&drill=rise`. Add `&compute=gpu` for GPU motor commands. A backward impulse at 0.6 s produces a real fall. The current example reaches a supported seat. Restart creates a new trial. The Breakfall drill keeps the older impact measurement in isolation.

## One body and a hierarchy of skills

Each actor owns one controller.wasm instance. The active locomotion Sim has 49 links, a free pelvis, 71 rotational axes, 142 antagonist excitation slots and additional finger tendon mechanics. Its Motor stores the tick, recent command and effort vectors and optional reaction and recovery state. The skills still have separate parameters. This is a shared motor with task policies, not a jointly trained neural network.

Previously a fall cleared the stepper and left the protective reflex to fade on the floor. After 1.5 seconds down, recovery now reads chest orientation, selects a front or back reference and mirrors the asymmetric leg effort. The learned residual in src/engine/ana/rise.json is a flat array of 45 numbers. Each of five rows adjusts duration, spine, hip, knee, ankle, shoulder, elbow, arm spread and leg asymmetry. Feedback requests muscle effort. Only the 240 Hz physics solver moves the body. Extension waits for support and standing hands control back to the balance reflex. A failed attempt can leave Ana sitting or still down.

## Practice and evidence

[rise3 on GitHub CPUs](https://github.com/danbri/glitchcan-minigam/actions/runs/52479295560) uses 12 independent searches of 115 minutes each from f05a8e5a8. Each generation compares 12 policies on identical copies of post-impact state including contacts and motor history. The cross-entropy search averages four elites. Validation ranks stable stands first. Results are saved for review without changing the live controller.

Start with nominal bodies. Require 0.3 s of sustained support on both feet with raised hips and torso, low speed and peak recovery head load below 600 N in three of four trials, then repeat on four fresh cases. After that gate, sample mass and strength within ±3%, trunk length within ±5 mm and other proportions within ±1% per new training case. Keep nominal validation cases. The head-load threshold is a simulation screen with no medical interpretation.

The following are from a separate 110-second local search with seed 1. Files in [rise](rise/) include the competence checkpoint, improvement history and per-trial data. Each test has six shoves in each of four directions. Height is mean peak centre-of-mass height during recovery. Standing requires one continuous second upright on both feet, another under the normal reflex and peak recovery head load below 600 N.

|Trial set|Height|Peak head load ≥600 N|Stable stands|
|---|---:|---:|---:|
|Reference|29.0 cm|2/24|0/24|
|Experimental, same falls|34.2 cm|2/24|0/24|
|Experimental, varied bodies and new falls|31.1 cm|3/24|0/24|

Evaluate the GitHub candidates on additional unseen seeds before promotion. If none can rise, inspect the trace for transfer of weight over the feet before extension. Training on more falls alone may leave the policy in a stable seated posture.

```sh
cargo build --locked --release --features hands --bin rise3 --manifest-path rummage/Cargo.toml
rummage/target/release/rise3 test start 7400000 24
rummage/target/release/rise3 test src/engine/ana/rise.json 7400000 24
rummage/target/release/rise3 test src/engine/ana/rise.json 7500000 24 varied
rummage/target/release/rise3 trace src/engine/ana/rise.json 0
```

## GPU boundary

The opt-in path supports walking, hills, walk-to-run and get-up practice. See rummage/src/d3/motor_frame.rs and src/engine/ana/motor-gpu.js. Rust supplies perception, planning, rhythm, reflex inputs and muscle capacity. One WebGPU workgroup per actor computes opposing commands, including sprint feedback and get-up interpolation. Rust consumes the returned excitations in the same muscle and contact solver. Other activities run on CPU. The renderer and SDF are unchanged. One readback per tick can slow a single actor. Batch independent actors to amortise dispatch.

```sh
bash scripts/build-ana-controller.sh
node tests/ana-rise.test.js
node scripts/ana-motor-webgpu.mjs
# On a machine with a hardware WebGPU adapter
node scripts/ana-motor-webgpu.mjs --hardware
```

Chromium SwiftShader completed 2,401 ticks per actor in five simultaneous simulations. For the first 2,400 ticks per actor the maximum absolute difference from Rust on the same input was 0.00000282 or less. The last tick ran without the reference. Both recovery trials ran on WebGPU from standing through impact and the attempt to stand. The backward shove ended seated and the forward shove ended still down. This checks command agreement along GPU-driven trajectories. It does not benchmark hardware or establish identical trajectories after long contact sequences.
