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

