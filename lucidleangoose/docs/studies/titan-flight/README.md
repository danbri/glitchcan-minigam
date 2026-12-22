# Aster Vale · Titan

[Fly the descent](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-flight/?tour=1) · [Orbit](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-flight/?view=orbit) · [Arch](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-flight/?view=arch) · [Cave](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-flight/?view=cave) · [Pebbles](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-flight/?view=pebbles)

Take over by tapping the scene or steering. Drag to look, pinch to fly, use the thumb pad and the rise and sink buttons. On a keyboard use WASD, Q/E, arrow keys and Shift. Fly under the roof, turn at the crossing or climb through the skylight. Orbit resets the view if you lose the landing site.

## What runs

A fictional valley on a 2,575 km radius globe, with a thinner haze and exaggerated view of Saturn. [Mote](https://github.com/3merillon/mote) inspired the reuse of opaque surface samples. This standalone WebGL2 study bakes one detailed site at startup on the CPU. The globe and regional height grid meet in haze. The 3D ice field supports overhangs, two through openings, a transverse gallery and a skylight. The fine stone bed is concentrated at the far end of the flight.

* [world.js](world.js) feeds the same field to the flight probe and the engine's [surface nets](../../../src/engine/sdf-mesh.js). The crossing grid has a 41.7 cm pitch. [renderer.js](renderer.js) reuses the 93,626 crossing points as oriented opaque discs and the connecting triangles as gap fill. The hardware depth buffer also receives curved hits from 27,768 stone instances in six bands.
* [shaders.js](shaders.js) computes the sky, terrain materials and ray intersections for cobbles. Shadows are approximations. Free flight probes the floor and main ice, excluding individual stones and the small offset of the drawn discs.
* [pilot.js](pilot.js) runs the shared [flight controller](../../../src/engine/flight-run.js). A timed trip uses five legs. Flight and gaze are separate. The surface is local to this site. There is no global brick streamer, trained Gaussian model, GPU terrain generator or matching physics on the far side of Titan.
* [TitanFlight.lean](../../../lean/TitanFlight.lean) emits [plan.js](plan.js). Theorems over rationals cover the signed bore, erosion lower bound, smooth minimum, stride inequality and monotone overlap with ordered edges. The ice field stays positive for |x| ≤ 2 m, 2 ≤ y ≤ 9 m and |z| ≤ 49 m, given the radial identity and sine bounds. A positive field sign establishes the opening. Its value is **not a distance**. The stride margin theorem needs a valid distance lower bound. The empirical slope factors, outward escape probe, floats, camera paths and pixel coverage require separate testing.

## Repeat from lucidleangoose

Use the pinned Lake toolchain and Node 24. Run `npm ci` on a fresh checkout. After editing Lean run `npm run generate:lean`, then rebuild the browser bundle before checking it.

```sh
npm run verify:lean
(cd lean && lake env lean Axioms.lean)
node docs/studies/titan-flight/build.mjs
node docs/studies/titan-flight/build.mjs --check
node --test --test-isolation=none docs/studies/titan-flight/flight.test.js
CHROMIUM=/usr/bin/chromium ARTIFACTS=/tmp/aster node docs/studies/titan-flight/browser.mjs
```

Set `LIVE=1` for a byte comparison against Pages with the same browser probes. The graphics branch also runs `npm run verify:sdf`, including the renderer-wide axiom check. All visible code and assets ship in index.html and titan.js.

## Checks on 22 December 2026

| Tour clock | Sampled frames | Lowest height over ground | Lowest ice field value |
| --- | ---: | ---: | ---: |
| 10 Hz | 475 | 0.24 m | 0.833 |
| 60 Hz | 2,826 | 0.24 m | 0.682 |

These are deterministic simulation samples, independent of GPU throughput. Chromium with software WebGL passed four wide views, touch input at 390 × 720, pause, resume, takeover and pinch at unchanged viewport scale. Physical iOS and Quest performance remain unmeasured.

Early failures included a globe-centre target that drove the planner underground, a wall approach that could prevent reversing and a stripe during descent from sampling slopes on mismatched grid scales. Target the site. Retain the retreat test and inspect the 12, 15 and 19 second views after changing terrain sampling. Next, measure first frame and frame time on a phone, then move the bake into reusable spatial tiles and test changes of landing site.
