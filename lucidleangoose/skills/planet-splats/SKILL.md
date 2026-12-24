---
name: planet-splats
description: Work on Lucid Goose's WebGPU Titan terrain, signed fields, surface samples and shared flight probes.
---

# Planet surfaces

Read this before editing the Titan atlas. Work from lucidleangoose. Keep the [WebGL2 valley](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-flight/) available as an independent reference on devices without WebGPU. It bakes one site at load time. Do not infer the performance of a new GPU path from that experiment.

## Shared player and Atlas

Start at [the map](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#multiverse). Use the [player checks](../../docs/atlas-worlds.md) when changing projection, a camera, the tide or a world renderer. Keep the camera paired with the colour and depth it produced. Test a rotated view with the capture count fixed, return to Live, switch worlds, then check a visible point against the underlying field or water level. The common WebGPU surface only knows what the camera saw. Keep the persistent planet samples and the independent world queries available for unseen ground. Review [the Lake contract](../../lean/Planet.md#atlas-surface-cache) before changing depth encoding.

## Survey, replay and moving subjects

Read [the orchard and replay results](../../docs/orchard.md) and run
`SITE_ROOT=dist node scripts/atlas-replay-browser.mjs 'thames?view=pier&light=day' 'titancity?place=market_1' orchard`
after a production build. Require three distinct slots and the same frozen clock. Report uncovered pixels **and** error on visible reference pixels. Angular sky samples can fill holes. Check for wrong occlusion, view-dependent light, stale motion and cold compilation. A second render of the same source can differ in a streaming city. Separate SwiftShader timestamp queries from physical GPU measurements.

[World samples](../../src/engine/world-samples.js) retain three rebased surveys, at most 524,288 XYZ and packed colour records per camera. Depth zero carries a direction with homogeneous w = 0. Never feed those rays to collision. [Fixed layers](../../src/engine/fixed-layer.js) reuse exact still views and can reproject static hits for short pans. Pair reversed depth with colour on every restore. Invalidate both cameras on a lighting, plane or static content change. Keep the boat, pier, field shadows, wildlife and water live. Regenerate the two study bundles after touching their imports and run the Wharf browser test. Test the ring on the city bridge with `MERIDIAN_WEBGPU=1 node --test tests/atlas-city.test.js`.

## Earth water and wildlife

[Canary Wharf](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-atlas/wharf.html?light=night) shares the Atlas frame, field renderer and reversed depth. Read the [river record](../../docs/studies/titan-atlas/README.md) before changing either bundle. London uses local metres with z south. Only the map rings need the decimetre conversion. Reflect the eye about the current tide and negate the vertical component of all three axes. Rebuilding a right-handed basis flips the reflected image. Check Planet.mirror_intercept and Planet.mirror_forward, then run wharf.test.mjs and wharf-browser.mjs beside the Titan browser test. The flat-plane results do not cover wind distortion. A centre animal probe can see through walls.

## Coordinate contract

Use Drift's [titan-sites.js](../../src/worlds/titan-sites.js) destinations and frameAt. Input longitudes are degrees east. The historical expedition feature list uses west. Avoid converting twice. Use Titan radius 2,575,000 metres, local x east, y up and z south. Normalise longitude before hashing a location. Test both poles, both sides of 180°, city and arbitrary coordinates. Separate procedurally invented features from measured geography.

## Evidence

Change [Planet.lean](../../lean/Planet.lean) first for field combination, overlap weights, movement limits or conservative exclusion. Run `npm run generate:lean`, inspect [planet-plan.js](../../src/engine/planet-plan.js), then `npm run verify:lean`. The printer, floating point, cell bounds and the actual GPU invocation need independent tests. A sign-preserving gap need not be a distance lower bound. Never infer safe travel from a positive field alone.

Test free flight in addition to a flyCamera path. Check the same points with the sensing and rendering kernels. Check device errors after readback. A fallback screenshot does not verify WebGPU. Record adapter, dimensions, caches and test duration with any speed claim. Separate startup and moving-frame times. Compare using [Mote's actual requirements](https://github.com/3merillon/mote#requirements).


## Lucid actors at Orchid Walk

Open [the held square](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-atlas/?site=market&time=2) and [the opposite shoulder](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-atlas/?site=market&view=gate&time=2) before changing field packing or depth. See [the record](../../docs/studies/titan-atlas/README.md) and [company.js](../../docs/studies/titan-atlas/company.js). The planet uses metre-scale east, up and south. Actor rays transform by the inverse pose and normalize. Multiply a local hit by the positive uniform scale before comparing with other hits. For depth, project the displacement onto the camera forward axis. Keep the reflected view's handedness and the original depth ordering. Do not reuse these proofs for nonuniform scales.

Use regionBatch.portableInputs for the compute query. The same live buffers feed both views. Never block retreat independently for each part of a complex object. Reduce across the cast before comparing clearances. The Parkie fixture in browser.mjs failed under the old rule. Re-run it after changing geometry and confirm the second pose gives a different centre hit. See Planet.actor_escape and Planet.actor_stop. The result applies to sampled gaps only.

For a fitted Heath actor, start with [Ana](../../docs/studies/titan-atlas/ana.js) and the [two camera angles and probe record](../../docs/studies/titan-atlas/README.md#ana-follows-the-lamp-moth--22-december-2026). Reuse the portrait, clothing and weights. Pose once in compute before any probe, consume the same buffer for the key shadow, both views and two-sided ray tests. Use frameWGSL and projectionWGSL to keep unrelated terrain functions out of the portrait namespace. Keep the 24-byte cut layout, UVs, sole offset and clothing credits intact. Serve the picture-house binary in local test routes. Check that the same world ray reaches the dragon with the glove down, then the wearer with the glove raised. Planet.triangle_ray and Planet.triangle_hit_iff cover exact geometry. Open clothing only gives unsigned gaps. Count triangles separately from field primitives. Check the scarf, boots and group framing in portrait as well as landscape before updating public stills.

The stage switches at 125 m. Test leaving it before claiming continuous flight. Check the public still against both moving views. Profile the reflected SDF pass and projected region sizes separately on hardware. The timings of our SwiftShader captures are unsuitable as device estimates.

## First playable Atlas

Build with `node docs/studies/titan-atlas/build.mjs` and check the committed bundle with the same command plus `--check`. Verify city origins and clearances with `node --test tests/drift-splat-sites.test.js`. [Atlas](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-atlas/) uses Lucid Goose's flyCamera and frameAt. Drift City imports the actual plan around the Assembly Hall. The simplified shells and windows are study materials.

Keep geometry changes in `src/engine/planet-field.js`. The cache and range probes share land, ice and object functions. Projected discs approximate the ice surface. In the GPU inspector check window.atlas.gpu.stats and window.atlas.reading after the first frame. A probe updates the active stone neighbourhood. Use an isolated Pilot to advance test routes, then restore the rendered pose before drawing. A second mapAsync on a pending buffer failed in a concurrent test, so keep the single readback serialized. Check the no-object sentinel in orbit. Do not convert it to a finite obstacle at 26.8 km.

The extraction threshold uses a 0.4 m covering radius for candidate offsets of at most 0.226 m on each axis. The chosen slope and arithmetic allowances still need independent bounds. A handheld device can report different counts. Record failures at the hollow gallery, near the water line and at layer changes.

Run `node docs/studies/titan-atlas/browser.mjs` with Playwright Chromium (or CHROMIUM set to a local Chromium executable). The 320×240 SwiftShader check covers stationary cache reuse, a floor crossing in both directions, ice and a Drift façade at five metres.

## Reusing a height layer

Give each exponent its own slot modulo 16, with a bias of seven. A negative descriptor retains its data, a positive one fills the layer. Both are one-based. Invalidate on a change of snapped origin **or spacing**. Recreate the plan on a change of chart, datum or field. Stone grids have separate sizes. The GPU reads their update mask in F.params.z. Static lots use F.params.w.

For new scenery use the existing fixedLayer.draw and liveSamples path. Put moving actors and water after the restore. Pass a content revision that covers lighting, material and edits. Bound maxShift for that world. Keep the exact source available for edits, surveys and newly visible regions. Never capture reprojected imagery as a new base. Run `LIVE_PAN=1 SITE_ROOT=app node scripts/atlas-replay-browser.mjs` and repeat for a second view and an editable studio field. Check records, replays, pending and worldBytes, worst moving error and zero settled error against a fresh render. See [paths, budgets and failures](../../docs/atlas-worlds.md#live-camera-motion).

Run `node --test --test-isolation=none tests/{drift-splat-sites,flight,titan-atlas}.test.js` in Bash. The fixed vertical pass from 8.7 m to 0.25 m and back produced 14 layer fills with the WebGPU test. The old policy of matching by relative depth would fill 104. To reproduce a cold pass after visiting the cave, start 512 m east and south. At the origin four layers were already valid. This measures resampling work only. On a site change, invalidate all GPU data unless it shares the same world addresses.

The orbit picker must invert the rendered projection, including its aspect clamp and north convention. Check misses outside the limb, date-line wrap, poles and the actual portrait and landscape centres. Preserve the selected location in a shareable URL.

## Orbit, picking and close contact

The orbital camera rotates about the planet centre. Keep its carried right axis, including at the poles. A chord between two user rotations could cross Titan, so test translation separately. In free flight, Pilot.nextChart selects a new local origin once horizontal motion exceeds the larger of 16 km and half the radial altitude, or the eye is on the far hemisphere. Pilot.rebase transports position and direction via Titan coordinates. Run the rebase and half-turn tests after changing that math. Never preserve old ice or object counts after changing site. Use gpu.relocate to invalidate the chart on the current device. The sky and the landing picker use the reference sphere. Small rocks are local to the selected chart. Crossing a boundary can change them.

Run `node docs/studies/titan-atlas/browser.mjs --routes` to add six descents with probes every 0.25 simulation seconds. The browser fixture uses SwiftShader. It also checks that a globe tap retains the same GPU device. Do not silently substitute a wall-clock animation or claim a frame rate from the probe loop. To change stone profiles edit stoneProfile, fracture and shape, and check bodyFS in planet-bodies.js. A ray hit projected back into shape had 0.0008 m residual on the Aster fixture. Do not claim that result for all rays.
