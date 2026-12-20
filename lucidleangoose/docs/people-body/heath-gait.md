# Hampstead Heath, Earth −1 · Stride and impact trials

[Walk](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=walk&form=F) · [Run](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=run&form=M) · [Shift](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=shift&form=F) · [Balance](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=balance&form=M)

Use WebGPU. Drag to orbit. The bottom bar switches exercises and launches a ball. For an easier look at contact, select ¼× inside the top-left drawer. Change mass from 50 to 110 kg to restart at the new load. A paused trial stays paused. In Soft tissue, edit the thighs, calves, upper arms, abdomen, glutes, jawline and chest separately. Switching forms preserves those settings for each form until reload.

M and F share [one fitted atlas and muscle routes](heath.md). The distinct shoulder, jaw, chest, waist, hip and leg profiles are artistic choices. The presets describe two individuals, with no inference about a person's strength from their appearance. Changing layer depth affects the surface and its local inertia. Total body mass is a separate input.

## Four starting profiles

[F walk](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=walk&form=F&model=human) · [F run](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=run&form=F&model=human) · [M walk](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=walk&form=M&model=human) · [M run](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=run&form=M&model=human)

Each row records one [preset](../../scripts/heath-presets.mjs) from Dan’s screenshots. The last seven columns give the slider readings in mm. The shoulder impulse is in N·s. It applies to a manual push.

| Model | kg | Push | Thighs | Calves | Upper arms | Belly | Glutes | Jawline | Chest |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Clothed F | 110 | 20 | 19.9 | 15.8 | 39.6 | 22.1 | 33.6 | 18.0 | 32.5 |
| Clothed M | 110 | 20 | 19.0 | 13.5 | 23.4 | 23.8 | 32.0 | 17.0 | 18.2 |
| Kit F | 109 | 22 | 4.8 | 6.3 | 9.9 | 28.9 | 8.0 | 13.0 | 22.1 |
| Kit M | 109 | 22 | 12.3 | 9.0 | 4.5 | 25.5 | 8.0 | 13.5 | 19.5 |

**Clothed human** opens F from the side and M from the front. Dragging keeps your own camera angle. The original Walk, Run and Shift links open **Training kit**. The plain Balance page keeps its 74 kg, 8 N·s control. Edits stay with each model and form until reload. **Restore depths** affects only the current row’s seven regions. Switching models while paused transfers the pose between GPU buffers if mass changes. A deliberate mass slider change restarts the trial.

In [eight 10 s trials](heath-profiles.json), both clothed figures covered 11.60 m walking and 20.84 m running. At a given mass they share the same controller. Different tissue depths change local inertia without changing foot placement. In the two complete walking strides before the volleyball, the upper arm’s outer layer moved 18.82 mm RMS for clothed F and 7.29 mm for clothed M. The readings use 3D displacement relative to each moving support, averaged over both sides. The corresponding run values were 57.31 and 18.77 mm. The larger motion needs a check against real tissue. Peak walking support reached 2,098 N at 110 kg, still high.

To reproduce, run `CHROMIUM=/usr/bin/chromium GAIT_MODEL=human GAIT_FORM=F node scripts/heath-gait.mjs`. Repeat with M and with `GAIT_MODEL=kit`. Without a form the original 74 kg test stays available. Use `CHROMIUM=/usr/bin/chromium node scripts/heath-screen-smoke.mjs --profiles` to check the four sets of controls.

## Clothing on the GPU

[Two textured adults and a running lioness](heath-human.md) use the same study screen and a separate gallop test.

[Training kit](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=walk&form=F&model=kit) · [Street clothes](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=run&form=M&model=casual) · [Coat and bag](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=walk&form=F&model=coat) · [Pressure suit](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=run&form=M&model=loper) · [Glider](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=run&form=F&model=glider) · [Android](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=walk&form=M&model=android) · [Exoskeleton](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=walk&form=F&model=exo)

Pause after a volley. Open the menu and change **Model or view**. Look at the same instant in Training kit, Soft tissue, Coat and bag, or Anatomy. Drag to turn. The kit is a fitted layer on the [anatomical envelope](../../scripts/heath-surface.mjs). The seams follow material points through all seven tissue deformations. It assumes no slip. The two forms share the same cut.

The six city looks use the actual [near walker shapes and materials](../../src/engine/characters/heath-outfits.js) from Canary Wharf and Titan City. The [build](../../scripts/build-heath-screen.mjs) packs the signed distance field (SDF) primitives into tables. A [GPU pass](../../src/engine/characters/heath-field.js) fits each group to the current joints and local tissue, computes bounds, then draws the fields with depth. These stylised bodies have coarser surfaces than the kit. During a guard the ankle spread had incorrectly widened the hip sockets, showing a patch of trousers through the coat. Fixing the hip anchors and adding clearance over both thighs removed the patch in the three views checked. Other poses can still intersect.

The [garment solver](../../src/engine/characters/heath-cloth.js) integrates two hem displacements, a suspended bag, a tighter pack and a hinged cape at 240 Hz. The legs shear the hem and limit its lag to 45 mm. The bag and pack respond to changes in mounting velocity. The cape also trails in the air. All states advance even with another model selected. Pausing freezes them all. They have no feedback on the body and no fabric self-collision. The fitted kit has no loose panels.

In the [walking comparison](heath-guard.json) at 74 kg, peak change from the unstruck control in the pair of hem displacements was 63.5 mm for the volleyball and 29.9 mm for tennis. Bag displacement changed by 7.7 and 4.4 mm, pack displacement by 3.7 and 2.1 mm. These are vector lengths in the local solver state, before display limits. JavaScript handles setup, input and timing. The demo never reads body or clothing state back from WebGPU.

## What moves the walker

The [stride solver](../../src/engine/characters/heath-gait.js) runs at 240 Hz on the GPU. Ground forces, gravity and impacts move the centre of mass. Ground forces and impacts also turn the trunk. Arm swing exchanges angular momentum with the trunk. Six muscle groups per leg supply effort through their changing lever arms. Speed affects both foot placement and cadence. The controller can accept a landing in the final 15% of the stride. When either pad gets within 0.05 mm of the ground, elapsed contact time starts to govern weight transfer, pressure along the sole and the runner’s upward impulse. The clock still controls foot pitch, swing clearance and release at 61% of a walking stride or 41.6% of a running stride.

Late in swing the brake uses estimated time to ground and the velocity of the rotating pad. Walking height demand follows an arc over the supporting ankle, with its high point 30 mm ahead. An extensor preload keeps the supporting leg active while the walker ducks. The arms respond to the opposite ankle’s lead and closing velocity through the 50 ms delay.

In early trials with free trunk pitch the walker fell after about 2.75 s. Landing farther forward at higher speeds restored support. A raised toe could still carry load more than 30 mm above the [ground](../../src/engine/characters/heath-ground.js), and the leg could exceed its reach by 3.58 mm. The solver now limits load sharing to a 3 mm gap, brakes leg extension late in swing and aims for a lower hip height.

The model concentrates lower-body mass at the hip. Massless thigh and shin links connect the hip to the ankle. The arms act as rotors. Stance windows and foot clearance are control targets. The 2.8× strength multiplier applied to half the standing capacities is uncalibrated.

### Measured in Chromium SwiftShader

[Six 10 s trials](heath-gait.json) covered walking and running at 50, 74 and 110 kg. Both balls rebounded in every trial after launches at 5 and 7.5 s. The table gives 74 kg results. Travel, support and knee flexion cover the full trial. Pitch and cadence cover the last two complete strides before the first launch. Pitch measures the hip-to-shoulder line from vertical.

| Exercise | Travel | Time below 1 N support | Peak support | Knee flexion | Pitch span | Steps/min |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Walk | 11.55 m | 0% | 1,428 N | 13–71° | 4.99° | 113.06 |
| Run | 20.78 m | 18.21% | 1,895 N | 19–124° | 1.67° | 162.71 |

The 10 s trials use the first 14,400 ticks in total from [six 30 s traces](heath-gait-30s.json). These opening intervals included 132 landings after reset. The maximum loaded gap was 2.998 mm and fixed-pivot error stayed below 0.001 mm. Across the full 30 s trials, the maximum loaded gap was 2.999 mm and fixed-pivot error stayed below 0.002 mm. No leg exceeded its reach. At 74 kg the walker covered 35.31 m and the runner 62.67 m.

### First touch

Checking a planted foot missed an unloaded heel sliding before the leg took weight. The [previous build and failed trials](heath-landing.json) show the problem. At 74 kg over 30 s, walking gave a median 12.32 mm of travel before loading and a maximum of 36.47 mm. In the run, 14 of 80 landings had no observed first touch. Raising swing clearance by 18 mm missed five of 18 walking touches in 10 s. A fixed braking speed left the runner without support for 62.5 ms during the first guard.

The new traces account for all 411 landings. Each took at most two ticks (8.33 ms) to exceed 1 N. Maximum horizontal arrival speed was 0.161 m/s rounded up. At 74 kg the walking mean fell from 0.944 to 0.075 m/s. Measured travel before loading stayed below 0.002 mm across the six trials. This value is near numerical precision. The [test](../../scripts/heath-gait.mjs) sums travel along the ground while the lower pad is within 0.05 mm until load exceeds 1 N. It excludes motion between ticks, pivot changes and subsequent sliding. The default limits are 0.05 mm of travel, three ticks to load and arrival speed below 0.35 m/s.

### Walking references

The [recorded CMU 02_01 walk](heath-walk-reference.md) gave 108.68 steps/min and 3.54° of pitch variation across two strides. The [comparison before and after braking](heath-stride-profile.json) aligns two pre-impact strides at peak right knee bend. It samples each stride at 10% intervals, excluding the repeated endpoint from the errors. Mean absolute knee difference fell from 13.14° to 8.48°. Estimated hip height difference fell from 55.4 to 26.8 mm. At 80% the knee still bends about 39° against 14.43° in the recording. Ground height, landmarks and speed differ. The live solver receives no recording. This single clip has no force or running data.

**Open regression.** Peak walking support at 74 kg rose from 1,096 N to 1,429 N over 30 s, about 1.97 times body weight. Two early height arcs overextended the leg by 1.36 and 8.05 mm. A 10 s pass still stretched by 2.31 mm at 50 kg over 30 s. Stronger terminal braking fixed that. Restricting lift to 0.67–1.28 g then gave 14.63 mm of stretch, so the wider limits remain. Check measured ground forces and late knee timing before tuning yaw. Recorded pelvis yaw spans 16.57°, shoulder yaw 4.98° and their relative rotation 14.56°.

The [Canary Wharf and Titan City comparison](heath-city-reference.json) used one adult walking straight at 1.03 m/s on level ground. At 72 Hz the CPU planner and nearby body solver both gave 89.56 steps/min. Pitch varied by 0.29° and 1.36° respectively. The nearby body's shoulder rotation relative to its hips spanned 18.62°. A one-frame push from behind advanced it 8.33 mm and changed pitch by up to 0.57°. The planner still set forward speed. This comparison excludes distant figures animated by the GPU.

The two live cities retain their CPU navigation and pose controllers. Heath has no independent pelvis and shoulder yaw or social gaze yet. The earlier [Drift expedition](../../src/expedition/scene.wgsl) animates its own fields by distance in a shader. The six models here come from the shared crowd library. This study leaves all three world loops unchanged.

### Guard after impact

In [paired trials at 74 kg](heath-guard.json), the body first diverged from the unstruck control at chest contact. The impact impulse triggered a guard after 12 ticks (50 ms) in all four trials. During walking the volleyball increased elbow flexion by up to 78.66°, lowered the hip by 62.57 mm and reduced cadence by 5.92%. The tennis ball produced 38.27°, 26.21 mm and 3.08%. During running the volleyball changed pitch by up to 5.03°. These peaks occurred within the two seconds after launch.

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
scratch=$(mktemp -d)
for kg in 50 74 110; do
  trace="$scratch/walk-$kg.json"
  KG=$kg GAIT_SECONDS=30 GAIT_TRACE="$trace" node scripts/heath-gait.mjs
  KG=$kg GAIT_SECONDS=10 GAIT_REPLAY="$trace" node scripts/heath-gait.mjs
done
# For the paired comparison pass a second trace, with bc85da35 first.
node scripts/heath-stride-profile.mjs "$scratch/walk-74.json"
node scripts/heath-screen-smoke.mjs
```

The screen check disables GPU state readback. It exercises both forms, all six fields and the kit from two angles, multiple viewport sizes and an embedded view inside a scrollable parent. The parent scroll position, viewport dimensions, resize count and scale must stay unchanged through wheel input and drawer use. Synthetic pinch checks cover event cancellation. Physical touchscreen and headset checks remain outstanding.
