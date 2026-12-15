# Soft physics in the model, one XPBD solver on WebGPU compute and the CPU (2026-12-15)

Owner, 2026-12-15: "Also we need to push elements of physics into the model and onto webgpu ideally for compute
shader rendering. So not a ragdoll. Soft constraint handling bone sockets angles muscles even jellyfish". Earlier:
"model subcutaneous bone muscle fat sinew so flesh bulges as it moves, each material different weight viscosity
density and constrained to bone system with physics. Movement is by muscle contraction!!!" Later the same day:
"Ellipsoids are inexact. Cant we use cylinders and cones for invisible body parts?"

Files:

| part | file |
|---|---|
| model format and compiler | [lucid/core/physics/soft-model.js](https://github.com/danbri/glitchcan-minigam/blob/master/lucid/core/physics/soft-model.js) |
| GPU solver (compute) and skin | [lucid/core/physics/xpbd-gpu.js](https://github.com/danbri/glitchcan-minigam/blob/master/lucid/core/physics/xpbd-gpu.js) (`SoftSolverGPU`; `XPBDPhysicsGPU` keeps its API for `physics-bridge.js` and runs on it) |
| CPU solver | [lucidleangoose/src/engine/characters/xpbd.js](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/src/engine/characters/xpbd.js) (`SoftXpbd`) |
| CPU or GPU, the renderer hook | [lucidleangoose/src/engine/characters/soft-runner.js](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/src/engine/characters/soft-runner.js), `field-gpu.js` (`regionBatch.encode` calls `program.gpuSkin.encode`) |
| Crumble | `src/worlds/crumble-c-body.js`, `src/engine/characters/anatomy.js`, `scripts/fields/crumble.mjs`, [public/wildlife/crumble.sexpr](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/public/wildlife/crumble.sexpr) |
| jellyfish | [src/worlds/jellyfish.js](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/src/worlds/jellyfish.js), `scripts/fields/jellyfish.mjs`, [public/wildlife/jellyfish.sexpr](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/public/wildlife/jellyfish.sexpr), placed scene `jellyfish` in `src/engine/placed-scenes.js` |
| tests | [tests/soft-physics.test.js](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/tests/soft-physics.test.js) |
| bench | `scripts/soft-bench.mjs`, result `docs/bench/2026-12-15-soft-physics.json` |

## 1. What changed

- The scene document carries its physics. `physics.soft` is a soft-body description (tissues, points, constraints,
  bodies, skin); Crumble's `physics.anatomy` is the whole skeletal and muscle model (limb chains with joint limits,
  Hill muscles with origin, insertion, moment arm and force, fat pads, gait, reflex). A reader of
  `crumble.sexpr` alone sees bones, sockets and their limits, muscles, tendons, fat with density and viscosity,
  and which channel each part drives (`physics.channels`). Activation has its own channel suffix, `_act`
  (`_a`, `_b` are a part's two ends).
- One compiler (`compileSoft`) turns the description into one constraint table. The CPU solver and the GPU
  solver step the same table. There is no second solver: the old WGSL of `XPBDPhysicsGPU` (indices stored as
  floats and read as u32; racy writes) is replaced by the new solver behind the same class.
- On a WebGPU field pass the solver runs in compute passes and writes the solved points into the field
  renderer's primitive records. Nothing is read back in the render loop.
- Crumble's muscle bellies are now capsules (exact distance) on the line of action, not ellipsoids (an estimate).
  The field has a capped cone and a capped cylinder kind (exact). A part that stays deeper inside its region than
  the blend width is not drawn (none of Crumble's parts is; see section 7).
- A jellyfish, a boneless hydrostat, swims in Greenland Dock by its ring muscle.

## 2. The model format (`physics.soft`)

All lengths in metres, masses in kg, forces in N, times in s. JSON form; the s-expression form is the same tree
(`(physics :soft (map :tissues (map ...) :points (...) ...))`, `src/engine/lucid-sexpr.js`).

```
tissues:  { name: { density, compliance | hz + zeta, damping, drag, cd } }   merged over TISSUES
medium:   { gravity:[x,y,z], fluid:{ density } | null, ground: y | null, surface: y | null }
substeps, activation:[rise, fall]
points:   [{ id, at:[x,y,z], tissue, mass | volume, area, radius, pose:true (kinematic, placed by the host) }]
constraints:
  { type:'distance', a, b, tissue | compliance, rest?, span:[c, d, f]? }     tendon, ligament, bone link
  { type:'spring', a, b, tissue }                                            zero rest; compliance 1/(m w^2)
  { type:'socket', joint:'ball'|'hinge'|'saddle', bones:[a,b,c], side:[d,e?], axis?, cone?, range?, range2?,
    twist?, compliance }                                                     soft cone and twist limits
  { type:'muscle', a, b, fmax, optimal?, slack?, vmax?, drive:'host' | { pulse:{ hz, duty, phase } },
    body?, azimuth?, steer? }                                                Hill muscle, active
  { type:'cluster', points:[...], tissue | compliance }                      shape matching (fat, flesh, gel)
  { type:'volume', triangles:[[a,b,c],...], tissue | compliance }            closed surface keeps its volume
bodies:   [{ type:'bell', ... }]                                             generators (section 6)
skin:     [{ shape, kind:'point', point } | { shape, kind:'taper', a, b, r } | { shape, kind:'membrane', a, b, c, r }]
```

Default tissues (`TISSUES`): bone 1900 kg/m^3, rigid; ligament 1100, compliance 1e-8 m/N; tendon 1120, 1e-11;
muscle 1060, 2.2 Hz, damping ratio 0.55; fat 920, 0.9 Hz, 0.14 (it lags and sways); mesoglea 1027, 2e-6, 1.2 Hz,
0.4, drag coefficient 1.1; tentacle 1040, 1e-7, damping 0.8, Cd 1.4. The viscosity of a tissue is its damping rate
2 zeta 2 pi hz per second (or `damping`), applied per point as exp(-rate h).

- Socket: the parent frame comes from three points (bone a to b, side point d). The joint frame stores the hinge
  axis and the rest direction of the child in that frame. Ball: a cone round the rest direction. Hinge: a flex
  range in the plane normal to the axis; the off-plane part is pulled to zero. Saddle: two ranges. Twist: the
  child's side point e about the child bone, against a range. All are compliant (XPBD compliance), not clamps.
- Muscle: a zero-rest constraint whose compliance is L/F, so XPBD applies the force F = a fl(l) fv(v) fmax + fp(l)
  at length L (Hill: Gaussian force-length width 0.45, hyperbolic force-velocity, eccentric 1.8, passive
  3(l-1)^2 above optimal). Activation follows excitation with rise and fall time constants. The shortening
  velocity is low-passed over 20 ms (the raw per-substep velocity chattered and made CPU and GPU part).
- Cluster: shape matching with the iterative rotation extraction of Mueller et al. 2016 (6 iterations, warm
  started per instance).

## 3. The solver: XPBD with graph colouring

Small-steps XPBD: per frame, `substeps` substeps of one iteration each; lambda is reset every substep.
Per substep: activation, hydrostat state, integration (gravity with buoyancy, damping, implicit quadratic drag
v/(1 + drag |v|)), the constraints colour by colour, then ground and surface collision.

Parallel scheme: **greedy graph colouring** (largest records first). Two constraints that move the same dynamic
point get different colours; kinematic points (`pose`) are never moved, so they do not join constraints. The GPU
dispatches one colour at a time (Gauss-Seidel between colours) and runs a colour's constraints of every character
in one dispatch (parallel inside a colour and across characters). Why not Jacobi with relaxation:

- WGSL has no float atomics, so Jacobi needs a scatter buffer per point and a second gather pass per iteration.
- Jacobi averaging changes the effective compliance (a tendon becomes softer the more constraints share its
  point), so the same model would mean different things on the CPU and on the GPU. With colouring the GPU result
  equals the CPU result to float precision (2.7e-6 m after 3 frames, section 8).
- The colour count is small for these bodies (Crumble 3, jellyfish 14 to 22) and does not grow with the number
  of characters, because characters never share points.

Cost of the choice: dispatches per frame = substeps x (colours + 4), independent of the number of characters.

## 4. GPU data layout and the renderer hook

One storage buffer `S` holds, per instance, the points P (xyz, inverse mass), previous points Q, the volume
gradient scratch G, muscle state M (activation, previous length, force, filtered velocity), cluster rotations C
and body state B (thrust axis and acceleration, centroid and volume, steer). Read-only buffers: the template (per
point mass, radius, tissue terms; per muscle Hill terms; cluster members; bodies), the constraint records (96 bytes:
8 u32 and 16 f32), index lists (triangles, margin ring). The host buffer holds kinematic poses and excitations.
Per-dispatch parameters use one uniform buffer with dynamic offsets; one `writeBuffer` per frame.

`SoftSolverGPU.skin(encoder, target, entries, k)` writes points straight into a field batch's primitive records
(`shapes` storage buffer of `field-gpu.js`): kind point (the record's centre), taper (centre, rotation, size and the
slope terms of a round cone; a capped cone takes the same skin) and membrane (corner, frame, extents). The field
renderer's `regionBatch.encode` calls `program.gpuSkin.encode(encoder, shapes, device)` after its own flush, so the
solved values win. The CPU never sees the GPU's points; each moved part's bounds grow by its measured reach
(`reach` primitive parameter times the `softReach` channel, which is 1 only on the GPU path).

## 5. CPU fallback and tiers; where meshes are used

The WebGL2 stage never calls `gpuSkin`, so the soft layer stays on the CPU (`SoftXpbd`) and the channels carry it.
A model can compile at two tiers from one description: the jellyfish's GPU tier has 16 meridians, 4 rings and 8
links per trailing part (226 points); the CPU tier 8, 2 and 4 (82 points). Skin ids are fractions, so the same
skin fits both. Crumble's soft layer has kinematic points from the bones, so it uses one model on both paths.

Meshes: the WebGL2 stage draws fields as baked meshes (the existing bake; this work adds none), and the far
stand-ins stay as they were. Everything in this work is SDF on the WebGPU path.

## 6. The jellyfish

`bellBody` builds a medusa bell: two surfaces of mesoglea (exumbrella and subumbrella), rings and meridians of
distance links, links through the thickness, 4 overlapping shape-matching clusters for elastic recoil, a volume
constraint over the closed mesoglea, a coronal ring muscle on the two marginal rings, tentacles (8 x 3 m) and oral
arms (4 x 1.4 m) on ball sockets (cone 0.9 rad). The hydrostat pass measures the cavity volume under the bell (its
triangles closed by a fan over the margin), and its rate of change gives the jet: thrust rho q^2 / A on ejection,
a weaker refill pull on intake (aperture 15 % of the bell's disc: the velum). Steering bends the jet (an uneven
margin: `deflect` 1, tan of the bend at full steer). The leash keeps the heading near home and turns it round
home past half the leash (6 m). Water drag acts on the outer surface; mesoglea 1006 kg/m^3 in water 1010 makes it
buoyant. The engine's water is opaque, so the ceiling is 0.3 m above the surface and the crown shows.

Measured on the CPU tier, 60 Hz: the cavity empties to 0.72 of its rest volume in a pulse (0.6 Hz, duty 0.4);
the bell rises to the surface and drifts about 3 m in 90 s; the axis stays upright. GPU tier: cavity 0.85, also
about 3 m in 90 s. Stable at 60, 72 and 90 Hz on both tiers (tests). Peak strain of the stiff mesoglea links is
0.36 to 0.48 during a pulse: the bell deforms strongly; that is the pulse, not a fault.

Placed scene: `jellyfish`, 150 m east of the whale along Greenland Dock (approximate), radius enter 300 m, leave
450 m. Link: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob (the app is rebuilt by the
owner; until then the placed jellyfish is not in the live build).

## 7. Crumble: GPU port and exact primitives

Crumble's soft layer (120 points, 86 constraints, 3 colours: muscle bellies on two tendons and a spring to their
guide, fat pads on springs) is in `crumble.json` under `physics.soft`. On the WebGPU path it moves to the GPU
(`softRunner` in `src/worlds/crumble.js`); the skin moves 34 primitives. Check (Node Dawn, 240 frames of walk and
alert): the largest difference between the GPU's primitive centres and a CPU twin is 1.5 mm, on the saddle.

Exact primitives (owner, 2026-12-15). The field kinds are now: ellipsoid (an estimate), taper (round cone, exact),
cone (capped cone with flat caps, exact; `cylinder` is a cone with r1 = r2), membrane, box, torus, sweep.
`cone` is in `field-program.js`, `field-sample.js` (CPU, also the WebGL2 bake), `field-shader.js` (WGSL `cone2`,
stamp and bounds) and `field-portable.js`; capsules were already tapers. A test checks the capped cone against a
brute-force distance (error below 2 mm on a 1 m part).

Crumble now: 34 tapers (8 bones, 26 muscle bellies as capsules on their line of action; the belly thickens from
the `_r` channel as it shortens; its centre is the solved belly point, so the bulge lags) and 33 ellipsoids.
The ellipsoids that stay, each a visible surface:

| parts | why an ellipsoid |
|---|---|
| ribs, loin, hump, belly (trunk) | the large body masses; a capsule gives a tube body, the barrel chest needs three radii |
| flankL/R, saddle, cheekL/R, armfatL/R (fat) | fat pads are flattened lenses on the surface; a capsule is round in section |
| skull, crest, brow, muzzle, jaw, earL/R | the head's planes; a capsule rounds the brow ridge and flattens nothing |
| nose, eyeL/R (face) | small; the eyes are near spheres (radii within 25 %) |
| handL/R, kn1-3L/R, footL/R, toeL/R | hands and feet are flattened; knuckles near spheres |

Parts inside the skin. `scripts/fields/crumble.mjs` tests every part over 30 s of walking, stopping and rearing:
a part whose whole surface stays deeper inside the rest of its region than the blend width k plus 5 cm changes no
surface (the smooth union blends only within k), so the field leaves it out and `physics.inner` lists it. None of
Crumble's 67 parts passes: the shallowest margin is 0.49 m outside (the ears), the deepest part (loin) pokes 6.8 m
past k. Crumble is built of bulges; every part shapes his skin. The test stays in the builder for later bodies.

March cost before and after: ellipsoid muscles (a) against capsules (b), same rest pose, 67 primitives each,
interleaved A/B (blocks of 6 frames, first 2 dropped, 24 kept per arm), Chromium headless WebGPU on Dawn's
SwiftShader adapter, 390 x 520, wall time per frame including readback (`scripts/crumble-studio.mjs`):

| view | ellipsoids, median ms | capsules, median ms | ratio |
|---|---|---|---|
| whole body, 45 m | 5719 | 5332 | 0.93 |
| legs and belly fill the frame, 25 m | 14263 | 12168 | 0.85 |

Software rendering: the ratio is the result, not the milliseconds. The p95 of the close view is wider (16.4 and
18.2 s), so take the close ratio as "about 15 % less, noisy". The capsules arm ran before the hair-frame change
below. Silhouettes at phone size are the same; captures in `docs/img/gpu-soft-physics/`.

Hair. The hair pattern lives in the frame of the region's first primitive; that was an ellipsoid only. The first
primitive of each limb region is now a muscle capsule, so the frame also comes from a round or capped cone (y
along its axis; `framed()` in `field-shader.js`, and the WebGL2 bake in `field-material-gl.js`). A rotation is an
isometry, so the hair's Lipschitz bound (L = 2.07, `docs/crumble-c-anatomy-20261215.md`) does not change; more
exact parts make the base distance closer to 1-Lipschitz, which the argument assumes.

## 8. Costs

`scripts/soft-bench.mjs`, 72 Hz frames (1/72 s, 4 substeps), 3 interleaved rounds of 8 frames, median. CPU: Node
22 in this container. GPU: Node Dawn on Mesa lavapipe (llvmpipe, software Vulkan), timestamp queries around the
compute pass. These GPU numbers are software numbers: they show scaling, not Quest times.

| model | characters | points | constraints | colours | dispatches/frame | CPU ms/frame | GPU ms/frame (software) |
|---|---|---|---|---|---|---|---|
| jellyfish, GPU tier | 1 | 226 | 622 | 22 | 104 | 1.39 | 5.11 |
| jellyfish, GPU tier | 10 | | | | 104 | 9.34 | 10.29 |
| jellyfish, GPU tier | 100 | | | | 104 | 75.35 | 25.04 |
| jellyfish, CPU tier | 1 | 82 | 190 | 14 | 72 | 0.23 | 4.26 |
| jellyfish, CPU tier | 10 | | | | 72 | 2.50 | 4.46 |
| jellyfish, CPU tier | 100 | | | | 72 | 17.28 | 9.96 |
| Crumble soft layer | 1 | 120 | 86 | 3 | 21 | 0.06 | 1.25 |
| Crumble soft layer | 10 | | | | 21 | 1.00 | 1.70 |
| Crumble soft layer | 100 | | | | 21 | 6.86 | 2.69 |

Parity: the jellyfish (GPU tier) after 3 frames on both solvers from the same state: 2.7e-6 m. After 120 frames
the bell's corners differ by up to 0.1 m: the trailing ropes on cone sockets are chaotic, and float order differs.

Quest budget (not measured on a Quest). At 72 Hz a frame is 13.9 ms, at 90 Hz 11.1 ms. Give soft physics at
most 1 ms of GPU time per frame. The fixed cost is the dispatch count (substeps x (colours + 4)), not the
character count: one model type costs the same number of dispatches for 1 or 100 characters. Keep near-band soft
characters to one or two model types, 4 substeps, and few colours (Crumble's 21 dispatches are cheap; the
jellyfish's 104 are the upper end). The CPU fallback (WebGL2, no compute) should keep to the CPU tier and a few
characters: 0.23 ms per jellyfish here, likely 3 to 4 times that on a Quest CPU.

## 8a. Captures (phone size, 390 x 520, Chromium headless WebGPU on SwiftShader, `scripts/crumble-studio.mjs`)

Base: https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/img/gpu-soft-physics/

- `crumble-cpu.jpg`, `crumble-gpu.jpg`: Crumble walking at t = 4 s; the GPU capture solved its soft layer on
  the GPU for the last second (60 frames) and drew it from the GPU's records. No visible difference.
- `ellipsoid-muscles-near.jpg` / `capsule-muscles-near.jpg`, `ellipsoid-muscles-close.jpg` /
  `capsule-muscles-close.jpg`: rest pose before and after the exact muscles (same silhouette).
  `capsule-muscles-close-old-hair-frame.jpg` shows the hair before `furFrame` took cones (streaky, not wavy).
- `jelly-cpu.jpg`, `jelly-gpu.jpg`: the jellyfish after 1.5 s on each path (earlier, thicker tentacles);
  `jelly-cpu-6s.jpg`: after 6 s, mid-pulse, with the thinner tentacles. The look is plain: one opaque
  gem finish, an octagonal bell (8 membrane sectors per ring), tentacles that hang nearly straight. Not tuned.

## 9. Inspection API (for the anatomy debug view)

Stable, read-only, fresh arrays each call:

- `sim.inspect()` on a muscle-driven anatomy (`createAnatomy` in `src/engine/characters/anatomy.js`; Crumble's
  `createCrumbleC` returns one). Actor frame, metres, newtons, radians:
  - `bones`: `{ id, kind:'bone', limb, a, b, joint }`
  - `joints`: `{ id, kind:'joint', socket:'hinge', centre, axis, angle, rate, rest, lo, hi, torque }` (limb joints,
    `neck`, `yaw`)
  - `muscles`: `{ id, kind:'muscle', joint, origin, insertion, belly, radius, activation, excitation, force,
    direction (unit, the pull on the insertion), length, rest, fibre (normalised), span, drawn }`
  - `tendons`: `{ id, kind:'tendon', muscle, a, b }` (origin to belly, belly to insertion)
  - `fat`: `{ id, kind:'fat', home, position, radii, mass, lag }`
  - `soft`: `'cpu'` or `'gpu'`; on the GPU the bellies and fat read as their guides and homes (no readback).
- `inspectSoft(model, state, k)` in `lucid/core/physics/soft-model.js`, for any soft body: `state` is a
  `SoftXpbd` or the result of `SoftSolverGPU.read()` (async readback, for a debug view only).
  - `muscles`: `{ id, kind:'muscle', a, b, activation, force, length, rest, direction, drive }`
  - `sockets`: `{ id, kind:'socket', joint, bones, centre, flex, out, twist, limits }`
  - `bodies`: `{ id, kind:'hydrostat', centroid, axis, volume, rest }`
- The jellyfish actor: `await jelly.inspect()` (inspectSoft of whichever solver runs it).

## 10. A crowd near the band

The same solver steps many characters in one dispatch set: `new SoftSolverGPU(device, model, { instances: n })`.
For a near band of people (`src/engine/characters/`, the parametric SDF person), give the person model a soft
section (fat and muscle bellies on their bones, as Crumble's) and run one solver for the near band: each frame,
`setHost` writes every person's bone poses (kinematic points) in one upload, `step` encodes one compute pass.
What is missing: `field-fleet.js` draws instances of one program from one shared `shapes` buffer with per-instance
poses, so a per-instance skin needs a per-instance block of primitive records (the skin's `slot` plus the
instance's offset) and the fleet shader reading it (`field-shader.js`, the materials agent's area). Until then a
crowd can use the solver for the points and draw each near person as its own actor (the Crumble path).

## 11. Not verified

- No Quest measurement. GPU numbers are software (lavapipe); the Quest budget in section 8 is an estimate.
- The live page was not run after these changes (the owner rebuilds `app/`); the placed jellyfish was checked by
  tests and by a headless field render, not in #moglob.
- The jellyfish's look in water: the engine's water is opaque, so only the crown above the surface is seen.
- XR at 90 Hz was checked as solver stability only (tests at 60, 72, 90 Hz), not on a headset.
- `XPBDPhysicsGPU` (the Lucid viewer's bridge) runs on the new solver; `lucid/stinkyfish/demo.html` was not opened
  in a browser.
