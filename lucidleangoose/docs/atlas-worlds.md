# Atlas in the Lucid Goose player

22 December 2026 · [Open the world map](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#multiverse) · [Earlier release](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/classic.html) · [Single HTML download](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/Lucid-Goose.html)

The player keeps the existing scene links, map, gallery, travel controls, story, graph editor and splat studio. Four new destinations share its WebGPU device. Open Settings to change the view. The Thames also has UTC, tide and water controls. The stand-alone [Titan flight study](studies/titan-atlas/README.md) still has the more extensive flight controller.

| Try | Look for |
| --- | --- |
| [Ana’s orchard](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#orchard) · [Basket](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#orchard?view=basket&time=16) | Try Wind and Pick again. See [arm model, tests and graphics measurements](orchard.md). |
| [Orchid Walk](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#orchid) · [Ana](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#orchid?view=ana) | Compare Ana’s textured geometry, Parkie and Squibb in the same light. |
| [Day at the pier](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#thames?view=pier&light=day) · [Night river](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#thames?light=night) · [Fox](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#thames?view=fox&water=chop) · [Gull](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#thames?view=gull) | The tide moves the reflecting plane. Ripples affect the optics. Keep the OpenStreetMap attribution with captures. |
| [Titan orbit](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#atlas?view=orbit) · [Cave](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#atlas?view=cave) | Change Landing or View. The persistent planet samples are specific to the terrain path. |
| [Drift City](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#expedition) · [Street market](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1) · [Moglob patrol](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=squibb) | Compare the original Drift raymarcher and the separate shared-engine city. Check the story, sound and travel controls. |
| [Squibb samples](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#dragon?surface=points) · [Live](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#dragon) | Turn the held view a little, inspect the gaps, then return to Live. [Where the model came from](../DRAGON.md#where-squibb-came-from). |

Select **Settings → Atlas surface → Record views (pan)**. Move the camera sideways by about half a metre or orbit by at least six degrees. Tap **Orbit recorded views** to inspect the frozen samples. **Return to live** clears the recording. Try the [pier](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#thames?view=pier&light=day&surface=survey) or [market aisle](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1&time=night&surface=survey). See the [evidence and limitations](orchard.md#three-views).

## What the port does

The old renderers still produce geometry, colour and depth. The [WebGPU stage](../src/engine/field-gpu.js) and [new worlds](../src/worlds/atlas.js) feed those results into [one Atlas surface](../src/engine/atlas-surface.js). Live adds contact shading from opposing depth samples. Original colour bypasses that shading. Depth shows the input for reconstruction. Orbit samples holds a single colour and depth image and draws its sample discs again from the moving camera. Some surfaces appear to tear behind silhouettes because the held view contains no information about hidden sides.

[Drift’s adapter](../src/engine/atlas-city.js) reads hit distance from the temporal pass, converts radial distance to camera depth and pairs it with the appropriate origin. Room transitions, orbital blends and headset passes can bypass the cache. The new destinations require WebGPU in screen mode. The earlier WebGL2 paths still exist. A card appearing on the map does not guarantee feature parity on a headset.

In the console, inspect `lucidGoose.atlas.stats`, then try `await lucidGoose.atlas.probe(0.5, 0.68)`. Coordinates are normalized in the captured image from the top left. A hit reports a visible point and range. This is **one visible surface per sample**. Keep collision, off-camera sensing and occluded geometry on their world representations. The orchard arm has a separate task controller.

## Current checks

The orchard brings the total to 17 cards and 178 destinations, 180 with both gates open. The touch test preserved all 177 earlier IDs and links. The shell passed 21 routes at 11 viewport sizes. The standalone release is 24,442,660 bytes. [Claudio and the fox](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#thames?view=lookout&light=day) share the pier. See [how the dog is supported](claudio.md). The retained sample, skyline, orchard and market checks are in [the new report](orchard.md).

## Earlier evidence and failures

- Compared the app map against the previous release. The 13 existing cards and 174 destination IDs are preserved. With the three additions there are 16 cards, 177 destinations before story unlocks and 179 with both gates open. A portrait touch test took the map to the fox, Ana and orbit. The London and Moglob navigation checks exercised pinch, orbit, pan, inertia, held keys and gamepad. A fixed wait could interrupt a flight before the next gesture. The test now waits for flight completion.
- All [72 gallery entries](studies/titan-atlas/catalog-check.json) had distinct pixel signatures and at least 181 visible pixels at 160 × 100 on SwiftShader. These are smoke checks. Individual art direction still needs review. The broader 15-route smoke included patrol with one sound control. The compact Drift journey checked 65 cameras, the story and a round trip via baking Squibb.
- Tested Live → Orbit samples → 0.1 rad turn → Depth → Live. The turned image changed with no new capture. Repeated on the river, orbit, cave, Ana and Squibb at 352 × 220. Initially orbit had no pickable globe and probes looked through water. After writing both depths, the reconstructed orbital radius differed by 0.167 m from 2,575,000 m and the river point at (0.5, 0.85) differed by 0.00000142 m from the current tide plane. These measure internal consistency.
- The initial single-file package exceeded 24 MiB. Compressing the application code reduced it to 24,072,636 bytes. Ana, the daytime Thames and Squibb loaded in Chromium with every request after the HTML blocked. This used an intercepted secure origin. Local file security, physical iOS, Quest and hardware frame times remain unverified.
- A streaming city submits frames continuously, even while paused. Waiting for the whole queue to be idle timed out. The browser test now stops the stream at the offscreen canvas presentation and ignores outgoing frames when switching worlds. Drift market → Titan ground → the daylight pier passed with finite picks on the same device. The older layout test assumed twelve cards, an always visible counter, no city sound and a synchronous patrol. It now follows the menu out of Drift and waits for the actual placed patrol. This exposed clipping on the London footer, a camera control that could stay hidden after Moglob and a Sources button outside a 320 px viewport with VR and sound enabled. The smallest bar now uses two rows. The flight title wraps when both riders’ names cannot fit beside the controls. The final shell run passed all 20 routes at 11 viewport sizes.
- [Lake and the camera model](../lean/Planet.md#atlas-surface-cache) cover exact projection, reversed depth, sample bounds and cancellation on planar neighbours. The build verified generated files and audited axioms. Floating point, filtering, shader compilation and visual quality still require runtime checks. The focused renderer and navigation run passed 156 checks. The wider run recorded 1,597 passes, six failures and five skips across 1,608 tests. After restoring sparse fixtures and reloading the updated URL registry the four affected files passed 16/16. With explicit Moglob and Londat paths the four dataset suites passed 40/40 including the five skips. These are separate reruns.

## Reproduce

From `lucidleangoose/` with dependencies, the pinned Lean toolchain, Chromium and Playwright available, use the committed release or point SITE_ROOT at a fresh dist build.

```sh
npm run verify:lean
(cd lean && lake env lean Axioms.lean)
MERIDIAN_WEBGPU=1 CHROMIUM=/usr/bin/chromium node --test --test-isolation=none tests/{atlas-city,expedition,depth,titan-atlas,field-*,multiverse,navigation,quest-*,render-plan,sources,splat-bake-plan,url-keys,xr-*}.test.js docs/studies/titan-atlas/{settlers,ana,wharf}.test.mjs
export SITE_ROOT=app CHROMIUM=/usr/bin/chromium
# Set MOGLOB_DIR and LONDAT_DIR to the corresponding local checkouts.
node scripts/shell-browser.mjs
node scripts/atlas-nav-browser.mjs
node scripts/atlas-catalog-browser.mjs
W=352 H=220 node scripts/atlas-player-browser.mjs thames 'atlas?view=orbit' 'atlas?view=cave' 'orchid?view=ana' dragon
SMOKE=1 W=320 H=198 node scripts/atlas-player-browser.mjs 'titancity?place=market_1' 'atlas?view=ground' 'thames?view=pier&light=day'
OFFLINE=1 ENTRY=Lucid-Goose.html SMOKE=1 W=256 H=168 node scripts/atlas-player-browser.mjs 'orchid?view=ana' 'thames?light=day' dragon
```

## Live camera motion

The [fixed layer](../src/engine/fixed-layer.js) now reuses static geometry across small camera moves in the orchard, both Thames cameras and single, static, editable studio fields. Live is the default. The orchard still authors scenery as meshes and has no editable Lucid graph. Ana, wildlife, boats and water continue drawing independently. Drift City’s moving scene still needs a reliable static split.

A stationary camera copies the exact source colour and reversed depth. On first motion [WebGPU](../src/engine/world-samples.js) reconstructs the original hits relative to the source eye and saves directions for the sky. A 16-byte record and 4-byte destination bin per pixel plus 256 bytes cost 1,267,456 additional bytes for one 320 × 198 layer. The cap is 2²¹ pixels. One set of hits can serve up to eight moving frames, within 32 mm in the orchard, 650 mm on the river or 30 mm in the studio and at most 0.025 change in each camera basis vector. Larger moves, edits, lens, lighting and size changes require a source redraw. The first settled frame also restores exact imagery. Only fresh source renders seed the cache.

The closest logarithmic depth rank wins. A source index resolves ties. Winners retain source colour and projected floating-point depth. Newly exposed holes can borrow colour from a farther neighbour but get zero depth. That loses silhouettes and can leak background. Use the underlying geometry for collision and sensing. [Lean and Lake](../lean/Planet.md#atlas-surface-cache) verify packing, order and winner selection in exact arithmetic. Shader compilation, quantisation and reconstructed visibility need separate checks. A first WGSL version failed to convert unsigned pixel addresses to signed pairs. The explicit vector conversion now compiles in Chromium.

### Measurement on 22 December

Chromium, Google SwiftShader, 320 × 198, fixed scene time. Each row uses three sideways positions (6, 12, 18 mm or 80, 160, 240 mm for the river). Times are medians of sums of timestamp-query spans, with first-motion capture included in the sample. RGB error is the maximum frame mean absolute channel error on a 0–255 scale. The final column counts pixels out of 63,360 exceeding 20 in any channel on the worst frame. Every first settled frame differed from a fresh render on **zero pixels**.

| View | Live pan ms | Fresh ms | Max RGB error | Pixels over 20 |
| --- | ---: | ---: | ---: | ---: |
| [Orchard](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#orchard) | 52.9 | 139.1 | 5.467 | 5,919 |
| [Hand](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#orchard?view=hand&time=1) | 75.6 | 144.5 | 4.560 | 4,994 |
| [Day pier](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#thames?view=pier&light=day) | 491.0 | 826.1 | 0.672 | 587 |
| [Night river](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#thames?view=river&light=night) | 250.7 | 478.0 | 1.991 | 1,458 |
| [Capsule](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#lucid/prim/capsule) | 32.2 | 62.7 | 0.406 | 174 |
| [Sunflower](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#lucid/nature/sunflower) | 33.0 | 48.9 | 0.796 | 593 |

The release rerun reproduced the orchard, day pier, capsule and sunflower errors. Concurrent software rendering made timings noisy. The first capsule pan even cost 75.2 ms against 70.4 ms fresh. The capsule edit (radius 0.2 to 0.45) triggered a rebuild. The portrait harvest picked six apples. These are short software runs. Mobile and hardware timings remain open.

```sh
LIVE_PAN=1 SITE_ROOT=app node scripts/atlas-replay-browser.mjs orchard 'orchard?view=hand&time=1' 'thames?view=pier&light=day' 'thames?view=river&light=night' lucid/prim/capsule lucid/nature/sunflower
SITE_ROOT=app node scripts/orchard-browser.mjs
```

Next compare selective exact redraws around grass, disocclusions and thin foregrounds against a smaller movement budget. Retain the same comparison against each fresh view.
