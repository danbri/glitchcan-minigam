# Balance in a crowd

21 December 2026 · Hampstead Heath experiments · WebGPU

Open [Titan market](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=titan&solver=avbd&v=10). Tap **Ana**, then **Mira2** after she settles. Each tap applies the same horizontal impulse at the selected person's shoulder. Watch the share of ground force on the toes. Reverse the sign and try **All 16**. Each person faces a different direction, so forward is local. Drag to orbit. Use [the profile view](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&solver=avbd&view=side&v=10) to see the lean or [Canary Wharf from above](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&solver=avbd&view=all&v=10) to check the whole cast.

![Ana and Mira2 with the controls below their feet](ensemble/pair.jpg)

| All 16 in Titan | Phone in Canary Wharf |
| --- | --- |
| ![Sixteen separate figures in the plaza](ensemble/all.jpg) | <img src="ensemble/phone.jpg" width="192" alt="Phone controls below Ana and Mira2"> |

## Which parts move

The [standing solver](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/src/engine/characters/avbd-body.js) runs one compute dispatch with 16 independent workgroups on a common clock. Each has 11 moving links including a free trunk with the head attached, ten bilateral joints and four unilateral heel and toe contacts. The solver does 16 sweeps per 120 Hz step. Gravity, a shoulder impulse, ground reactions and opposing tensions change link motion. The ankle controller senses centre of mass and velocity relative to the feet. Muscle paths have fixed moment arms. The pose drives local muscle and fat layers and cloth response.

The earlier throughput test shared the first person's inputs. This version reads each person's dimensions, mass, commands, tissue depths and support separately. Shoulder height and reach change pin locations, link centres and rotational inertia. Leg lengths and relative segment masses are still shared. The mesh and the physical model share parameters, but the mass does not come from integrating the surface. The solver works in each person's vertical plane. The two feet can lose contact with the flat floor. There is no lateral balance, stepping, contact with another body or collision with the stalls. Reset after loss of balance.

The [street bindings](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/scripts/heath-ensemble.mjs) let each draw read the two sides of one GPU body at an aligned offset. The display samples 40 bytes asynchronously for the two people in front, at most once per 65 ms during continuous playback. The renderer does not need that readback. Scene geometry counts were 578,655 triangles for Titan and 584,371 for the Wharf. These are scene counters before visibility selection.

The [café with Ana opposite Mira2](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=titan&view=cafe&guest=ana&arms=avbd&v=10) still runs the street behaviour and reduced walking controller, with AVBD at the two elbows. Standing mode has fixed starting locations and no walking or social tasks. Neither mode is a full 3D crowd contact solve.

## The same state on five surfaces

Open [Ana as an SDF](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&model=sdf&v=heath-ensemble-2), [as splats](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&model=splat&v=heath-ensemble-2) or [in her flight suit](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&model=human&v=heath-ensemble-2). Push, pause, then change **Model or view** in the drawer. The automated test observed a change in trunk angle from 0.0393 to 0.0812 radians. All five views kept the same paused angle through a camera turn.

| Anatomy SDF | Splats | Wharf field | Titan field | Fitted mesh |
| --- | --- | --- | --- | --- |
| ![SDF](ensemble/sdf-push.jpg) | ![Splats](ensemble/splats.jpg) | ![Wharf](ensemble/street.jpg) | ![Titan](ensemble/titan.jpg) | ![Ana](ensemble/mesh.jpg) |

The fields and Gaussian splats approximate anatomy and clothing. The splats still blur the joints and face. The fitted mesh carries the detailed identity. The field shapes use joint positions and activation as drawing inputs. They do not define the force paths or contact surfaces. These results establish binding and balance only. No Houdini comparison or device frame rate has been established.

## Equal shoulder impulses

After a two-second settle, apply a single impulse to everyone. Read horizontal trunk centre travel relative to rest and the summed heel and toe loads 150 ms later. Positive is forward.

| Person | Rest heel / toe (N) | +11 N·s travel (mm) | Heel / toe (N) | −11 N·s travel (mm) | Heel / toe (N) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ana, 74 kg | 427 / 302 | +24.7 | 112 / 618 | −24.5 | 721 / 0 |
| Mira2, 110 kg | 598 / 484 | +17.9 | 323 / 760 | −17.2 | 947 / 134 |

All 16 recovered to within 0.015 rad of their own resting angle three seconds after the 150 ms sample, for both directions. Next, push Ana alone on the first half of a step. At rest, 150 ms and recovery, compare trunk displacement, pitch, arm, shoulder height, clock and heel and toe loads with two solo runs. Ana matched the pushed control and Mira2 matched the untouched control within 0.00001 in the respective units. A rejected command for the last actor left the pending impulse and clock intact.

On Chromium SwiftShader, two 120 Hz steps with full pose and state readback took 5.4–10.8 ms across four medians of 11 submissions for the mixed batch. The identical 74 kg control took 2.6, 2.5 and 5.4 ms for 1, 2 and 16 actors in one run with nine submissions per size. These software timings include submission and readback, exclude street rendering and vary with machine load. Measure on Quest 3 before using these as a frame budget.

[Lean](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/lean/VBD.lean) checks that byte ranges for different slots cannot overlap given the stride bound, and checks the shoulder impulse moment identity over rationals. The WebGPU test separately checks offset alignment and correspondence between rendered and solved records. Neither verifies convergence or all WGSL floating-point operations.

## Reproduce from lucidleangoose

```sh
export CHROMIUM=/usr/bin/chromium
node scripts/build-heath-screen.mjs
node --test --test-isolation=none tests/{heath-*,lion-gait,tissue-response,people-stance}.test.js
(cd lean && lake build VBD)
npm run verify:lean
node scripts/heath-ensemble-check.mjs
MASS=74 KICK=13 COUNTS=1,2,16 node scripts/heath-body-check.mjs
HEATH_SHOTS=/tmp/streets node scripts/heath-streets-smoke.mjs --ensemble
CAST=ana,mira2 HEATH_SHOTS=/tmp/solos node scripts/heath-wardrobe-smoke.mjs --standing
HEATH_SHOTS=/tmp/views node scripts/heath-wardrobe-smoke.mjs --bindings
```

Next, remove support under one foot and measure transfer to the other foot. Test a recovery step on a changed surface before using the standing solver to replace the walking controller.
