# Lucid Goose

[Pick apples with Ana](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#orchard) · [Portrait](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#orchard?view=portrait&time=5) · [Drift fruit stall](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_fruit&time=night) · [What moves and how to measure it](docs/orchard.md)

[Open the Atlas world map](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#multiverse) · [Player, rendering paths and checks](docs/atlas-worlds.md) · [Previous player](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/classic.html)

[Getting started with Lucid Goose](docs/getting-started.md) · Try the live studies, trace one running step, and see which parts of the graphics engine, physics and crowd behaviour work together.

Lucid Goose is a **system of graphics**. Several apps put it to work. Moglob
(the g is silent) explores the Earth. Drift tells stories on Titan. Games
test what characters can see, carry, touch and do together.

The system brings together signed distance fields, polygon models, Gaussian
splats, compositing, animation and physics. The design also covers avatars,
green screen, realtime communication, collaboration, XR, mobile devices and
content that can move between apps. The [sprint record](docs/sprint-20261216.md)
distinguishes what works now from the work ahead.

The [node editor](NODES.md), [gallery of 72 Lucid examples](LUCID.md)
and viewer use native WebGPU. Use HTTPS or localhost. One clock drives clips,
procedural animation, rigid bodies and constraints. A separate WebGPU module
can render and sample portable SDF graphs in another WebGPU engine.

## New in version 28

All 78 [Drift City](TITAN.md) addresses are available to scripts and WebMCP. **T** returns to a saved story and **Shift+T** changes the lighting. Compact skips distant terrain walks when nearby scenery blocks the view. The [Lean 4 project](LEAN.md) generates tighter SDF bounds, the incremental height schedule and a lookup table for converting fields to splats.

## Version 27

[Drift City](TITAN.md) joins the scene picker with two playable stories and a tour of the Saturn system. [Splat studio](SPLATS.md) adds animated portraits, editable creatures, point-cloud reuse and physics. [Field performance](FIELD-PERFORMANCE.md) covers analytic gradients, stereo reuse, incremental sampling and reproducible tests.

## Quest

In Drift City, **VR** opens a screen with A and B for the next and previous stops. The sticks steer. Use the flat view for story panels. In other scenes, select **VR** beside playback in a headset browser. In a Rookstorm duel the button sits with Cast and Ward. Quest starts with a stationary screen for general scenes and a first-person stereo view for duels. Pick **Settings → VR start view** to override this, or open [Squibb on screen](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=26&screen=1#dragon) or [Squibb in stereo](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=26&screen=0#dragon) and tap VR. A session requires HTTPS and headset permission.

- **X** opens the scene list. Move the left stick to select a world, a Docklands variant, a duel or a Lucid example. Hold to scroll. Press **A** to visit. **X** or **B** dismisses the list. The list pauses the action and cancels held casts. Visiting another scene restarts that scene. Captured towers persist.
- **Y** switches between a stationary screen and stereo within the same session. Click the right stick to recenter. Use the system menu to exit VR.
- Outside duels, the right stick orbits and zooms, and **B** restores the camera. **A** or the right trigger invokes the scene action, such as casting a lure or starting a spar. Where no special action is assigned it toggles playback.
- Open **X** after a few seconds for scene FPS and WebXR callback rate. A slower render can supply the same image to several head poses. These are separate measurements. See [Quest performance](PERFORMANCE.md#quest-rendering-in-version-26).

Rookstorm supports A to charge and cast, and B to ward. If the headset keeps the controllers for browser navigation, tap the tower counter and choose **Play on a flat screen in VR**. See [Rookstorm](ROOKSTORM.md) for the two headset views and controller details.

The bounded SDF renderer defaults to a portable WebGPU raymarcher on Quest and Adreno. **Settings → Copy performance report** includes the active renderer, the test result when available, and the last headset display path, reprojection count, VR error and Rookstorm controller status when available. See [SDF rendering on headsets](DRAGON.md#headset-rendering).

## Run the viewer

For the standalone viewer, open the [standalone HTML download](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/Lucid-Goose.html) in a WebGPU browser. This single file embeds the 18 worlds, the complete Lucid gallery, fonts and demo assets. Some managed browsers block local HTML. In that case, use the static server below. Recreate the standalone copy from the project directory with `npm run build && node scripts/offline.mjs`.

Use Node 24 and npm. The [source folder](https://github.com/danbri/glitchcan-minigam/tree/master/lucidleangoose) includes source, documentation, assets and tests. The production build creates `dist/`. All 17 worlds use local assets. For development run

```sh
npm ci
npm run dev
```

For a production build run `npm run build`, then `npm run preview`. To serve a completed build without Node, run `python3 -m http.server 3000 --directory dist` and open http://localhost:3000/. Relative paths allow deployment in a subdirectory. The separate multi-file build in `dist/index.html` requires HTTP to load its assets.

Open **Scenes** at the bottom to browse the 18 worlds. The current scene pauses while you browse. Close the picker to return to it or choose a thumbnail to open another world. In Docklands, **Follow** opens the local characters and wildlife. The top toolbar opens Nodes, the Lucid gallery, Layers and Settings. **Settings** includes fullscreen on supported devices, rendering options and keyboard shortcuts.

Drag to orbit and scroll or pinch to zoom. The bottom bar holds play and pause, sound in scenes with audio, speed, reset view and hide controls. Tap an unobstructed view to bring back the controls. With a keyboard, use the arrow keys to switch scenes, Space for playback, H to hide or show controls, R to restore the camera and L to toggle available map labels. Map labels are also in **Layers**.

Touch a number and drag up to increase it or down to decrease it. Keep dragging beyond the field. Tap to type a precise value. In Nodes select **S-expr** beside **Map** and **Graph**. In Live edit choose **S-expression**. Both let you drag amber numbers, follow underlined links, jump to a definition or instance and go back. [Try the six quadrupeds](LIVE-EDIT.md#one-template-six-animals).

**On a slower device** tap **Lite** in the top toolbar, choose **Settings → Rendering → Lite** or open `?quality=lite#patrol` to start in Lite. A prompt offers Lite after two slow samples or about 2.6 seconds without a new frame. Adaptive can also engage Lite temporarily. Select **Copy performance report** after several seconds of playback to share a local sample. See [performance](PERFORMANCE.md) for details.

| Route | Scene | Integration to examine |
| --- | --- | --- |
| `#titan` | Kraken Mare | Instanced towers, a procedural mountain basin, Saturn and rings, raymarched harbour gates, animated GLB craft and planar reflections |
| `#rookstorm` | [Rookstorm](ROOKSTORM.md) | Claim eight Canary Wharf rooftops against seven scripted rivals. Cast and ward on screen or use tracked controllers in WebXR. |
| `#rookstorm?watch` | Watch Rookstorm | Tap the speaker for crow and raven calls. Clash synchronises both casts. |
| `#rookstorm?view=frost` | Roof cameras | Inspect Frost, switch to Ember or look down from Above. Use Layers to isolate either flock. |
| `#expedition` | [Drift City](TITAN.md) | Fly the planet, enter four venues, meet the cast and play both episodes |
| `#expedition?tour` | Grand tour | Sixteen stops through the Saturn system |
| `#london?splats` | Docklands | Stream georeferenced tower splats and export One Canada Square |
| `#london?splats=trained` | Docklands | Switch to a cloud trained on synthetic drone views |
| `#drift` | [Drift Harbour](DRIFT-RENDERER.md) | Fly between the spaceport and the refinery on Titan. Select a tower, change its height and see the edit survive eviction. |
| `#drift?trace` | District trace view | See which pixels came from marched fields, simplified distant boxes or the quay. Shuttle layers retain their own materials. |
| `#london` | Docklands | Geometry derived from londat, projected GeoJSON pins, metre-scaled façades, reflected skyline, aircraft and river traffic |
| `#london?view=pier&time=night&clear` | [Greenland Pier at night](LONDON.md) | Canary Wharf after dark. Tap to restore controls and compare with daylight |
| `#gull?sexpr` | Herring gull source | Jump to wingSpan, drag its value and follow references to the shared wing definitions |
| `#lucid/csg/chunky-parametric?sexpr` | Six quadrupeds | Compare shared parameters with one animal’s overrides |
| `#dragon?live` | [Live model editing](LIVE-EDIT.md) | Search by XPath, edit scalar values, inspect S-expressions and connect a WebMCP client |
| `#london?view=aerial` | [Aerial Docklands](LONDON.md) | 2007–08 Environment Agency photography, an outer district of 6,013 buildings and the core Canary Wharf model |
| `#crumble` | Crumble | Follow the toasted marshmallow giant. **Stomp** shakes trees, scatters crumbs and startles nearby wildlife |
| `#crumble?view=bramble` | Bramble on patrol | Follow Bramble trotting ahead of Crumble. Open Nodes to explore the donkey’s full-body SDF |
| `#crumble?nodes=map` | [Crumble anatomy](LONDON.md) | Explore 18 named SDF definitions. Edit the shell, melting sugar and animated furnace |
| `#patrol?senses` | [Live senses](AGENTS-CONTROL.md) | Select a Docklands actor, inspect signals and send a temporary cue |
| `#dragon?nodes=map` | [Anatomy map](NODES.md) | Search every branch, reveal shared templates and follow the arrows in Graph |
| `#sparring` | [Rivals](RIVALS.md) | Red and Silver spar in an autumn clearing. Change each animal’s mass and strength, watch the contact forces, and inspect the Gaussian coat layer |
| `#sparring?match=wild&grab` | Foreleg hold | Try a turn and throw with both coats visible. Tap the speaker and **Grapple** to hear the next attempt |
| `#sparring?match=red` | Weight mismatch | Reproduce the heaviest Red against the lightest Silver. Change to `match=silver` to reverse their roles or `match=stock` to reset |
| `#sparring?body` | Fox anatomy | Adjust both animals independently and open Nodes or the editable S-expression for each body |
| `#fox` | Red fox | Follow the fox in Jubilee Park. **Rustle** makes it listen, turn and bound away |
| `#gull` | Herring gull | Follow a gull around the park. **Swoop** changes the flight and **Take off** launches it from the pavilion |
| `#patrol` | Squibb in Canary Wharf | A 69-second SDF flight over Jubilee Park. Use **Flight** to jump to the pavilion, climb, summit or dive |
| `#patrol?act=summit` | One Canada Square | Land on the crown, unfurl the wings and breathe fire from 235 m above the quay |
| `#patrol?act=walk` | Street patrol | Walk the full 674 m circuit, cast a lure and watch Squibb respond |
| `#dragon?layers` | Scene layers | Expand Skull → Crown and solo Great Horn to show the mirrored pair |
| `#arctic` | Whale Sound | A continuous humpback swim with six breaths, a side roll, two fluke dives and a full-speed breach |
| `#arctic?act=breach` | Whale Sound chapters | Open just before launch. Other starting points are `breath`, `flukes`, `roll`, `pass` and `dive` |
| `#rig` | Pip | A Lucid-format robot with a phase-driven XPBD rig, splat dust and polygonal landing pad |
| `#dragon` | [Squibb](DRAGON.md) | Animated dragon, a throwable Lucid lure, interactive senses, constrained tail, volumetric fire and optional Web Audio |
| `#donkey` | Bramble | Animated SDF avatar, expression and gaze cues, optional browser speech |
| `#frontier` | Saffron Reach | Fly over five levels of streamed terrain and 150 locally animated swifts |
| `#splats?view=critters` | Jelly grove | Toss springy critters |
| `#splats?view=ghost` | Ghost light | Change a talking portrait’s expression and particle effects |
| `#splats?view=garden` | May queen | Recompose plant stamps sampled from a garden |
| `#splats?view=chorus` | The chorus | Cycle through five rigged portraits |
| `#splats` | Sunbird | Edit a point or a range, extract a reusable asset and compose copies in the splat studio |
| `#dragon?nodes` | Anatomy and instinct | Rewire Squibb’s response graph and cast a lure in a separate preview |
| `#dragon?nodes=instinct` | Live reaction graph | Cast a lure and watch the heat and impact signals drive the wing and flame responses |
| `#nodes` | [Node editor](NODES.md) | Build a field, animate parameters, wire typed sockets and save to JSON or S-expression |
| `#lucid` | Lucid gallery | Search by name, filter by category, edit parameters and export a Lucid document |
| `#physics.chunky-walk` | Chunky Walk | The original Lucid file with a live gait and colour controls |

In **Whale Sound**, tap the speaker beside playback for synthesized stereo surf, calls, breathing and impacts. Use the action beside the title to skip to the named action. The 66-second swim repeats until you pause or leave. Drag to orbit or pinch to zoom while the camera follows the whale. At **1×**, the jump follows real-time gravity.

For a quick round trip, open **Lucid → Humpback Whale → Parameters**, change the body length and choose **Download JSON**. Drop the result onto the viewer to resume with the new proportions. Six scenes offer an **Original** and **Adjusted** version. See the [Lucid guide](LUCID.md) and [per-scene verification report](LUCID-RESULTS.csv).

**Scene layers** builds the tree from the SDF definitions reached by the active graph. Search for a part to see its ancestry. Use the switch to hide a branch or the focus icon to isolate one, then **Restore** to return to the previous selection. Mirrored and repeated instances share a switch under the same parent. Different callers have independent switches. You can disable a subtractive cutter to close a hole. Solo is available for parts with their own surface. Visibility only affects inspection. Downloads retain the whole graph.

Choose **Nodes** on a Lucid scene to edit its graph. Start with `#lucid/physics/chunky-walk?nodes` or use `#nodes` for a small Ring world starter. In `#dragon`, cast a lure and then choose **Nodes → Instinct** to change the response. The editor starts on Map for an articulated field. Tap a node name to see what feeds it on the left and what uses its output on the right. Set **temper** to 0 before casting again in the preview to see Squibb track the lure calmly.

**Parameters → Source** opens editable S-expression and JSON views. Use **Flow** to browse operations and their inputs and outputs. For the four references to one foot, open `#lucid/physics/chunky-walk?flow=/defs/foot`. The [guide](LUCID.md#nodes-operations-and-dataflow) explains how the graph is indexed. The [S-expression library](lucid-sexpr/) contains one text file per original example.

### Move a model between scenes

1. In **Pip**, open **Layers** and choose **Export SDF · probe**. The downloaded graph contains the pose at that instant. Drop it onto the viewer to inspect it independently. Keep the [Lucid document](public/lucid/chunky.json) for the animated rig.
2. In **Layers**, choose **Try a mixed scene**. The [small JSON file](public/mobile.json) combines typed templates, a spinning group, a GLB, three implicit spheres, an implicit torus, a splat and two distance constraints. Use **Get JSON** to edit it, then drop the saved version back into the viewer.
3. **Open local file** accepts a Lucid Goose v1 scene, a bare field graph, a Lucid document in JSON or .sexpr, Magpie float data, a self-contained GLB, a 32-byte .splat file or a compressed SuperSplat PLY. File contents are read locally. Asset URLs inside documents resolve relative to the viewer and can trigger network requests. Use trusted files.

## Embed the framework

The public entry point is [src/engine/index.js](src/engine/index.js). The framework depends on Three.js and cannon-es. The viewer UI, example scenes, Vite and Playwright are separate. A minimal setup using a bundler and an existing canvas with CSS dimensions follows.

```js
import { Player, openFile } from './src/engine/index.js'

const player = new Player(document.querySelector('canvas'))
const data = await fetch('./mobile.json').then(r => r.blob())
await player.setWorld(world => openFile(world, new File([data], 'mobile.json')))

player.world.show('halo', false)
player.world.objects.get('moon').setNode('marble', {color:'#ffe47d'})
// Call player.dispose() when unmounting the canvas.
```

For a custom environment, supply a setup function returning the camera and target as Y-up XYZ arrays. Registration functions accept normal Three.js objects. The following plugin turns a custom node type into a procedural mesh.

```js
import * as T from 'three'
import { Player } from './src/engine/index.js'

const player = new Player(document.querySelector('canvas'))
await player.setWorld(async world => {
  world.preset = {sun:[1,0.4,-1],water:false}
  await world.load({
    version:1,
    nodes:[{id:'rotor',type:'knot',radius:1,spin:[0,0.2,0]}]
  })
  const rotor = world.objects.get('rotor')
  world.animate(t => { rotor.position.y = Math.sin(t) * 0.18 })
  return {camera:[0,1,5],target:[0,0,0],free:true}
}, {
  gravity:[0,-9.81,0],
  plugins:{
    knot:node => new T.Mesh(
      new T.TorusKnotGeometry(node.radius,0.22,160,16),
      new T.MeshStandardMaterial({color:'#ff8352'})
    )
  }
})
```

To integrate with a renderer you already own, create a `World` directly, call `world.step(dtSeconds)` and render `world.scene`. The world owns resources placed in it. Register external resources with `world.cleanup(fn)` and call `world.dispose()` on teardown. Switching with `Player.setWorld` replaces the previous world after loading. The viewer implements labels as a DOM overlay on top of the canvas.

## Scene format v1

A document has numeric `version: 1`, an array of `nodes`, and optional `templates`, `constraints` and `pins`. The loader orders parent links, checks references, rejects cycles and duplicate IDs, and instantiates nodes with the registered factory for their type. An SDF has its own graph with named inputs, so multiple nodes can reuse a common shape. Assets and custom procedural programs stay external to the document.

| Node property | Meaning |
| --- | --- |
| `id`, `type` | Unique string ID and factory name. The built-ins are `group`, `model`, `sdf`, `lucid` and `splats`. |
| `parent`, `layer` | Optional parent ID and visibility group. Layer defaults to the node ID. |
| `position`, `rotation`, `scale` | Local XYZ, XYZ Euler radians and positive scalar or XYZ factors. |
| `spin` | Angular velocity triple in radians per second. Animate children when a rigid body owns the parent transform. |
| `url`, `clip` | glTF or GLB URL and named animation clip. Omit clip for the first animation or use false to disable it. Compressed geometry and textures that need separate decoders require a custom loader. |
| `graph`, `options` | SDF graph and rendering parameters. See [signed distance fields and WGSL](SDF.md). |
| `document`, `params`, `options` | Embedded [Lucid](LUCID.md) document, optional parameter overrides and local raymarch settings. Each instance has its own rig and clock. |
| `data` or `url`, `options` | Flat Gaussian records or file URL. See [splats](SPLATS.md). |
| `body`, `collider` | Rigid-body specification or `collider: "sdf"` for one-way sphere contacts. Constraint endpoints `a` and `b` refer to body IDs. See [physics](PHYSICS.md). |
| `template`, `args` | The template is a node prototype. A value like `{"$":"paint"}` receives the corresponding JSON argument. Explicit top-level fields override prototype fields. No script evaluation is involved. |

Pins take `title`, `detail` and a 3D `position`. An optional `object` ID makes that position local to an animated anchor. See [geographic overlays and map licences](LONDON.md) for projection, units and data quality. General scenes use seconds and world units, typically metres. Docklands uses one unit per ten metres.

## Rendering and performance

The WebGPU player draws meshes, signed fields and anisotropic Gaussians into a shared depth buffer. Cloud data stays in GPU storage. A global CPU radix sort supplies draw order when the view changes. Reflections use a second camera for the sky and mesh layers. While the camera is stationary, Docklands and Titan reuse those reflections for three frames on hardware. Whale Sound refreshes every frame. Sky colour is generated by compute. Standard and imported materials use the built-in lighting model. Arbitrary Three.js shader materials require a WGSL implementation.

**Saffron Reach** follows the river by default. Hold the flight control or use WASD and Q/E to steer and change altitude. [TileStream](src/engine/streaming.js) accepts synchronous or asynchronous `load(tile, signal)` callbacks, prioritizes near tiles, keeps parent coverage until children arrive, cancels stale work and evicts unused tiles. The [example](src/worlds/frontier.js) generates terrain on demand and shifts a local render origin in 256 m increments. It is a flat procedural grid. Global ellipsoid, remote tile service and production bandwidth measurements remain future work.

[Agent control](AGENTS-CONTROL.md) supports short-lived intents and an optional adapter for an already authenticated XMPP client. Use **Settings → Avatar → Live senses** to inspect the current actor and try a three-second cue. A script can use `window.lucidGoose.world.controls.sense(id)` for a snapshot or `observe(id, callback, {hz: 4})` for updates. The canyon budget spreads 150 birds’ 4 Hz decisions over at most 24 slots per frame. The two instanced draw batches update flight and wing motion locally.

### Tools for AI agents (WebMCP)

The page registers nine world tools with WebMCP where the browser has `document.modelContext` or `navigator.modelContext`, and always offers them on `window.lucidGoose.tools`: `list_worlds`, `get_view`, `describe_view`, `find_places`, `go_to` (a gentle glide that any input stops), `stop_flight`, `set_time`, `list_characters` and `steer_character`. The names and arguments follow Moglob's page API. In Docklands and Moglob, positions are WGS 84 longitude and latitude by default; `crs` gives British National Grid (`EPSG:27700`) or the scene frame (`local`). See [docs/coordinates-20261214.md](docs/coordinates-20261214.md). Characters are steered through the creature packets of [agent control](AGENTS-CONTROL.md). Tool list, examples and what is not verified: [docs/webmcp-20261214.md](docs/webmcp-20261214.md).

Use `npm run test:worlds` after building to test twelve WebGPU routes and detect WebGL context requests. Run `node scripts/creature-editor-browser.mjs` to test mobile Instinct, wildlife previews and Apply. `npm run test:webgpu` regenerates the [72-scene WebGPU check](WEBGPU-RESULTS.csv). `npm run test:mobile` checks pinch gestures and toolbar position on emulated phones. `node scripts/navigation-browser.mjs` checks the camera gestures (orbit about a tapped pivot, two-finger pan, pinch, twist, double tap, long press, wheel, keys) at 390 x 844 with CDP touches; see [navigation](docs/navigation-20261215.md). These scripts use Playwright with Chromium. See [performance](PERFORMANCE.md) for limitations. `npm run perf:gate` loads the census scenarios at the Quest tier and fails when a device-independent count (draws, triangles, passes, field steps per pixel, uploads, memory) passes its budget in `src/engine/budgets.js`; it takes about an hour here and is not part of `node --test` ([performance audit](docs/performance-audit-20261215.md)).

The target controls a resolution heuristic. The browser drives presentation and the simulation uses fixed substeps. The player caps individual wall-clock advances at 200 ms before playback speed is applied. Slow frames and suspended tabs can therefore slow the simulation. See [performance measurements](PERFORMANCE.md) for measured rates and reproduction steps.

## Scope and provenance

This is a standalone implementation. [Drift City](https://danbri.github.io/glitchcan-minigam/drift-city/dist/city.html) uses WGSL distance functions for city cells, vehicles, props and creatures together with analytic tracing. Kraken Mare is an original smaller world inspired by that combination. Drift Harbour adapts the actual city generator and a subset of Drift's building WGSL for the north-east arm, with a shared WebGPU depth buffer, separate local overrides and Lucid shuttles. The separate Drift City entry runs the game and its planetary terrain through the shared WebGPU device and world lifecycle. The [Lucid](https://danbri.github.io/glitchcan-minigam/lucid/#physics.chunky-walk) and [Magpie](https://danbri.github.io/glitchcan-minigam/magpie/splatweb/demo-critters.html) adapters cover the documented subsets. The Docklands example uses the real [londat](https://danbri.github.io/londat/docklands/) extract with illustrative traffic and lighting. The spacecraft can be regenerated with `node scripts/ship.mjs`. Third-party package licences are included in [third-party.txt](public/third-party.txt). Preserve [map credits](public/london/credits.txt) when redistributing the map.
