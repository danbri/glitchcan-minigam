# Ana and Mira2 on the Heath

21 December 2026. Use a WebGPU browser. Choose **Ana** or **Mira2** from the top of the person menu. Drag to orbit. Tap Pause before switching to compare the same point in a walk.

| [Ana in linen](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&exercise=walk&outfit=linen&v=heath-body-1) | [Mira2 in linen](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&exercise=walk&outfit=linen&v=heath-body-1) |
| --- | --- |
| ![Ana in front view](stance/ana-front.jpg) | ![Mira2 in front view](stance/mira2-front.jpg) |
| ![Ana walking](stance/ana-walk.jpg) | ![Mira2 walking](stance/mira2-walk.jpg) |
| [Push Ana](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&v=heath-body-1) | [Push Mira2](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&v=heath-body-1) |
| ![Ana under load](stance/ana-push.jpg) | ![Mira2 under load](stance/mira2-push.jpg) |

## Identity in motion

[Compare faces](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&exercise=walk&outfit=linen&focus=head&v=heath-body-1). The figures share the F scan, UV map, lower limb lengths, joint layout and controller. The form sliders and the two new presets leave the original Mira unchanged. The heads differ in jaw, chin, cheek, eye sockets, nose, lips, brows, hairline and complexion. The mouth comes from the original scan. A local resampling changes the resting lip gap. The first fringe lift stretched the eyes and a second pass duplicated part of a brow. Check both the blink and the neutral expression after changing the forehead mapping. The scan still limits detail at the eyes, lips and hair.

The new upper body lengths differ by 76 mm. Ana has a shorter reach and a higher shoulder-to-hip width ratio. Mira2 carries more volume at the waist, hips and thighs. Shape controls dress the surface. The initial standing solver used common segment lengths and mass fractions. [The mixed standing solver](avbd-ensemble.md) now uses the fitted trunk length and arm reach. The masses are simulation inputs. The mesh volume does not determine them.

The walk and run links use the 240 Hz Heath gait. The walk has individual pace and arm excursion goals. Running uses one speed goal. Chromium SwiftShader, ten seconds including two shots, with cadence measured across the last two full strides before the first shot.

| Walker | Walk distance | Walk steps/min | Run distance | Run steps/min |
| --- | ---: | ---: | ---: | ---: |
| Ana | 11.63 m | 116.2 | 20.79 m | 162.7 |
| Mira2 | 10.32 m | 109.8 | 20.83 m | 162.8 |

Both shots rebounded in all four trials. Both runners still have nearly the same cadence. Test independent run goals against toe clearance, support and impact response before changing the shared run controller.

## What AVBD moves

Open a **Push** link above. The default playback rate is half speed. Let the figure settle, press a push button once and watch the heel and toe forces. Use the drawer to change mass, impulse, friction or muscle drive. Reset after losing support.

[The solver](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/src/engine/characters/avbd-body.js) advances eleven planar rigid bodies on WebGPU. One trunk carries the head. Each side has a thigh, shin, foot, upper arm and forearm. Gravity and shoulder impulses act on a free body. Ten pins and four unilateral foot contacts use sixteen alternating primal and dual sweeps per 120 Hz step. One workgroup handles each person. The block solve eliminates two translations before solving for rotation. Ground friction is clamped to the current normal force. The UI samples 192 bytes asynchronously at most once every 70 ms.

Each joint receives equal and opposite moments from bounded tensions with fixed moment arms. An ankle reflex uses centre of mass and velocity relative to the feet. Passive angular stops remain when drive is off. This is a reduced actuator model. Surface tissue and cloth respond to accelerations downstream. The stance does not run volumetric muscle solves, lateral balance, head articulation, stepping or body-to-body contact. Only the feet collide. The first stance fell back under a single backward push. Moving the reference pressure forward and flexing the knees allowed recovery. A fall now stops when the trunk drops below 0.99 m or tips past 0.65 radians.

### Backward shoulder impulse after two seconds

| Model | Impulse | Resting heel / toe | Heel / toe after 150 ms | Trunk travel at 150 ms |
| --- | ---: | ---: | ---: | ---: |
| Ana, 74 kg | −13 N·s | 425 / 304 N | 720 / 0 N | −31 mm |
| Mira2, 110 kg | −19 N·s | 602 / 480 N | 1073 / 0 N | −31 mm |

Both recovered within 0.008 rad of their initial trunk pitch three seconds after either sign of impulse. Sampled joint separation and penetration stayed below 1 mm. The test checks the friction cone, reaction direction, joint response and unaffected control bodies. For 16 independent 74 kg bodies the median of nine two-step submissions with readback was 6.0 ms in an initial SwiftShader run and 13.5–16.2 ms with other render tests running. These are software timings without scene rendering. There is no Quest 3 frame-rate result.

[Lean 4](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/lean/VBD.lean) checks the planar virtual-work identity and the denominator-cleared Schur equation over rationals. It does not certify the WGSL, convergence or floating-point error.

[The Titan café](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=titan&view=cafe&arms=avbd&guest=ana&v=9) still uses [AVBD for two elbows](cafe-arms.md). [The new 16-person stance](avbd-ensemble.md) gives each actor separate dimensions, mass, reflex state and commands on a common clock. Weight transfer and a step onto a changed surface are still open.

## Reproduce from lucidleangoose

```sh
export CHROMIUM=/usr/bin/chromium
node scripts/build-heath-screen.mjs
node --test --test-isolation=none tests/{heath-*,lion-gait,tissue-response,people-stance}.test.js
(cd lean && lake build VBD)
npm run verify:lean
for k in 13 -13; do MASS=74 KICK=$k COUNTS=1,2,16 node scripts/heath-body-check.mjs; done
for k in 19 -19; do MASS=110 KICK=$k COUNTS=2 node scripts/heath-body-check.mjs; done
for p in ana mira2; do GAIT_PERSON=$p node scripts/heath-gait.mjs; done
export HEATH_SHOTS=/tmp/heath
MATCH=1 CAST=ana,mira2 node scripts/heath-wardrobe-smoke.mjs --heads
node scripts/heath-wardrobe-smoke.mjs --matched
node scripts/heath-wardrobe-smoke.mjs --standing
node scripts/heath-streets-smoke.mjs --guest
```
