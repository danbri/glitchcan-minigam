# Ana control incident review

31 December 2026 · Holosuite v3 published at `e806d80dd`, source inspected at `eb08a75f5`

**The former default CTRNN issued joint requests.** The shader, default, fallback paths and training workflow were removed in `d5f7a0f6e`. See the [current design](ana-clock.md#controller-pseudocode). The following review describes the historical checkout. The owner had repeatedly required all voluntary movement to come from muscle control. The implementation and the review applied that rule only at the point where forces enter the solver. The owner did not need to specify it again.

## What happened

I treated the existing balance reflex and muscle allocator as fixed infrastructure. Adding a small signed correction to each existing effort looked like a way to preserve stance while training recovery. When the four seated channels proved limiting, I started extending that same mapping to more joints. I should have traced a single output all the way to its first destination before deciding what to expand. I removed the uncommitted expansion. No replacement actor has been published.

| Question | Evidence from v3 |
| --- | --- |
| What runs by default? | [The loader and shader](../../src/engine/ana/ctrnn-gpu.js) expand [384 stored numbers](../../src/engine/ana/stance.json) to 462 parameters. There are 47 inputs, six recurrent cells and 22 signed outputs. Twelve original rows serve balance and locomotion. Six arm recovery and four seated hip and knee rows start at zero in this default. |
| Where does a decision first go? | In `recurrentControl`, readouts scale reflex requests and add effort to `ask[jointEffector[i]]`. Seated transfer also addresses `transferAxis`. A readout can change a request before any muscle has contracted. |
| What else supplies requests? | [The motor shader](../../src/engine/ana/motor-gpu.js) includes `riseTarget`, `riseGoals` and servo logic. Merely changing a tensor dimension leaves these other sources of voluntary movement in place. |
| What reaches mechanics? | `recruit` allocates requested moments across paths. [The mechanical shader](../../src/engine/ana/mechanics-gpu.js) reads 150 excitations, integrates activation and computes tension and moments. This trace found no direct neural pose write. It demonstrates an earlier violation of the command boundary. |

The 150 paths are downstream actuators. Counting them as independent neural outputs overstates control. The four seated channels describe only one group in the network. Worker checkpoints are alternative parameter sets for the same actor. Independently updating different rows can also change the interpretation of shared hidden state.

## Reproduction and limits

In Chromium WebGPU on SwiftShader, I compared one ordinary standing decision after bootstrap with an otherwise identical run muting only the six coefficients of output index 2. The input features, recurrent cells, initial excitation vector, other readouts and right hip reflex matched. The probe replaced diagnostic words in the motor shader and copied the excitation buffer while mapped.

| Observation | Default | Muted |
| --- | ---: | ---: |
| Readout 2 | −0.00993555 | 0 |
| Reflex input | 0.15741813 | 0.15741813 |
| Right hip request, axis 17, reference N m | 0.14747475 | 0.15741813 |

**35 of 150 downstream excitations changed.** My first report of zero was a measurement error. I had read the output pointer after publication released the frame. The corrected probe copies before release, checks the vector length, requires nonzero samples and verifies bounds. The joint observation used a separate buffer.

[Lean](../../lean/AnaControl.lean) checks two things. For the ordinary hip formula, changing a signed readout changes the request even with zero reflex. For the [captured pair](captures/ctrnn-control.json), the generated theorem `observed_violation` rejects the required invariance using exact float bit patterns with signed zeros normalized. This concrete theorem needs no additional axioms. The rational calculation uses Lean's standard foundations. The browser, instrumentation, choice of buffers and capture remain trusted. Lean did not verify the WGSL compiler, the whole renderer or all possible executions.

At historical revision `bbd1920de`, with Node 24, project dependencies and the Lean version in `lean/lean-toolchain`, run from `lucidleangoose`.

```sh
npm run verify:lean
npm run audit:ana-control -- --replay
npm run audit:ana-control
```

The second command uses the stored trace. The third takes a fresh sample with Chromium, selected by `CHROMIUM` if necessary. Both audits return 2 for this demonstrated violation. A harness failure returns 1. A green Lean library build means that the theorems check. It cannot certify v3 as compliant.

## How the review missed it

| Failure in the process | Change |
| --- | --- |
| Two Skills allowed policy requests upstream of recruitment. Separate dated instructions described different bodies, solvers and task priorities. | [One owner decision record](../../skills/ana-holosuite/SKILL.md) is linked from both agent entry points, the area Skills and the old handovers. Dated measurements remain available. |
| Tests required the joint write and gain adjustment. The workflow described the checks as muscle-only. [Mechanical work proofs](../../lean/AnaWork.lean) concerned energy accounting. | Removed those positive expectations, corrected the workflow label and added a negative fixture, a WebGPU intervention and a Lean counterexample. A [source check](../../scripts/ana-check-policy.mjs) rejects known v3 joint accesses before PPO. Renaming variables or hiding writes in helpers can defeat a text check. |
| Repeated optimization took priority over checking the interface. Parallel learners could produce incompatible improvements. | Stop on an interface failure. Use parallel simulations under one learner. Compare against the current default and publish small supported gains promptly. Separate weight updates from architecture verification. |

The [last completed two-worker comparison](ana-fields.md#first-v3-github-trials-run-52919967900) logged 1,107 updates, zero held recoveries in 144 candidate falls across successive checkpoints and zero in 14 final attempts. These are correlated trials. They do not establish that the interface was the sole cause of poor recovery. Both workers in [the next run](https://github.com/danbri/glitchcan-minigam/actions/runs/52932854450) were cancelled and local practice stopped. No candidate was promoted.

## How future weight updates reach master

The archived workflow (`ana-stability.yml`) serializes learning runs and reads master as each starts. Six simulated bodies share one learner. The [weight decision](../../scripts/ana-weight-update.mjs) reuses the existing paired evaluation. Three cases protect stance and lateral stability. Three compare recovery. Any positive aggregate recovery reward difference qualifies if the recorded limits hold, including retaining achieved milestones per trial and avoiding worse pelvic unloading, increased head loads or prolonged finger loading. Replaying the recorded worker 2 comparison exposed a false gain. Its extra transfer came with a rise in minimum supported pelvic load from 26.6% to 34.9%. The decision now rejects that pair. This permits intermediate progress. A small positive score on three falls can be noise. It is weak evidence about unseen cases and says nothing about grip, dance or running.

The first qualifying pair ends practice. A separate writer checks the same measurements against the default, builds the room and pushes the weights and matching Holosuite files together. It refuses stale inputs and never force-pushes. The comparison does not wait for the full software suite. Keep the previous commit for rollback. A push by the Actions token does not itself start the separate Pages push workflow. Verify the served build independently before calling it live.

The v3 preflight currently blocks both learning and publication. The selection logic and local packaging can be checked without training. No successful end-to-end Actions promotion has been demonstrated.

## Exit criteria

Before resuming, use named bounded muscle commands as the sole voluntary output, remove parallel joint-command assists, check all modes and demonstrate that changing the policy with muscle inputs fixed cannot change mechanical state. Verify a working muscle intervention as a positive control. Tie the Lean contract to the new layout and use live WebGPU observations. Preserve the failed trace as historical evidence. Reopen training only on the owner's instruction.

Scope of this review includes the conversation available here, project handovers, source, tests, workflow and a search across the 23 existing Lucid Goose Skills with closer review of the relevant ones. Separate unshared chats were unavailable. The decisions include later revisions on derived meshes, the fruit pause, operating on master, training stops and rapid small weight updates.
