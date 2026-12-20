# Hampstead Heath, Earth −1 · Stride and impact trials

[Walk](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=walk&form=F) · [Run](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=run&form=M) · [Shift](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=shift&form=F) · [Balance](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=balance&form=M)

Use WebGPU. Drag to orbit. The bottom bar switches exercises and launches a ball. For an easier look at contact, select ¼× inside the top-left drawer. Change mass from 50 to 110 kg to restart at the new load. A paused trial stays paused. In Soft tissue, edit the thighs, calves, upper arms, abdomen, glutes, jawline and chest separately. Switching forms preserves those settings for each form until reload.

M and F share [one fitted atlas and muscle routes](heath.md). The distinct shoulder, jaw, chest, waist, hip and leg profiles are artistic choices. The presets describe two individuals, with no inference about a person's strength from their appearance. Changing layer depth affects the surface and its local inertia. Total body mass is a separate input.

## What moves the walker

The [stride solver](../../src/engine/characters/heath-gait.js) runs at 240 Hz on the GPU. A periodic controller sets contact windows and requests forces from hip height, velocity, foot position and ground slope. Each leg recruits six routed muscle groups. Their tension and signed leverage determine the available effort along the requested direction. Ground reaction, gravity and impacts advance the hip. The camera follows it. Feet and [terrain](../../src/engine/characters/heath-ground.js) sample the same Perlin field, with gentler relief along the path.

This is a reduced model. The hip carries the body mass, the two leg links close geometrically to the ankle, the planted heel or forefoot is constrained, and trunk lean is fixed per gait. Arm effort uses simplified opposing pulls. The 2.8× strength multiplier relative to half the standing capacities is uncalibrated. Timing and foot clearance are prescribed objectives. Independent trunk dynamics, whole-body angular momentum, foot slip through pivot changes and reactive stepping after a large push remain open.

At 110 kg the first run lost support. Increasing the stance window from 38.7% to 41.6% of a stride and tracking the ballistic rise and fall restored repeated support. Walk uses 61%. In profile the first binding also pulled skin from the hip to the swinging hand. Mesh connectivity now separates the arms, and the inner thighs split farther up the leg.

### Measured in Chromium SwiftShader

[Ten seconds at 50, 74 and 110 kg](heath-gait.json) included a volleyball at 5 s and a tennis ball at 7.5 s. Both rebounded in every trial. At 74 kg the samples at 60 Hz gave the following results.

| Exercise | Travel | Time with less than 1 N total support | Peak support | Knee flexion |
| --- | ---: | ---: | ---: | ---: |
| Walk | 10.71 m | 0% | 942 N | 5–70° |
| Run | 19.95 m | 19.2% | 1,661 N | 20–118° |

The maximum error relative to the fixed contact pivot was under 0.001 mm in these two trials. That tests constraint arithmetic only. All six trials also completed 30 s, including 32.16 m walking and 59.92 m running at 74 kg. These checks establish numerical repeatability. They do not validate the motion against people or establish headset performance.

## Standing controls

[Weight transfer](heath-side.json) uses fitted gluteus medius and adductor longus paths with opposing neutral lever magnitudes of 52.91 and 65.65 mm. The [frontal approximation](../../src/engine/characters/reflex-lateral.js) places the ankles under the hips at ±93.53 mm. A two-second rightward effort briefly unloaded the right foot to 325.5 N. The hip travelled 49.9 mm and the right and left loads settled to 526.7 and 199.2 N during the hold. Mirroring the trial exchanged the loads within 0.0006 N.

The heel and forefoot now sit 55 mm behind and 160 mm ahead of the ankle, matching the shorter visible sole. The previous heel reached 17 mm too far back. A −14 N·s shoulder impulse now tips both the [74 kg](stance-gpu.json) and [66 kg](stance-66.json) models beyond the recovery limit.

[Ball strikes](heath-impacts.json) use a moving torso capsule, gravity and a single active ball. The next launch replaces it. At 74 kg, a 270 g volleyball at 12 m/s delivered 4.96 N·s horizontally and shifted the centre of mass 17.1 mm relative to an unstruck control. A 57 g tennis ball at 24 m/s delivered 2.32 N·s and shifted it 9.1 mm. The standing impact approximation uses a constant inverse effective mass of 0.035/kg. Spin, drag, arm collisions and catching are absent.

## Reproduce from lucidleangoose

```sh
export CHROMIUM=/usr/bin/chromium
node --test --test-isolation=none tests/heath-*.test.js
node scripts/heath-side.mjs
node scripts/heath-impacts.mjs
for kg in 50 74 110; do KG=$kg node scripts/heath-gait.mjs; done
GAIT_SECONDS=30 KG=74 node scripts/heath-gait.mjs
node scripts/heath-screen-smoke.mjs
```

The screen check disables GPU state readback. It exercises both forms, three viewport sizes and an embedded view inside a scrollable parent. The parent scroll position, viewport dimensions, resize count and scale must stay unchanged through wheel input and drawer use. Synthetic pinch checks cover event cancellation. Physical touchscreen and headset checks remain outstanding.
