# Ana in the orchard · 22 December 2026

[Start picking](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#orchard?time=0) · [Hand](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#orchard?view=hand&time=1) · [Across the bough](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#orchard?view=bough&time=5) · [Whole figure](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#orchard?view=path) · [Finished basket](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#orchard?view=basket&time=16)

The new scene is on Earth −1 at Hampstead Heath. Ana is already beside a low bough. Watch her look at the next apple, close her right hand, pull and lower it, then change her attention to the basket. Use **Wind** during a reach. **Pick again** keeps the chosen wind and camera. Change **Settings → View** without losing the harvest. The six picked apples have individual positions and velocities. The upper canopy is scenery.

## What is simulated

- [Controller and arm](../src/engine/orchard.js) on the CPU at 240 Hz. The controller can read the fruit centres, shoulder, palm and basket coordinates directly. It filters targets by reach, ranks by height and distance, waits for a slow approach, closes, pulls, transfers and releases. The phases and thresholds are authored. The path changes as the branches sway. No network requests for AI, recorded motion or learned picking policy.
- Inverse kinematics supplies a feedback target. Three antagonistic pairs have bounded force, angle-dependent moment arms and activation delay. Shoulder and elbow flexion use a coupled inertia matrix with gravity, Coriolis terms and a 165 g palm load. Shoulder yaw uses its own inertia. The shoulder base is fixed. [Lean checks](../lean/Planet.md#anas-orchard-arm) cover the determinant and torque signs. This is a reduced arm experiment, separate from full-body AVBD and Claude’s Rummage work.
- [WebGPU](../docs/studies/titan-atlas/ana.js) deforms Ana’s existing fitted scan and clothing from the solved angles, hand closure and gaze target. The wrist, fingers and neck are approximate. A 13 mm proximity test plus closure acquires a point constraint. There is no finger force closure, physical stem tearing, climbing, stepping, vision inference or balance response. Wind is applied to the reachable fruit and tips.
- [Fruit contacts](../src/engine/fruit-contact.js) resolve gravity, impacts against other fruit, the ground, the tapered basket and the rim. A held apple can push a free one. Only slow, fully contained fruit count. A 1 mm contact variation breaks an exact vertical stack. The proxy is a sphere. [Visible fruit](../src/engine/apple.js) have a dimple and a ring of support. Leaves, handles, branches and the stool have no contact model.
- [Drift fruit stall](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_fruit&time=night) shares the shape with the orchard. Its stock is decorative. Inspect the [aisle](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1&time=night) and [dusk street](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1_stalls&time=dusk). The lamp grid, worn stone, sky coat, timber and brass trim use the shared mesh pass. Point highlights approximate the two regular rows of lamps. They can miss irregular tea stall lamps and occlusion.

## Picking results

At 60 display samples per simulated second, the first observation of six settled apples and rest was **13.70 s** in the default breeze and **14.77 s** in strong wind. Peak acquisition error was 10.89 and 12.98 mm. The arm model accumulated 84.2 and 88.7 J of positive tendon work respectively, excluding metabolic cost, holding losses and the rest of the body. The default opening advances 0.64 s. Use the start link above to watch the whole reach.

Five additional perturbed layouts and breeze levels yielded 30 of 30. Disabling strength or placing all targets out of reach yielded zero. These are nearby variants of a deliberately reachable task. In portrait at half resolution the UI test measured 2.0 cm then 5.9 cm initial sway after Wind and reset. The first hand camera put a twig across Ana’s face. A 12 cm basket variant failed the repeated-drop resting-speed check. The current 13.5 cm basket passes it.

## Three views

[Try the pier](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#thames?view=pier&light=day&surface=survey) · [Try Drift](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1&surface=survey) · [Raw measurements](atlas-replay.json) · [Renderer source](https://github.com/danbri/glitchcan-minigam/commit/e11d3979cb23b35023a620dfa2bedf29105064f2)

1. Use **Record views (pan)** in Settings or the links above. Pan sideways or orbit enough to separate three views. Captures within 18 cm and about 5° of an earlier view at the same lens are suppressed.
2. Tap **Orbit recorded views**. Move back towards the first viewpoint and inspect the gaps at silhouettes. **Orbit samples** uses only the last source frame. **Return to live** frees the recording.
3. Inspect `lucidGoose.atlas.stats` for slots and bytes. `lucidGoose.atlas.probe(u,v)` queries the latest source image, even during replay. Use the actual world for collision.

[World samples](../src/engine/world-samples.js) reconstruct XYZ and pack colour on the GPU. A common origin is subtracted before converting the camera to f32. Sky directions ignore translation. Three slots merge with a reversed depth test. The ring used 3,041,664 bytes at 320 × 198 and is capped at 25,166,208 bytes. This excludes render targets, drivers and pipeline storage. The [Lean model](../lean/Planet.md#atlas-surface-cache) covers projection, rebasing, sky direction, merge order, addressing and the payload bound. The shader, sampling density and visibility still require image checks.

**Two distinct uses.** A survey freezes the scene, including actors, lighting and reflections. In Live, the [fixed layers](../src/engine/fixed-layer.js) cache colour and depth only at an unchanged viewpoint. At this resolution the orchard layer uses 506,880 bytes and skips 289,543 of 294,751 indexed scenery triangles on a hit. The two Thames cameras use 1,093,584 bytes combined. Sky, roofs and the skyline are reusable while the bank, boats, lights, shadows, SDF fox and birds, and water render again. Camera changes invalidate the layers. Drift’s moving city still draws its own scene live.

### Measurements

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
MERIDIAN_WEBGPU=1 CHROMIUM=/usr/bin/chromium node --test --test-isolation=none tests/{orchard,fruit-contact,atlas-city,depth,titan-atlas,titan-city,titan-market,awning,mesh-batch,multiverse,navigation,quest-*,render-plan,sources,url-keys,world-samples}.test.js docs/studies/titan-atlas/{settlers,ana,wharf}.test.mjs
SITE_ROOT=dist node scripts/orchard-browser.mjs
SITE_ROOT=dist node scripts/atlas-replay-browser.mjs 'thames?view=pier&light=day' 'titancity?place=market_1' orchard
SITE_ROOT=dist node scripts/atlas-nav-browser.mjs
SITE_ROOT=dist node scripts/shell-browser.mjs
```

Next, export static hits before actor and water passes, retain them across motion and reject newly occluded samples. Measure false foreground and missing surfaces during a pan. For Ana, test fingertip contact and slip before adding a second picking position and whole-body support.
