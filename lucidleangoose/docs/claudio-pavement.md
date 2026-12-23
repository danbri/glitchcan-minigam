# What would Claudio do at a blind exit?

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
