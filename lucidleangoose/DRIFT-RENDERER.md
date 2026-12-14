# How Drift draws Titan

**Drift really does raymarch signed distance fields.** It also uses analytic intersections, rasterised bounds and a hierarchy of terrain heights. The techniques travel well. The complete WebGPU renderer knows which city it is drawing.

This is a reading of [Drift City](https://danbri.github.io/glitchcan-minigam/drift-city/dist/city.html), distinct from Lucid Goose’s original Kraken Mare harbour. The [assembled page](https://github.com/danbri/glitchcan-minigam/blob/master/drift-city/dist/city.html) inspected here has Git blob `741bba482223f6e83ea8284e8988743525323651`. The links below go to the editable source.

## Play the game

Open [Drift City](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=28#expedition) for the planetary flight and story engine. See [Titan integration](TITAN.md) for quality modes, controls and the scripting API. The district below is the smaller editable Harbour scene.

## Test the harbour in Lucid Goose

1. Open [Drift Harbour](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=19#drift?edit) on a WebGPU browser. The initial tower is `drift/130/-141`. Change its height from approximately 39.8 m to 62 m. Tap another height-editable building to select it. Drag the number vertically or use the slider.
2. **Fly to refinery** travels about 1.9 km to the twin stacks in nine simulation seconds. **Fly to port** returns to the same district. The rolling 32 × 32 window has replaced every lot in between. The edit should still be there. Use the circular arrow beside the height to restore the selected building. Overrides are local to this browser and origin. Blocked storage limits them to the live scene.
3. Open [Trace view](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=19#drift?trace). Teal marks a marched building surface, amber a simplified box, grey the analytically intersected quay. The selected lot is lighter. The overlay colours the main district pass. The shuttles, sky, water and reflections retain their usual rendering. Zoom out to see more of the distant boxes. **Done** closes the editor and hides the overlay.
4. Watch a shuttle pass behind the tower. In Layers, toggle **Shuttles** for its Lucid field body, **Flight surfaces** for its mesh wings, or **Engine trails** for the Gaussian exhaust. Try a tower height of 8 m and look again.

### How much was carried over?

The first milestone preserves Drift’s east/up/south coordinate convention, generator for this corridor, grid traversal and building functions for the harbour arm. The landing pads have larger bounds so the light masts fit. This port uses its own lighting, materials, fog, quays, camera, picking and two demonstration shuttles. It omits Drift’s full terrain, omnidirectional planetary flight, story and distant 9 km pass. A nine-second guided flight links the two viewpoints. At each stop you can orbit and zoom.

The [source folder](https://github.com/danbri/glitchcan-minigam/tree/master/lucidleangoose) contains the following files.

| File | Responsibility |
| --- | --- |
| `src/engine/drift-cells.js` | Generate and retain 1,024 cells around the eye. Store height changes separately against absolute cell IDs. Validate stored data before applying it. |
| `src/engine/drift-fields.js` | WGSL for the building families, adapted from Drift. These are handwritten functions. Only the shuttles in this scene use Lucid S-expressions. |
| `src/engine/gpu-drift.js` | Send a 64 KiB window when residency or an edit changes. March clipped intervals, use box intersections for some distant buildings past 269 m (185 m in Lite), shade and write projected depth. Read back an eight-byte cell address on a tap. |
| `src/worlds/drift.js` and `drift-traffic.js` | Camera, scene layers and flight paths. The demonstration shuttles are repositioned out of sight during transfer. |
| `tests/drift-cells.test.js` and `scripts/drift-browser.mjs` | Check the generator against 3,833 source lots, edit by touch, fly away and back, reload and compare pixels for each of three shuttle layers behind and in front of the building. |

To inspect the active window in a browser console, open Drift Harbour first.

```js
const district = window.lucidGoose.world.drift
console.table(district.cells.stats)
console.log(district.selected, district.cells.edits)
console.log(window.lucidGoose.world.objects.get('harbourShuttle').toLucid())
```

Run `npm run build` and `npm run test:drift` for the browser check. It uses an isolated browser context, so the test leaves your own overrides alone.

## Follow a ray in the original Drift from a street to the horizon

1. **Find plausible buildings.** Drift can [rasterise simple bounds](https://github.com/danbri/glitchcan-minigam/blob/master/drift-city/src/scene.wgsl#L6191-L6256) to estimate where tracing should start. [`traceCells`](https://github.com/danbri/glitchcan-minigam/blob/master/drift-city/src/scene.wgsl#L3267-L3332) visits the 26 m cells crossed by the ray in order, rejecting empty space by height and footprint. Large landmarks have a separate pass.
2. **Find the surface.** [`traceSeg`](https://github.com/danbri/glitchcan-minigam/blob/master/drift-city/src/scene.wgsl#L3254-L3265) asks `cellSDF` for a distance estimate and material at the current point. It advances by 88% of that distance and repeats. The hit tolerance grows with range, from 2 mm at the eye to 12.2 cm at 100 m. [Boxes](https://github.com/danbri/glitchcan-minigam/blob/master/drift-city/src/scene.wgsl#L140-L154) have exact signed distances. The [ellipsoid](https://github.com/danbri/glitchcan-minigam/blob/master/drift-city/src/scene.wgsl#L2059) uses a scaled estimate. This matters if a physics engine needs a trustworthy clearance in metres.
3. **Choose the nearest result.** [`tracePrimary`](https://github.com/danbri/glitchcan-minigam/blob/master/drift-city/src/scene.wgsl#L3589-L3647) compares several specialised tests. Tube structures use [analytic intersections](https://github.com/danbri/glitchcan-minigam/blob/master/drift-city/src/scene.wgsl#L846-L875). Detailed cells reach 1.2 km. [`traceFar`](https://github.com/danbri/glitchcan-minigam/blob/master/drift-city/src/scene.wgsl#L3513-L3587) skips regions using terrain and building heights, intersects flat water directly and simplifies the distant skyline into blocks out to 9 km.

## Where the city lives

| Change | What to edit in Drift |
| --- | --- |
| Move a landmark | [Landmark data](https://github.com/danbri/glitchcan-minigam/blob/master/drift-city/src/design/landmarks.json) generates constants for JavaScript and WGSL. |
| Change the street plan | [World rules](https://github.com/danbri/glitchcan-minigam/blob/master/drift-city/src/world.js#L206-L232) choose districts. [`citySdf`](https://github.com/danbri/glitchcan-minigam/blob/master/drift-city/src/scene.wgsl#L225-L231) describes the **2D** core and harbour arm. |
| Add a new kind of building | [`cellSDF`](https://github.com/danbri/glitchcan-minigam/blob/master/drift-city/src/scene.wgsl#L2788-L2813) dispatches by type to handwritten 3D functions for modern, historic, organic, industrial and other structures. New families need shape code, bounds and [surface rules](https://github.com/danbri/glitchcan-minigam/blob/master/drift-city/src/scene.wgsl#L4728-L4755). A Lucid S-expression would need a compiler or its own draw pass. |

The [local world](https://github.com/danbri/glitchcan-minigam/blob/master/drift-city/src/world.js#L1-L23) wraps every 19.968 km (768 × 26 m). A [rolling cache](https://github.com/danbri/glitchcan-minigam/blob/master/drift-city/src/world.js#L609-L631) holds 96 × 96 nearby cells. Walking one cell east refreshes just one column. [Changing the landing site](https://github.com/danbri/glitchcan-minigam/blob/master/drift-city/src/titan.js#L135-L141) resets the local frame. Only the home site gets the city.

## Would this work for Moglob?

Consider One Canada Square seen from Greenland Pier. A coarse box that merges it with a neighbouring tower would lose the recognisable skyline. Keep the mapped footprint, roof, imagery and stable feature ID. Use bounds to skip invisible work, then select detail by the error visible on screen. A sculpted roof, a moving gull or a creature on the quay can use a local field. [Moglob already has](https://github.com/danbri/londat/blob/main/docklands/README.md#L35-L48) 800 m building tiles, an eye-relative globe frame and a separate terrain quadtree.

**Depth is the critical integration test.** Drift’s [scene pass](https://github.com/danbri/glitchcan-minigam/blob/master/drift-city/src/scene.wgsl#L6505-L6548) puts the primary ray distance into alpha. Flock and prop effects can change colour without changing that distance. To mix opaque hits with Lucid Goose meshes, reconstruct the hit point, project it through the shared camera and write fragment depth, as in `src/engine/field-shader.js`. Handle sky misses separately. Moglob’s logarithmic globe depth needs its own conversion. Check that the gull disappears behind the roof, reappears in front and stays aligned when detail changes.

The apps can share controls sooner. Drift and Moglob already use [the same tool names](https://github.com/danbri/glitchcan-minigam/blob/master/drift-city/dist/city.html#L15197-L15227) for looking around, searching and travelling. Their arguments differ. [Moglob](https://github.com/danbri/londat/blob/main/docklands/api.js#L660-L678) accepts geographic positions and clock times where Drift uses destinations and lighting presets.
