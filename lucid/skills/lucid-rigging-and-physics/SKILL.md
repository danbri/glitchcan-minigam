---
name: lucid-rigging-and-physics
description: >-
  Work with Lucid's constraint/rig layer (core/rig-evaluator.js) and its physics
  stacks (core/physics/*.js) — the systems that drive scene parameters from
  expressions, phase-coupled animation, bounds, and XPBD simulation, and feed the
  results into the renderer as uniforms. Use this when authoring or debugging a
  scene's `rig` or `physics` block, when a physics scene behaves oddly (jitter,
  double simulation), when wiring parameters to be driven/constrained, or when
  you need to know what the rig binding-state badges (phys/constrained/driver/
  expr) actually mean. Covers the integration points between rig, physics,
  params, and the render loop — including two known architectural rough edges.
---

# Lucid Rigging & Physics

Two layers sit between a scene's params and the shader: the **rig** (CPU,
deterministic, evaluated every frame) and **physics** (XPBD simulation). Both
ultimately write parameter values that become `u_<name>` / `phys_<name>`
uniforms.

```
params ─▶ rig-evaluator (derived/phase/bounds) ─▶ uniforms ─▶ shader
       └▶ physics (XPBD) ─▶ phys_<name> uniforms ─▶ shader
```

## The rig layer (`core/rig-evaluator.js`)

`evaluateRig(rig, baseParams, time)` interprets the **same expression AST as
codegen** (`const` / `var` (incl. `time`) / `expr`). A scene's `rig` object has
six sections:

| Section | Status | What it does |
|---------|--------|--------------|
| `derived` | ✅ implemented | computed params, topologically sorted (cycle-detected). **Drives geometry.** |
| `bounds` | ✅ implemented | min/max validity → `violations[]` (reports only; does **not** clamp) |
| `phase` | ✅ implemented | phase-coupled animation: a `driver` expr feeds `followers` with phase/amplitude/offset/waveform. Emits `${cycle}_${follower}` params |
| `chains` | ✅ implemented (July 2026) | per-joint `${chain}_joint${i}` angles from an optional `bend` driver, `constraints.taper` (taper^i falloff) and `constraints.maxBend` (clamp → violation) |
| `conserved` | ✅ implemented (July 2026) | product of `params` held to `target`: `adjust` one param to preserve it, or `warn` (violation) when it deviates beyond `tolerance` |
| `constraints` | ⚠️ UI-only | see below |

**Expression parity (July 2026):** the CPU rig evaluator now matches the shader op
vocabulary — arithmetic/trig, `exp/log/asin/acos/atan/round/lerp`, and
`noise/fbm/turbulence/hash` **ported 1:1 from the GLSL noise functions**, so a rig
expression using noise evaluates the same on CPU as in-shader (previously it
returned 0 — a silent divergence). Locked in by `tests/lucid-codegen-parity.test.js`.

## Two "constraint" concepts — don't confuse them

This is a real rough edge. `rig.constraints` and `rig.derived`/`phase` are
**disjoint systems that don't reference each other**:

- **`rig.derived` / `rig.phase`** → evaluated by `rig-evaluator.js`, produce
  uniform values, **affect the rendered geometry**. The evaluator has **no
  handling of `rig.constraints`**.
- **`rig.constraints`** → read only by the `index.html` param panel
  (`enforceConstraints`) as `coupled` driver/follower relations that **clamp
  slider ranges in the UI**. Never touches geometry.

## Binding-state badges (param panel)

Computed per param in the index.html panel:

| Badge | Condition |
|-------|-----------|
| ⚛️ phys | `param.physics` is truthy |
| ⚙️ constrained | param is a `follower` in `rig.constraints` (the UI-only system) |
| ⚙️ driver | param is a `driver` in `rig.constraints` |
| ƒ expr | `param.expr` is a string |

⚠️ The ⚙️ badges reflect only `rig.constraints`, so a param driven by
`rig.derived`/`phase` gets **no badge** even though it is genuinely driven. Keep
this in mind when reasoning about "why is there no badge."

## Physics — two stacks, one conflict

There are **two independent physics implementations**. Know which one a scene/
entry point uses:

| | Stack A — `PhysicsBridge` | Stack B — `PhysicsScene` |
|---|---|---|
| Files | `physics/physics-bridge.js` + `xpbd-gpu.js` (`XPBDPhysicsGPU`, since 2026-12-15 a wrapper on the soft solver `SoftSolverGPU`; CPU fallback) | `physics/physics-scene.js` (CPU only) |
| Wired via | the **renderer**: `raymarcher.js` `initPhysics` when `sceneJson.physics.enabled`; steps inside `render()` | **`index.html` directly**: instantiated & stepped in the render loop, pushing positions via `renderer.setParam` |
| Used cleanly by | `stinkyfish/demo.html` | `index.html` |

⚠️ **The conflict:** loading a physics scene in `index.html` activates **both** —
`renderer.updateScene(...)` triggers Stack A inside Mayfly, while `index.html`
also builds and steps Stack B. Both write the same `phys_*` uniforms with no
arbitration, so they double-simulate and fight. If you see physics jitter/doubled
motion in the main viewer, this is the likely cause. When changing physics
wiring, make one stack authoritative per entry point rather than adding a third
path.

Other notes: Stack B steps **after** `render()` using the frame's
`renderer.lastRigValues`, so physics lags the rig by one frame; Stack A steps
before draw. `splat-physics.js` is a separate rigid/soft stack for Gaussian
splats (open TODOs: torque on offset impulse, object-object collisions).

## Shared SimulationDriver (July 2026)

`core/simulation-driver.js` is a backend-neutral per-frame simulation used by the
`<lucid-renderer>` component: each frame it evaluates the rig (base/derived/phase)
and steps physics (`PhysicsScene`), pushing every result into whichever renderer
through the shared contract — `setParam(name)` for rig params, `setParam('phys_'+name)`
for body positions. So one simulation feeds **both** engines; the shader language
is the only backend difference.

To avoid two stacks fighting, the renderers expose opt-out flags the component
sets: **`externalRig`** (Mayfly skips its internal `evaluateRig`) and
**`externalPhysics`** (Mayfly skips its internal `PhysicsBridge`/Stack A). Both
default **false**, so direct users like `index.html` keep the built-in behaviour;
only the component turns them on. This is the clean resolution of the
double-physics rough edge below (for the component path). `index.html` still uses
its own `PhysicsScene` directly and is unchanged.

## Integration points (the API surface)

- **rig → shader:** `evaluateRig` output → `u_<name>` uniforms (raymarcher binds
  base + derived + phase).
- **rig → physics:** `renderer.lastRigValues` → `PhysicsScene.updateFromRig`
  (rig-driven constraint targets).
- **physics → shader:** `phys_<name>` position3 uniforms via `renderer.setParam`.
- **interaction → physics:** `applyImpulse(bodyName|id, impulse)` on either stack;
  the index.html tap handler (`applyImpulseFromScreen`) currently reaches **Stack
  B only**.

## Authoring a physics/rig scene

- Physics config: `physics.enabled` + `bodies`, `distanceConstraints`,
  `positionConstraints`, plus `gravity`/`ground`/`bounds`/`damping`/`iterations`/
  `dt`. Params exposed as `phys_<name>` (position3).
- Rig config: put geometry-driving relations in `derived`/`phase`; use
  `constraints` only for UI slider coupling.
- Test in `stinkyfish/demo.html` (Stack A, isolated) to avoid the index.html
  double-physics interaction while iterating.

## Muscle-driven characters (Lucid Goose, December 2026)

The first one is Crumble, concept C, in `lucidleangoose/`:
`src/engine/characters/anatomy.js` (the simulation, no renderer code),
`src/worlds/crumble-c-body.js` (his numbers, his SDF shape lists, the channel and
signal maps), `scripts/fields/crumble.mjs` (builds the near and far field
documents). Record, numbers and captures: `lucidleangoose/docs/crumble-c-anatomy-20261215.md`.
The layers: limb chains in reduced coordinates with joint limits; Hill-type
muscles (activation from a CPG through an equilibrium-point reflex); tendons as
stiff XPBD links (engine `characters/xpbd.js`); muscle bellies and fat pads as
XPBD particles with their own density, stiffness and damping; the skin is the
smooth union of the SDF primitives the particles place. Lessons, each paid for:

- **Contact and joint damping must be implicit.** Explicit damping c·v at
  1/720 s was unstable on the light hand segments (small inertia, big contact
  stiffness). Divide by (1 + dt·c·lever²/I) instead.
- **Treadmill pitch.** With the body held in place and the ground moving under
  it, the friction forces pitched the trunk forward and he fell on his face.
  Let only the vertical contact forces turn the trunk, and say so.
- **Symmetry breaking.** A symmetric body with a lateral-sequence gait still
  drifted into a steady roll, and one hind foot never lifted. A roll posture
  reflex (stiffness 40 against weight × lever) fixed it; check every foot's air
  time, not only the trunk height.
- **Muscle forces at giant scale.** At 19 m tall the square-cube law means
  realistic muscle stress cannot hold him up. The forces are 4–8 body weights;
  say this in the doc, do not hide it.
- **Volume conservation caps.** Belly thickness r·sqrt(L0/L)·(1 + 0.18a) made
  knobs under short muscles; cap it (1.35×) and look at a walk sequence from
  below, not only from the side.
- **Region hard unions make knobs.** Two field regions meet with a hard union.
  A deltoid in the trunk region sat on the arm like a knob; put a muscle in the
  region of the limb it moves, and smooth the trunk with a larger k.
- **Hair scale for giants.** Strand frequencies chosen for a 1 m animal read as
  scales or hammered metal on a 19 m one. Scale the strand noise to the body
  (7 and 18 per metre across, 1.4 and 3 along) and look at phone size.
- **Flow sign seams.** A 2D strand pattern that uses the sign of a flow vector
  shows seams (leopard spots, camouflage). Use continuous 3D noise stretched
  along a comb direction that does not flip.
- **Do not rotate the noise coordinates by the flow.** It gave wood-grain rings
  and marble. Warp the input of the noise, do not turn its frame.
- **Buried colour eggs.** Eyes inside a smooth union with skin vanish or read
  as a mask. Give the face its own hard-union region and put the eyes in front
  of the brow.
- **The layer panel needs `defs`.** A field document without named defs shows
  no layer rows in the world's layer controls (scripts/worlds-browser.mjs
  checks it).
- **Lipschitz bound for hair displacement.** State it: the step is (d + h)/L,
  with L = 1 + max |∇h| (here 2.07). It is the argument of `step_keeps_sign` in
  `lean/March.lean`, not a separate proof.

## Soft physics in the model, on GPU compute (December 2026)

`physics.soft` in a scene document describes tissues, points, sockets, Hill muscles, tendons, shape-matching
clusters, volume constraints and hydrostat bodies; `lucid/core/physics/soft-model.js` compiles it to one
graph-coloured constraint table that `SoftXpbd` (goose `characters/xpbd.js`) and `SoftSolverGPU`
(`core/physics/xpbd-gpu.js`) both step; the GPU writes solved points into the field renderer's primitive
records with no readback. Design, costs and the inspection API: `lucidleangoose/docs/gpu-soft-physics-20261215.md`.
Lessons, each paid for:

- **Colour, do not Jacobi.** WGSL has no float atomics, and Jacobi averaging changes effective compliance, so the
  GPU would solve a different model. Greedy colouring (kinematic points excluded) gave GPU = CPU to 3e-6 m after
  3 frames. Dispatches per frame = substeps x (colours + 4), whatever the number of characters.
- **Keep the WebGPU object alive in Node.** `await create([]).requestAdapter()` lets the GPU object be collected;
  Dawn then segfaults or aborts mid-run. Hold `create([])`'s result in a global. Dawn can also crash at exit:
  write results to a file before exiting.
- **Low-pass a muscle's shortening velocity.** The per-substep velocity in force-velocity chattered and made the
  CPU and GPU part within a few frames. A 20 ms filter (state slot 4) fixed it on both.
- **Parts the GPU moves need grown bounds.** The CPU does not see GPU-solved positions, so region bounds are
  stale. Measure each part's reach over a long walk (1.3 x max + 0.1 m) and put it in the scene as a `reach`
  parameter times a `softReach` channel that is 1 only on the GPU path.
- **A jet does not steer by tilting.** Biasing one side of the ring muscle made almost no torque and on the fine
  tier the bell tumbled. Bend the jet instead (`deflect`, an uneven velum), keep the heading near home, and
  turn round home only past half the leash; otherwise it orbits a 0.2 m circle.
- **Water no longer hides the jellyfish (section 12 of the doc).** The water is drawn before the fields (after the
  depth copy their march stops at), and a body in water (env 7, `userData.fieldWater` on its group) fades by the
  water above it and moves its depth just in front of the surface. The crown now sits 8 cm under the surface.
- **Bend links over two links only make a zigzag.** A distance link over i-2..i shorter than straight lets the
  chain fold either way at each joint, so tentacles waved but did not curl (straightness 0.96). Add links over
  three links at the chords of an arc (link x sin(k c/2) / sin(c/2)) and let the curl grow to the tip: 0.75.
- **Neutral buoyancy, or tentacles hang like sticks.** Tentacle tissue at 1040 kg/m^3 in 1010 water pulled every
  chain straight down; real tentacles are near neutral (1014 here), then drag and the pulse shape them.
- **Skin a chain with a B-spline, not with sweeps through its points.** Quadratic sweeps (p0, p1, p2), (p2, p3,
  p4) meet with a kink at every shared point (knees). Sweeps over every second point with their ends pulled half
  way to the control (`ends: [0.5, 0.5]`, the GPU skinner does the same) join with one tangent, use fewer
  primitives (3 a tentacle) and read only points at 0.25, 0.5, 0.75 and 1, so the CPU tier can have 4 links.
- **A region holds at most 24 primitives in a blend.** A plain union of 96 sweeps made 96 regions (each a proxy
  and a march); a smooth union of 18 makes one. Count regions after a skin change (`compileField(doc).groups`).
- **A fitted bell beats membrane sectors.** 24 membranes drew an octagonal tent; one shell of revolution (`bell`
  primitive: apex and three margin points, a quadratic profile, three thicknesses) is round at any physics
  resolution and is one primitive.
- **A new placed scene near another needs its own focus.** The whale's focus (160 m) took the view 150 m away
  (its run camera); `focus_m: 40` on the jellyfish makes it the scene the person is in.
- **A grown reach makes full-screen proxies; read the GPU points back instead.** With every skinned primitive's
  bounds grown by 10 m, the jellyfish's four tentacle regions covered the screen (11,840 fragments, 65,000 march
  steps a region a frame, 99.8 % misses). Reading the points back twice a second (`SoftSolverGPU.read()`, async,
  one in flight), moving the channels to them and shrinking the reach to 1.5 m cut the steps 4 times (above view,
  `scripts/jelly-browser.mjs` region counters). Use the profile counters (`stage.fieldOptions.profile`) before
  you trust a frame time: on software WebGPU the water and the timing lag hid this.
- **Inner parts: test before culling.** A part changes no smooth-union surface if it stays deeper than k inside
  the rest of its region. Crumble had none (every part is a bulge); measure over a walk, do not guess.
- **Volume from a displaced sheet: divide by 1 + |grad D|, and give the step outside the slab** (2026-12-15).
  Flat membranes read as panels at 1 to 2 m (the jellyfish's oral arms). The fix kept them live SDF: a `ruffle`
  on the `membrane` primitive moves the slab along its normal by D = A w sin(pi n x / L), zero at the rungs and the
  spine, full on the edge. Inside the slab of thickness + |A| the distance is the displaced slab's divided by its
  Lipschitz bound 1 + |grad D|; outside, the plain slab is a cheaper, smaller, safe step. Normals come through the
  Jacobian. Grow bounds and cull radii by |A|, or the folds are clipped. Check the bound by sampling (no surface
  within the reported distance), not by eye. Details: lucidleangoose/docs/gpu-soft-physics-20261215.md section 13.
- **An even glow hides shape.** A translucent finish with a constant emission (the frill's 0.15) drew the folded
  arms as a flat cyan slab at night. Emission that follows the rim (0.04 + 0.32 x rim) shows the folds.
- **The hair frame is the first primitive's.** Turning Crumble's muscle ellipsoids into capsules changed the hair
  on the limbs until `furFrame` also took round and capped cones. Look at a close capture after a change of kind.


## Seeing the anatomy: the Anatomy panel (December 2026)

Design and numbers: `lucidleangoose/docs/anatomy-panel-20261215.md`. Lessons:

- **One adapter reads the simulation.** `readAnatomy` in
  `lucidleangoose/src/engine/characters/anatomy-view.js` turns the sim into plain
  data (parts with kind, density, activation, force, length/rest, direction).
  The panel, the overlay, the inner field and the `get_anatomy` tool read only
  that. When the solver changes, change only the adapter.
- **X-ray without a blend pass.** The skin's region fade (meta `lower.w`) already
  carried the crowd cross-fade; `w >= 2` now means ghost. A screen-door discard
  that keeps more of the skin at the silhouette (fresnel) reads as glass and keeps
  the depth buffer right, so inner parts and the rest of the scene sort for free.
  Too low a base opacity (0.1) reads as a halftone print; 0.06 with a strong rim
  reads as a shell.
- **Inner parts are their own field program, one def per layer.** Defs become
  layers (`/Bones` …), so a layer chip is `setLayerVisibility`, not a rebuild.
  Build it on the first look that wants it, never at load: the plain look must
  cost one identity check (measured about 16 ns a frame).
- **GPU soft bodies have no CPU positions.** With the soft layer on the GPU, fat
  lag and belly positions are not on the CPU. Give the inner primitives the soft
  skin's node ids and reach so the GPU solver moves them, and say in the tool
  output that the numbers are the guides.
- **A joint sector needs the side view.** Hinge limits live in the sagittal
  plane; from the front they are a line. Capture debug views from the side.
- **The look is compositor state.** Skin mode and inner layers are params of the
  compositor's layers node (`L.skin:ghost.anat:bmj`), not URL flags; the panel
  open is `panel=anatomy`. Both survive `get_view`'s share link.
- **Providers for other bodies (2026-12-15): rigs, soft bodies, crowds.** `anatomy-rig.js` builds the same state
  for a kinematic rig (Parkie: rams as `drive: 'actuator'` muscles, activation from joint speed plus a holding
  share) and for people (skeleton and joints only). A soft body (the jellyfish) maps its model: muscles to ring
  segments, clusters to "fat" sectors (lag = radial strain), volume constraints to `volumes`, chains to bones,
  ball sockets to joints. A provider names its layers (`state.labels`) and lists only those it has
  (`state.layers`). Set joint limits from sampled poses, and let a test re-sample them: guessed limits were wrong
  for the person's ankle and shoulder. On the GPU path, read the state once per readback, not per frame (the
  jellyfish's GPU tier cost 25 ms a read in the software page).
- **Moglob's scene is in tenths.** Its groups are scaled 0.1, so a camera moved by hand in metres lands 10 times
  too far. Move it with `go_to { follow, range_m }`; the frame objects of the providers need no change (they are
  children of the scaled groups).
- **A software page runs a frame every few seconds.** The panel applies the look in its frame, so a capture must
  wait until `provider.look.skin` is the wanted one and `provider.inner.visible` is true before the shot.
- **Debug clocks are per character.** Pause, one step and slow motion scale the
  `dt` that one character's `move` receives; the world clock is not touched.

## Physics between agents and the N-body fight model (Lucid Goose, December 2026)

`lucidleangoose/src/engine/contact.js` is one contact layer for a world's characters and vehicles (circles with
height ranges, mass from size x density x fill, a grid broadphase, a near band round the eye, events to owners).
`lucidleangoose/src/worlds/spar-physics.js` `createMelee(roster)` is one fight model for any roster: two foxes (the
duel, bit-identical to the old two-fox code) or three foxes and Crumble. Record: `lucidleangoose/docs/agent-physics-20261215.md`.

- A stiff contact that resolves an overlap in one step throws a light body at absurd speed when a heavy limb
  arrives on top of it (a fox at 410 m/s). Cap the speed a limb pushes at (`LIMB_SPEED`, 6 m/s).
- Copying a limb table with `{ ...l, x: 0, z: 0 }` put all four of the ape's limbs on his centre line; no grab
  could happen. Check where the limbs are before tuning behaviour.
- A reach limit changes behaviour: a hand that reaches any aim grabbed often; with a real reach (13 m ahead, 4 m
  behind the shoulder) foxes at his heels are safe, so grabs are rare. Test the grab constraint on a cue.
- Keep one fixed step (1/120 s) with a carry: the encounter is the same at 30 and 60 rendered frames per second.
