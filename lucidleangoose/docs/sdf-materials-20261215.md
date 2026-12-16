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

## 8. Hair fixed to the body, and better hair (2026-12-15)

Owner, 2026-12-15, verbatim (iPhone, Lite tier, #moglob, anatomy panel open): "Crumble ape arms rotate like drills!
No sign of this being anything other than a texturing artifact. Also can we do more realistic hair cheaply?"

### 8.1 The drill: the cause

Two faults, both in the frame that the hair pattern is computed in (`Ctx.q`, `Ctx.turn`):

1. **The roll of a limb's frame was not carried by the bone.** `field-program.js` set the quaternion of a taper
   or cone with `setFromUnitVectors(+y, axis)` (the shortest arc). The GPU skinner (`lucid/core/physics/xpbd-gpu.js`)
   did the same for the muscle capsules. Crumble's arms hang down: axis y = -1.00. Near that direction the shortest
   arc is singular, and its roll about the limb axis jumps as the limb swings past the vertical. Measured over a
   2 s walk (a scratch script, roll of the frame against a bone-carried frame):

   | part | roll over 2 s (degrees) |
   |---|---|
   | upper arm (armL) | 132, -179, -102, 175 |
   | forearm (foreL) | 0, 178, -94, 166, 15 |
   | biceps belly (bicL) | -129 ... -46 |
   | legs (axis y about -0.94) | 30 or less |

2. **One frame per region.** The shader took the frame of the region's first primitive for the whole region. The
   ArmL region has 12 primitives; its first is `bicL`, a soft muscle capsule that lags its bone. The forearm and the
   hand therefore read their pattern from the biceps' frame and the pattern slid over them.

Evidence that the bones did not turn: the skin points of the test below are fixed on the bones; their pattern
coordinate moved (`/tmp/claude-0/s/614765913608/scratchpad/hair-tools/drift.mjs`, not in the repository; the same check is
`tests/hair-frame.test.js`; 150 frames of walk at 3.1 m/s):

| skin point | drift before (m) | drift after (m) |
|---|---|---|
| upper arm | 0.864 | 0.010 |
| forearm | 1.586 | 0.014 |
| hand | 3.162 | 0.000 |
| thigh | 0.183 | 0.020 |
| shin | 1.810 | 0.020 |

(A lock of hair is 0.14 m wide; the Turing stripe period is 0.9 m. A drift of 1.6 m is almost two stripes.)

### 8.2 The fix (one source, WebGPU and WebGL2)

- `src/engine/field-rest.js` `boneQuat`: y along the axis, x toward the actor's +x (the hinge axis of every
  tetrapod and person limb, which are planar chains), z = x × y. Its only singular direction is the actor's x axis
  (a limb that points sideways), which limbs do not reach. Used for tapers and cones in `field-program.js` and in
  the GPU skinner WGSL. The bell still uses the shortest arc (it is not on a limb).
- **Rest coordinates.** After the first pose, `recordRest` stores per primitive its rest frame
  `[o, carrier, R]` (8 floats). The WebGPU pass has a new storage buffer (binding 8, 'Field rest frames', written
  only when a shape changes). In the shader, `surfaceAt` (which already loops over the region's parts for the
  normal and the paint) carries the shaded point back to the rest pose through each rigid part,
  r_i = R_rest_i·conj(R_i)·(p − o_i) + o_rest_i, and mixes r_i and the turn R_i·conj(R_rest_i) with the smooth
  union's join weight over a quarter of the join width (`FRAME_K` = 0.25: fewer parts to carry per pixel, the
  same continuity). The result (`skinFrame`) goes to the material. Soft parts (any shape with a `reach` param:
  muscle bellies, fat) have carrier 0 and do not take part: with them the drift was still 0.15 m.
  The WebGL2 bake (`field-material-gl.js`) calls the twin, `hairFrameAt` in `field-rest.js`, per vertex.
- **The relief** (the hair's displacement in the march, `hairRelief`) uses the rest frame of the region's first
  part only (no mix): the mixed frame inside the step loop cost 14 % of the fields pass (8.3). It moves the hit
  point by 0 to 0.075 m (Crumble) on a 12.7 m body, so on parts other than the first the silhouette's bumps can
  still slide a little.
- **Ctx contract**: `q` keeps its meaning (the point in the first primitive's frame, now at rest); new `rest`
  (the point in the actor's rest pose) and `bend` (the turn from the rest pose to now). `hair` (grime, comb),
  `rust` (Parkie: patches, drips, height) and `suit` (the crowd's seams: `rest.y`) read them.
- A plain `union` node makes one region per primitive (`field-program.js`), so Parkie's hard-union limbs each have
  their own frame; only smooth unions need the mix.
- Test: `tests/hair-frame.test.js` (no roll jump in `boneQuat`; skin points on foreL 0-2 and hindL 0-1 keep their
  pattern coordinate within 0.08 m over 150 frames; one-primitive regions unchanged).

Creatures checked: Crumble (hair, fixed), the loris (was `fur`, now `hair`, fixed), Parkie (rust slid with the
actor-space point `c.p`; now `c.rest`), the crowd (`suit`, now `rest.y`). **Not changed:** the pack foxes (`fur`
finish on sweeps, which have no frame; their grain uses `c.loc`, which is actor space in a multi-part region and
can slide; their guard hairs are splats in attachment space, `src/worlds/spar-coat.js`, which do not slide), and
people from `person-field.js` (another agent's area).

### 8.3 More realistic hair, cheaply: options and choice

Costs: `scripts/crumble-studio.mjs` cost jobs (Crumble walking at 3.1 m/s, simulation time 1.2 s; near: camera
12 m, mid: 36 m; the loris at 0.6 m), median wall time of the fields pass, Dawn SwiftShader. The machine had a load
average of 25 to 70 on 4 cores (other agents' work), and wall times changed 3x between runs a few minutes apart.
So A and B ran **at the same time** (concurrent pages), and only the ratio is given. Before = 5ec19bd6.

How the cost was found and cut (mid, 390x844, 3 to 6 frames each, concurrent runs):

| variant | fields pass / before |
|---|---|
| first version: frame mixed in a separate loop over the parts, in the shading and in every march step | 1.41 to 1.48 |
| no mixed frame anywhere (first part's frame), new hair shading | 1.00 |
| mixed frame in the shading only (separate loop) | 1.13 |
| mixed frame in `surfaceAt`'s loop + quarter join, mixed frame once a ray in the march | 1.21 to 1.25 |
| **chosen**: mixed frame in `surfaceAt`'s loop + quarter join, relief in the first part's frame | **1.07** |

Final run, before and after concurrently, 5 frames, cost jobs as above:

| size | job | before (ms) | after (ms) | after / before |
|---|---|---|---|---|
| 390x844 (phone) | near, 12 m | 180 937 | 217 007 | 1.20 |
| 390x844 (phone) | mid, 36 m | 64 518 | 73 364 | 1.14 |
| 390x844 (phone) | loris, 0.6 m | 69 730 | 60 029 | 0.86 (before: the loris drawn wrongly, see 8.4) |
| 1280x800 (desktop) | all | not measured | | the run was lost when the container restarted (2026-12-16) |

(Load average 69 to 73 during the phone pair.) The chosen row of the first table (1.07) and these (1.14 to 1.20)
are the same code: the spread is the noise of this machine. Expect about 1.1x to 1.2x on the near level and
nothing at the far level (no hair relief, and the mix is a few instructions per part).

The new shading (comb, three lobes, root to tip, the soft silhouette) costs nothing measurable (row 2: 1.00).
These are relative numbers on a CPU rasteriser; no phone, Quest or desktop GPU was measured. On a GPU the
frame mix is a few loads and two quaternion turns per carried part per pixel; the march is unchanged.

Chosen: (a) and (b) as below, in the shared `hair` finish, so any furred character gets them; (c) not done.

- **(a) Shading, near zero cost.** The comb (down the limbs, back along the trunk) is a rest-pose direction turned
  by `c.bend`, so it follows each limb; it is mixed with the Turing pattern's tangent and a Perlin swirl (the
  shoulder whorls). Three lobes along the strand tangent: R (white, exponent 60), TRT (tinted, exponent 22) and a
  new TT (light through the hair from behind, (−v·l)³ × (1 − |n·v|)², brightest at the tips). Root to tip within
  each lock: roots darker (cavity × mix(0.8, 1, tip)). Per-region colour was already in Crumble's palette (silver
  saddle, darker limb coat, crown). Grime by rest height.
- **(b) A hairy silhouette in shading, not in the geometry.** At grazing angles (1 − |n·v| from 0.75 to 0.97) and
  only at the near detail level, the tips of the locks become partly transparent (opacity down to 0.1 where the
  strand is a tip). The SDF is not changed, so the march bound does not change: the hair displacement
  (`hairRelief`) still steps (d − h)/`HAIR_L` with `HAIR_L` = 2.07 (section 3 of
  `docs/crumble-c-anatomy-20261215.md`; `step_keeps_sign` in `lean/March.lean`). The new height scale (depth ×
  size/12.7 m, frequency × 12.7 m/size) keeps every slope, so the bound holds for the loris too. A clumped normal
  displacement only at grazing angles was rejected: a view-dependent SDF breaks the depth and shadow passes and the
  pick.
- **(c) Shells, fins or strand splats.** Rejected for this tier. The fox coat (`spar-coat.js`) is up to 8192 CPU
  splats per fox (1/4 on Lite). Crumble has about 600 m² of skin (an estimate): the fox density is
  millions of splats; at the fox budget the strands are 0.3 m apart, which reads as spines, not fur. Shells need a
  mesh of the SDF surface each frame. Both cost more on the phone and Quest than the whole near field pass.

### 8.4 Captures

All captures: `scripts/crumble-studio.mjs`, Dawn SwiftShader (CPU) in headless Chromium, before = commit 5ec19bd6,
after = this change. Crumble walking at 3.1 m/s (simulation time 1.2 s for the close-ups).

- [hair/walk-arm-strip-before-after.jpg](sdf-materials/hair/walk-arm-strip-before-after.jpg): 390×844, six frames of
  the walk (t = 1.0 to 1.5 s), the left arm cropped. Top row before: the dark blotches change shape and place from
  frame to frame while the arm only swings. Bottom row after: the same locks in every frame, flowing down the arm.
- [hair/close-phone-before-after.jpg](sdf-materials/hair/close-phone-before-after.jpg): 390×844 (phone), top
  before, bottom after: arm by day and night, back and shoulder by day and night, the loris by day and night.
- [hair/close-desktop-before-after.jpg](sdf-materials/hair/close-desktop-before-after.jpg): 1280×800, arm by day,
  back by night, the loris (taken with the first version of the change: the same shading; only the relief's
  frame differs).

A second fault found by the loris capture: before, the hair relief (`furDistance`, now `hairRelief`) was not scaled to the animal. It
moves the surface in by up to 0.075 m, which is a third of the loris's height: in the studio the near loris lost its
limbs and face (thin sticks, floating feet; top right of both sheets). Now the relief scales with the character's
height (0.0013 m on the loris). Whether the app showed this depended on the loris being drawn at the near detail
level; not checked in the app.

### 8.5 What still looks wrong

- **Close up, the coat reads as wavy wood grain or marble more than as hair.** The locks are bands of shading;
  no single strand is visible, and the stripes of the Turing pattern still give a camouflage look on the back.
- **The hairy silhouette is weak.** Only a few thin wisps show at the edges, and at some edges (the back, by day,
  lower left) the transparent tips leave small detached fragments that look like scraps, not hair.
- **The loris coat has too much contrast** (pale and dark marbling) and no dorsal stripe or eye mask; the palette
  still needs the species' markings.
- **Night**: the coat is almost black; the new back-light lobe (TT) shows only with a light behind the animal,
  which none of the captures had.
- **A thin white rim** at the top of Crumble's head at night (before and after: not caused by this change).
- The WebGL2 fallback bakes the frame per vertex: on a coarse mesh the pattern may still swim a little between
  vertices. Not captured.

### 8.6 Checks run

- `node --test --experimental-test-isolation=none` on each file of `tests/` (one file at a time: the whole run in
  one process was killed for memory on this machine): 1019 pass, 1 fail. The fail is `field-pick` test 3, a 4 ms
  time budget that a CPU load of 30+ breaks; it passes in its own process (9 pass, 0 fail). After the cost
  changes: `hair-frame`, `materials`, `field-residency` 20 pass, 0 fail.
- `node scripts/materials-parity.mjs --mode swatch`: all 17 finishes, WebGPU against WebGL2, max channel
  difference 1 (hair 2) of 255, silhouette 0. The script needed two fixes first (the thickness extern and the vec4
  of `surfaceColor`, both from the gel work): it did not compile before this change either.

### 8.7 Not verified

- Real GPUs: all captures and costs are SwiftShader (CPU). The desktop-size cost pair was not finished.
- The WebGL2 fallback of Crumble with the new frame was checked by the parity script only (40-cell bake), not by a
  capture of Crumble walking.
- The live site: the owner rebuilds `app/`. Until then the drill fault shows at
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#crumble and
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob .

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
