# Running from contact and short motion forecasts

21 December 2026 · [Ana, fast](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/run.html?person=ana&pace=fast&v=2) · [Mira2, steady](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/run.html?person=mira2&pace=steady&v=2) · [Earlier controller](run.md)

Try **Easy → Fast → Easy**. Watch metres per second and flight time. The pace buttons change the runner’s request. **1×** changes playback only. Tap **Push** for a single backward 10 N·s shoulder impulse, then **Muscles on** to remove active drive. Restart restores it. Drag to orbit, pinch to zoom. Retry after GPU loss reloads the current runner and pace from rest. This standalone WebGPU study simulates one runner at a time on a level track.

## Running without an AI service

[Run Ana](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/run.html?person=ana&pace=fast&v=3) · [Run Mira2](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/run.html?person=mira2&pace=steady&v=3)

No API keys, model service or LLM credits are required. The [fitted coefficients and motion samples](../../src/engine/characters/run-policy.json) are compiled into run.js. WebGPU evaluates them locally on both bodies. Training also runs locally with NumPy and C++ and is optional. The costs are ordinary computation, power and initial file transfer.

The page limits connections to its own origin. The [offline test](../../scripts/heath-run-smoke.mjs) allows only five static GETs on startup and rejects any request during the run. Disconnect after the first step to test the hosted page. Reloading or retrying a lost device requires access to those files again.

For a cold start without internet, serve a local copy. With a checkout, run these commands from `lucidleangoose/` in Bash. The folder contains only the five runtime files, about 1 MB. No npm install or model download is needed.

```sh
track=$(mktemp -d)
cp docs/studies/picture-house/{run.html,run.js,gestures.css,gestures.js,heath-human-F.bin} "$track/"
python3 -m http.server 8765 --directory "$track" --bind 127.0.0.1
```

Open [the local track](http://127.0.0.1:8765/run.html?person=ana&pace=fast) on that computer in a WebGPU browser. The server only supplies files. See [character credits](heath-human.md) and [motion credits](#offline-evidence-and-reproduction) before redistribution.

## Where the movement comes from

The [solver](../../src/engine/characters/avbd-run.js) starts from rest with a free trunk, a separate head and ten limb segments. Each link carries its own mass, angular inertia and velocity. The feet supply all ground reaction. Gravity and the optional push are the other external inputs. Time since contact still shapes a hand-written reflex. Changing stance needs measured load on the opposite sole. The actor adjusts shortening requests at joints. No policy sets a link pose, translates the pelvis or schedules flight.

These are reduced adaptations of [three approaches](run.md#what-can-move-to-the-browser) for this particular sagittal rig. All weights were fitted locally.

* **MuscleMimic** inspired tracking short windows through recruitment. An offline cross-entropy search fits 22 coefficients for corrections to paired drives at hips, knees, ankles, shoulders and elbows. The head uses a separate neck reflex. Search penalises speed error, slip, impact, work, unwanted support and rotation as well as motion error. The actor is shared by the 74 and 110 kg bodies.
* **AMP** supplies an adversarial motion reward during fitting. Each generation a least-squares discriminator learns from real and mirrored capture transitions against current elite simulations. Inputs are six angles, their frame differences, quadratic products and bias, 91 features in all. It sees no name, mass or task. Ridge penalty 0.06. Reward weight 1.6 on max(0, 1 − (D − 1)²/4). The comparison uses the same search with weight zero. The discriminator stays offline.
* **CLoSD** inspired replanning from the achieved state. Every fourth physics tick the [WGSL planner](../../src/engine/characters/run-control.js) conditions a distribution over 60 measured windows on each side’s knee bend, thigh pitch, elbow bend, two rates, pace request and speed error. Three deterministic denoising evaluations use the empirical Gaussian mixture at noise levels ∞, 0.5 and 0.25. Forecasts at 67 and 133 ms enter recruitment with weights 0.65 and 0.35. This narrow planner accepts a pace cue. It has no text encoder, general movement generator or upstream checkpoints.

**On device.** WebGPU keeps the planner, fitted actor, activation, tendon force, AVBD state, load feedback and skinning on the GPU. The planner updates at 30 Hz and the actor and physics at 120 Hz of simulation time. Easy, Steady and Fast request 2.4, 2.65 and 2.9 m/s. Requests change by at most 0.0025 m/s per tick after launch. Known grip limits the request to 2.4 m/s in the low-friction test. Grip is supplied by the environment. The runner cannot estimate a slippery patch ahead.

The [page](../../scripts/heath-run.mjs) handles input, camera, submission and a 176-byte display readback at roughly 85 ms intervals. Two submissions at most can be outstanding, with up to six ticks per frame. A slow GPU slows simulated time. The UI reads centre-of-mass speed, displacement and last completed flight from the solver.

**Muscle limits.** Eleven opposing pairs apply equal and opposite moments through finite guides. At each 47 mm calf guide a filtered shortening request in [−0.60, 0.65] radians drives a contractile element in series with an elastic Achilles. Filter gain 0.32 per step. The implicit solve retains previous stretch via tension and projects the result to slack and force limits. Angular tendon stiffness 1450, contractile stiffness 1785 and damping 90 scale with mass / 80 kg. Other drives use reduced filtered impedance. These are models of joint actuation. Individual fibres, biarticular paths and tissue volumes remain open.

## What changed

[26 WebGPU trials](run-integrated.json) · [10 earlier trials](run-webgpu.json) · [Training and held-out comparison](run-training.json)

| Runner | Easy / steady / fast mean speed (m/s) | Steady flight | Steady peak force, earlier → current | Steady maximum loaded travel per tick |
| --- | --- | ---: | ---: | ---: |
| Ana | 2.499 / 2.697 / 2.820 | 61 ms | 3.66 → 2.32 BW | 0.349 mm |
| Mira2 | 2.542 / 2.695 / 2.877 | 66 ms | 2.90 → 2.33 BW | 0.135 mm |

BW denotes body weight. Speed and flight use seconds 2–10, peak combined sole force includes startup. Flight requires at least three ticks below 0.001 BW. Loaded travel compares a pad with itself on consecutive ticks above 20 N. It measures movement over one tick. Small movements can accumulate. Peak force changes include the new actuator, control and convergence changes together.

* All 16 intact trials finished 1,200 ticks. After startup there were no repeated landing sides or double support samples above 0.02 BW per foot. Maximum loaded travel across those trials was 0.841 mm per tick after startup and 4.033 mm including startup. Pin gap stayed below 0.142 mm and penetration below 0.113 mm. Relative neck excursion was 2.31–3.77°. Each trial had 299 changes of forecast on four-tick boundaries.
* Shoulder impulses of −10, +10 and −7 N·s were applied at ticks 360, 414 and 391 respectively. The last case used friction 0.74 instead of 0.88. State matched the corresponding unpushed trial exactly before the impulse. Within half a second peak forecast differences ranged from 0.045 to 0.458 rad and trunk differences from 0.015 to 0.037 rad. Final one-second speeds differed by less than 0.045 m/s from controls.
* A fixed 24 sweeps left excessive impulse error. The solver now checks whole-body momentum every eight sweeps from 24 to 128 and targets residuals below 0.04 N·s loaded and 0.0016 N·s unloaded. Steady trials averaged 24.83 and 24.29 sweeps. Across intact runs measured linear impulse error reached 0.040 N·s and 0.00171 N·s in flight. Unforced zero-load angular residual after startup reached 0.03431 N·m·s. Tolerances guide termination and are not guaranteed error bounds.

## Interventions and failures

| Change | Ana | Mira2 |
| --- | --- | --- |
| Replace both forecasts with the current pose | 50 ms flight, 2.721 m/s | 58 ms flight, 2.821 m/s |
| Remove the learned corrections, retain new tendon | 2.356 m/s | 2.368 m/s |
| Disable all drive from rest | Zero positive work, stopped at tick 31 | Zero positive work, stopped at tick 32 |
| Halve calf pull after 3 s | Lost support at tick 502 | Lost support at tick 492 |
| Remove calf pull after 3 s | Two repeated landing sides, 23 mm loaded travel in one tick | Lost support at tick 630 |

The sensor loop affects the stride. It still relies on the underlying reflex. The weak-calf runners initially **accelerate** as the ankle loses braking and the hip continues to drive. Failure cases can slide as much as 68 mm per tick. The support gate stops the simulation because only shoes have collision geometry.

The tendon stores up to 19.25 / 22.56 J per side. During loaded extension over seconds 4–10, decreases in stored energy total 135 / 230 J alongside 696 / 1,062 J of positive calf work across both legs. Decreasing spring energy alone cannot establish useful work. The backward Euler loss term alone totals 230 / 379 J over ten seconds. Net ankle work remains negative and positive hip work increased. The Easy → Fast → Easy test changes the cue at about 3 and 7 s. Earlier training gave Mira2 a 4.66 BW peak on reversal. Refinement lowered this to 3.80 BW, still high. Next measure spring loss under substepping, reduce excess hip work and test a previously unseen body and uneven ground before transferring this controller to a crowd.

## Offline evidence and reproduction

[Reference measurements](run-reference.json) use three short CMU straight runs at 30 Hz, 106 frames in all. Fit on 02_03 and 09_01. Reserve the entire 16_35 recording for evaluation. Knee and elbow observations are unsigned 3D bends in the capture and sagittal proxies in the solver. Thigh pitch is sagittal. See [source notes](motion-sources.md) and [extraction instructions with pinned BVH links](../../scripts/heath-run-reference.mjs). Bruce Hahne’s 2010 MotionBuilder conversion was used.

> The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

[Training](../../scripts/runner/train.py) uses a [double-precision CPU rollout](../../scripts/runner/rollout.cpp) with 24 sweeps. The browser uses adaptive float32 solves. Both training arms use seed 8179, 48 rounds of 48 candidates followed by 14 rounds of 36 with reversals and pushes. Use the same 90% refined / 10% initial coefficient blend in each arm, selected on CPU peak force and slip. [Evaluation](../../scripts/runner/compare.py) averages nearest mean squared distance in both directions between standardised 12-feature bilateral pose and delta samples including mirroring. Over two bodies and three speeds, seconds 2–10, the held-out distance fell from **0.42812 to 0.37439** with the adversarial reward, a **12.55% reduction**. This single recording and seed test a motion statistic. Both bodies were used in training. Perceived naturalness and generalisation to new bodies remain untested.

From `lucidleangoose/` with NumPy, g++ and the project’s Node dependencies, the following rebuilds both training arms and writes the weights and report. The committed measurements and weights suffice to run the browser checks without retraining.

```sh
d=$(mktemp -d)
python3 -B scripts/runner/train.py "$d/base.json"
python3 -B scripts/runner/train.py "$d/noamp.json" --weight 0
python3 -B scripts/runner/train.py "$d/fine.json" --refine "$d/base.json" --rounds 14 --size 36
python3 -B scripts/runner/train.py "$d/null.json" --refine "$d/noamp.json" --rounds 14 --size 36 --weight 0
python3 -B scripts/runner/compare.py "$d/fine.json" "$d/null.json"
node scripts/build-heath-screen.mjs
```

```sh
export CHROMIUM=/usr/bin/chromium
node --test --test-isolation=none tests/{heath-*,lion-gait,tissue-response,people-stance}.test.js
lean lean/Run.lean
node scripts/heath-run-check.mjs
RUN_POLICY=1 node scripts/heath-run-check.mjs
node scripts/heath-run-smoke.mjs
```

[The audit](../../scripts/heath-run-check.mjs) checks both sides of the final skinning buffer against link states for every trial, including head, trunk, limbs, velocity, path and flight. The low-level API defaults to controller 0 for earlier tests. The live page selects 1. Controls 2 and 3 are the forecast and learned correction interventions. [Lean 4](../../lean/Run.lean) checks six local identities including the interior calf balance and discrete tendon work. Floating-point accuracy and convergence require separate measurements.

The 97 regression tests passed. Chromium SwiftShader reproduced both JSON files byte for byte. [Touch checks](../../scripts/heath-run-smoke.mjs) exercised pace changes, pausing, rotating, switching runner, pushing, cutting drive, restart and device loss during a pending read. After Retry the new simulation reached tick 45 with Mira2 and Steady restored. Inspected Ana in portrait and Mira2 in landscape from side and front. The fitted skin and skirt still approximate contact. Running out of plane, lateral recovery, full falls, physical iOS Safari and Quest hardware remain unverified.

## Published check

The [Pages deployment](https://github.com/danbri/glitchcan-minigam/actions/runs/50856636039) served the same bytes as the [tested build](https://github.com/danbri/glitchcan-minigam/commit/bed5e85039cb2b0e0f2657776ea5b19221764ecb) for both links, run.js, the female rig and the integrated measurements. Mobile Chromium at 390 × 815 reached tick 308 on each public link. Ana displayed 2.83 m/s and Mira2 2.65 m/s at that instant. At 320 × 570 and 844 × 390 all buttons were inside the viewport at scale 1.

**Timing caveat.** Sampling the first displayed tick at or above 60 and 300 using performance.now gave 11.7 and 20.6 physics ticks per wall second respectively on this software renderer. That is well below the 120 needed for real time. It includes rendering, queueing and readback on a shared host. Do not infer a performance difference between characters from one run each. Profile both on actual hardware.

For the earlier ankle demo see [the separate startup and GPU recovery test](motion-judge.md#gpu-interruption-on-startup). The fallback film is a recording. The live track uses the new solver.
