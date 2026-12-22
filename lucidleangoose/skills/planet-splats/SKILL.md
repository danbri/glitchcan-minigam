---
name: planet-splats
description: Work on Lucid Goose's WebGPU Titan terrain, signed fields, surface samples and shared flight probes.
---

# Planet surfaces

Read this before editing the Titan atlas. Work from lucidleangoose. Keep the [WebGL2 valley](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-flight/) available as an independent reference on devices without WebGPU. It bakes one site at load time. Do not infer the performance of a new GPU path from that experiment.

## Coordinate contract

Use Drift's [titan-sites.js](../../src/worlds/titan-sites.js) destinations and frameAt. Input longitudes are degrees east. The historical expedition feature list uses west. Avoid converting twice. Use Titan radius 2,575,000 metres, local x east, y up and z south. Normalise longitude before hashing a location. Test both poles, both sides of 180°, city and arbitrary coordinates. Separate procedurally invented features from measured geography.

## Evidence

Change [Planet.lean](../../lean/Planet.lean) first for field combination, overlap weights, movement limits or conservative exclusion. Run `npm run generate:lean`, inspect [planet-plan.js](../../src/engine/planet-plan.js), then `npm run verify:lean`. The printer, floating point, cell bounds and the actual GPU invocation need independent tests. A sign-preserving gap need not be a distance lower bound. Never infer safe travel from a positive field alone.

Test free flight in addition to a flyCamera path. Check the same points with the sensing and rendering kernels. Check device errors after readback. A fallback screenshot does not verify WebGPU. Record adapter, dimensions, caches and test duration with any speed claim. Separate startup and moving-frame times. Compare using [Mote's actual requirements](https://github.com/3merillon/mote#requirements).


## First playable Atlas

Build with `node docs/studies/titan-atlas/build.mjs` and check the committed bundle with the same command plus `--check`. Verify city origins and clearances with `node --test tests/drift-splat-sites.test.js`. [Atlas](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-atlas/) uses Lucid Goose's flyCamera and frameAt. Drift City imports the actual plan around the Assembly Hall. The simplified shells and windows are study materials.

Keep geometry changes in `src/engine/planet-field.js`. The cache and range probes share land, ice and object functions. Projected discs approximate the ice surface. In the GPU inspector check window.atlas.gpu.stats and window.atlas.reading after the first frame. A probe updates the active stone neighbourhood. Use an isolated Pilot to advance test routes, then restore the rendered pose before drawing. A second mapAsync on a pending buffer failed in a concurrent test, so keep the single readback serialized. Check the no-object sentinel in orbit. Do not convert it to a finite obstacle at 26.8 km.

The extraction threshold uses a 0.4 m covering radius for candidate offsets of at most 0.226 m on each axis. The chosen slope and arithmetic allowances still need independent bounds. A handheld device can report different counts. Record failures at the hollow gallery, near the water line and at layer changes.

Run `node docs/studies/titan-atlas/browser.mjs` with Playwright Chromium (or CHROMIUM set to a local Chromium executable). The 320×240 SwiftShader check covers stationary cache reuse, a floor crossing in both directions, ice and a Drift façade at five metres.

## Reusing a height layer

Give each exponent its own slot modulo 16, with a bias of seven. A negative descriptor retains its data, a positive one fills the layer. Both are one-based. Invalidate on a change of snapped origin **or spacing**. Recreate the plan on a change of chart, datum or field. Stone grids have separate sizes. The GPU reads their update mask in F.params.z. Static lots use F.params.w.

Run `node --test --test-isolation=none tests/{drift-splat-sites,flight,titan-atlas}.test.js` in Bash. The fixed vertical pass from 8.7 m to 0.25 m and back produced 14 layer fills with the WebGPU test. The old policy of matching by relative depth would fill 104. To reproduce a cold pass after visiting the cave, start 512 m east and south. At the origin four layers were already valid. This measures resampling work only. On a site change, invalidate all GPU data unless it shares the same world addresses.

The orbit picker must invert the rendered projection, including its aspect clamp and north convention. Check misses outside the limb, date-line wrap, poles and the actual portrait and landscape centres. Preserve the selected location in a shareable URL.
