# Hampstead Heath, Earth −1 · Stride and impact trials

[Walk](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=walk&form=F) · [Run](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=run&form=M) · [Shift](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=shift&form=F) · [Balance](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=balance&form=M)

Use WebGPU. Drag to orbit. The bottom bar switches exercises and launches a ball. For an easier look at contact, select ¼× inside the top-left drawer. Change mass from 50 to 110 kg to restart at the new load. A paused trial stays paused. In Soft tissue, edit the thighs, calves, upper arms, abdomen, glutes, jawline and chest separately. Switching forms preserves those settings for each form until reload.

M and F share [one fitted atlas and muscle routes](heath.md). The distinct shoulder, jaw, chest, waist, hip and leg profiles are artistic choices. The presets describe two individuals, with no inference about a person's strength from their appearance. Changing layer depth affects the surface and its local inertia. Total body mass is a separate input.

## Clothing on the GPU

[Training kit](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=walk&form=F&model=kit) · [Street clothes](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=run&form=M&model=casual) · [Coat and bag](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=walk&form=F&model=coat) · [Pressure suit](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=run&form=M&model=loper) · [Glider](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=run&form=F&model=glider) · [Android](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=walk&form=M&model=android) · [Exoskeleton](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=walk&form=F&model=exo)

Pause after a volley. Open the menu and change **Model or view**. Look at the same instant in Training kit, Soft tissue, Coat and bag, or Anatomy. Drag to turn. The kit is a fitted layer on the [anatomical envelope](../../scripts/heath-surface.mjs). The seams follow material points through all seven tissue deformations. It assumes no slip. The two forms share the same cut.

The six city looks use the actual [near walker shapes and materials](../../src/engine/characters/heath-outfits.js) from Canary Wharf and Titan City. The [build](../../scripts/build-heath-screen.mjs) packs the signed distance field (SDF) primitives into tables. A [GPU pass](../../src/engine/characters/heath-field.js) fits each group to the current joints and local tissue, computes bounds, then draws the fields with depth. These stylised bodies have coarser surfaces than the kit. During a guard the ankle spread had incorrectly widened the hip sockets, showing a patch of trousers through the coat. Fixing the hip anchors and adding clearance over both thighs removed the patch in the three views checked. Other poses can still intersect.

The [garment solver](../../src/engine/characters/heath-cloth.js) integrates two hem displacements, a suspended bag, a tighter pack and a hinged cape at 240 Hz. The legs shear the hem and limit its lag to 45 mm. The bag and pack respond to changes in mounting velocity. The cape also trails in the air. All states advance even with another model selected. Pausing freezes them all. They have no feedback on the body and no fabric self-collision. The fitted kit has no loose panels.

In the [walking comparison](heath-guard.json) at 74 kg, peak change from the unstruck control in the pair of hem displacements was 31.1 mm for the volleyball and 16.8 mm for tennis. Bag displacement changed by 6.1 and 3.4 mm, pack displacement by 2.4 and 1.3 mm. These are vector lengths in the local solver state, before display limits. JavaScript handles setup, input and timing. The demo never reads body or clothing state back from WebGPU.

## What moves the walker

The [stride solver](../../src/engine/characters/heath-gait.js) runs at 240 Hz on the GPU. Ground forces, gravity and impacts move the centre of mass. Ground forces and impacts also turn the trunk. Arm swing exchanges angular momentum with the trunk. Six muscle groups per leg supply effort through their changing lever arms. Speed affects both foot placement and cadence. The controller allows support for 61% of a walking stride and 41.6% of a running stride.

In early trials with free trunk pitch the walker fell after about 2.75 s. Landing farther forward at higher speeds restored support. A raised toe could still carry load more than 30 mm above the [ground](../../src/engine/characters/heath-ground.js), and the leg could exceed its reach by 3.58 mm. The solver now limits load sharing to a 3 mm gap, brakes leg extension late in swing and aims for a lower hip height.

The model concentrates lower-body mass at the hip. Massless thigh and shin links connect the hip to the ankle. The arms act as rotors. Stance windows and foot clearance are control targets. The 2.8× strength multiplier applied to half the standing capacities is uncalibrated.

### Measured in Chromium SwiftShader

[Six 10 s trials](heath-gait.json) covered walking and running at 50, 74 and 110 kg. Both balls rebounded in every trial after launches at 5 and 7.5 s. The table gives 74 kg results. Travel, support and knee flexion cover the full trial. Pitch and cadence cover the last two complete strides before the first launch. Pitch measures the hip-to-shoulder line from vertical.

| Exercise | Travel | Time below 1 N support | Peak support | Knee flexion | Pitch span | Steps/min |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Walk | 10.46 m | 0% | 1,096 N | 17–76° | 4.02° | 108.59 |
| Run | 20.18 m | 17.46% | 1,808 N | 17–125° | 1.34° | 161.09 |

Across 14,400 ticks the largest gap beneath a loaded heel or toe was 2.99931 mm, measured at the pose just before each force acted. No leg exceeded its reach. Fixed-pivot error stayed below 0.001 mm. This check excludes slip during pivot changes.

All [six 30 s repeats](heath-gait-30s.json) also finished, each with two rebounds. Maximum loaded gap was 2.9995 mm and fixed-pivot error stayed below 0.002 mm. The 74 kg model covered 31.37 m walking and 60.61 m running.

### Walking references

The [recorded CMU 02_01 walk](heath-walk-reference.md) gave 108.68 steps/min and 3.54° of pitch variation across two strides. The recording uses knee-bend peaks for timing. Heath uses stride phase. Speed, joint landmarks and surfaces differ. One clip cannot validate the gait and supplies no running or force data.

The [Canary Wharf and Titan City comparison](heath-city-reference.json) used one adult walking straight at 1.03 m/s on level ground. At 72 Hz the CPU planner and nearby body solver both gave 89.56 steps/min. Pitch varied by 0.29° and 1.36° respectively. The nearby body's shoulder rotation relative to its hips spanned 18.62°. A one-frame push from behind advanced it 8.33 mm and changed pitch by up to 0.57°. The planner still set forward speed. This comparison excludes distant figures animated by the GPU.

The two live cities retain their CPU navigation and pose controllers. Heath has no independent pelvis and shoulder yaw or social gaze yet. The earlier [Drift expedition](../../src/expedition/scene.wgsl) animates its own fields by distance in a shader. The six models here come from the shared crowd library. This study leaves all three world loops unchanged.

### Guard after impact

In [paired trials at 74 kg](heath-guard.json), the body first diverged from the unstruck control at chest contact. The impact impulse triggered a guard after 12 ticks (50 ms) in all four trials. During walking the volleyball increased elbow flexion by up to 77.7°, lowered the hip by 57.4 mm and reduced cadence by 5.1%. The tennis ball produced 38.1°, 27.8 mm and 2.6%. During running the volleyball changed pitch by up to 6.45°. These peaks occurred within the two seconds after launch.

## Standing controls

[Weight transfer](heath-side.json) uses fitted gluteus medius and adductor longus paths with opposing neutral lever magnitudes of 52.91 and 65.65 mm. The [frontal approximation](../../src/engine/characters/reflex-lateral.js) places the ankles under the hips at ±93.53 mm. A two-second rightward effort briefly unloaded the right foot to 325.5 N. The hip travelled 49.9 mm and the right and left loads settled to 526.7 and 199.2 N during the hold. Mirroring the trial exchanged the loads within 0.0006 N.

The heel and forefoot now sit 55 mm behind and 160 mm ahead of the ankle, matching the shorter visible sole. The previous heel reached 17 mm too far back. A −14 N·s shoulder impulse now tips both the [74 kg](stance-gpu.json) and [66 kg](stance-66.json) models beyond the recovery limit.

[Standing strikes](heath-impacts.json) use the articulated body's response at the point of contact. When both ends of the sole carry load without slipping, the calculation includes the ground constraint. Otherwise it uses the free response. At 74 kg, a 270 g volleyball at 12 m/s delivered 4.98 N·s horizontally and shifted the centre of mass back 17.1 mm relative to an unstruck control. A 57 g tennis ball at 24 m/s delivered 2.32 N·s and shifted it 9.1 mm. The [ball model](../../src/engine/characters/heath-ball.js) allows one ball at a time and omits spin, drag, arm collisions and catching.

## Reproduce from lucidleangoose

```sh
export CHROMIUM=/usr/bin/chromium
node scripts/build-heath-screen.mjs
node --test --test-isolation=none tests/heath-*.test.js
node scripts/heath-side.mjs
node scripts/heath-impacts.mjs
node scripts/heath-guard.mjs
node scripts/heath-city-reference.mjs
for kg in 50 74 110; do KG=$kg node scripts/heath-gait.mjs; done
for kg in 50 74 110; do KG=$kg GAIT_SECONDS=30 node scripts/heath-gait.mjs; done
node scripts/heath-screen-smoke.mjs
```

The screen check disables GPU state readback. It exercises both forms, all six fields and the kit from two angles, multiple viewport sizes and an embedded view inside a scrollable parent. The parent scroll position, viewport dimensions, resize count and scale must stay unchanged through wheel input and drawer use. Synthetic pinch checks cover event cancellation. Physical touchscreen and headset checks remain outstanding.
