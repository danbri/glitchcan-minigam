# The first orchard of Ana (history, 22 December 2026)

**This scene is replaced.** `#orchard` now opens the shared Ana in her orchard: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#ana?do=pick&place=orchard . Her body, her senses and her learned picking: [orchard-pick.md](people-body/orchard-pick.md). The trees: [orchard-trees.md](orchard-trees.md). The place: `src/worlds/place-orchard.js`.

The record below is about the old scene: one arm with a fixed shoulder, a planned path and a scan of her body. Its code went away on 23 December 2026. The last version is in commit [e710979a](https://github.com/danbri/glitchcan-minigam/tree/e710979a/lucidleangoose/src/worlds/orchard.js). The part "Three views" is about the store of world samples, which other scenes still use. The old addresses of the views open the nearest new view; they do not show what the text describes.

[Ana’s face](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#orchard?view=portrait&time=5) · [Closing hand](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#orchard?view=fingers&time=1.1) · [Last reach](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#orchard?view=portrait&time=11.8) · [Basket full](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#orchard?view=portrait&time=16)

[Start picking](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#orchard?time=0) · [Hand](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#orchard?view=hand&time=1) · [Across the bough](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#orchard?view=bough&time=5) · [Whole figure](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#orchard?view=path) · [Finished basket](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#orchard?view=basket&time=16)

The new scene is on Earth −1 at Hampstead Heath. Ana is already beside a low bough. Watch her look at the next apple, close her right hand, pull and lower it, then change her attention to the basket. Use **Wind** during a reach. **Pick again** keeps the chosen wind and camera. Change **Settings → View** without losing the harvest. The six picked apples have individual positions and velocities. The upper canopy is scenery.

## Ana’s face and hands

Choose **Settings → View → Portrait** for the eye movements. Switch to **Hand** for the whole reach or **Fingers** for the thumb and fingertips. The earlier portrait position put an apple and leaves in front of her eyes. The second one passed inside a sleeve on the highest reach. The current camera is on the opposite side of the branch. Compare the low reach at 1 s and the high one at 11.8 s. The swept fringe covers part of one brow. The hair still moves as a single piece with her head.

* [Facial control](https://github.com/danbri/glitchcan-minigam/blob/e710979a/lucidleangoose/src/engine/orchard-face.js) reuses [Ana’s face and muscle data](people-body/faces.md) and the same Face and Reflexes classes as the bin scene. Every fourth arm tick, both eyes receive the fruit or basket target in the moving head frame. Each eye turns from its own centre. The neck follows more slowly. Once the fruit has settled she looks up at the real bough. The cheek and eye drives for that small smile are authored and depend on success. Zero strength also reaches rest but never earns that expression.
* Effort comes from the six arm activations and grip. Breath moves both chest and neck. Ventilation and tiredness are estimates. These signals feed facial muscle drives and skin colour. They do not retrain or steer the arm. The full-body Rummage controller, retina and learned bin policy remain separate.
* CPU work includes the 60 Hz reflexes, jaw, lid motion, muscle response and skin offsets, and [joint blending](https://github.com/danbri/glitchcan-minigam/blob/e710979a/lucidleangoose/src/engine/orchard-hands.js) when grip changes. [WebGPU](https://github.com/danbri/glitchcan-minigam/blob/e710979a/lucidleangoose/src/worlds/orchard-head.js) places the geometry, lights skin and eyes, shades folds, and shares depth and shadows with the curls, clothing and both arms. The head uses ICT-FaceKit light under the [MIT licence](../public/ICT-FaceKit-LICENSE.txt). The app credits both the head source and the original scan.
* In 16 simulated seconds the default run produced three blinks. The [Lean result](../lean/Planet.md#anas-gaze-in-the-orchard) checks the inverse neck transform for exact rotations. The largest round-trip error over 960 JavaScript samples was below 10⁻¹⁵ m. This measures coordinate conversion. Gaze still lags, wanders, blinks and saturates. Those errors and GPU precision are outside the proof.

## What is simulated

- [Controller and arm](https://github.com/danbri/glitchcan-minigam/blob/e710979a/lucidleangoose/src/engine/orchard.js) on the CPU at 240 Hz. The controller can read the fruit centres, shoulder, palm and basket coordinates directly. It filters targets by reach, ranks by height and distance, waits for a slow approach, closes, pulls, transfers and releases. The phases and thresholds are authored. The path changes as the branches sway. No network requests for AI, recorded motion or learned picking policy.
- Inverse kinematics supplies a feedback target. Three antagonistic pairs have bounded force, angle-dependent moment arms and activation delay. Shoulder and elbow flexion use a coupled inertia matrix with gravity, Coriolis terms and a 165 g palm load. Shoulder yaw uses its own inertia. The shoulder base is fixed. [Lean checks](../lean/Planet.md#anas-orchard-arm) cover the determinant and torque signs. This is a reduced arm experiment, separate from full-body AVBD and Claude’s Rummage work.
- [WebGPU](../docs/studies/titan-atlas/ana.js) deforms Ana’s existing fitted scan and clothing from the solved angles, hand closure and gaze target. Fifteen finger joints per hand follow the [hand study](people-body/hands.md) frames. The left hand relaxes. The right uses grip-dependent bends with thumb opposition. A 13 mm proximity test plus closure acquires a point constraint. A critically damped offset with a 33 ms time constant seats the apple in the grasp. The same apple centre drives drawing and collisions. There is no finger force closure, physical stem tearing, climbing, stepping, vision inference or balance response. Wind is applied to the reachable fruit and tips.
- [Fruit contacts](https://github.com/danbri/glitchcan-minigam/blob/e710979a/lucidleangoose/src/engine/fruit-contact.js) resolve gravity, impacts against other fruit, the ground, the tapered basket and the rim. A held apple can push a free one. Only slow, fully contained fruit count. A 1 mm contact variation breaks an exact vertical stack. The proxy is a sphere. [Visible fruit](../src/engine/apple.js) have a dimple and a ring of support. Leaves, handles, branches and the stool have no contact model.
- [Drift fruit stall](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_fruit&time=night) shares the shape with the orchard. Its stock is decorative. Inspect the [aisle](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1&time=night) and [dusk street](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1_stalls&time=dusk). The lamp grid, worn stone, sky coat, timber and brass trim use the shared mesh pass. Point highlights approximate the two regular rows of lamps. They can miss irregular tea stall lamps and occlusion.

## Picking results

At 60 display samples per simulated second, the first observation of six settled apples and rest was **13.85 s** in the default breeze and **15.05 s** in strong wind (3.5). With the previous fixed offset these took 13.70 and 14.77 s. The largest apple centre offset from the grasp during lowering decreased from 10.89 and 12.98 mm to 0.055 and 0.064 mm. All five pad distances on the closed hand are within 0.8 mm of a centred sphere of radius 39 mm. This fit can still leave gaps or clipping on the dimpled mesh during closure. Peak acquisition error was 10.89 and 12.98 mm. The arm model accumulated 84.3 and 89.0 J of positive tendon work respectively, excluding metabolic cost, holding losses and the rest of the body. The default opening advances 0.64 s. Use the start link above to watch the whole reach.

Five additional perturbed layouts and breeze levels yielded 30 of 30. Disabling strength or placing all targets out of reach yielded zero. These are nearby variants of a deliberately reachable task. In portrait at half resolution the UI test measured 2.0 cm then 5.9 cm initial sway after Wind and reset. The first hand camera put a twig across Ana’s face. A 12 cm basket variant failed the repeated-drop resting-speed check. The current 13.5 cm basket passes it.

## Three views

[Try the pier](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#thames?view=pier&light=day&surface=survey) · [Try Drift](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1&surface=survey) · [Raw measurements](atlas-replay.json) · [Renderer source](https://github.com/danbri/glitchcan-minigam/commit/e11d3979cb23b35023a620dfa2bedf29105064f2)

1. Use **Record views (pan)** in Settings or the links above. Pan sideways or orbit enough to separate three views. Captures within 18 cm and about 5° of an earlier view at the same lens are suppressed.
2. Tap **Orbit recorded views**. Move back towards the first viewpoint and inspect the gaps at silhouettes. **Orbit samples** uses only the last source frame. **Return to live** frees the recording.
3. Inspect `lucidGoose.atlas.stats` for slots and bytes. `lucidGoose.atlas.probe(u,v)` queries the latest source image, even during replay. Use the actual world for collision.

[World samples](../src/engine/world-samples.js) reconstruct XYZ and pack colour on the GPU. A common origin is subtracted before converting the camera to f32. Sky directions ignore translation. Three slots merge with a reversed depth test. The ring used 3,041,664 bytes at 320 × 198 and is capped at 25,166,208 bytes. This excludes render targets, drivers and pipeline storage. The [Lean model](../lean/Planet.md#atlas-surface-cache) covers projection, rebasing, sky direction, merge order, addressing and the payload bound. The shader, sampling density and visibility still require image checks.

**Two distinct uses.** A survey freezes the scene, including actors, lighting and reflections. In Live, the [fixed layers](../src/engine/fixed-layer.js) restore exact colour and depth at an unchanged viewpoint and reproject the original world samples on [small camera movements](atlas-worlds.md#live-camera-motion). At this resolution the orchard layer uses 506,880 bytes and skips 289,543 of 294,751 indexed scenery triangles on a hit. The two Thames cameras use 1,093,584 bytes combined. Sky, roofs and the skyline are reusable while the bank, boats, lights, shadows, SDF fox and birds, and water render again. A large move, a revision or the first stationary frame after reprojection rebuilds the layers. The memory figures above exclude the additional buffers allocated on first motion. Drift’s moving city still draws its own scene live.

### Measurements before the moving face and hands

One Chromium SwiftShader run, 320 × 198. Move sideways to −0.8, 0 and +0.8 m and compare at −0.6 m. In the orchard use −0.22, 0 and +0.22 m and compare at −0.165 m. Count clear pixels over non-sky reference depth and compare RGB mean absolute error on the same mask, in byte levels. A filled pixel may have the wrong depth or contain sky. Use error alongside gap count.

| Scene | One view gaps | Three view gaps | One view error | Three view error | Original repeat ms | Live repeat ms | Three view repeat ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Daylit pier | 17,353 | 130 | 38.25 | 5.72 | 842 | 420 | 79 |
| Shared Drift market | 12,735 | 316 | 31.66 | 10.59 | 10,150 | 4,444 | 119 |
| Orchard | 17,848 | 760 | 32.06 | 8.30 | 215 | 50 | 174 |

Times sum timestamp-query spans around submitted work, including transfers. Each figure is a single repeated frame. The city streams content even when paused. Its two source images differed on 10,765 pixels and its timings include large stalls. Do not use these numbers to predict hardware FPS. The city measurements cover `#titancity`. The original `#expedition` bridge has a synthetic WebGPU depth and ring test only. The earlier per-instance survey took 1,724 ms on the pier and lost the sky. The current version streams vertices in one draw per slot and preserves angular background samples. The live orchard was cheaper than replay in the final run.

### Reproduce

Run from lucidleangoose with Node 24, dependencies, Chromium and the pinned Lean toolchain.

```sh
npm run verify:lean
(cd lean && lake env lean Axioms.lean)
node docs/studies/titan-atlas/build.mjs --check
npm run build
MERIDIAN_WEBGPU=1 CHROMIUM=/usr/bin/chromium node --test --test-isolation=none tests/{atlas-city,depth,titan-atlas,titan-city,titan-market,awning,mesh-batch,multiverse,navigation,quest-*,render-plan,sources,url-keys,world-samples}.test.js docs/studies/titan-atlas/{settlers,ana,wharf}.test.mjs
SITE_ROOT=dist node scripts/atlas-replay-browser.mjs 'thames?view=pier&light=day' 'titancity?place=market_1'
SITE_ROOT=dist node scripts/atlas-nav-browser.mjs
SITE_ROOT=dist node scripts/shell-browser.mjs
```

