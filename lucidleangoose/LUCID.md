# Lucid in Lucid Goose

The [WebGPU report](WEBGPU-RESULTS.csv) covers all 72 originals in Chromium on SwiftShader at 192 × 120. Two frames of each produced visible geometry. 29 of the 30 animated examples changed visibly. Rotating the symmetric torus did not change its silhouette. Run `npm run test:webgpu` to reproduce the offscreen check. Older WebGL results below remain as a compatibility baseline.

All 72 unique JSON examples in the [Lucid scene index](https://danbri.github.io/glitchcan-minigam/lucid/scenes/toc.json) imported and rendered in the WebGL2 test. The [per-scene results](LUCID-RESULTS.csv) cover the original files. This is a compatibility check for that catalogue. New files may use features outside the supported set.

## Try a scene

Open **Lucid** in the viewer or append `#lucid` to the viewer URL. Search for an example or choose a category. Drag to orbit, scroll or pinch to zoom, and press Space to pause. **Parameters** lets you edit numbers, colours and vectors while playback is running or paused. **Reset** restores the scene defaults and restarts its clock. **Download JSON** saves the selected document with the edited parameters. Save before changing scenes or switching versions.

| Try | URL fragment | What to look for |
| --- | --- | --- |
| Chunky Walk | `#lucid/physics/chunky-walk` | Change walk speed and step height to see alternate pairs of feet lift. |
| Bouncing Balls | `#lucid/physics/bouncing-balls` | Inspect gravity, restitution and the older per-shape physics format. |
| Pulsing Sphere | `#lucid/anim/pulsing-sphere` | Pause and change the base radius, then resume to see the time expression. |
| Humpback Whale | `#lucid/ablation/whale-parametric-v3` | Adjust body length and girth. Compare the two archived designs at `#lucid/ablation/whale` and `#lucid/ablation/whale-parametric`. |

Lucid-style fragments such as `#physics.chunky-walk` also open the original example. Drop your own Lucid JSON onto the viewer or use **Layers → Open local file**. Fields marked **Unused** are present in the document but lack a connection to the model. For example, the original v3 whale declares a tubercle count while its bumps use noise at a fixed scale.

### Original and adjusted versions

The [scene files](public/lucid/scenes/) are unchanged copies from [danbri's Lucid library](https://danbri.github.io/glitchcan-minigam/lucid/). Repeated entries in Recent Changes count once per source path. Gallery labels, thumbnails, lighting and camera framing are Lucid Goose presentation choices.

For selected examples the gallery opens an **Adjusted** copy. Use **Model version** to select **Original**, or remove the trailing `?fit` from the fragment. For example, `#lucid/objects/table?fit` fits the legs to the tabletop. The [adjustments](src/gallery-variants.js) also align the arm in Physical Constraints, connect Elite Wireframe struts, reposition hull cutters in Cobra Mk III and Cobra vs Invaders, and give Humpback Whale v3 continuous pectoral fins, swept flukes and a smoother head. Adjusted copies carry a `meridianAdjustment` note. Opening a local file applies no gallery adjustments.

## Nodes, operations and dataflow

Choose **Nodes** for the [visual node editor](NODES.md). Drag or tap sockets to connect fields and expressions, preview the output, then apply or download the result. Append `?nodes` to a Lucid route such as `#lucid/physics/chunky-walk` to start in the editor. The separate **Flow** tab is useful for tracing connections in the source.

Open **Parameters → Source → Flow** in any Lucid scene. In Chunky Walk, start from the shared foot at `#lucid/physics/chunky-walk?flow=/defs/foot`. Select a connected card to move up or downstream. Back retraces your steps. Root returns to the final field. The selector lists the entire graph by node kind.

The field is built from nested operations and named definitions. Each `ref` can pass local parameter overrides. The four foot instances in Chunky Walk all consume `/defs/foot`. Their transforms take different positions from physics. The front left leg follows this path.

```text
time ───────┐
walkSpeed ──┴─ mul → gait ────────┐
stepHeight ───────────────────────┴─ gait_footFL_lift
                                          ↓
                                    position target
                                          ↓
                         distance ↔ phys_footFL
                                          ↓
legColor → foot → ref ──────────────→ transform → union
```

A rig and solver can contain feedback. The field's ordered operations form a separate acyclic evaluation within a step. Rendering expands the necessary references into GLSL while the authored document keeps its original shared definitions. Each mesh has its own simulation state.

```js
import { createLucidFlow, sceneToSexpr, sexprToScene, createLucid } from './src/engine/index.js'

const doc = await fetch('./lucid/scenes/physics/chunky-walk.json').then(r => r.json())
const flow = createLucidFlow(doc)
const foot = flow.nodes.get('/defs/foot')
console.log(foot.op, foot.outputs.map(link => link.to)) // material, four ref sites

// Edit the one shared definition. All four instances receive the change.
flow.nodes.get('/defs/foot/child').data.params.r = 0.21
const text = sceneToSexpr(flow.document)
const mesh = createLucid(sexprToScene(text))
const edited = mesh.toFlow()
console.log(edited.nodes.get('/defs/foot/child').data.params.r)
mesh.dispose()
```

`createLucidFlow(doc)` and `mesh.toFlow()` return a detached snapshot with `document`, `root`, a `nodes` Map and an `edges` array. Each node has an ID, kind, operation, name, source data, inputs and outputs. Each link has a producer `from`, consumer `to`, destination `port` and `kind`. IDs beginning with a slash are JSON pointers into the snapshot. An ID prefixed with `@` represents an implicit clock, argument or binding. Paths can change when child arrays are reordered. Edge lists index the authored structure. Edit the document or source text and rebuild the graph after structural changes. The Flow tab is for navigation. It does not edit wires by dragging or trace every internal solver iteration.

### S-expression exchange

In **Parameters → Source**, drag amber numbers or tap one to select it in **Edit text**. **Done** returns to the coloured view after parsing. Use the jump menu and Back to follow templates and calls. The S-expression and JSON tabs edit the same draft. Apply loads it as a new local scene. Save your work before switching examples or reloading. To share a rig, download the JSON or `.sexpr` source. Either can be dropped onto Lucid Goose. A portable SDF export from Layers freezes the pose for the smaller field runtime.

```lisp
(scene "Pulse"
  (params (radius :type scalar :value 1 :min 0.2 :max 2))
  (root (sphere :r (add $radius (mul 0.2 (sin $time))))))
```

The ZIP contains the [72 source texts](lucid-sexpr/), including [Chunky Walk](lucid-sexpr/physics/chunky-walk.sexpr). Recreate the directory with `node scripts/lucid-export.mjs`. These use Lucid's prefix expressions, square-bracket vectors, named definitions and references. Lucid Goose adds explicit `(rig …)`, `(physics …)`, `(map :key value …)` records and fields for metadata the older writer omits. Quoted variable names in the rig reflect original JSON strings. References such as `$phys_body` represent explicit variable objects. The reader never evaluates code. Formatting, token comments and whitespace can change between saves. Scene data, including comment properties, survives.

During development we ran [Lucid's original writer and reader](https://github.com/danbri/glitchcan-minigam/blob/HEAD/lucid/core/sexpr-dsl.js) (blob `4ddb0c3dc0c61408a13e18c63158b33665753d5a`) on all 72 JSON files. Eight round trips retained every field. Some discrepancies involve descriptive metadata. The writer omitted all six physics blocks and eight rigs. Lucid Goose parsed all 72 legacy exports, but only 60 produced a mesh without the original missing fields. Start with original JSON for archival conversions. An older Lucid reader can also discard extended fields when reading Lucid Goose text.

The regression suite checks the 72 originals and six adjusted copies through JSON → S-expression → Lucid file import. It compares data, links, generated shader text and stepped simulation values. This tests interchange inside Lucid Goose. Pixel identity with other engines remains unverified.

## Embed a field

With a running Lucid Goose player, use `openLucid` to replace the view with a standalone scene. It sets up the camera, studio background, animation and an object named `sdf`.

```js
import { openLucid, createLucid } from './src/engine/index.js'

const doc = await fetch('./lucid/scenes/anim/pulsing-sphere.json').then(r => r.json())
await player.setWorld(world => openLucid(world, doc))
const sphere = player.world.objects.get('sdf')
sphere.lucidState.set('pulseSpeed', 2)
const edited = sphere.toLucid()
```

To place another instance alongside existing models, use `createLucid`. It returns a Three.js mesh that writes the depth of each field hit. Register one update callback when adding it manually.

```js
const world = player.world
const companion = world.add('companion', createLucid(doc, { params: { baseRadius: 0.5 } }))
companion.position.x = 1.9
world.animate((time, dt) => companion.lucidState.step(dt))
```

Alternatively, `world.load({ version: 1, nodes: [{ id: 'pulse', type: 'lucid', document: doc }] })` registers the update for you. Put overrides in the node's `params` and rendering options in `options`. Use `center` and `radius` to adjust the local tracing volume. Even repeating fields and planes are traced inside a finite volume.

`lucidState.params` stores editable inputs. `lucidState.values` also includes time, derived values, phase followers and simulated positions. Use `set(name, value)` and `reset()` to refresh shader uniforms. `toLucid()` preserves the rig and expressions for replay. Where available, `toGraph()` captures just the current pose in the [portable SDF subset](SDF.md).

## Verification and limits

Run from the project directory with Node 24 and Chromium. Set `CHROMIUM` if its path differs from `/usr/bin/chromium`.

```sh
npm ci
npm test
WIDTH=352 CAPTURES=/tmp/lucid-check npm run test:lucid
npm run build
npm run test:gallery
node scripts/offline.mjs
OFFLINE="$PWD/../Lucid-Goose.html" npm run test:gallery
```

To regenerate gallery thumbnails from the adjusted versions where available, run `FITTED=1 THUMBS=1 WIDTH=352 npm run test:lucid` before building.

The Node tests exercise file import, parameter edits, exports, rig updates, instancing and invalid inputs. The [browser test](scripts/lucid-browser.mjs) opens each original at 352 × 220 with the command above. It renders the background alone, the first frame and a frame after 43 steps of 1/60 second. It checks for WebGL errors and requires both rendered frames to differ from the background. The CSV reports first-frame coverage as a percentage and changed pixels as a count between the two rendered frames. A pixel counts when the sum of absolute RGB channel differences exceeds 6.

Of 30 scenes with animation drivers, 29 changed visibly. In Rotation, the torus rotates about its symmetry axis, producing identical pixels. The other 42 scenes were static. These SwiftShader checks measure visibility and change. They do not establish visual identity with Lucid or a hardware frame rate.

The full gallery compiles Lucid expressions to WebGPU via [gpu-lucid.js](src/engine/gpu-lucid.js). The separate WebGPU renderer and CPU distance sampler support the portable SDF subset. Custom expressions pass through a restricted mathematical parser. Arbitrary GLSL programs are unsupported. The local physics solver uses fixed steps, sphere contacts, bounds and position or distance constraints. Contact order and constraint solving can change bounce heights and gaits compared with Lucid. Shading, emission and displacement can also differ from the original renderer.
