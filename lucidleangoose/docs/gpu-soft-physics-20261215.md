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
links per trailing part (386 points since section 12); the CPU tier 16, 2 and 4 (194 points). Skin ids are
fractions and the skin reads only every second point of a trailing part, so the same skin fits both. Crumble's soft layer has kinematic points from the bones, so it uses one model on both paths.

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
buoyant. Since section 12 the ceiling is 8 cm under the surface and the water lets the body be seen.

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
- The live page was not run after these changes (the owner rebuilds `app/`); the placed jellyfish was checked in
  a scratch build of #moglob, headless (section 12).
- The jellyfish's look in water: see section 12 (it is now seen through the water).
- XR at 90 Hz was checked as solver stability only (tests at 60, 72, 90 Hz), not on a headset.
- `XPBDPhysicsGPU` (the Lucid viewer's bridge) runs on the new solver; `lucid/stinkyfish/demo.html` was not opened
  in a browser.

## 12. The jellyfish made real: shape, gel and water (2026-12-15)

Reference species: the compass jellyfish (*Chrysaora hysoscella*), common in UK waters: a saucer bell with 32
lappets and 16 brown V marks, 24 tentacles in 8 groups of 3, four long frilled oral arms. The bell is 2.4 m
across, about 8 times life size, so it reads at 12 m in the dock (said in `src/worlds/jellyfish.js`).

### Shape (all SDF, both paths)

| part | before | now |
|---|---|---|
| bell | 24 membrane sectors (an octagonal tent) | one `bell` primitive: a shell of revolution with a quadratic profile (apex, bulge 1.05 x margin radius, margin), three thicknesses (70, 45, 12 mm), fitted to the apex and three margin points a quarter turn apart; lappets cut by the profile parameter in the finish |
| tentacles | 8 x 2 tapers, straight | 24 (8 groups of 3, lengths 2.4 to 3.6 m), each 3 quadratic sweeps that form a B-spline over every second chain point (ends pulled half way to the control), 14 to 4 mm thick |
| oral arms | 4 tapers | 4 ribbons of 7 membranes between an inner chain and an outer chain 1.3 times longer, so the outer edge buckles into a frill |
| regions | 4 | 7: two arm regions, four tentacle regions of 18 sweeps, the bell last |

Physics changes (`bellBody` in `lucid/core/physics/soft-model.js`): tentacle groups with a fan; bend links over
two and three links at the chords of an arc whose curl grows toward the tip (a two-link bend alone allows a
zigzag, so tentacles only waved); tentacle tissue near neutral buoyancy (1014 kg/m^3 in 1010 water: at 1040 they
hung straight); ribbons for the arms. Ring muscle 36 kN (was 30 kN): the 24 tentacles and arms add drag, and the
drift test (more than 1 m in 60 s) failed at 30 kN by 1 mm. The GPU skinner (`xpbd-gpu.js`) has two new kinds:
`bell` (fits the surface of revolution) and `sweep` (with end blends). Straightness of the tentacles after 8 s
(end-to-end over length; 1 is straight): 0.96 before, 0.75 now.

Tiers: GPU tier 386 points, 1170 constraints, 26 colours; CPU tier 194 points, 562 constraints (4 links per
trailing part; the skin reads only the points at 0.25, 0.5, 0.75 and 1 of a chain, so it fits both).

### Material: three new finishes in the s-expression library

`materials.js` (WGSL and GLSL from one source): `jelly` (id 10, the bell), `frill` (11, arms), `gel` (12,
tentacles). Each sets `s.opacity` from a Beer-Lambert path through the gel (`thickness`, a new extern: up to 10
steps of at least 6 mm inside the region, cap 0.6 m) plus a Fresnel rim. The bell shows, in its own frame (c.q),
four horseshoe gonads drawn 7 cm deeper (parallax through the gel), 16 radial canals, the ring canal, 16 brown V
marks and the brown centre, and 32 lappets cut at the margin. Light (env 7, a body in water, `field-water.js`):
the sun and sky dim with the water above the point, wrapped diffuse, light through the gel from behind, inner
scatter, caustics (two drifting noises, dark under 0.3 m of water and at night), a sky sheen at the rim. At
night the margin glows cyan (bioluminescence: `emit` x the night level, `glow` parameter); tentacles and arms
glow faintly.

Translucency: the field pipelines blend premultiplied (`one, one-minus-src-alpha`); opaque finishes write alpha
1. The bell's region is drawn last, so it blends over the arms and tentacles. One gel layer per region per pixel
(the march stops at the first hit; the back wall of the bell is not drawn). No sorting, no order-independent
transparency. Cost: the blend (one read-modify-write of the colour target per field pixel) and the thickness march
(at most 10 region evaluations, gel pixels only). WebGL2 fallback: screen-door transparency (a pixel is kept where
its opacity passes a fixed interleaved-gradient threshold; the same pattern each frame and in both eyes, so it is
stable in XR); compiled and linked in WebGL2 on SwiftShader, not captured.

### Water: seen through, and seen from under

- **Order.** `gpu-world.js drawFields` draws the water before the fields and after the depth copy that their march
  stops at. A field fragment of a body in water (env 7) that lies under the surface, seen from above, takes
  exp(-sigma lw) of its colour and opacity (lw: its path in water) and writes a depth just in front of the surface,
  so it blends over the water pixel; parts under water still hide each other (the depth keeps their order). Seen
  from under the water, a part above the surface also moves to just under it. The surface also reflects: the
  part let through is 1 - Fresnel (Schlick, 2 % at normal view), so at a grazing view (the eye at the surface) the
  body fades into the reflection, as a real one does. No refraction.
- **Underwater.** `world.underwater(eye)` (Moglob: under `globe.seaY` and over a `waterAreas` rect, so tunnels
  and the ground under the quays do not count). The finish (`gpu-finish.js`) then mixes each pixel toward the
  water's lit colour by exp(-sigma d) from depth; the sky is all water. The water's underside draws Snell's
  window (the sky through the waves inside 48.6 degrees of the vertical) and dark total reflection outside it.
  With no finish node an 8-bit target gets the bare finish while under water, so the fog is on every tier.
  Caustics: on the gel only (no screen-space caustics on the dock walls or bed).
- **Curved sea.** On the globe the sea is a sphere (`gpu-ocean.js`), so a fragment nearer the frame origin lies
  higher than the sea under a low eye. The underside test compares the eye with the sea height at the eye, not
  with the fragment: with the fragment test an eye 0.15 m over the dock drew a white strip of Snell's window.
- **Diving.** The globe camera (`globe-camera.js`) kept the eye above the ground under the orbit target. It takes
  a `below(target)` option: Moglob gives 8 m over water (`waterAreas`), 0 elsewhere, so a pinch or tilt can take
  the eye under the dock surface, not under the quays.
- **Data, not flags.** `looks.js WATERS`: dock (visibility 4 m, green-brown), river (0.8 m), sea (12 m); sigma =
  3 / visibility x absorb shares (mean 1), so a dark object keeps 5 % of its contrast at the visibility.
  `WATER_RULES`: the Surrey Docks (0.9 km round 51.4955 N, 0.0385 W) are dock, the rest of London river, else
  sea. The compositor's layers node has `water` (`auto` | `dock` | `river` | `sea`; short `L.water:<id>`), and
  `compositor-view.js applyLayers` sets `world.water = waterSettings(id, time of day)`. The river and sea surface
  look from above is unchanged (only the underside and the draw order changed).
- **Placement fix.** The jellyfish's first anchor (150 m from the whale at bearing 110) was under the London
  extract's quay paving: a raycast map round the whale (20 m cells) showed it on the quay. It is now 105 m from the
  whale at bearing 73, mid-water (lon -0.03612, lat 51.49526), with its own focus (40 m) so the whale's run camera
  does not take the view.
- **Half-resolution fields (Quest and phone tiers, `field-upsample.js`).** `drawFields` now draws the water first,
  so on those tiers the water is drawn in the half-resolution field pass with the fields and comes back through the
  depth-aware upsample (each water pixel is a field hit: it writes depth). The upsample writes opaque colour and
  the half target has no alpha, so this is the only order in which gel over water is right there. Cost: the
  water at a quarter of the pixels (cheaper); look: the water's reflections at half resolution on those tiers.
  Not captured on those tiers.
- **Tight proxies on the GPU path.** Until now each skinned primitive's bounds grew by 10 m on the GPU path (the
  CPU does not know where the GPU moved the body), so the four tentacle regions covered the screen. Now
  `createJellyfish` reads the GPU points back twice a second (one `read()` in flight, async, no stall), moves the
  channels to them and shrinks the reach to 1.5 m. Above view, region counters: tentacle fragments 11,840 to about
  4,200 per region, march steps 65,000 to 16,000 per region; the GPU fields pass (software) 852 to 236 ms with the
  jellyfish shown. With the eye inside the tentacles' reach (the underwater view at 3 m) the proxies still cover the
  screen.

### Captures (phone size 390 x 844, Chromium headless, WebGPU on Dawn SwiftShader, `scripts/jelly-browser.mjs`)

In #moglob at the placed jellyfish, day (2026-06-20 12:00 UTC) and night (2026-12-15 22:00 UTC), water `auto`
(dock). The blocky edges are the adaptive governor's Lite tier on a software renderer (fields at low resolution).

| view | day | night |
|---|---|---|
| above the water (eye 4.5 m up, 4.2 m off) | `docs/img/gpu-soft-physics/jelly-above-day.jpg` | `jelly-above-night.jpg` |
| at the surface (eye 0.3 m up, 6 m off) | `jelly-surface-day.jpg` | `jelly-surface-night.jpg` |
| under the water (eye 3 m down, 3.1 m off) | `jelly-under-day.jpg` | `jelly-under-night.jpg` |

Above, day: the bell shows through the murk with its radial canals, gonads and brown centre; tentacles fade with
depth. Above, night: cyan rim glow, faint body. Surface: at a grazing view the Fresnel reflection takes the body
(day: only the quay's reflection; night: the rim glow shows). Under: green dock fog, the bell from below with arms
and tentacles; at night the bioluminescent margin and arms. Studio (no water, CPU path): `jelly-studio-side.jpg`,
`jelly-studio-top.jpg`. Raw numbers: `jelly-browser.json`.

Faults seen and fixed in this pass: the eye could not go under the surface (globe-camera tilt limit; now
`below`); a white strip of Snell's window at a low eye (curved-sea test); the first anchor under quay paving;
night gonad glow too bright (cut to 0.06); full-screen tentacle proxies (readback).
Faults seen and not fixed: at 1 to 2 m the oral arms read as flat panels (7 membranes an arm; fixed in section
13); the dock is so murky (4 m visibility, by design) that the underwater day view is low in contrast.

### Costs (software renderers: relative numbers only)

| what | how | result |
|---|---|---|
| soft physics, GPU tier (386 points, 1170 constraints, 26 colours, 120 dispatches) | `scripts/soft-bench.mjs`, Dawn on lavapipe, 72 Hz, 3 rounds x 8 frames | GPU solver 2.1 / 5.9 / 39.8 ms for 1 / 10 / 100 jellyfish; CPU solver on the same model 1.5 / 10.0 / 72.6 ms |
| soft physics, CPU tier (194 points, 562 constraints) | same | CPU solver 2.7 / 11.2 / 41.8 ms (0.42 ms a jellyfish at 100; the 1-jellyfish figure is noise: a browser capture ran at the same time) |
| GPU/CPU parity | same | 2.2 mm after 3 frames |
| SDF field, new vs old jellyfish | `scripts/crumble-studio.mjs`, studio, rest pose, 10 m, 9 interleaved frames | 2234 vs 2136 ms median (ratio 1.05); 101 vs 72 primitives |
| jellyfish shown vs hidden, above | `jelly-browser.mjs --ab 4`, GPU timestamps, interleaved blocks | GPU submission 494 vs 284 ms (1.74); fields pass (with the water, which is now in it) 236 vs 42 ms |
| jellyfish shown vs hidden, under (eye inside the reach) | same | 1697 vs 1000 ms (1.70); fields pass 769 vs 34 ms |
| translucency | per gel pixel | the premultiplied blend (one read-modify-write) and the thickness march (at most 10 region evaluations); no sort, no extra pass |

### Quest tier choice

- **Physics:** the GPU tier on WebGPU (the solver costs about 2 ms of software GPU for one jellyfish; a Quest GPU is
  faster than lavapipe for 120 small dispatches, not measured); the CPU tier on the WebGL2 path.
- **Field:** the Quest tier marches fields at half resolution (`field-upsample.js`), so the water also goes into
  that pass (above). Keep one jellyfish. The cost to watch is the tentacles: four regions of 18 sweeps. If a
  headset test shows the jellyfish over budget, the next step is a tier with fewer tentacles (8 groups of 1) from
  the same description, as the CPU tier does for the links; not built.
- **Translucency in XR:** the blend is the same in both eyes (no noise, no history); the WebGL2 screen-door
  pattern is fixed in screen space, so it is stable but can differ between the eyes.

### Not verified

- No Quest, no phone, no hardware GPU: all GPU numbers are software (SwiftShader, lavapipe).
- WebGL2: the screen-door shader compiles and links (SwiftShader WebGL2); no WebGL2 capture of the jellyfish.
- Half-resolution path (Quest and phone tiers) with water in the field pass: not captured.
- XR: not run.
- No refraction; caustics only on the gel (no caustics on the dock walls or bed).
- The live app (`app/`) was not rebuilt; the owner rebuilds it.

## 13. Jellyfish faults fixed: the label and the arms (2026-12-15)

### The label said "Crumble"

Cause (found with a probe that records the call stack of every `textContent` write to `h1`, `#sequence` and
`#place` in a headless page): two writers, neither of them the placed scene.

1. `updateViewButton` (main.js) runs after every tool call (`onChange`; the capture's `set_time` is one). Its
   bramble branch wrote `avatarName(active)` into the title, and Moglob's world has Crumble as its bramble.
2. `placedFocus` did not clear `#place` when the focus moved from the whale (chapter "Breach") to the jellyfish.

Fix at the cause: one pure function, `placedLabels(focus, base)` (src/engine/placed-scenes.js), gives the labels:
with a focus, its name, its place and an empty chapter; with none, the host's own labels (`world.placedBase`, read
from the page once). `placedFocus` writes them (title, sequence, place, `document.title`) and `updateViewButton`
asks the same function, so nothing writes the host's names while a scene is in focus. The viewpoints branch skips
`#sequence`/`#place` while a scene is in focus. Every placed scene gets its own name the same way (tested for all
entries of `PLACED`: tests/placed.test.js "Placed scene labels").
Checked in the page (build of this commit, Chromium headless shell, WebGPU on Dawn SwiftShader with
`--enable-unsafe-webgpu --use-webgpu-adapter=swiftshader --enable-features=Vulkan`, 390 x 844): the writes are
Crumble/Patrol/Canary Wharf at load, the whale, then "Jellyfish", "Greenland Dock", `#place` empty; after `set_time`
no further write. The captures below show "Jellyfish".

### The oral arms: thick folded frilled ribbons (live SDF)

Before: each arm was 7 flat membranes between an inner and an outer chain; at 1 to 2 m they read as panels.
Now each arm has three parts, all live SDF primitives in the field renderer (WebGPU) and in its CPU sampler (the
WebGL2 stage bakes the same field to a mesh, `field-sample.js`; that bake is the only mesh path):

| part | primitive | numbers |
|---|---|---|
| spine (the arm's thick core) | 3 `sweep`s a B-spline over the inner chain (the tentacles' method) | radius 35 mm at the mouth to 12 mm at the tip |
| frilled curtain | 2 ruffled membranes for each chain step (`arm{j}.{i}a` from the spine to the edge, `arm{j}.{i}b` back) | sheet 12 mm (`ARM_SHEET`), ruffle 80 mm, 5 folds a panel (`ARM_RUFFLE`) |
| region | one smooth union a arm (`Arm0` to `Arm3`, k 0.03) | 113 primitives, 9 regions (before 101 and 7) |

The ruffle is a new optional parameter of the `membrane` primitive (field-program.js `ruffle`, `folds`; packed in
words 19 and 23, which the GPU skinner leaves as the CPU packed them). In the panel's frame q (x along a to b, y
toward c, z the normal) the slab moves along z by D = |A| w sin(pi n x / |b - a|), w the share of the way from the
a-b edge to c (A > 0) or back (A < 0). D is zero at the spine and at each rung (x = 0 and x = |b - a|) and full on
the outer edge, so neighbouring panels meet and the edge buckles. The step bound: outside the slab that holds the
folds (thickness + |A|) the plain slab distance is the step; inside it the displaced slab distance divided by
1 + |grad D| (its Lipschitz bound), so the march never steps over the surface. The normal comes through the
displacement's Jacobian (the stamp). Bounds and the cull radius grow by |A|. Test: tests/anatomy-providers.test.js
"the ruffled membrane" (folds leave the plane; within the reported distance of 300 random points there is no
surface).

Night: the frill finish glowed evenly (emit 0.15), so at night the folds did not read (a flat cyan slab). The glow
now follows the folds' edges: emit = 0.04 + 0.32 x rim (materials.js `frill`).

### Captures (phone size 390 x 844, Chromium headless shell, WebGPU on Dawn SwiftShader, `scripts/jelly-browser.mjs`)

New view `arms`: eye 1.5 m from the arms at their middle depth (`--views arms`). The blocky edges are the governor's
Lite tier on the software renderer.

| view | day | night |
|---|---|---|
| arms close-up, 1.5 m | `docs/img/gpu-soft-physics/jelly-arms-day.jpg` | `jelly-arms-night.jpg` |
| under the water, 3 m | `jelly-under-ruffled-day.jpg` | `jelly-under-ruffled-night.jpg` |
| studio, CPU path, no water, 1.6 m (`scripts/crumble-studio.mjs`) | before `jelly-arms-studio-before.jpg` | after `jelly-arms-studio-after.jpg` |

What they show: the arms are thick and folded, with a ruffled edge, by day and (with the edge glow) by night; the
title reads "Jellyfish". At 3 m under water by day the low contrast of the murky dock remains (task 1c, not done:
see below).

### Costs (software renderers: relative numbers only)

| what | how | result |
|---|---|---|
| SDF field, arms before vs after, close (1.6 m, the arms fill the view) | `scripts/crumble-studio.mjs` A/B, studio, CPU path, 195 x 422, 6 interleaved frames an arm (the before arm draws the previous commit's `jellyfish.json`) | 10.9 s vs 9.5 s median a frame (ratio 0.87; p95 13.4 vs 18.0 s): no cost above the noise |
| same, whole jellyfish at 10 m | same | 2.21 vs 2.40 s (ratio 1.09) |
| primitives, regions | scene file | 101 to 113 primitives, 7 to 9 regions |
| march inside a fold | by construction | the step inside the folds' slab is divided by 1 + grad D (up to about 3.5 at the edge of a 5-fold panel); outside the slab no change |

The full-size A/B (390 x 844, 9 frames an arm) did not finish in 25 minutes on the loaded software renderer; the
smaller one above did. A real GPU must confirm the close-up ratio.

### Not done, not verified

- Daytime underwater contrast (optional task 1c): not changed. The dock's 4 m visibility is kept.
- No hardware GPU, phone or Quest: all pictures and numbers are software (Dawn SwiftShader).
- WebGL2: the ruffle reaches it only through the CPU sampler's bake (tested in Node), not captured in a page.
- The ruffle's step bound is checked by sampling (Node, CPU sampler, which mirrors the shader through
  `packPrimitive`); there is no proof in lean/ for it.
- The live app (`app/`) was not rebuilt; the owner rebuilds it.

