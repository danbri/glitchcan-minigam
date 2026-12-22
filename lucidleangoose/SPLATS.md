# Splat studio

See [opaque visibility for SDF-derived splats](docs/mote-visibility-20261222.md) for the Mote comparison and portable WebGPU experiment. The viewer continues to use sorted blending.

Open `#splats` and choose **Splat studio**. The mint button with overlapping circles opens the inspector on a phone. The arrow beside it cycles scenes. The **Scene** menu opens a fresh example and **Undo** restores the previous composition. The links below choose a starting scene. Save JSON to keep edits across reloads.

| Route | What to try |
| --- | --- |
| `#splats?view=sunbird` | Select a wing, recolour it and extract it as a reusable asset. Scatter copies with a shared prototype. |
| `#splats?view=critters` | Use **Toss** or the wind button to send the jelly creatures hopping. Adjust an ear or mouth while the creatures move. |
| `#splats?view=ghost` | Animate a synthetic LAM face inside an editable bell jar. Use **Talk** for a silent viseme sequence. Try **Dissolve**, **Lag** and **Particle**. |
| `#splats?view=garden` | Select a foliage object in the crown to move, duplicate or tint that stamp from the DBDB garden scan. |
| `#splats?view=chorus` | Use **Next voice** to rotate through five portraits. Only the current speaker receives live skinning. |

Pick a Gaussian on the canvas or choose a named range. Change position, rotation, size, scale, tint or opacity. **New asset** extracts the edited rest pose of that range. **Merge** adds an entire example to the current document, preserving the other objects, rigs and named parts. To merge a saved file from JavaScript, call `player.world.studio.append(doc)`. **Save JSON** stores source clouds, rigs, instances, effects and edits. The camera icon exports a flat 32-byte `.splat` per Gaussian at the current pose. Preserve the [credits](public/magpie/CREDITS.txt) separately when redistributing a binary export.

In a scene with an SDF or Lucid actor, use the layer's **Bake splats** action to capture its visible surface. **Undo** in the studio returns to the prior composition. [Baking](./src/engine/splat-bake.js) samples the field at the current pose. To animate the original definition, keep its SDF source. **Physics** in the studio gives an object a rigid body, an eight-node deformable cage, a static collider or no collision. Try **Drop**, **Kick** and **Reset**. Editing rebuilds this preview. A simulation's instantaneous velocities and poses are transient.

## Studio imports

Each asset stays in its original coordinate frame. The studio adds an instance fitted to the view. A full studio JSON document replaces the scene and can be undone.

| Format | What is imported |
| --- | --- |
| `.json` | A studio document or a flat Gaussian array, optionally under `data` |
| `.splat`, compressed `.ply` | The binary formats described below |
| `.csv` | splat-transform 3DGS columns for position, WXYZ quaternion, log scale, logit opacity and SH0 colour |
| `.sog` | PlayCanvas SOG v2 ZIP, or select `meta.json` and the five WebP planes together. The studio samples at most 200,000 points. `decodeSog(input, {stride})` exposes explicit sampling. Only SH0 is used. Browsers without WebCodecs can round low colour bits in translucent WebP pixels. |
| `.glb` | Area-weighted triangle samples, oriented by the surface normal, with embedded base colour where available |
| `.vrm` | Sampled skinned surfaces, humanoid bones and expression weights. Choose a **Gesture** such as wave, walk or dance. The bind data is saved in the studio JSON. |

The [Magpie port](./src/engine/magpie/) adapts [splatweb](https://github.com/danbri/glitchcan-minigam/tree/354757ca575aaa60f0d3990f6c7de77b1c7f7d1f/magpie/splatweb/lib). The studio uses the same local LAM rig and packed synthetic faces as Drift. These are front-facing reconstructions, so the back view uses a simple backing. The procedural critters and sampled GLB and VRM surfaces are constructed point clouds. The LAM and DBDB data carry trained Gaussian attributes. A mesh import does not train radiance or reproduce every glTF material and extension.

## Reuse in a world

The same editable document drives the studio and other worlds. Each live animation graph owns its fixed-step state and reusable output buffers. Share the library between scenes that use the same faces. After opening a saved document use `await library.prepare(doc)` to load its local portrait rigs.

```js
import { createMagpieMotion, createMagpieScene, magpieLibrary } from './src/engine/magpie.js'
import { createSplats } from './src/engine/splats.js'

const library = magpieLibrary()
const doc = await createMagpieScene('critters', library)
const motion = createMagpieMotion(doc, { library })
const mesh = world.add('Critters', createSplats(motion.data))
world.animate((t, dt) => {
  mesh.setData(motion.update(dt))
  mesh.rotation.y = motion.angle
})
world.cleanups.push(() => motion.dispose())
motion.toss()
```

Use a pose object or its 32, 40 or 52-byte Magpie encoding with `motion.pushPose(objectIndex, packet)`. In the live studio the same entry point is `player.world.studio.pushPose(index, packet)`. A sender can provide head pose and ten blend channels, plus wrist targets with v1 and elbow and torso data with v2. LAM uses head and face inputs, VRM uses its skeleton and available expressions, and the critters use jaw opening. The receiver reorders packets, interpolates behind a 100 ms buffer, caps extrapolation at 200 ms and resumes autonomous motion after 650 ms without updates. The caller supplies the transport. No remote socket or camera stream opens automatically.

```js
import { makePose, encodePose } from './src/engine/magpie.js'

const pose = makePose()
pose.tMs = Math.round(performance.now())
pose.seq = 1
pose.blend[0] = 0.85
player.world.studio.pushPose(0, encodePose(pose))
```

The studio computes movement on the CPU. Its WebGPU pass draws the projected ellipses. The studio updates motion at up to 60 Hz for small scenes, 24 Hz above 12,000 splats and 18 Hz above 45,000. These are ceilings independent of the camera refresh rate. Per composition, at most 64 critters collide with each other, and at most 512 moving instances totalling 95,000 splats receive per-point animation. Excess instances retain their authored pose. Headset performance depends on the device and scene.


# Gaussian splat layers

[splats.js](./src/engine/splats.js) prepares the cloud and also includes a legacy WebGL material. Use a `splats` node with an inline flat array or a URL. This scene adds an anisotropic orange Gaussian and a small blue one.

```json
{
  "version": 1,
  "nodes": [
    {
      "id": "lanterns",
      "type": "splats",
      "position": [0, 2, 0],
      "data": [
        0, 0, 0,  0, 0, 0, 1,  0.3, 0.8, 0.2,  1, 0.7, 0.1, 0.95,
        1, 0, 0,  0, 0, 0, 1,  0.2, 0.2, 0.2,  0.2, 0.7, 1, 0.9
      ]
    }
  ]
}
```

## Magpie interop

`createSplats(data, options)` accepts a flat JavaScript array, a `Float32Array`, or a wrapper with a `data` field. The record order matches [splatweb's critter room](https://danbri.github.io/glitchcan-minigam/magpie/splatweb/demo-critters.html) and its [renderer](https://danbri.github.io/glitchcan-minigam/magpie/splatweb/lib/splat-renderer.js). Each consecutive group of 14 numbers represents one Gaussian.

| Indices | Meaning |
| --- | --- |
| 0–2 | Local centre XYZ in metres |
| 3–6 | Quaternion XYZW, identity is 0 0 0 1 |
| 7–9 | Local standard deviations along the rotated axes in metres |
| 10–13 | sRGB colour and linear alpha, each 0–1 |

Use `mesh.setData(next)` for a fixed-size animated block. Use a node transform for rigid motion to avoid uploading new data. The [breach spray](./src/worlds/spray.js) combines soft Gaussian mist and individual ballistic droplets. Its emitter samples the surface of a moving opaque mesh. Both layers use the same camera, depth buffer and clock.

```js
import { createWhale } from './src/worlds/whale.js'
import { createSpray } from './src/worlds/spray.js'
import { clock } from './src/worlds/breach.js'
import { swim } from './src/worlds/whale-run.js'

const whale = world.add('whale', createWhale({ sky: world.scene.background }))
const spray = world.add('spray', createSpray(whale))
world.animate(t => {
  const tau = clock(t)
  swim(whale, tau)
  spray.update(tau)
})
```

See [Whale Sound](./src/worlds/arctic.js) for the full environment and water integration.

## Stream a neighbourhood

Open `#london?splats` or `#london?splats=trained`. The first samples the procedural model and the second uses OpenSplat trained on rendered drone views. Each extract has nine 180 m tiles. The **Tower splats** layer can be toggled. In Scene layers choose **Edit tower splats** to bring One Canada Square into the studio. `await window.lucidGoose.world.splatTiles.toDocument()` exports the same composition. See `public/london/credits.txt` for map data sources and licence terms.

## Loading files

`loadSplats(url, options)` returns a promise for a mesh. The scene node equivalents are `url` and `options`. For extensionless URLs set `options.format` to one of the following values.

| Format | Encoding |
| --- | --- |
| `json` | Flat array or object with a `data` array as above |
| `splat` | 32-byte records, little-endian float32 centre and scale, RGBA bytes, biased WXYZ quaternion bytes |
| `ply` | Binary little-endian SuperSplat compressed PLY with 18-float chunks and four packed uint32 vertex fields as in the [Magpie stamp decoder](https://danbri.github.io/glitchcan-minigam/magpie/splatweb/lib/cply.js). Additional spherical harmonics are ignored. Ordinary mesh and uncompressed PLY files are unsupported. |

For example, given a local Magpie grass stamp, keep one Gaussian in five and apply scale caps to suppress outliers.

```js
import { loadSplats } from './src/engine/splats.js'
const grass = await loadSplats('./grass.compressed.ply', {
  stride: 5, maxScale: 0.3, maxAspect: 7
})
world.add('grass', grass)
```

The PLY reader preserves the original coordinate frame. Use a parent group or node transform to place the stamp. The caps apply only to PLY and default to no clipping. Both binary decoders enlarge retained standard deviations by the square root of `stride` for coverage. To work directly with binary buffers, `decodeSplat` and `decodeCompressedPly` return the packed 14-float layout.

Set `options.opacity` to scale each Gaussian's alpha. Set `options.toneMapped` to true for assets intended to pass through the renderer's tone mapping operator. The default preserves authored display colours. Scene fog applies in both cases.

## Compositing and limits

For each Gaussian, the vertex shader projects the three rotated axes through the derivative of the camera projection. It factors their 2D covariance into an ellipse. Fragment opacity decays as a Gaussian through three standard deviations. The WebGPU renderer sorts visible records with a stable CPU radix pass and can reuse its order for parallel views. The legacy material uses an 8,192-bin sort. Opaque geometry, including raymarched surfaces that write depth, occludes the cloud at each Gaussian's centre depth. The splats themselves do not write depth.

The WebGPU pass interleaves visible splat clouds. Its depth test uses the projected centre, so a large Gaussian crossing an opaque edge can be clipped abruptly. Use a physics proxy shape for rigid-body interaction. Scenes with large projected ellipses can be limited by overdraw even at low counts. A cloud holds at most 1,048,576 Gaussians on a device supporting 4,096-pixel textures. Prefer smaller spatial tiles and test on target hardware. World disposal releases the mesh resources. For standalone use dispose both geometry and material.

## Checks

- `node --test --test-isolation=none tests/magpie.test.js tests/splat*.test.js` covers decoding, posing, packet interpolation, editing, physics, baking and rendering data.
- After building, run `node scripts/magpie-browser.mjs` for a mobile WebGPU smoke test. Set `MAGPIE_SHOTS` to a local filename prefix to capture each example.
- `node scripts/magpie-sog-browser.mjs /path/to/magpie/dbdb/splats/garden-sog` checks both ZIP and multi-file decoding against the 200,000-point garden.
- `node scripts/magpie-stamps.mjs /path/to/glitchcan-minigam` regenerates the five local foliage stamps from Magpie's CSV exports.
