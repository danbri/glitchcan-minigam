# Ana's neural and muscle clocks

31 December 2026 · Fixed-weight WebGPU measurements

The published v3 controller can send full excitation in one tick. The [direct motor interface](#direct-motor-interface) integrates excitation gradually. Both update physiological activation gradually. Neural activity, the excitation sent to each muscle, its integrated activation, its tension and its length are five different measurements. Shortening depends on the load. Tension can change sharply under impact even while activation is smooth.

## What is integrated

The [room](../../src/engine/ana/studio-motor.js) budgets ticks from elapsed time. With length ratio L relative to Ana, one tick lasts √L / 240 physical seconds. Reference Ana therefore takes 4.167 ms per tick. The simulation can run slower than real time. Rendering, dispatch size and the 24-tick observation window do not set the neural update frequency. Tick zero initializes the sensory history. On subsequent live ticks, the feedback shader and mechanics run once each.

| State | Equation | Time |
| --- | --- | --- |
| [Six recurrent cells](../../src/engine/ana/ctrnn-gpu.js) | h ← h + (tanh(z) − h) × (1 − exp(−Δt / τ)) | Physical seconds. Default τ values run from about 40 to 220 ms. Each tick freezes its input and uses all six old states to compute the new states. |
| [Activation of each muscle](../../src/engine/ana/mechanics-gpu.js) | a ← a + (u − a) × Δt / (τ + Δt) | Backward Euler. Reference rise time constant 25 ms, release 50 ms. Model-specific slowing is stored in solver units. |
| Active tension | Integrated activation times capacity at the current length and velocity | Recomputed every mechanical tick. Tendon stretch and damping also contribute to the mechanical solve. |

The CTRNN, recent command memory and [PPO replay and gradient](../../scripts/ana-ctrnn.mjs) now account for the physical time of the body. The prior fixed 1/240 second value was correct for Ana and differed for other lengths. [Recruitment](../../src/engine/ana/motor-gpu.js) and contraction now share the same [activation step](../../src/engine/ana/anatomy-gpu.js). Recruitment computes a reachable range. Mechanics writes the new activation once. The v3 practice windows and milestones are counted in solver ticks. Direct recovery holds and discounts use physical seconds. A fixed count of recording ticks still covers slightly different durations by body size.

For sustained full excitation on the reference body, the first update gives 1/7 activation. After n ticks activation is 1 − (6/7)ⁿ. Reaching 90% takes 15 ticks or 62.5 ms. Releasing from full gives 12/13 after the first tick and falls below 10% in 29 ticks or 121 ms. This assumes the muscle remains enabled. Setting external strength to zero removes active force capacity immediately.

## Verification

[Lean](../../lean/AnaClock.lean) proves the implicit step identity, strict approach to a changed target, interval preservation, the reference rates, cancellation of body time scaling, composition of two recurrent updates at constant target, and non-overlap of the 150 activation addresses in rows of 154 words. These are rational equations. The recurrent result takes the decay as a parameter. The proof does not certify floating-point exp, WGSL compilation or the anatomical estimates.

[The browser probe](../../scripts/ana-cohort-check.mjs) on Chromium with SwiftShader used the real shaders with the practice observation tape, zero exploration and no optimization. It copied excitation before release and read committed activation directly from the GPU. [Measured results](captures/ana-clock.json) cover six bodies over the first 24 ticks, including bootstrap.

| Check | Result |
| --- | ---: |
| Muscle updates compared | 21,600 |
| Largest activation prediction error | 3.28 × 10⁻⁸ |
| Largest activation rise in one tick | 0.14285715 |
| Largest recurrent replay error across cells and readouts | 4.98 × 10⁻⁷ or less |
| Largest absolute mass discrepancy | 1.81 × 10⁻⁶ kg |
| Final sampled report and ledger differences for 24 single ticks, three batches of eight, and one reversed batch of 24 | 0 |
| Restoring one saved body into two other lanes and comparing after 24 ticks | 0 |

Run `npm run verify:lean` and `npm run audit:ana-clock` in `lucidleangoose`. The latter needs Chromium with WebGPU. The separate `npm run audit:ana-control -- --replay` still returns 2 for the historical [joint-command violation](ana-control-postmortem.md).

## Generalization and remaining work

[Six-body practice](../../scripts/ana-cohort.mjs) uses one rotating reference and five variations. Strength spans up to ±5%, wind up to 4 m/s and terrain includes seeded uneven courses. Variation starts at 35% of its range. Adult reference models supply corresponding physical coefficients with up to 15% interpolation toward another preset. This changes proportions, mass distribution, inertia, capsule geometry and muscle properties. Connectivity, joint axes and rotation frames are fixed. These are approximate mechanical variants for practice. They have no separate rendered skin bakes. The original pose seed comes from the shared reference actor.

Held-out conditions use a separate random stream. The incumbent and challenger see the same bodies, shoves, terrain, wind and distractors. Retries carry the original body's parameters, floor, sensory scene and dynamic state. The weight check rejects mismatched conditions. No improvement in generalization or recovery has been measured.

There are 72 proximal, 70 hand and forearm, and eight shoulder-girdle activation states. Some represent muscle groups. The [reference slot test](../../tests/ana-cohort.test.js) checks names and packed capacities. These are downstream states. The existing 22 joint-oriented outputs remain incompatible with the owner requirement. The direct interface below replaces the policy stage for explicitly supplied direct checkpoints. Keep v3 training stopped. Direct muscle PPO has resumed.

## Direct motor interface

[WebGPU implementation](../../src/engine/ana/ctrnn-gpu.js) · [Batch](../../src/engine/ana/motor-gpu.js) · [Probe](../../scripts/ana-direct-check.mjs) · [Proofs](../../lean/AnaClock.lean)

Holosuite defaults to v3. Select **Body → Try muscle PPO** to reload with the [experimental quiet actor](direct-quiet/). To reproduce the probe, run `npm run audit:ana-direct` with Chromium and Lean on the path. It uses the production shaders, with neither training instrumentation nor an optimizer. It intentionally starts with a silent checkpoint. For example, in a test harness use `motorBatch(device, 6, {weights: silentMuscles()})`. The checkpoint kind selects one shader at batch construction. Changing weights preserves each body's history. Swapping checkpoint kinds requires a fresh batch. A v3 checkpoint has no direct interpretation.

Each tick takes the following steps.

1. Read 47 sensory features, including previous muscle activity, loads, contact, wind, sound and the head camera. Tick zero has no prior sensory report. The direct path uses load asymmetry in the swing slot and height or rise intent to choose the range of the knee sensors. The six hidden cells also receive the movement, hand intent and recovery permission as inputs. They have no scripted gait or recovery phase.
2. Compute all six new hidden states from the old snapshot, then synchronize the workgroup. Each motor reads its own previous excitation, the six hidden states, its own prior activation, normalized tension, length and signed length rate. Its row computes a weighted sum with bias and clamps the goal g to [0,1].
3. Update excitation u ← u + (g − u) × (1 − exp(−Δt / τᵢ)). Each motor owns a time constant in physical seconds. The probe starts at 25 ms as a calibration choice. This is separate from the rise and release constants of the muscle. External zero strength disables excitation. Commands persist in the GPU snapshot across render frames and changes of batch order.
4. The only variable voluntary outputs are the 150 excitations. The three legacy status fields are zero and the final field echoes the submission serial. The physical shader integrates activation once, computes force and uses moment arms. The direct shader has read-only access to the body and previous report. The old scripted pressure overlay is unavailable on this path.

The `ana-muscle-ctrnn-v1` checkpoint has 2,400 floats. The first 330 hold the six shared cells, followed by six sets of 20 cue coefficients (15 motions in exported order, four hand intents and a recovery flag). Path i starts at 450 + 13i. Each row holds six hidden weights, bias, τᵢ, self recurrence and four local sensory weights in the order above. The 211 monitored words are 47 features, six hidden values, 150 excitations, four camera values and four command averages. The [slot test](../../tests/ana-cohort.test.js) checks the path order against the reference physical constants.

Lean proves the two-stage bound over rational arithmetic given a blend strictly between zero and one, disjoint coefficient and output addresses, and single-row isolation at fixed input. The live probe also supplies the lists of nonzero GPU command and activation indices to Lean. These checks trust the extraction, browser, shader compiler and numerical implementation of the exponential. Later ticks can couple muscles through forces and feedback. The proof makes no claim about balance or recovery.

### Inspect the actual controller

Open **Network** in Holosuite or use `?network=spectral`. For the direct trial use `?controller=direct&network=physical`. Each frame uses the completed GPU monitor and the cues submitted with it. Tap a node or pick it from the list to isolate its connections. The waveform button lists signed weights including self-feedback and the four local feedback coefficients per muscle. Dot fill measures state magnitude, capped at one. Line tint shows weight sign and opacity scales with weight magnitude. Grey includes zero padding. The 150 motor states are filtered excitations. Actual physiological activation is available separately in Anatomy.

Spectral sorts each bank by an approximate Fiedler vector of the symmetrized absolute weights. Physical anchors nodes to projected body frames and packs neighbours to keep them selectable. Global inputs cluster at the pelvis. The six cells use the trunk as a diagram anchor. These positions are illustrative, especially in exploded views.

The 1,488 visible connections on the direct graph include sensory and cue inputs, all 36 recurrent cell weights, cell-to-muscle weights and 150 self loops. Each output also has four sensor coefficients shown in the weight inspector. The 450 v3 links include all joint request rows, even zero weights. The overlay leaves controller inference and mechanical integration untouched.

### Fixed-weight results on Chromium with SwiftShader

| Probe | Observed |
| --- | --- |
| 150 independent one-tick pulses from rest | 150 matching singleton excitation and activation rows verified by Lean. Each intended tension changed. |
| Reference body, unit goal on tick one | 0.15351832 excitation and 0.02193119 activation |
| Eight ticks at a unit goal and 16 at zero, six bodies, three clock rates, all paths | 21,600 pairs of motor and activation values. Maximum absolute error against the independent calculation was 1.84 × 10⁻⁷. |
| Reverse the hidden signal while saturating motor goals, eight ticks | Zero measured difference in commands, activation, sampled physical report and mass ledger |
| Change task cues every four ticks, reverse batch order and compare single ticks with groups of four | Zero measured difference across the sampled reports, mass ledgers and neural state |
| Full request at zero strength, eight ticks | Zero excitation and activation at the end |

These are software WebGPU measurements. They do not establish performance on mobile hardware.

### Replaying the direct policy

The [offline replay](../../scripts/ana-muscle-replay.mjs) accepts the direct checkpoint and one continuous sequence of observations for one body. It recomputes the six hidden states and 150 motor states on each physical tick. The initial state is zero at reset. A recording that starts in motion needs the previous tick's 156 values, body ID and clock. Changing the cue leaves that state intact. External relaxation clears motor excitation while the hidden cells continue to observe.

The [GPU probe](../../scripts/ana-direct-check.mjs) records the same 47 global sensor readings consumed by the actor. Each motor also needs the current observation of physiological activation and capacity, plus the *preceding* report of tension, length and speed. The just-solved report would leak future information. Previous reports and histories travel with the body when dispatch rows change order. The probe uses the unmodified inference shader. Its per-tick readbacks are for auditing only.

The reverse pass computes how an objective on the excitation sequence changes with each coefficient. It differentiates both neural filters, including self-feedback and the two sets of log time constants. Measured sensory inputs stay fixed, as in policy replay. The gradient stops at the recording boundary. It does not differentiate the mechanical solver. [Tests](../../tests/ana-muscle-replay.test.js) compare 120 partial derivatives to central differences, including every motor coefficient type across both sides and the hand and shoulder blocks. A saturated goal can still respond to its time constant.

The six-body run compared 18,000 excitation values across resets and mid-motion restarts. The maximum absolute difference across hidden and motor values was 4.24 × 10⁻⁷ on Chromium with SwiftShader. Run `npm run audit:ana-direct -- --landing` to also follow a fixed-weight actor through its first loaded non-foot floor contact. The rise cue changes only the inputs. This checks the replay across impact. It does not score recovery.

In the reference gravity-only run the chest took the first loaded non-foot contact after about 1.05 s. The trace continued for 100 ms with the rise cue. Maximum error was 7.61 × 10⁻⁷ over 277 ticks from reset and 7.71 × 10⁻⁷ when starting 12 ticks before contact. The probe finds contact from measured floor impulses on each run. Neither the tick number nor the landing orientation is an acceptance criterion.

### Direct PPO exploration and scoring

Run `npm run audit:ana-score` for the [fixed-weight WebGPU check](../../scripts/ana-muscle-score-check.mjs). Only the offline capture browser adds an extra buffer to the direct shader. Each body has a separate stream of Gaussian samples. The shader records 24 consecutive observations and commands without a CPU round trip on every tick. Supply a fresh block for each recording. Reading an unfilled, overwritten or out-of-order slot fails validation.

The [scorer](../../scripts/ana-muscle-ppo.mjs) keeps three distinct values per muscle.

1. The deterministic mean is the excitation computed by the regular motor cell using the previous **applied** excitation.
2. The proposal adds independent Gaussian noise to this mean. With physical tick duration Δt, define f = 1 − exp(−Δt / 0.010). The standard deviation is the supplied exploration scale times f. The probe uses 0.08 for the scale. This is a diagnostic choice and has no measured advantage for learning.
3. The applied excitation lies between previous × (1 − f) and previous × (1 − f) + f. These are the limits reachable with the shortest permitted motor time constant, 10 ms. The shader projects the proposal into that range and the usual muscle activation step follows. Zero strength disables output. Only excitation reaches the force solver.

The limits depend on the clock and observed action history. They stay fixed across policies evaluated on that history. [Lean](../../lean/AnaClock.lean) proves bounds for any finite rational proposal and proves that projection preserves a deterministic mean whose blend is at most f. The compiler, floating-point exponential, random streams and tape extraction are trusted separately.

PPO scores the sampled proposal before projection. Using the applied value as a Gaussian sample would give the wrong likelihood at either limit. The log ratio sums over all 150 channels before applying the PPO clip. Recorded actions stay fixed when differentiating the conditional likelihood. The six hidden states carry derivatives through the sequence. This differs from deterministic replay, where predicted excitations also carry derivatives. Disabled ticks have no action credit. A deterministic tape cannot supply a stochastic score.

The six-body probe checked 21,600 excitations. Reversing the dispatch rows and submitting single ticks reproduced every recorded command exactly. Projection affected 2,827 samples. The largest single-tick change in excitation was 0.10511. One nonzero perturbation affected only row 107. Zero innovations preserved the deterministic output, and the disabled body produced zero excitation. [Numerical tests](../../tests/ana-muscle-ppo.test.js) check the score gradient, both clipping directions, stale histories and the distinction between proposal and applied command.

The unit likelihood check uses synthetic advantages. The physical checks below compute their own advantages. Those checks run without optimization. The offline learner checks the base checkpoint, ticket and exploration stream. Candidates still require physical comparisons before deployment. A zero-weight silent checkpoint is useful for calibration but has zero gradient at the lower clamp under the current derivative convention.

### Recovery and balance measurements

Run `npm run audit:ana-score -- --landing` to exercise the [physical evaluator](../../scripts/ana-recovery.mjs) and direct policy score with fixed weights. Only the recording browser captures extra observations. They include measured foot, seat, palm, digit and head loads, torso orientation, angular speed, sole slip, centre of mass, kinetic energy and external impulse. These readings do not drive a second controller.

The observation at tick t precedes its muscle command. The reward for that command uses the transition to t + 1. Preserve the last observation across block boundaries. A recording with N observations supplies N − 1 transitions. Recovery scoring starts at the first low, grounded observation, with the preceding hidden state and actual applied excitation. It excludes the descent. The rise cue can arrive later, and never awards progress on its own.

| Measurement | Working criterion |
| --- | --- |
| Grounded | Hip below 0.37 and mass centre below 0.52 reference metres, with non-foot support above 10% of body weight |
| Sit | 200 ms of seated pelvic load, low hip, elevated trunk, slow movement and low head and digit loads |
| Weight transfer | 100 ms of both feet taking substantial load under the body, with seat load below 20% of body weight |
| Supported lift | 100 ms with hips above 0.38 reference metres and seat load below 1.5% |
| Stand | One uninterrupted physical second on both feet with high hips and mass centre, near-vertical torso, low translation, rotation and slip, and minimal other support |

These are engineering thresholds for the current body. Sitting, transferring and lifting are independent diagnostics. A valid way to rise can skip a seated pause. A lost stand removes the success flag. A ground start can demonstrate a rise. A whole fall-to-stand also requires observed upright foot support before grounding. Any external impulse during recovery disqualifies an unassisted result. This conservative rule includes wind drag when it uses the same input. Evaluate windy conditions separately. A reset, actor change, clock change or missing tick invalidates the recording.

Progress uses the change in discounted posture, height and support potential. Moving downhill cannot itself earn height credit. The energy term counts a drop in kinetic energy per kilogram only up to the potential energy gained above the previous highest world-space mass centre. This is a proxy for momentum use. It cannot isolate how much energy the muscles supplied. Costs include command variation, activation across all paths, spin, head loads and excessive digit support.

The [advantage calculation](../../scripts/ana-recovery.mjs) uses physical time, with a two-second discount time constant and a 400 ms trace time constant. It requires a value for the successor observation, zero at a true terminal state. The probe uses a zero value baseline throughout. This exercises the reward and gradient calculation without fitting a critic or updating the actor.


The fixed-weight SwiftShader run used six short balance recordings and one separate gravity-only fall on the reference body. In the latter, the untrained actor reached the grounded criterion after 1.017 s. The next block supplied a rise cue at 1.100 s. Of 552 observations, 307 supplied post-landing decisions with a successor. None of the four holds were achieved. Peak combined head contact was 2.64 body weights and peak digit contact was 0.42. The largest non-foot support discrepancy at sampled block boundaries was 9.86 × 10⁻⁸ body weights against the published contact impulses. These numbers describe a diagnostic actor with exploration enabled. They establish neither learning progress nor mobile performance.

### One learner for six recordings

The [quiet runner](../../scripts/ana-direct-ppo.mjs) calls the [learner](../../scripts/ana-muscle-learner.mjs) for real WebGPU recordings. The [manual workflow](../../../.github/workflows/ana-direct.yml) resumes the latest committed round on the pinned training revision. Retrieve and verify the resulting artifact, record paired assessments and commit the continuation checkpoint before dispatching another run. It never changes deployed weights automatically. Its [tests](../../tests/ana-muscle-learner.test.js) exercise mathematical updates only on synthetic observations, with temporary checkpoints. No new weights from these tests are suitable for the app.

- `newLearner` takes a direct actor, source revision and seed. The silent actuator calibration vector cannot initialize a learner. Choose a non-saturated starting policy deliberately. Do not convert v3 joint requests into motor rows.
- `recordingPlan` returns one copy of that actor and six tickets. Each ticket identifies the complete starting checkpoint, task, body condition, slot and random stream. New learners start with the `quiet` lesson. All six tickets request balance on a level floor in still air. One reference body rotates through all six slots. The other five have small variations in strength and proportions. No recovery observation is required to process a quiet batch.
- The explicit `mixed` lesson schedules three balance and three recovery recordings. Roles swap after a full rotation. Checkpoints written before the lesson field existed retain this schedule and their original digest. Changing the lesson invalidates outstanding tickets. Recovery tickets have zero wind because the current wind and assistance channels share the external impulse input.
- Use the ticket ID as the body ID. The exploration stream starts at reset and continues across blocks. Supply one uninterrupted recording per ticket, with the extra successor observation and an explicit terminal flag. An interrupted experiment requires the value of the last observation for bootstrapping. A genuine terminal state has zero continuation value. A fall is not terminal.
- `propose` validates the entire recording, including the descent, against the behavior policy and independently regenerates the assigned random draws. It rejects missing, repeated, incompatible and stale recordings. The worker is still trusted to instantiate the ticket's physical condition. Recovery recordings must contain post-landing decisions.
- The linear critic has 75 coefficients for current senses, hidden state, intent, task and intercept. It never sees the current sampled command. Advantages use the starting critic and per-task RMS scaling. Each body contributes equally even when durations differ.
- Two passes over the same pooled data propose one successor checkpoint. Adam tracks separate moments for the critic and the actor. The two sets of time constants use log seconds. A smaller step is tried when the surrogate fails to improve or the average Gaussian KL divergence exceeds 0.01 per decision. These numerical settings are initial choices. A better surrogate cannot establish a better recovery.
- `saveLearner` writes an immutable round file using a flushed temporary file and a hard link in one directory on the same filesystem. Repeating a save is safe. A different checkpoint for an occupied round is rejected. `decodeLearner` checks the schema, revision, digest and numerical ranges. The round and seed reproduce the next tickets. A checkpoint covers a completed round, not a partially recorded simulation.

The synthetic restart test compares the entire next proposal including actor, critic, counters and optimizer state. Changing worker completion order must yield the same proposal. The fixed-weight WebGPU check independently verifies the random streams on six parallel bodies and a continuous landing recording. It never calls the optimizer.

### From six WebGPU bodies to learner inspection

Run `npm run audit:ana-record` from `lucidleangoose` with Chromium available. The [audit](../../scripts/ana-muscle-record-check.mjs) explicitly selects the mixed lesson, creates a fixed, untrained actor and reverses the ticket order. The [recorder](../../scripts/ana-muscle-record.mjs) checks the direct controller's output layout and its mechanical consumer. It compares the actual browser shader sources with the expected direct shader plus the recording and external impulse probes. Source checks alone cannot establish what a GPU executes.

Each body receives 26 submissions of 24 mechanical ticks. The controller still updates every tick. The CPU checks strength, mass, terrain and physiological timing at the end of each submission. Recovery starts with a fall intent and zero wind. Once low hip and mass centre plus non-foot support indicate grounding, the next submission cues rising. No reset, external lift or joint command is supplied. A cue can therefore lag contact by up to one submission, about 100 ms on Ana.

For each adjacent pair of observations, the audit independently reconstructs the body parameters from its ticket and predicts the next activation from the applied excitation. The next pre-action GPU sample supplies the measured activation. The last sample is for bootstrapping only. The learner replays hidden state, motor outputs and exploration, then computes advantages in ticket order. The audit verifies that the learner state is unchanged.

`AnaClock.submit_blocks` proves that carrying activation across any split of a given command sequence preserves the final activation. `AnaClock.tape_clock` proves equivalence of solver and physical time over that sequence, including changes between rise and release. Both assume one update per command. The numerical check tests that assumption across submissions and impacts. The proofs do not guarantee identical sensory inputs under different cue schedules.

Chromium with SwiftShader, source revision `8c628cd2d` as the ticket seed input, seed 501, exploration scale 0.02, level 0. The source revision contributes to each random stream, so rerunning on a new commit varies the draws.

| Measurement | Observed |
| --- | ---: |
| Activation comparisons across 6 bodies × 623 transitions × 150 muscles | 560,700 |
| Maximum absolute error against the independent physical-time update | 8.10 × 10⁻⁹ or less |
| Largest observed rise / release per tick | 0.01247 / 0.00448 |
| Balance bodies reaching the ground | 3 of 3 |
| Post-landing decisions on the recovery bodies | 373, 372, 371 |
| Longest measured seated support on each recovery body | 428 ms, 745 ms, 0 ms |
| Recovery bodies transferring weight to feet, lifting or standing | 0 of 3 |

Seated support can result from how the body lands. This run establishes recording and timing integrity only. The actor was fixed throughout and the default app controller remains v3.

### Held-out balance and unannounced shoves

`npm run audit:ana-surprise` runs the fixed diagnostic actor. Pass `-- path/to/actor.json` to evaluate one direct actor file. The [trial driver](../../scripts/ana-surprise.mjs) takes no optimizer state. The test uses the recording shader with exploration set to zero and checks deterministic replay and observed muscle activation. It outputs the actor digest and physical reports for each body. A passing command means the measurements were valid. Read the individual outcomes to judge ability.

All six bodies start with a balance cue. One reference has no disturbance. Five bodies come from the held-out stream with slight changes in anatomy and strength. Some stand on uneven ground. The simulator receives a single horizontal impulse through the chest, spread over 24 mechanical ticks. The controller receives no advance cue about its timing or direction. Wind is zero. The frame monitor checks impulse magnitude each tick after converting from the body's solver units. The direction is the requested input and is not independently measured.

The first rise cue follows observed grounding at the next block boundary. Grounding before a planned shove cancels the shove. The report separates these outcomes.

- `avoided` requires staying off the ground and ending with a continuous second of supported standing.
- `recovered` requires observed upright support, grounding, then a continuous second of supported standing through the last observation. A load continuing after grounding or a collapse before the scheduled shove rules it out.
- `initialStand` is the longest uninterrupted standing interval before the shove or grounding. A short initial stance can precede collapse even without a disturbance. The held-out trials alone cannot attribute a fall to a shove.
- `seated`, `transfer` and `lift` are the longest post-grounding support intervals, in seconds. Settling onto the pelvis during impact can produce seated support without a deliberate sit-up. Head and digit loads are in body weights.

[Fixed actor results](captures/ana-surprise.json) for seed 501, round 0, level 0 on Chromium with SwiftShader. Two 36-block runs agreed exactly on all shared observations. The second also checked each impulse magnitude and measured the initial standing interval.

| Trial | Impulse (N·s) | Longest initial stance (ms) | Grounded at (s) | Longest seated support (ms) |
| --- | ---: | ---: | ---: | ---: |
| Quiet reference | 0 | 62.5 | 1.058 | 629 |
| Lateral + | 9.98 | 62.5 | 1.075 | 0 |
| Lateral − | 9.53 | 62.4 | 1.036 | 0 |
| Backward | 85.83 | 58.2 | 0.840 | 0 |
| Forward | 87.38 | 62.4 | 1.265 | 0 |
| Oblique | 32.14 | 58.3 | 1.037 | 0 |

All six reached the ground. None transferred weight to the feet, lifted or stood up. The untrained probe could not sustain even the quiet stance. The first shove arrived about 300 ms after reset. Establish sustained quiet balance before interpreting these as challenges from a stable stance. This baseline says nothing about recovery by the v3 app controller.

### Quiet stance

`npm run audit:ana-record -- --quiet` checks the quiet lesson on six bodies, with fixed diagnostic weights, exploration scale 0.02 and no optimization. Each run spans 14 submissions of 24 ticks, about 1.4 seconds on the reference body. The learner rejects external impulses, nonzero floor height, disabled muscles, non-neutral hand cues and changes of motion intent. Successful balance can therefore supply the whole recording without a forced fall.

`stanceTrace` uses the same standing criteria as the recovery score. It skips the reset sample, waits for observed standing, then reports all limits crossed on the first exit. It also reports the first violation of each individual criterion, in seconds from reset. The first limit crossed describes a symptom. Inferring the cause requires separate physical evidence. Speed, spin and displacement are measured in reference-body units. Loads are multiples of body weight.

`npm run audit:ana-record -- --deterministic` runs the same diagnostic actor with exploration disabled.

`npm run audit:ana-record -- --passive` uses the same body conditions with an independent silent checkpoint, zero exploration and zero external force. It verifies that all 150 excitations and all observed activations remain zero, and excludes those recordings from the learner. All three probes start under gravity from the same initial state for each body. The [GPU seed](../../rummage/src/d3/gpu_anatomy.rs) packs the anatomical path and tendon activation arrays. Direct inspection of the six WASM seeds found zero active slots and zero initial pelvis and joint velocities. The legacy reflex's preliminary activation array does not provide standing tone to this controller.

[Measured crossings](captures/ana-stance.json), seed 501, level 0, Chromium with SwiftShader. The revision in the capture identifies the input to the exploration seed. The quiet probe included small stochastic commands. Its draws change across revisions.

| First observed event since reset | With exploration | Deterministic | Zero excitation |
| --- | ---: | ---: | ---: |
| Pelvis angular speed reaches 0.5 | 16.6–16.7 ms | 16.6–16.7 ms | 41.6–41.7 ms |
| Centre-of-mass speed reaches 0.18 | 196–208 ms | 204–208 ms | 62–63 ms |
| Combined sole load drops to 0.55 body weights or below after standing | 790–813 ms | 795–803 ms | 67 ms |
| Grounding criterion met | 1.024–1.075 s | 1.053–1.065 s | 0.524–0.525 s |

All six bodies in each condition first left the standing criteria on pelvis angular speed. With muscle drive, the body briefly met the standing criteria again. Its longest uninterrupted stance was 50–63 ms. The passive bodies managed about 37 ms. The actor increased time to grounding while crossing the rotation limit earlier, even with exploration disabled. Track both measurements. These results do not identify which muscle or passive force caused the rotation.
