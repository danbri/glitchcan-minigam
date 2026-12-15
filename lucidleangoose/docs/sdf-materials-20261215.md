# Portable SDF surface materials (WebGPU and WebGL2), 2026-12-15

Owner, 2026-12-15, verbatim: "If accurate can we look at making shader textures for sdf surfaces more portable eg
via using threejs's tsl? Otherwise webgl vs webgpu bites us."

Result: the surface finishes of the field renderer (Crumble's hair, Parkie's rust, the cab's paint and the 13
others) are now written once, as an s-expression material library (`src/engine/materials.js`). A small compiler
(`src/engine/material-ir.js`) emits WGSL for the WebGPU field pass (`field-gpu.js`) and GLSL ES 3.0 for the WebGL2
fallback (`gl-stage.js`). The hand-written WGSL finishes are deleted. The WebGL2 fallback now draws the finishes. A
model's s-expression carries the materials it uses, so an agent reads and edits them with the live-model tools.

Lessons for the next session: the `node-compositing` skill, section 7c
(`lucidleangoose/skills/node-compositing/SKILL.md`).

## 1. Inventory before the change

| Finish | id | Used by | Where it was written |
| --- | --- | --- | --- |
| plain, scale, horn, belly, wing, flesh, gem, fur, toasted, hair | 0 to 9 | dragon (Squibb), animals (fox, gull), Crumble | WGSL only: `shade()` in `src/engine/field-shader.js` |
| paint, glass, chrome, rubber, lamp, rust | 16 to 21 | the fleets: cabs (`vehicle-sdf.js`), Parkie (`public/characters/parkie.json`) | WGSL only: `hardSurface()` in `field-shader.js` |
| noise, Perlin, cells, pigment, hair warp, Turing coat, locks | helpers | the finishes and the fur shell (`furDistance`) | WGSL only, in `field-shader.js` |

- No GLSL copy existed. Nothing was duplicated by hand: the finishes did not exist in GLSL at all.
- Lucid's own codegens (`lucid/core/json-codegen.js` for GLSL, `lucid/core/wgsl-codegen.js` for WGSL) carry only
  `color`, `emit`, `metallic`, `roughness` per material. The two walkers are hand-duplicated and have no pattern
  nodes (no noise, no cells, no per-finish code).
- The WebGL2 fallback (`gl-stage.js`, three.js `WebGLRenderer`) baked each field program on the CPU (surface
  nets, 40 cells along the longest side) and drew it with `MeshStandardMaterial` and the nearest region's flat
  colour. It lost every finish (no hair, no rust, no paint gloss), the pose (static at the bake), and every fleet:
  `field-fleet.js` set `glBake = false`, so cabs fell back to their far meshes and Parkie to its far mesh under
  WebGL2.

## 2. Options and the measured spike

### 2a. three.js TSL (0.180) as the source

Spike: a TSL `Fn` (`rustTint`, with `setLayout`) on a `MeshBasicNodeMaterial`, built in Node by `WGSLNodeBuilder`
and `GLSLNodeBuilder` without `WebGPURenderer`. Script: appendix A.

- The builders are not exported from the `three/webgpu` bundle; they must be imported from `three/src/...`
  (private paths).
- A builder needs a renderer object. A stub with about 25 members worked (`library`/`nodes` from
  `StandardNodeLibrary`, `backend`, `overrideNodes.modelViewMatrix` and `modelNormalViewMatrix`, colour space,
  tone mapping, XR, shadow map, `getRenderTarget`, `getMRT` and others). Each missing member is a crash with no
  name; the list is found by trial.
- With the stub, both builders emit the function by its layout name (`fn rustTint(p: vec3<f32>, b: vec3<f32>)`
  and the GLSL twin). Extracting it from the whole shader is string work on generated text.
- Uniforms and textures go into three's own binding layout (`@group(1) @binding(0) var<uniform> object`), which
  is not the layout of `field-gpu.js`.
- Bundle cost (esbuild, minified): three core 722,163 B (187,662 B gzip); with TSL, both builders and
  `StandardNodeLibrary` 1,079,730 B (287,860 B gzip): +358 KB, +100 KB gzip.
- A TSL material is JavaScript code (closures), not data. An agent cannot read or edit it through the
  s-expression or WebMCP route without running code.

### 2b. Lucid's JSON material graph and its two codegens

The material record has four scalars and no expression nodes. To carry hair or rust it needs an expression
language added to both walkers by hand: the duplication the owner wants to end, in a third place.

### 2c. A shared expression IR in s-expression form, two emitters (chosen)

Measured on the implementation (section 4): identical output to 1 level in 255 between the two backends on the
same inputs; the WebGPU output is bit-identical to the old hand-written WGSL; about 410 lines of compiler, no new
dependency.

### Evaluation

| Criterion | a. TSL | b. Lucid JSON codegens | c. s-expression IR |
| --- | --- | --- | --- |
| One source of truth | Yes, but only through private builder paths and a stub renderer | No: two hand walkers, and the language is missing | Yes: `materials.js` compiles to both |
| Same look in both backends | Not measured past the spike (the function text matched) | Not possible today (no pattern nodes) | Measured: max 1/255 on 17 finish swatches; WebGPU bit-identical to before |
| Readable by AI agents | No: code, not data | Yes (JSON), but no material content | Yes: the same s-expression as `lucid-sexpr.js`; in GET/PUT `/source` |
| Fit with raw WebGPU `field-gpu.js` | Poor: three's bind groups and names | Fair | Good: emits plain functions on a fixed contract |
| Fit with the compositor graph | Good for three's post nodes (not used: section 1.1 of the skill) | Fair | Good: the same data-first graph rule (skill 4.1) |
| Cost | +358 KB min, +100 KB gzip; breaks on three updates | Work in two walkers | 410 + 433 lines, 0 KB of dependencies |

Choice: c. It is the only option that is data (so the agent route works), that fits the raw WebGPU engine, and
that was proved identical in both backends.

## 3. Design

Files (all under https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/):

- `src/engine/material-ir.js`: the compiler. `compileMaterials(lib, 'wgsl' | 'glsl')`.
- `src/engine/materials.js`: the library source (`LIBRARY_SOURCE`), the contract, and the runtime
  (`materialSource`, `materialVersion`, `finishNames`, `finishId`, `useMaterials`, `withMaterials`).
- `src/engine/field-shader.js`: includes `materialSource('wgsl')`; `shade()` is now an adapter that fills `Ctx`
  and `Light` and calls `m_surfaceColor`.
- `src/engine/field-material-gl.js`: the WebGL2 side: `bakeSurface` (mesh plus per-vertex paint, finish, local
  frame, hair occlusion) and `fieldSurfaceMaterial` (a three `ShaderMaterial`, GLSL3, that includes
  `materialSource('glsl')`).
- `src/engine/field-actors.js`: actor selection and per-actor state, shared by `field-gpu.js` and `gl-stage.js`
  (one place decides env, light and wear for both stages).
- `scripts/materials-parity.mjs`: the parity captures (section 4).

### 3.1 The language

- Forms: `(op args...)`, the same reader as `lucid-sexpr.js`; JSON form `{expr, args}`. Bare words are names.
- Types: `f32 vec2 vec3 vec4 bool` and the contract structs. Values are typed at compile time; scalars are
  splatted for `min max clamp mix step smoothstep pow` (WGSL needs the same type for all arguments).
- Statements: `do let var set when return`. Expressions: arithmetic, comparisons, `and or not if`, vector and
  struct constructors, `(sum i N e)` (unrolled), `(at LIST i)`, and the builtins both languages share
  (`inverseSqrt` becomes `inversesqrt` in GLSL).
- Every emitted name has the prefix `m_`, so the library cannot clash with host code. Reserved words of both
  languages are refused. A fault throws `MaterialError` with the material's name.

### 3.2 The contract

- `Ctx`: `p loc q turn view ng sun fur footprint species wear env` (point, local and fur frames, view, geometric
  normal, sun, fur amount, pixel footprint, species, wear, environment).
- `Surface`: `albedo n spec rough scatter cavity sheen diffuse glow rim emitColor emit blend`.
- `Light`: `flame beacon accent control lamp`. `HardTerms`: the hard-surface lighting terms for `:shade`.
- Extern `occlusion(p, n)`: the host provides it. WebGPU probes the field twice (`m_occlusion` in
  `field-shader.js`); WebGL2 reads a value baked per vertex.
- A material is `(name :id N :model character|hard :desc "..." :surface (do ...) [:shade (do ...)])`. `:surface`
  changes the `Surface`; `:shade` (optional) changes the lit colour. The compiler writes `m_surface(id, ...)` and
  `m_shade(id, ...)` dispatchers; the models `shadeCharacter`, `shadeHard` and `surfaceColor` are library
  functions too.

### 3.3 Materials in the model's s-expression

- `withMaterials(doc)` adds the library definitions of every finish a field document uses to `doc.materials`
  (the document's own first). `live-model.js` serves that, so GET `/source` shows a `(materials ...)` section.
- PUT `/source` with an edited material goes through `compileField`, which calls `useMaterials`. A changed
  material compiles for both languages before it is accepted; then `materialVersion()` increases, `field-gpu.js`
  rebuilds its pipelines and `gl-stage.js` rebuilds its shader. An unchanged entry changes nothing.
- A new name takes the next free id of its model (character 0 to 15, hard from 16).
- Materials are global by name: an edit of `rust` in Parkie's source changes rust on every model that uses it.

## 4. Parity

Headless Chromium 1243 (Playwright): WebGPU on Dawn's SwiftShader adapter (`?offscreen&tier=quest`, the 8-bit
field output with no compositor finish); WebGL2 on ANGLE's SwiftShader. Script:
https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/scripts/materials-parity.mjs

### 4.1 Same inputs (swatch mode)

Every finish on an analytic sphere, the WGSL in a raw WebGPU pipeline against the GLSL in a raw WebGL2 program,
240 x 240. Max difference 1 level in 255 for all 17 finish and environment pairs; at most 38 of 57,600 pixels
differ (fur env 3), most fewer than 13. Numbers:
https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/sdf-materials/swatches-parity.json
Sheet (top row: hair, rust and paint, each as WebGPU then WebGL2):
https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/sdf-materials/swatches-webgpu-webgl2.jpg

### 4.2 No change to WebGPU (regress mode)

The WebGPU stage before the change (b1a485bb) against after, 480 x 480, Crumble, Parkie, the cab, Squibb, the fox,
in both field modes (standard and portable): bit-identical (max 0 on every pixel). Numbers:
https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/sdf-materials/regress-parity.json

### 4.3 The two stages (stages mode)

The WebGPU stage (raymarched) against the WebGL2 stage (40-cell CPU bake with the library GLSL), same pose and
camera, 480 x 480. Numbers are over the pixels both stages cover; the silhouette difference is apart.

| Subject | Shared pixels | Silhouette only | Mean diff (max channel) | Max | Pixels over 8 levels |
| --- | --- | --- | --- | --- | --- |
| Crumble (hair, env 4) | 63,493 | 1,582 | 5.1 | 100 | 17.1% |
| Parkie (rust, paint, env 5) | 25,996 | 2,432 | 23.7 | 220 | 54.4% |
| Cab (paint, glass, chrome, env 5) | 67,832 | 4,771 | 25.3 | 229 | 39.1% |
| Squibb (scale, wing, horn, env 0) | 32,637 | 3,961 | 39.0 | 221 | 76.3% |
| Fox (fur, env 2) | 21,501 | 2,878 | 18.4 | 198 | 47.0% |

Sheet (per subject: WebGPU, WebGL2, difference x 4):
https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/sdf-materials/stages-webgpu-webgl2.jpg
Numbers: https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/sdf-materials/stages-parity.json

The finishes are now the same on both stages (hair strands, rust patches, cab paint, wing membranes, fox
colours). The remaining differences come from the geometry, not the materials: the 40-cell bake facets the
surface (the normal differs, so speculars move), loses thin parts (Parkie's and the fox's lower legs, the cab's
light bar), and moves edges. The studio background also differs (gradient against plain colour). Section 4.1 is
the measure of material parity.

## 5. What the WebGL2 fallback draws now

- Field actors, including the fleets (cabs and Parkie, as one instanced mesh with each unit's light and wear),
  are baked and drawn with their finishes. `vehicle-sdf.js` and `parkie.js` no longer have WebGL2 special cases.
- Still lost under WebGL2: animation of a field (the pose of the bake), detail finer than the 40-cell mesh, the
  paint sweep gradient (the bake keeps the start colour), animals beyond 12 m that were never baked (the
  `fieldActors` distance filter). Hair occlusion probes along the bake normal, not the raymarched normal.

## 6. Costs

- Code: `material-ir.js` 410 lines, `materials.js` 433 lines, `field-material-gl.js` 268 lines,
  `field-actors.js` 111 lines; `field-shader.js` lost about 330 lines of hand WGSL; net in the changed files
  -350 lines. No new dependency (TSL would add 100 KB gzip).
- Compile: the library compiles to both languages in a few milliseconds in Node; WGSL output is cached per
  library version.
- WebGPU frame cost: unchanged (the emitted WGSL does the same work; the regress captures are bit-identical).
- WebGL2: one bake per actor and edit (as before) plus per-vertex attributes; a fleet is one draw call.

## 7. Not verified

- Real GPUs: all captures are software (SwiftShader for both APIs). No phone, Quest or desktop GPU was tested.
- The live site after this push: the owner rebuilds `app/`; until then
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?renderer=webgl2#crumble shows the old flat bake.
  After the rebuild, check that page and
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?renderer=webgl2#moglob?view=aerial (cabs and
  Parkie at the rank).
- A live material drag in the node editor (version step per edit): the tests cover PUT `/source` only.
- Precision: GLSL ES `highp` is assumed in the fragment shader; a device with `mediump` only was not tested.
- TSL beyond the one-function spike (textures, more than one function, sharing between functions).

## Appendix A. The TSL spike (Node, three 0.180)

```js
const base = process.argv[2] // a checkout with node_modules
const T = await import(base + '/node_modules/three/src/Three.WebGPU.js')
const W = (await import(base + '/node_modules/three/src/renderers/webgpu/nodes/WGSLNodeBuilder.js')).default
const G = (await import(base + '/node_modules/three/src/renderers/webgl-fallback/nodes/GLSLNodeBuilder.js')).default
const SL = (await import(base + '/node_modules/three/src/renderers/webgpu/nodes/StandardNodeLibrary.js')).default
const { Fn, vec3, sin, mix, positionLocal, uniform } = await import(base + '/node_modules/three/src/nodes/TSL.js')
const rust = Fn(([p, b]) => mix(b, vec3(0.46, 0.16, 0.045), sin(p.x.mul(13)).mul(0.5).add(0.5))).setLayout({
  name: 'rustTint', type: 'vec3', inputs: [{ name: 'p', type: 'vec3' }, { name: 'b', type: 'vec3' }] })
const material = new T.MeshBasicNodeMaterial()
material.colorNode = rust(positionLocal, vec3(0.8, 0.7, 0.2)).add(uniform(0.3))
const mesh = new T.Mesh(new T.BoxGeometry(), material)
const renderer = { // the stub: every member below was found by a crash without it
  library: new SL(), backend: { isWebGPUBackend: true, hasFeature: () => false, parameters: {}, getClearColor: () => ({}) },
  nodes: { library: new SL(), getOutputNode: () => null, hasOutputChange: () => false, getCacheKey: () => 0 },
  contextNode: { value: {} }, getRenderTarget: () => null, getMRT: () => null, getOutputRenderTarget: () => null,
  toneMapping: 0, outputColorSpace: 'srgb-linear', currentColorSpace: 'srgb-linear', currentToneMapping: 0,
  coordinateSystem: 2001, xr: { enabled: false, isPresenting: false }, getColorBufferType: () => 1009,
  highPrecision: false, shadowMap: { enabled: false }, overrideNodes: { modelViewMatrix: null, modelNormalViewMatrix: null },
  lighting: { getNode: () => null }, getContext: () => null,
}
for (const B of [W, G]) {
  const b = new B(mesh, renderer); b.material = material; b.camera = new T.PerspectiveCamera(); b.scene = new T.Scene()
  b.build(); console.log(b.fragmentShader) // contains fn rustTint(...) / vec3 rustTint(...)
}
```
