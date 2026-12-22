# Portable distance fields

For the separate live region renderer, its overlap with the portable graph and the numerical limits of each, see the [SDF audit](docs/sdf-audit-20261222.md) and [graphics verification skill](skills/verified-sdf/SKILL.md).

A field is a directed acyclic graph stored as plain JSON. `root` names a node in the `nodes` dictionary. An operation's ordered `inputs` reference other node IDs. Multiple operations can use the same shape, and editing the shared shape updates every occurrence.

The following example cuts a hole through a small block. You can pass the graph to `createSDF` or put it in a Lucid Goose scene node with `type: "sdf"`. The gates in [harbor.json](./src/worlds/harbor.json) use this second approach with template arguments.

```js
import { createSDF } from './src/engine/sdf.js'

const graph = {
  root: 'frame',
  nodes: {
    frame: { type: 'subtract', inputs: ['hull', 'window'] },
    hull: { type: 'box', size: [2, 2, 0.6], round: 0.2, color: '#c64326' },
    window: { type: 'cylinder', radius: 0.7, height: 1.5, rotation: [Math.PI/2,0,0] }
  }
}
const mesh = createSDF(graph, { sun: [1,2,3], ambient: 0.4 })
world.add('frame', mesh)
world.physics.addSDF(mesh)
world.animate(time => mesh.setNode('window', {radius: 0.7 + 0.1*Math.sin(time)}))

// Capture the current pose and transfer it as data.
const json = JSON.stringify(mesh.toGraph())
const copy = createSDF(JSON.parse(json))
```

## Coordinates and shapes

Coordinates are Y-up. Every node accepts optional `position` and `rotation` triples, in local units and Euler XYZ radians respectively, plus a positive scalar `scale`. Transforms apply scale, rotation, then translation relative to the parent. Primitive colors can be CSS color strings, numeric hexadecimal colors or linear RGB triples. Values above 1 in a triple support HDR output. Use the renderer's tone mapping and output color space to suit the rest of the world.

| Type | Dimensions |
| --- | --- |
| `sphere` | `radius` |
| `ellipsoid` | `radii` triple |
| `box` | `size` triple of full dimensions and optional corner radius `round` |
| `torus` | Major `radius` and minor `tube`, hole along Y |
| `cylinder` | `radius`, full `height` along Y |
| `capsule` | `radius`, `height` between hemisphere centers along Y |

Combine children with `union`, `intersect`, `subtract`, or `smoothUnion`. Subtraction cuts all subsequent children out of the first, keeping the first material. A smooth union blends colors and distances pairwise from left to right over a positive local radius `k` that defaults to 0.1. A unary union acts as a transform.

## Editing and sampling

- `mesh.setNode(id, patch)` changes a node's local transform, color or dimensions. `mesh.setNodes({idA: patchA, idB: patchB})` batches updates into one bounds and uniform refresh. Create a new mesh for topology or type changes.
- `mesh.toGraph()` exports the reachable graph with edits. The mesh's outer Three.js transform and any rig or physics bindings belong in the enclosing scene.
- `mesh.distanceAt(worldVector3)` and `mesh.distanceLocal(localVector3)` sample the field, negative inside. For CPU-only use, `compileSDF(graph)` exposes `distance(point)`, `bounds`, `setNodes` and `toGraph()`. Raycaster picking uses the implicit surface.
- The ellipsoid uses a conservative estimate based on its shortest axis. CSG distances also approximate the true Euclidean distance near seams. Keep scene transforms uniformly scaled for physics. Nonuniform object scales use the smallest axis to estimate distance, and skewed world matrices are unsupported. See [physics](./PHYSICS.md) for contact limitations.

## Lucid pose conversion

For expressions, rigs, custom shapes and the complete 72-example library use [createLucid and openLucid](LUCID.md). The converter below produces a portable static graph for the CPU, WebGPU and WebGL2 paths when the document uses the supported subset.

```js
import { createSDF, fromLucid } from './src/engine/sdf.js'
import { createLucidRig } from './src/engine/physics-lucid.js'

const doc = await (await fetch('./lucid/chunky.json')).json()
const probe = createSDF(fromLucid(doc, {trim: [0.15, 0.8, 1]}))
const gait = createLucidRig(doc, probe)
world.add('probe', probe)
world.animate((time,dt) => gait.step(dt))
```

[Pip](./public/lucid/chunky.json) is an original Lucid Goose robot built in the format of [Lucid Chunky Walk](https://danbri.github.io/glitchcan-minigam/lucid/scenes/physics/chunky-walk.json). You can substitute the linked document as `doc`. The adapter resolves parameter defaults, overrides and body positions, material and transform wrappers, groups, refs and defs, and the shapes and operations above. Lucid box sizes use half extents. The adapter converts these to full dimensions and converts Euler degrees to radians. A `phys_NAME` translation becomes a named transform for the rig.

The converter supports scalar scale and simple variable references. Other Lucid features such as arbitrary expressions, nonuniform scaling, displacement, repeat, infinite planes and custom GLSL require separate handling. The imported graph represents one pose. Keep the Lucid source document to replay its rig.

## Rendering budget

The WebGL2 shader marches only pixels covered by a transformed bounding box. It writes hit depth for mesh and splat occlusion, uses scene fog and shades with its own world-space `sun` direction, `ambient` and `glow` terms. Shadow maps and physically based material textures are outside this shader. Keep the far plane beyond the proxy's back face. The default limit is 80 `steps`, and `epsilon` defaults to 0.00018 times the local bounding-box diagonal. Raise the step limit or split the graph if thin silhouettes disappear.

The compiler allows 192 expanded nodes and 224 four-component field uniforms per mesh. Each primitive occurrence occupies four uniforms, and each smooth union occupies one. The compiler folds parent transforms into the primitive data and emits shader code only for the graph's structure. Distant or loosely grouped shapes benefit from separate meshes, since every sample evaluates all shapes in a graph. Call `mesh.dispose()` for standalone meshes after removing them from a scene. Lucid Goose's world disposal handles owned meshes.

Run `node tests/sdf.test.js` for primitive, graph, import, physics, picking and serialization checks.

## WebGPU

See [Squibb](DRAGON.md) for the new bounded field renderer. [wgsl.js](./src/engine/wgsl.js) provides a separate native WebGPU field renderer, a compute sampler, and a WGSL library. All three accept the same portable graph, including the output of `fromLucid` or `mesh.toGraph()`. They use the same compiler, primitive coefficients, transforms and CSG expression as WebGL2. Create a WebGPU device on a secure origin and check adapter availability first.

### Rendering in an existing pass

```js
import { Matrix4, WebGPUCoordinateSystem } from 'three'
import { createFieldRenderer } from './src/engine/wgsl.js'

const renderer = await createFieldRenderer(device, graph, {
  format: navigator.gpu.getPreferredCanvasFormat(),
  depthFormat: 'depth24plus',
  steps: 80
})

// Use a dedicated camera with WebGPU's 0 to 1 depth range.
camera.coordinateSystem = WebGPUCoordinateSystem
camera.updateProjectionMatrix()
camera.updateMatrixWorld()
object.updateWorldMatrix(true, false)
const clipFromLocal = new Matrix4()
  .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  .multiply(object.matrixWorld)
renderer.draw(pass, clipFromLocal)
```

Supply an open single-sample render pass with one color target and a matching depth attachment. Use conventional depth, cleared to 1 before any opaque objects, and a finite far plane. The renderer traces only rays intersecting the local bounds. A hit writes linear RGB with a simple local light and the projected surface depth. A miss leaves other draws intact. The renderer binds its pipeline and bind group 0. Rebind the next draw's state as needed.

Each renderer owns a transform uniform. Submit the command buffer before reusing this renderer with a different camera, transform or graph pose. For simultaneous copies, create a renderer per transform. Call `renderer.setNodes({id: patch})` to apply edits, and `renderer.dispose()` to release buffers. The WebGPU renderer provides basic surface shading. Scene fog and the WebGL2 showcase's lighting and animation loop remain separate.

### Batch sampling for collision queries

```js
import { createFieldSampler } from './src/engine/wgsl.js'

const sampler = await createFieldSampler(device, graph)
const samples = await sampler.sample([[0,0,0], [1,0,0]])
const firstDistance = samples[3]
const secondDistance = samples[7]
sampler.setNodes({window: {radius: 0.6}})
const next = await sampler.sample(new Float32Array([1,0,0]))
sampler.dispose()
```

`sample` accepts an array of XYZ triples or a flat numeric array in model space and resolves to a packed Float32Array of linear R, G, B, signed distance per position. It allocates temporary buffers and waits for readback. For a small synchronous query, use the CPU sampler.

For GPU-side simulation use `sampler.encode(commandEncoder, input, output, count)` and consume the result in a later pass. The two separate GPU storage buffers each need at least 16 bytes per position. Use four floats for each input position, with the last float ignored. Output layout matches `sample`. The helper records one compute pass and leaves submission and buffer lifetimes to the caller. Check `sampler.maxPoints` before passing a large batch. Submit before changing the field with `setNodes`.

### Integrating the WGSL directly

`createFieldWGSL(graph, {group: 0, binding: 0})` returns `code` to prepend to an existing shader and a Float32Array `data` to upload to the selected uniform binding. The arrays use 16-byte vector alignment. After calling `setNodes`, upload the updated `data` again. The library supplies three functions.

| WGSL call | Return value |
| --- | --- |
| `field(p)` | `vec4f` of linear RGB and signed distance |
| `fieldNormal(p, epsilon)` | Local `vec3f` gradient direction estimated at a positive step size |
| `traceField(origin, unitDirection, tMin, tMax, epsilon, steps)` | `vec4f` of RGB and ray distance, with distance −1 for a miss |

The trace interval is nonnegative, the step budget is a `u32`, and all positions are local. A custom shader can use `bounds` from the compiled object for tighter clipping.

Run `MERIDIAN_WEBGPU=1 node tests/wgsl.test.js` for the browser integration checks. Set `CHROMIUM` if the executable is outside `/usr/bin/chromium`. The test launches Chromium with SwiftShader enabled, compares CPU and GPU distances over 771 points, checks live edits, normals, CSG color blending and ray hits, and reads back a rendered sphere against two different depth values. The regular Node suite runs the compiler checks without launching Chromium.

The cloud test used Chromium's SwiftShader adapter. Compute and offscreen render targets worked, including a perspective render of Pip. Direct WebGPU canvas presentation in that headless configuration lost the device, even for a single sphere. Verify presentation on the target browser and hardware. These checks establish sample and depth behavior, with no claim about hardware frame rate.
