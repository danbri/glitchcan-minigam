# Getting started with Lucid Goose

**A guide for Opus 5.6 and other reviewers · 21 December 2026**

[Source snapshot](https://github.com/danbri/glitchcan-minigam/tree/92546e23ebf7476df793bd4c66a910990b1c5e76/lucidleangoose) · [Current source](https://github.com/danbri/glitchcan-minigam/tree/master/lucidleangoose) · [Activity log](https://danbri.github.io/glitchcan-minigam/lucidleangoose/worklog.html)

Lucid Goose is a **system of graphics**. Moglob, the London district, Titan, games and experiments with living bodies exercise different parts of it. The ambition is to let the same character act in many places and appear as a distance field, a clothed mesh or a collection of Gaussian splats. A player should be able to intervene and see a credible consequence.

**The most useful question to ask of a moving figure is “What had the power to move it?”** A calf can be a visual estimate from two bone angles, a pair of tensile paths that turn an ankle, or a volume of deforming tissue. We have working examples of all three. The runner uses the second. The distinction matters more than the likeness of the figures.

**Current priority since the snapshot** · [Scriptable physical skills](people-body/physical-skills.md). [Run to a beat with Ana](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/run.html?person=ana&bpm=208&v=5), then try 240 or a push. The runner learns from loaded landings on WebGPU. Review the cases where learning hurt recovery before adding another action.

**Reading routes** · [Quick tour](#a-first-look-in-ten-minutes) · [Architecture](#what-each-layer-owns) · [One running step](#read-one-running-step) · [Body models](#how-many-different-bodies-are-here) · [Agency](#what-does-a-person-know) · [Graphics](#where-it-fits-in-the-graphics-system) · [Local checks](#run-the-checks) · [Review questions](#questions-for-a-technical-review)

## A first look in ten minutes

Use a WebGPU browser. These links select particular experiments. Keep the query strings. Public links follow the latest build, while the source snapshot above fixes this review in time.

| Open | Try | What to look for |
| --- | --- | --- |
| [Ana running](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/run.html?person=ana&pace=fast&v=3) · [Mira2 running](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/run.html?person=mira2&pace=steady&v=3) | Change **Easy → Fast → Easy**, then **Push**. Tap **Muscles on** to cut drive. | The speed request, measured speed and playback rate are separate. Watch the flight interval. Loss of support stops the experiment. |
| [Elbow yielding to contact](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/elbow.html?action=yield) · [holding firm](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/elbow.html?action=hold) | Compare the first push at 2.5 simulated seconds. | Here two contracting tissue volumes really turn a lever. Only the yielding controller also senses contact torque. |
| [Titan café](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=titan&view=cafe&arms=avbd&guest=ana&v=11) | Tap a person or open **People**. Compare **Now**, **Plan** and **Body**. | A social scene with assigned errands, steering and some timed gestures. The café pair use a special elbow experiment. |
| [Direct 16 at Canary Wharf](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&solver=avbd&test=pushoff&stride=tendon&pace=varied&direction=scatter&event=dragon&view=all&v=heath-fit-1) | Try **Hold**, **Walk**, **Scatter**, then **Attention** and a name. | A different crowd controller. Look for delayed gaze, braking distance and where walkers run out of room. |
| [Jubilee Park in the app](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#london?view=aisle) · [Squibb's reaction graph](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#dragon?nodes=instinct) | Walk the aisle, then cast a lure in the graph preview. | The shared engine has its own world population, scene clock, editable graphs and rendering budgets. |

The [screen in Moglob](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=0.1658&lat=51.5615&body=earth-1&range=46&heading=334&pitch=20) marks the location of [Hampstead Heath on Earth −1](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/). Older South Dock films record earlier designs. A film can help inspect contact. It cannot test a new impulse. The main app and the Heath pages are **separate entry points**. A change to the track does not automatically change the streets or the app.

## What each layer owns

Follow one question downwards, then follow the measurements back up. This table describes the interfaces worth sharing. The current implementations cover different subsets.

| Level | Example input → output | Where to inspect it |
| --- | --- | --- |
| Place and time | A station, shop or chair → known purpose, position and availability | [Place layers](time-and-place-layers-20261214.md), [knowledge graph](knowledge-graph-20261214.md), [Heath place table](../scripts/heath-places.mjs) |
| Intent and attention | Hunger, a friend or a dragon → goal, focus and urgency | [World mind](../src/engine/characters/mind.js), [attention](../scripts/heath-attention.mjs), [scene direction](../scripts/heath-director.mjs) |
| Action feasibility | Candidate seat and body state → possible support, effort and exit | [Affordances and measured seat trials](people-body/affordances.md). General selection is a design proposal. |
| Movement control | Pace, measured motion and contact → requested shortening or force | [Walking](../src/engine/characters/avbd-step.js), [running](../src/engine/characters/run-control.js), [animal control](../src/engine/characters/whole-body.js) |
| Mechanics | Muscle tensions, inertia, gravity and external impulses → link state and contact reactions | [Walking body](../src/engine/characters/avbd-body.js), [running body](../src/engine/characters/avbd-run.js), [tissue kernel](../src/engine/characters/vbd-kernel.js) |
| Binding and appearance | Solved frames or deformed elements → visible anatomy, clothing, fields and samples | [Binding](../src/engine/characters/reflex-bind.js), [clothed surface](../scripts/heath-human.mjs), [surface samples](../src/engine/characters/heath-samples.js) |
| Observation | GPU buffers → gauges, visual overlays, tests and future requests | [Street inspector](../scripts/heath-inspect.mjs), [full-rate running audit](../scripts/heath-run-check.mjs) |

A controller can use an authored goal. In the physical studies, **voluntary work must come through bounded actuators**. Gravity, collisions, passive elasticity and a shove can also move a body. A phase may request a change of effort. Directly advancing the hips, pinning a foot for appearance or writing a target pose would invalidate a claim about propulsion. Earlier world and cinematic techniques have other contracts.

The [15 December animation map](animation-map-20261215.md) distinguishes poses driven by time or distance, reactive control, physical integration and authored paths. Its inventory predates the new runner. Motion capture now supplies training observations and a small forecast library. In the live runner the solver still owns the next pose.

## Read one running step

Start with [the page source](../scripts/heath-run.mjs), [the solver](../src/engine/characters/avbd-run.js) and [the policy](../src/engine/characters/run-control.js). They are small enough to read together. Search for the function names below. The published `run.js` is a generated bundle.

```mermaid
flowchart TD
    cue["Pace button"] --> plan["Short forecast · 30 Hz"]
    state["Measured pose, speed and support"] --> plan
    state --> reflex["Contact reflex and timed demands"]
    plan --> drive["Fitted corrections and bounded drives"]
    reflex --> drive
    drive --> solve["Articulated AVBD · 120 Hz"]
    outside["Gravity, track contact, shoulder push"] --> solve
    solve --> state
    solve --> skin["Clothed mesh and gauges"]
```

1. **Choose a body.** [Presets](../scripts/heath-presets.mjs) supply Ana at 74 kg or Mira2 at 110 kg. `runningRig` fits the links, subtracts head mass from the trunk and starts a staggered crouch at rest with one forefoot grounded. The twelve massive links move in the sagittal plane. Head, torso and limb segments each have inertia. A 3D camera can orbit this planar simulation.
2. **Sense and request.** `sense` reads previous sole loads and mass-weighted velocity. The variable `hipSpeed` actually sums over the links. Support can switch when the other sole takes load. `intent` still contains hand-written timing and reflexes. The pace request changes gradually. Reduced grip is supplied to the controller in the test.
3. **Forecast and recruit.** Every fourth step `predict` updates two short forecasts for each side. At each step `recruit` adds the fitted correction to the reflex. The neck has its own control. The calf has a filtered shortening request and an elastic Achilles in series. Its fixed 47 mm guide differs from the walk's changing ankle paths.
4. **Solve and measure.** At 120 simulated Hz, `simulate` predicts motion under inertia, gravity and any external impulse. It iterates joint, muscle and frictional contact blocks. Opposite joint moments act on both links. Sole reactions accelerate the body over the track. Rebasing all links together preserves precision. The accumulated translation goes back into distance and track markings.
5. **Publish.** `publishRunner` writes both sides for drawing. WebGPU fits the clothing. JavaScript handles interaction, scheduling and a 176-byte display sample roughly every 85 ms. The audit instead reads every tick and compares the final published limb, trunk and relative head angles with the link buffers. A correct buffer can still produce an ill-fitting shoe.

### What was learned and where it runs

The [stored actor](../src/engine/characters/run-policy.json) has 22 coefficients and a bank of 60 windows. The browser evaluates the actor with fixed weights.

These are **small local adaptations** of [MuscleMimic, AMP and CLoSD](people-body/run.md#what-can-move-to-the-browser). No upstream network weights are loaded. The track runs without an LLM, API key or paid inference. A writer is optional in the separate scene experiments.

| Idea | Offline work | Live WebGPU work |
| --- | --- | --- |
| MuscleMimic | [Search](../scripts/runner/train.py) fits 22 residual control coefficients using [C++ rollouts](../scripts/runner/rollout.cpp), motion tracking and physical penalties. | Same coefficients for both bodies. Correct the hand-written demands using feedback. |
| Adversarial Motion Priors (AMP) | A least-squares discriminator learns to distinguish captured transitions from current elite simulations. Its reward influences selection. Repeat with reward weight zero. | The fitted actor carries the effect of training. The discriminator stays offline. |
| Closed-loop motion generation (CLoSD) | Construct 60 short windows from two CMU recordings. Reserve a third recording for evaluation. | A small empirical denoiser conditions on achieved angles, rates and pace. It forecasts 67 and 133 ms ahead at 30 Hz. There is no text-to-motion model here. |

[Training report](people-body/run-training.json) · [Motion sources and rights](people-body/motion-sources.md) · [Experiment and reproduction commands](people-body/run-controller.md)

The held-out transition distance fell from 0.42812 to 0.37439 with the adversarial reward, a 12.55% reduction. This is a single-seed CPU comparison on one held-out capture. Both bodies were in training. It cannot tell us whether a viewer sees a convincing run. An earlier [blind walk judge](people-body/motion-judge.md) illustrates how easily a classifier can learn the wrong cue.

## How many different bodies are here?

The [v44 Anatomy Lab idea](people-body/muscle-walk.md#from-anatomy-lab-v44-to-a-walking-actor) was to compose sensing, actuation and mechanics from testable parts. We explored several resolutions of that problem. **AVBD identifies a numerical method. It does not identify the unknowns being solved.** Check whether a block is a material vertex, a hinge angle or an articulated link.

| Experiment | What moves and what is prescribed | Decisive test |
| --- | --- | --- |
| [Vertex Block Descent](people-body/vbd.md) (VBD) | A WebGPU solver updates 3D vertices of tetrahedra in independent colour groups. An active fibre energy shortens muscle. Fat and tendon have different material properties. They share interface vertices. | The loaded specimen has 325 vertices and 1,296 tetrahedra. A 32% shortening command lifted the end 52.09 mm in half a second. A probe also caused excessive local compression. |
| [Augmented VBD](people-body/avbd.md) in tissue | Repeated position and multiplier updates handle volume and contact constraints. The [Utah method](https://graphics.cs.utah.edu/research/projects/avbd/) and [VBD paper](https://arxiv.org/abs/2403.06321) are the starting points. | [Replay a fixed impact](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/vbd.html?solver=avbd&test=cycle&view=volume&tick=32). Peak probe overlap dropped 78% over six cycles, with more local expansion at impact. |
| [Tendon and lever](people-body/hinge.md) · [opposing muscles](people-body/elbow.md) | A moving insertion couples tissue forces back to a hinge. The lever angle is another solve block. | Compare [48 mm offset](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/lever.html?pin=48&load=40) with [the pivot](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/lever.html?pin=0&load=40). Tension through the pivot produces zero moment. In the two-muscle test, separate pulses in zero gravity turned the joint +51.84° and −32.66°. |
| [Balance](people-body/heath.md) and [early gait](people-body/heath-gait.md) | Reduced GPU models at 240 Hz. In the early gait, leg mass is concentrated at the hip. The controller times parts of swing and release. | The older `reflex.html?exercise=run` demonstrates this family. Inspect regional softness, garment support, terrain and ball response there. |
| [Articulated stance](people-body/avbd-body.md) and [walk](people-body/footfall.md) | Eleven massive links at 120 Hz. The planar stance and the spatial step variant differ. The latter adds lateral motion and roll. The head rides the trunk. | [Watch the soles](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=titan&solver=avbd&test=pushoff&stride=tendon&view=side&v=heath-roll-1). Check heel, forefoot, toe and centre of pressure separately. |
| [Track](people-body/run-controller.md) | Twelve links, independent head, learned corrections, level ground, fore–aft impulses. It reuses [link fitting and planar blocks](../src/engine/characters/avbd-body.js). | Compare [the earlier run](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/run.html?person=ana&control=baseline&v=3) at the same playback rate. Test propulsion by removing drive. |

**Follow the calf across these experiments.** The [close-up calf](../src/engine/characters/triceps-surae.js) estimates force from solved motion. In the [tendon walk](people-body/tendon.md), each ankle path has length L and a changing signed moment arm from its angle derivative. The torque depends on both tension and leverage. Solver and anatomical drawing share the route function. The track simplifies the geometry but adds series elasticity. A plausible integration test would compare both models on the [loaded pedal](people-body/calf-bench.md) before moving either into a whole body.

Other useful controls include a [free ball and a deliberate miss](people-body/ball.md), [seeded wind on deforming markers](people-body/wind.md) and the [procedural lioness](studies/picture-house/lion.md). The lioness uses designed paw-force pulses, a flexible spine and inverse kinematics. It is useful for studying a gallop. The older [animal controller](../skills/whole-body/SKILL.md) uses support polygons, whole-body weight transfer, inverse kinematics and muscle forces for reaches and holds. [XPBD particles](../src/engine/characters/xpbd.js) handle secondary effects such as a bag or hem.

### Which parts are visible?

* [Anatomy](people-body/heath.md#anatomy-data-and-permissions) uses a BodyParts3D subset. Displaying a named muscle does not give it an independent force channel. [Muscle and fat layers](../src/engine/characters/reflex-tissue.js) in the balance study respond to recruitment and acceleration. Their displacement affects appearance without exerting a reaction on the skeleton. Vary body composition, damping, support garments and equipment stiffness independently.
* [Clothed adults](people-body/heath-human.md#what-actually-survives-conversion) start from two licensed rigged GLBs. [Conversion](../scripts/build-heath-human.py) retains geometry, UVs, adapted weights and textures in LGH1, discarding source animation. Ana and Mira2 share the F topology and receive different sculpting, hair, clothes and accessories. The character sheets guide their designs. A dozen profiles do not imply a dozen independent scans. Check faces and hair in profile as well as frontally.
* [Simplified SDF and splat views](../src/engine/characters/reflex-bind.js) bind primitives to solved frames. A different [fitted Gaussian study](people-body/surface-splats.md) samples the posed, clothed triangles on the GPU. Compare [Ana's surface](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=pushoff&model=surface&v=heath-fit-1) and [Mira2's samples](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=pushoff&model=samples&v=heath-fit-1). The street and track draw indexed meshes. Visible splats do not define collision geometry.

## What does a person know?

The same setting hosts three different answers. This is why seeing a café conversation, a shove and a runner in separate tabs does not establish that someone can spot a friend, walk over and sit down.

1. **World population.** [London](../src/worlds/street-crowd.js) and [Titan](../src/worlds/titan-crowd.js) use the [character system](../src/engine/characters/system.js). Inspect [goals and memory](../src/engine/characters/mind.js), [neighbours](../src/engine/characters/crowd.js), [gait](../src/engine/characters/gait.js) and the [near body](../src/engine/characters/person-body.js). A world clock, roles, needs and opportunities can drive activity. Route decisions and detailed physical contact have different levels of fidelity.
2. **Heath plaza.** The [promenade](../scripts/heath-promenade.mjs) uses local knowledge of stalls, benches, counters and station flows. See [roles and assignments](people-body/heath-human.md) and the [Wharf inspector](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&view=eye&person=anya). Some destinations, service gestures and timing are authored. Steering and reservations react to occupancy. The map is a local table. Connecting it to real London place data or a fictional equivalent is a design direction. In the café, `arms=avbd` enables [two elbow solves](../scripts/heath-cafe-arms.mjs).
3. **Heath AVBD ensemble.** In [the street entry point](../scripts/heath-streets.mjs), `solver=avbd` switches to standing bodies and bypasses the promenade. Add `test=pushoff` for walking, `stride=tendon&pace=varied` for individual variation and attention, then `direction=scatter` for the rehearsal. The bodies travel in lanes, sense obstruction and brake. They cannot freely steer around furniture. Sixteen people are sixteen independent body solves.

**Trace a walking step.** [The spatial solver](../src/engine/characters/avbd-frontal.js) carries three translations, pitch and roll per link. The phase controller in [avbd-step.js](../src/engine/characters/avbd-step.js) requests shift, lift, swing and placement. Foot pressure, clearance and balance gate transitions. In [the adaptive reach trial](people-body/variation.md#movement-and-loss-of-support) the walker projects its centre of mass 0.32 s ahead. Losses dropped from 46 to 35 in 90 trials. A more aggressive reach hit 6.11 times body weight. A visible step forward is a poor success criterion on its own.

**Trace a surprise.** The [ensemble](../scripts/heath-ensemble.mjs) advances first. [Attention](people-body/variation.md) reads pose and a snapshot of visible signals. A large unfamiliar threat can outweigh an everyday gull. A neighbour's gaze is evidence about what they noticed. The flight path is authored, visibility is approximate and the expressive head turn adds no reaction torque. The [director](people-body/director.md) translates a shared revision into requests for subsequent motion. A host can call `window.lucidDirector.revise` in the rehearsal. See [the message format](../skills/scene-direction/SKILL.md). Local safety, attention and movement can run with no writer. Never put a paid language model in the balance loop.

**Try to break the scene.** [Shift Mira2's seat](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=seat&model=human&speed=.5&yard=41&v=heath-alarm-1). The seat model starts seated and senses load on four patches. [Pressures and protective reactions](people-body/reactions.md) show why a hand gesture alone cannot rescue lost support. In the [uneven yard](people-body/variation.md#uneven-ground-is-still-a-failure-case), choosing a surface once per tick reduced impulse error, yet all six walks failed within 7.5 seconds. The Titan yard tests 1.352 m/s² gravity, drag and added equipment mass. The Titan market backdrop still has Earth gravity.

## Where it fits in the graphics system

The [convergence plan](convergence-plan-20261214.md) brings together Moglob's geographically grounded data, Drift's procedural places and Lucid's editable descriptions. Shared rendering, coordinates and character interfaces are the aim. The current host still contains specialised paths.

| Area | Entry point and architecture |
| --- | --- |
| Host | [Open the app](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/). [Main](../src/main.js) resolves the URL against the [world registry](../src/worlds/index.js). [Player](../src/engine/player.js) owns the camera, renderer and frame loop. [World](../src/engine/world.js) owns scene objects, layers, timing, simulation callbacks and disposal. |
| Places | [Moglob](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob) uses geographic tiles, [local coordinates](floating-origin-20261214.md) and [placed scenes](../skills/placed-scenes/SKILL.md). [Docklands](../LONDON.md) is a local district. [Drift City](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#expedition) retains its own WebGPU passes. Compare the [engine port](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity) and [convergence record](drift-convergence-20261214.md). |
| Authoring | A [Lucid document](../LUCID.md) carries parameters, structure and animation. The [node editor](../NODES.md) and S-expression view expose the same draft. The [portable signed distance field](../SDF.md) is a directed acyclic graph. The experimental AVBD controllers are code and WGSL shaders. They are not editable through the Lucid node UI. |
| Drawing | Three.js scene data feeds [native WebGPU passes](../src/engine/gpu-world.js). [Field rendering](../src/engine/field-gpu.js) compiles, bounds and evaluates implicit shapes. [Splat Studio](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#splats) includes a separate [field-to-splat route](../SPLATS.md). See [compositing](compositor-20261215.md) for depth and mixed surfaces. |
| External control | [Sensor and command packets](../AGENTS-CONTROL.md), [live edits](../LIVE-EDIT.md), [WebMCP](webmcp-20261214.md) and a [local bridge](../MCP-LOCAL.md) let tools inspect or influence the app. A tool can request a behaviour without taking over the joint solver. |
| Device budgets | [Field performance](../FIELD-PERFORMANCE.md), [Quest and WebXR](../skills/quest-webxr/SKILL.md) and [WebGL2 fallback](webgl2-fallback-20261215.md) cover different paths. A successful fallback in the main app says little about a standalone WebGPU study. Measure rendered frames, headset callbacks and simulation ticks separately. |

**Art direction.** The [five reference stills](visual-studies.md#the-five-references-in-the-order-supplied-on-16-december) span London commuters, Crumble, Jubilee Park cloth, stall lighting and Titan. The [visual workflow](../skills/goose-visual-studies/SKILL.md) takes a repeatable camera and moment from the engine, isolates one problem in a study, then checks the result in motion and from a second view. A painted highlight can look excellent in the source frame and slide off a helmet on the next step.

**Houdini 21.** The useful comparison is the separation of rig, attachments, activation, tissue, skin and cached motion. The [interchange notes](../skills/houdini-interop/SKILL.md) describe what a future round trip must preserve, including units, frames and who supplied each channel. There is no verified Otis interchange or parity result. The talk was background. Use the papers, implementations and numerical tests for technical claims. See also [FX, game controllers and learned movement](people-body/motion-control-references.md).

## Run the checks

From the full `danbri/glitchcan-minigam` checkout, read [CLAUDE.md](../../CLAUDE.md) and change into `lucidleangoose/`. The main viewer uses sibling code elsewhere in the repository. For the track alone, the [five-file local launch](people-body/run-controller.md#running-without-an-ai-service) works without Node, internet access or retraining. A hosted page needs the files again on reload.

**Fast checks.** Use Node 24. Run `npm ci` on a fresh checkout. The three suites below cover the fitted actor and rig, tetrahedral mechanics and scene direction. They passed 18 tests at this snapshot. Lean 4.36.0 is optional for running the demos.

```sh
node --test --test-isolation=none tests/heath-run.test.js tests/heath-vbd.test.js tests/heath-director.test.js
(cd lean && lean Run.lean && lean VBD.lean)
```

[Run.lean](../lean/Run.lean) checks such identities as opposing motor work, tendon work and rebasing. [VBD.lean](../lean/VBD.lean) covers local energy, solve and sampling algebra. Run the first file explicitly. The [Lake target list](../lean/lakefile.toml) includes VBD but omits Run. The [renderer proofs and generators](../LEAN.md) have their own `npm run verify:lean` check. These proofs leave floating-point error, GPU ordering and biological validity to experiments.

**Browser checks.** Use Playwright with Chromium. Adjust the executable path for your machine. The first two commands print JSON. Compare with the [integrated trials](people-body/run-integrated.json) and [baseline trials](people-body/run-webgpu.json). A different GPU can change floating-point results.

```sh
export CHROMIUM=/usr/bin/chromium
RUN_POLICY=1 node scripts/heath-run-check.mjs
RUN_POLICY=0 node scripts/heath-run-check.mjs
node scripts/heath-run-smoke.mjs
```

The live page defaults to the learned actor. The audit defaults to the earlier reflex. The smoke test blocks new requests during play, switches actors, perturbs the body and forces device loss during readback. Retry starts from rest with the selected person and pace. The original iOS failure remains [a separate diagnostic](people-body/motion-judge.md#gpu-interruption-on-startup). Preserve [touch and pinch behaviour](../skills/goose-visual-studies/SKILL.md#pinches-stay-in-the-demo).

For example, after changing `run-control.js`, rebuild with `node scripts/build-heath-screen.mjs` before running the smoke test. The numerical audit bundles the source on demand. The UI test opens the **published files in the checkout**, so it can pass against an old bundle if you skip this step.

[build-heath-screen.mjs](../scripts/build-heath-screen.mjs) bundles the standalone studies. The main app uses `npm run dev` and `npm run build` with Vite. Its published `app/` is generated separately under the [release procedure](handoff-20261216.md#procedures). Keep the [activity log](https://danbri.github.io/glitchcan-minigam/lucidleangoose/worklog.html) and [session research map](../skills/scene-direction/session.md) close when interpreting older results.

## Evidence worth challenging

| Recorded result | What remains uncertain |
| --- | --- |
| [Running](people-body/run-controller.md#what-changed). Both bodies averaged about 2.70 m/s at Steady. Ana had 61 ms mean flight, Mira2 66 ms. All 16 intact ten-second trials alternated landings after startup. | Steady peaks near 2.33 times body weight conceal a 3.80 peak for Mira2 on a pace change. Halving calf pull initially accelerated both, then both lost support. Ankle work is net negative. Hip work and numerical tendon loss are high. |
| [Push accounting](people-body/reactions.md). Subtract the unpushed twin's momentum change and account for the change in ground impulse. Eight matched trials recovered the shoulder impulse within 0.002313 N·s. | Similar distance or step counts can reflect a shared braking trigger. Recovery from a handful of pushes does not establish robust balance over all gait phases. |
| [Shared street skinning](people-body/street-fit.md). Reusing a fitted surface for shadow and camera gave a 4.85× median improvement in one Wharf test, with identical captured pixels. | A frame still took about 1.3 seconds on SwiftShader. The separate track achieved 11.7 and 20.6 physics ticks per wall second in two software runs. Real time needs 120. Physical iOS and Quest 3 performance are open measurements. |

### Questions for a technical review

* **Energy and control.** If tendon integration changes while the actor stays frozen, how much of the weak-calf speedup survives? Compare signed hip and ankle work, stored energy, braking impulse and cumulative loaded slip at equal speed.
* **Transfer.** Can the spatial walker and the planar runner share a measured contact and actuation interface while retaining lateral balance and independent head inertia? Test unseen body proportions, grade changes and pushes at several phases. Keep the failed yard seeds.
* **Agency.** Can a person discover an occupied seat, choose an alternative and abort when support disappears? Specify which signals the character can sense, which belong to the map and which are visible only to the test harness.
* **Visual credibility and scale.** Which features need simulation at contact distance, and which can be approximated farther away? Compare force traces with the visible shoe, clothing and gaze across a camera move and a change of detail level. Count the GPU work per person.
