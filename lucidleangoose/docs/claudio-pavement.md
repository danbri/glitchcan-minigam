# Claudio at Jubilee Park and the lifetime of a deck

27 December 2026 · [Day](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=Ce8XH6q2#moglob?view=claudio) · [Night](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=Ce8XH6q2#moglob?view=claudio&time=night) · [Frozen first test](https://danbri.github.io/glitchcan-minigam/lucidleangoose/snapshots/claudio-1/#moglob?view=claudio)

Use **Cinema** to cycle through Wide, Eyes and Free. **Barrier** puts a temporary closure across both directions of the pavement. **Photos** shows up to eight recent sightings. A picture is rendered from near Claudio’s eyes when possible. The sighting time and the captured display frame can differ. Observation is a geometric heuristic. It does not interpret those images.

## The invariant

The world continues without an audience. Changing a spectator, moving a camera, taking a photo, culling a mesh or changing its render detail must leave the same physical input history with the same outcome. A bad angle can cost the viewer a shot. Hiding Squibb from the outing to protect the camera was a mistake in an intermediate build. His actual patrol and Crumble are present here. An observer can elect to **act** in the world by placing the barrier. That is an explicit simulation input.

* [Moglob](../src/worlds/moglob.js) hosts a local simulation centred at Jubilee Park. [Placed scenes](../src/worlds/placed.js), traffic, crowd motion and contact use this fixed district in this mode. The spectator can still determine rendering, light detail and interface focus. This is a bounded district with an existing local road sample, and has no authority over the rest of London. Other views still have viewer-dependent simulation. Larger fleets retain time-budgeted planning.
* [Claudio](../src/worlds/claudio-walk.js) observes nearby positions and velocities at 10 Hz. He forecasts conflicts, tests stopping and compares lateral refuges on the actual pavement, allowing for a limb’s reach. The preferred circuit and heading, gait phase and the closure’s route location are authored. [Paw forces](../src/worlds/claudio-run.js) at 120 Hz share a friction budget. The route no longer overwrites planar position or velocity. The fox, walkers and cars retain their existing controllers.
* [Body space](../src/engine/body-space.js) adds a compliant response to [street contact](../src/engine/contact.js). Current owners write bodies, the solver sweeps compound discs between observed poses, damps closing motion and applies a bounded spring impulse. The street projects remaining overlaps and walls. Owners read corrections back before rendering. Two participating finite masses exchange equal and opposite impulses. Most existing actors are still prescribed obstacles to Claudio. The footprint sweep approximates linear travel at overlapping heights. It can detect a complete pass between two ticks without resolving time of impact. Initial spawn inside geometry, vertical motion, rapid rotation and layers thinner than the probes remain difficult.
* The [Squibb adapter](../src/worlds/claudio-street.js) queries current posed SDF groups after a bounds check. This is a CPU query of the field used by the shared WebGPU renderer. It is independent of draw visibility. A flying torso over the path leaves room beneath. The probes use finite differences for normals. This narrow phase samples only the current pose. It does not make Squibb yield or transfer forces into his joints. There is no new renderer or network service.
* [The camera](../src/engine/tracking-shot.js) scores nearby angles from the same side of the action against short possible advances, sun direction, approximate shade, facade highlights, water, nearby movers and SDF obstructions. It holds the chosen angle and limits pan speed and acceleration. A passing body may still block the shot. The predicted positions have no authority over anyone. The proof concerns the pan angle, not comfort for every viewer.

## Being carried is a physical dependency

[Moving support](../src/engine/moving-support.js) separates an identity, its current physical record and any pixels drawn. [London traffic](../src/worlds/londonTraffic.js) supplies four moving foredeck patches in district metres. Each lies between the cabin and bow rail, centred 17 m forward, 3 m above the local water plane. They follow continuous return lanes. Steering uses the hull chord. The four routes still use prescribed speeds. Riverbank clearances, navigation rules, vessel collisions, mooring, heave, roll, buoyancy and water entry are open work.

Call `world.supports.sample(foot, reach)` and `load(pawId, hit)` on contact. Refresh `anchor(pawId)` as the deck turns. The velocity at the contact includes angular velocity crossed with the offset. `deckGrip` caps the tangential impulse at friction times normal impulse. The anchor is a target. Loss of grip requires re-sampling. `release` frees that paw’s claim. `evict` refuses a loaded deck. Actual destruction via `remove` invalidates old hits even after ID reuse, and returns the IDs that lost support. Their owners must retain momentum and handle the fall. No actor currently boards the ferry. The live registry is local in memory. Persistence across a server restart or between river tiles remains to be built.

A long-lived ferry can keep a journey, identity and coarse pose while its visible mesh is absent. A wave can be a continuous field sampled at the same place and time by physics and rendering. A cloud may only need a reproducible weather state. A butterfly being followed or a particular leaf picked up needs identity for the duration of that relation. Drop fine detail when safe. Preserve anything that could still affect a dependent through support, attachment, observation or a promised rendezvous.

## Reproduce and falsify

Run from `lucidleangoose/` with the project dependencies.

```sh
node scripts/claudio-street.mjs
node scripts/claudio-street.mjs --paired
node --test --test-isolation=none tests/{claudio-street,encounter,patrol-proximity,resident-cast,moving-support,ferry-support}.test.js
npm run verify:lean
(cd lean && lake env lean Axioms.lean)
```

| Experiment | Observed result and limit |
| --- | --- |
| 120 s at 20 Hz, normal patrol, Crumble, companion, fox, 14 pedestrians, 12 vehicles | Waiting in the way produced 13 impulses and pushed Claudio backwards. An early sidestep returned him to danger too soon. With limb reach, raised pads and local refuge checks he moved aside on the first pass. Three later impulses remain. Route progress 151.44 m, longest halt 11.7 s. Minimum sampled planar proxy gaps to cars, fox and people were 1.091, 0.567 and 1.003 m. No Squibb contact in that run. |
| Paired run with 32 pedestrians, 12 vehicles, fox and patrol | In one run move the spectator far away on ticks 41–404, then return. 480 of 480 snapshots matched for the sampled dog, patrol, contact and pedestrian state. Both made 27.02 m of route progress in 24 s. The longest halt was 13.5 s and there were no impulses. The separate late-entry test exercises an actual collision. |
| Late cart entry on tick 17 or 58 at 20 Hz | Extreme 1.4 m crossing in one tick. Each hit the 70 N·s cap on a 20 kg body. Peak lateral departures 0.903 and 1.684 m. The second was still 31 mm off at 6.5 s. Both were within 1 mm at 8.5 s. Exact trace equality with and without camera follow. Separate cast test cuts away and back during real pedestrian and vehicle updates. |
| Posed Squibb | Surface picks on four feet, beak and chest agree with the field. A shoulder probe clears the overhead dive. A controlled test at a hidden paw produces outward velocity and ceases on separation. |
| Four hidden ferries, 1,500 s at 8 Hz | Local anchor to rendered transform discrepancy below 1 nanometre in JS arithmetic. This is transform agreement. It says nothing about slip. |
| 20 kg point load, initially moving with ferry 1, 120 Hz | With friction coefficient 0.8 and assumed normal impulse mg dt, peak offset over 300 s was 1.53 m with point-tangent steering in the snapshot, 0.176 m with hull steering in the app. With coefficient 0.001 it slipped off at 5.41 s. A dog’s four contacts remain to be simulated. |
| Lean and the browser | [Pavement.lean](../lean/Pavement.lean) bounds a scalar relative velocity change and the camera angle step, and justifies stopping an ordered conflict search early. The generated plans matched. The actual JS floats, field evaluations, coupled motion and collision freedom remain outside the proof. Phone-size Chromium used software WebGPU. Remote terrain and optional place overlays were unavailable in the isolated run. |

## Next physical test

Connect a landing to a moving foredeck. Check freeboard, gap, relative velocity, paw reach and traction each tick. Let one paw stay on the pier while another loads the boat. Move away without warning, release a rope, or withdraw support. Verify a slip or aborted boarding when no feasible step remains. Repeat with no camera, a camera on another boat and remote inputs arriving late.

For independent clients, make a simulation authority own monotonically numbered ticks, input windows and stable IDs. Accept intentions or bounded forces. Keep control rights separate from contact participation. Transfer the ferry, dependent bodies and contact history together across a region boundary. Test packet delay, disconnect, ownership change and replay. Scale broad phase by active interaction neighbourhoods and measure step cost before promising multiplayer capacity.


## Earlier headless experiment at a blind exit

23 December 2026 · [scene source](../src/worlds/wharf-detail.js) · [decision test](../scripts/claudio-pavement.mjs) · [braking proof](../lean/Pavement.lean) · [CPU test](../scripts/wharf-crowd-cost.mjs)

This is a headless experiment against the Lucid Goose graphics branch at [9bbf57477](https://github.com/danbri/glitchcan-minigam/commit/9bbf57477730c9de35509e331185648b5b1ec733). The public [Wharf](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob) and [pier gallop](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=BYxd8-jB#thames?view=gallop&light=day&cue=clue) remain separate. [Claudio's earlier body tests](claudio.md) explain why applying a translation to a galloping dog would hide important errors.

## One straight run

Take 33 m of raised pavement east of Jubilee Park on the park side of segment 1287 in the [London data](../public/london/credits.txt). We pick the lane in advance and sample the rendered street's step surface and static wall and trunk field every 10 cm, stopping short of both junctions. The dog cannot swerve or cross a road in this test. The fox follows [its existing trajectory](../src/worlds/wharf-life.js) without reacting to Claudio. A pedestrian and a car emerging from a driveway are synthetic crossing trajectories. The driveway position and whether its view is blocked are known inputs. There is no image recognition or actual driveway inferred from the map.

* Run a 1.4 × 0.5 m rectangle along the lane at up to 3.8 m/s. Integrate at 60 Hz with assumed acceleration and braking of 2.5 and 3.5 m/s². The score checks moving boxes continuously between ticks by linear interpolation. Require 1 m of empty space to the fox and pedestrian and 1.25 m to the car. These distances are provisional design choices.
* Observe every 100 ms. Estimate velocity from successive available positions. The basic brake checks for a conflict in stopping range. Prediction compares positions at the same future times over two seconds. At a transverse crossing also ask if the **rear** of the dog will have cleared before the other actor arrives. At a known blind exit reserve braking space before the near edge even when no car is observable. Once the view clears allow another observation for velocity. No future schedule goes into the policy.
* Remember a target after 0.2 s of continuous selection by [Claudio's attention model](../src/worlds/claudio.js). The shortlist has the fox and nearby trees with a coarse 2D wall and trunk visibility check. Only the attention test uses this check. Hazard observations are idealised except for masking the car. A memory stores time, observer and subject positions, ID and requested gaze. In trial 0 with the view restored at 10 s, the first was the fox at 1.7 s, observed from (142.13, 177.01) m towards (146.70, 174.72) m. This is a symbolic record. The actual eyes, focus and rendered pixels remain untested.

| Same 32 phase offsets | Finished by 45 s | Runs with overlap | Runs inside desired gap |
| --- | ---: | ---: | ---: |
| Keep going | 32 | 16 | 22 |
| Brake on proximity | 32 | 5 | 7 |
| Predict motion | 32 | 0 | 1 |
| Predict, car hidden until its nose is 0.5 m from lane centre | 32 | 6 | 12 |
| Predict and guard crossings, full view | 32 | 0 | 0 |
| Guard, exit remains blind | 0 | 0 | 0 |
| Guard, view restored at 10 s | 32 | 0 | 0 |

**Failure to progress counts.** An indefinitely blind exit needs another viewpoint, a different route or abandonment. With the view restored, minimum clearances were 1.267 m to the fox, 1.345 m to the human and 1.297 m to the car. The longest outing took 18.22 s.

In 256 additional seeded trials, vary the fox phase, crossing times, pedestrian speed (1–2 m/s), vehicle speed (2–6 m/s) and end of occlusion (5–13 s). All 256 finished, none overlapped, 254 held all three clearances and 171 recorded the fox. The worst vehicle gap was 1.269 m. Keep the two counterexamples. In run 0 Claudio stopped only 0.585 m from the pedestrian. In run 164 the fox came within 0.0173 m of his rear quarter while he was moving at 0.43 m/s. The rule for hazards ahead misses risk behind him. The script prints the offending tick in both cases. An earlier experiment that widened the prediction margin according to relative speed introduced an overlap. Re-evaluate stopping locations when changing margins.

**Proof boundary.** Lean checks the one-dimensional stopping budget in integer units. At most six reaction ticks and 66 braking ticks from the speed cap cover 2.41125 m, bounded by 2.42 m. Add nose length and clearance to the near edge. This assumes the proxy brakes as specified and a known static gate. Nothing here proves scene visibility, floating point, real paws or safety around a turning animal.

## Where the time goes

[Street crowd](../src/worlds/street-crowd.js) with the patrol loop sampled at 240 points, desktop population rules, fixed eye (142, 5.7, 171) m looking along the avenue, seed 37. Node 24.22.3 and Three r180 on the cloud CPU, 144 warmup updates then 576 measured at a simulated 72 Hz. These are independent timings in milliseconds per update, one run each. The camera limits selection of live fields. Distant people still use cheaper instances. Compact uses the existing smaller field pool (4 near, 12 mid instead of 12 and 32, also capping close body simulations at 4 instead of 6).

| Population | No camera median / p95 | Camera median / p95 | Camera simulation median | Camera body prep median | Compact camera median / p95 |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 500 | 16.00 / 26.70 | 10.58 / 15.96 | 3.46 | 6.83 | 6.99 / 11.70 |
| 1,000 | 17.76 / 25.05 | 17.03 / 26.07 | 5.90 | 11.01 | 10.81 / 17.38 |
| 2,000 | 20.73 / 29.46 | 19.74 / 27.58 | 8.14 | 11.48 | 14.27 / 22.70 |

At 1,000 the compact configuration saved 6.22 ms (36.5%) at the median. Its p95 still exceeded a whole 60 Hz frame (16.67 ms). The visual cost of fewer live characters needs testing from more than one viewpoint. Simulation includes population movement, thinking and pose work. Body preparation includes field updates and packing instances. Quantiles need not add. This excludes GPU rendering, the rest of the city, traffic, network, dog policy and full individual muscle rigs. There is no conversion from these counts to simultaneous players.

## The first shared street

Keep collision and sensing in metres even when drawing a distant person as a dot. Put a single authority in charge of the dog, vehicles, movable obstacles, contacts and event times. Replicate nearby actors, intents and corrections. Clients can spend different budgets on geometry and shading. [Remote goals](../AGENTS-CONTROL.md) and the [pose codec](../src/engine/magpie/telemetry-codec.js) are useful pieces. A 52-byte pose at 30 Hz is 1,560 bytes/s before transport, voice and world state. The local signed 16-bit millimetre coordinates need a separate world origin and actor position.

First try two clients, one dog and one moving occluder. One visitor calls Claudio while the other steps behind the van. Check both clients agree on the stop, line of sight, memory and resumption with 100–150 ms simulated round-trip time and packet loss. Record corrections and event disagreement before increasing the population. For a real mental photograph, save an occasional dog-eye image from the same scene at observation time. A later rendering from today's world state could place a different animal in yesterday's memory.

## Reproduce

From `lucidleangoose/` with project dependencies installed and the pinned Lean toolchain available, run

```sh
node scripts/claudio-pavement.mjs
(cd lean && lake env lean Pavement.lean)
node --test --test-isolation=none tests/{claudio-body,claudio-run,crowds}.test.js
node scripts/wharf-crowd-cost.mjs
node scripts/wharf-crowd-cost.mjs --camera
node scripts/wharf-crowd-cost.mjs --camera --compact
```
