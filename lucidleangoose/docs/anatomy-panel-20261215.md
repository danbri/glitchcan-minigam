# Anatomy panel: bones, sinew, fat and muscles beneath the skin (2026-12-15)

Owner, verbatim, 2026-12-15: "for debugging we should have a panel for making bones sinew fat and muscle (including
direction of contraction and state) visible despite/beneath skin."

## What it is

A bottom sheet (same look as the node editor and the Compositor sheet) for any character that registers anatomy.
Crumble was the first; the jellyfish, Parkie and the nearest person of a crowd followed ("More characters" below). The sheet has:

- the character (a select; one row per provider in the world and in the focused placed scene),
- pause, one step (1/60 s), and a rate (1, ½, ¼, ⅒). These change the clock of the selected character only;
  the rest of the world runs on,
- skin: Solid, X-ray, Off,
- layer chips: Bones, Sinew, Fat, Muscles, Joints,
- an activation legend (0 cool blue, 1 hot orange),
- a part select (grouped by kind) and a readout of the tapped or chosen part: name, kind, density, activation,
  force (and % of peak), length / rest length, tension (tendons), lag (fat), socket, angle and limits (joints),
- copy link (the same link as `get_view`'s `share_url`).

Tap the view (a short tap, under 8 px of movement) to pick the nearest part of a visible layer within 36 px.

How to open it:

- the character's long-press card (navigation): the button "Anatomy",
- the Settings panel: "Anatomy" (shown only when a provider is present, so also in a placed scene whose sub-world
  registers one),
- a link: `#crumble?panel=anatomy` (state, not a look flag; `follow=crumble` also selects the character),
- with the look in the link: `#crumble?panel=anatomy&comp=L.skin:ghost.anat:bsfmj~main@person.finish`.

Live (after the next app rebuild):
https://danbri.github.io/glitchcan-minigam/lucidleangoose/#crumble?panel=anatomy&follow=crumble
and with every layer through the ghost skin:
https://danbri.github.io/glitchcan-minigam/lucidleangoose/#crumble?panel=anatomy&follow=crumble&comp=L.skin:ghost.anat:bsfmj~main@person.finish

## The look is a compositor setting, not a flag

Section 3c of the convergence plan forbids one-off look flags. The skin mode and the inner layers are two
parameters of the compositor's `layers` node (src/engine/compositor.js):

| param | values | short form |
|---|---|---|
| `skin` | `solid` (default), `ghost`, `off` | `skin:ghost` |
| `anatomy` | letters `b` bones, `s` sinew, `f` fat, `m` muscles, `j` joints (ordered, checked) | `anat:bmj` |

Since 2026-12-22 the graph stores these as `part` nodes of the figure `character`, one for each layer
(docs/compositor-20261215.md, section 16). The two short values above are still read, so old links work.

Example: `comp=L.skin:ghost.anat:bmj~main@person.finish`. The default graph has neither, so ordinary links do not
change. `compositor-view.js` `applyLayers` writes `world.anatomyLook` from the node; the panel edits the graph (it
adds a layers node when the graph has none). The panel being open is `panel=anatomy` in the hash; `time-place.js`
`shareHash` keeps it, so `get_view`'s share link has the panel state and the look.

## How it is drawn

Two parts, both depth-correct with the rest of the scene:

1. **Ghost skin in the same march.** field-gpu.js packs each region's fade into meta `lower.w` (the crowd
   cross-fade). A value of 2 or more now means ghost, with base opacity `w − 2`. The shader (`ghostCut` in
   field-shader.js) discards fragments by screen-door with interleaved gradient noise; the kept share grows toward
   the silhouette (fresnel, `0.9 · (1 − |n·v|)²`), and `ghostTint` tints the kept skin blue at the rim. No blend pass,
   no sort, the depth buffer stays right. `GHOST_FADE = 2.06` (6 % of the face-on skin stays, the rim is nearly solid).
   Skin Off hides the skin object (and its far level).
2. **The inner parts are a second field program**, built from the state on the first look that wants it
   (`innerFieldDoc` in anatomy-view.js): defs `Bones` (tapers, skull ellipsoid), `Sinew` (thin tapers),
   `Fat` (ellipsoids), `Muscles` (ellipsoids sized by the belly thickness and span, colour by activation),
   `Joints` (spheres). Each def is a layer (`/Bones` …), so a chip is `program.setLayerVisibility`. Colours are
   channels set every frame. Crumble: 118 primitives.
3. **An overlay canvas for vectors** (lines are allowed for vectors): per drawn muscle a dashed line of action and an
   arrow at the belly that points from the insertion toward the origin (the direction of contraction); its length and
   head grow with the force share. Per joint: the limit sector lo..hi, a dashed rest line and a needle at the current
   angle (red outside the limits). The selected part has a ring and a label.

Colours: muscles cool [0.06, 0.22, 0.9] → warm → hot [1, 0.42, 0.03] by activation; sinew from pale to bright yellow
by tension / peak; fat from pale yellow to red by lag / radius; bones ivory; joints cyan.

## The adapter (and the soft-body agent)

`src/engine/characters/anatomy-view.js` `readAnatomy(sim, …)` is the one place that reads the simulation. It returns
plain data: bones, joints (socket, axis, plane, angle, rest, lo, hi, rate, torque), muscles (activation, command,
force, fmax, length, rest length, origin, insertion, belly, unit direction insertion → origin), tendons (two per
drawn muscle; tension = the muscle force, in series), fat (displacement, lag). It takes the changing values
(joint angles, rates and torques; muscle activation, excitation, force, length, rest, fibre length, origin,
insertion, belly, direction; fat position) from the simulation's own read API `sim.inspect()` (anatomy.js, commit
74b22260 of the soft-body work), and adds what the panel needs and inspect does not give: bone radii and masses,
the axial skeleton (girdles, spine, neck, skull), the hinge plane for the limit sectors, peak force (fmax) and
plain names. For a soft body of the model kind (the jellyfish) the API is `inspectSoft(model, state)` and
`jellyfish.inspect()`, which is async on the GPU path (one readback); no provider uses it yet.

Today, with the soft layer on the GPU (`sim.softOn === 'gpu'`), the CPU has no fat or belly positions (no readback):
`fat[].lag` is null, the bellies are the guide points, and the tool says so in a `note`. The inner muscle and fat
primitives carry the soft skin's node ids (the part names) and its reach, so `soft-runner.attach` moves them with the
GPU solution: the picture shows the GPU lag, the numbers do not.

`src/engine/characters/anatomy-xray.js` `registerAnatomy(world, spec)` puts a provider in `world.anatomy` (a Map).
A character gives `read`, `skins` (the skin field programs to ghost), `hideSkin`, its object and its soft runner.
The provider owns the character clock (`characterClock`: rate, pause, one step) and the inner field. `crumble.js`
registers Crumble and runs its `move` through `inside.clock.scale(dt)`.

## The tool

`get_anatomy {character?, kinds?, part?, search?, offset?, limit?}` (WebMCP, registered with the other tools; read-only) returns the summary
(per part: id, name, kind, density, activation, force_n, length_m, rest_length_m, contraction_direction, tension,
lag, socket, angle and limits in degrees), the panel state `{open, character, skin, layers, link}` and the clock.

## One sheet for every character

Since 24 December 2026 the sheet, the long-press card and the tools ask one registry (`src/entities.js`). A character
with a tree and no solver (Squibb, the fox, the gull) opens the same sheet, which then says that no bones or muscles are
made for it. The row under the title opens Layers (a person), Nodes and Values. Table and tools:
[people-body/entity-tools.md](people-body/entity-tools.md).

## Cost

Measured (Node, this container, loaded machine; `scripts/anatomy-browser.mjs` for the page):

| case | cost |
|---|---|
| panel off (plain look, closed): `provider.frame()` | about 16 ns a frame (one identity check); nothing is built, read or drawn. The panel's own `frame()` returns after one Map size check. Shader: one extra branch on `w >= 2` beside the existing `w == 0` check |
| on, all layers, CPU (read + 118 channels) | about 1.4 ms a frame |
| on, muscles only, CPU | about 0.9 ms a frame |
| sim step for comparison | about 0.4 ms |

After the switch to `sim.inspect()` (a quieter machine): off 8 ns, on all layers 0.5 ms, muscles only 0.6 ms,
sim step 0.14 ms (Node, read + channels, 118 primitives).

Page measurements (`scripts/anatomy-browser.mjs`, 390 × 844, WebGPU on Dawn SwiftShader, interleaved A/B, 24
frames an arm, medians; arm A is the plain look with the panel closed):

| arm B | panel CPU a frame | overlay CPU | GPU delta B − A |
|---|---|---|---|
| panel open, solid skin | 0.6 ms | 0.1 ms | −0.69 s of 6.8 s |
| x-ray, muscles | 0.8 ms | 0.4 ms | +0.35 s of 7.0 s |
| x-ray, all layers | 1.5 ms | 0.7 ms | −0.79 s of 6.1 s |
| skin off, all layers | 0.8 ms | 0.4 ms | +0.09 s of 0.75 s |

Software frames take 5 to 7 s, and the deltas change sign: the software renderer cannot resolve the GPU cost of the
ghost discard and the 118 inner primitives. Measure on a real GPU before a claim. (The harness prints the panel's
last `panelMs` also for arm A; with the panel closed it is a stale value, the panel does no work.)

The clock (same run): paused, Crumble's time stayed at 5.400 s while the world went from 6.8 to 7.6 s; one step
moved him to 5.417 s (1/60 s); at rate ¼ he moved 0.15 s while the world moved 0.6 s.

## Captures

Phone size (390 × 844), headless Chromium, WebGPU on Dawn SwiftShader (software), side view of Crumble walking
(the harness turns the following camera 90° and lifts it over the plaza trees):
`node scripts/anatomy-browser.mjs --dist <build> --out <dir> [--only captures|costs] [--turn 90] [--lift 1.2]`.

| image | look |
|---|---|
| img/anatomy-solid-panel-20261215.jpg | panel open, solid skin, left biceps chosen |
| img/anatomy-xray-muscles-20261215.jpg | x-ray, muscles by activation, arrows of contraction |
| img/anatomy-xray-bones-20261215.jpg | x-ray, bones |
| img/anatomy-xray-sinew-20261215.jpg | x-ray, tendons by tension |
| img/anatomy-xray-fat-20261215.jpg | x-ray, fat pads |
| img/anatomy-xray-joints-20261215.jpg | x-ray, joint spheres, limit sectors, rest and current angle |
| img/anatomy-xray-all-20261215.jpg | x-ray, all layers |
| img/anatomy-skin-off-all-20261215.jpg | skin off, all layers |

Faults seen and fixed on the way: the footer text showed through the sheet (now opaque, z-index 40); the sheet was
too tall (40 dvh); a ghost at 10 % read as a halftone print (now 6 % with a strong rim and a pale blue tint); a front
view hid the joint sectors (side view); the part label ran off the right edge (it flips to the left). Still seen:
some plaza trees stand in front of his legs in the side view; the ghost dots are coarse at the software renderer's
low resolution.

## More characters: the jellyfish, Parkie, the nearest person (2026-12-15)

Three more providers, with the same read API as Crumble's (`registerAnatomy`, a `read()` that returns the
state; `get_anatomy` and the panel read it the same way). The shared part is src/engine/characters/anatomy-rig.js:
`boneOf`, `hingeOf` (a joint's plane, angle, limits given in degrees and stored in radians), `actuatorOf`,
`rigState`, `jointRates` and `rateMemo` (joint speeds from the last angle).

| character | id | where | bones | joints | muscles | other |
|---|---|---|---|---|---|---|
| Compass jellyfish | `jellyfish` | the placed scene in Greenland Dock (its sub-world: `sub.anatomy`) | 112 chain links ("Chains": 24 tentacles, 4 arm axes) | 24 ball sockets at the tentacle roots, the cone limit (0.9 rad) and the rest bend | 32 ring-muscle segments ("Ring muscle": activation, force of 36 kN peak, length, direction of contraction along the ring) | 4 mesoglea sectors ("Mesoglea": the shape-matching clusters, lag = mean radial strain); 2 volume constraints (mesoglea and the cavity water: rest and now, m^3) |
| Parkie | `parkie-17` (Moglob), `parkie-04` (Titan) | each unit registers on its world | 12 (cabinet, pelvis beam, shoulder beam, thigh, shank, strut, caster, arms) | 9: hip, knee, the cabinet roll (the limp), caster swivel, the welded strut (`fixed`), shoulders, elbows, with `JOINT_LIMITS` | 8 actuators ("Actuators": 6 rams drawn, 2 rotary drives listed): activation, command, force | `extra.limp`: gait phase, good foot (planted/swinging), lurch, cabinet roll, pelvis height, caster swivel |
| Nearest person | `crowd` | `createBodies(system, { world })` (Moglob's street crowd, the lantern market, Drift City; one crowd at a time: the last registered) | 14 (the gait skeleton) | 11 hinges with `PERSON_LIMITS` | none (people have no simulated muscles) | `extra`: person id, label, activity, level |

Extensions of the API (all optional; Crumble is unchanged):

- `state.layers` (the layers a character has: the panel hides the other chips) and `state.labels` (the panel's
  name of a layer: a jellyfish has no bones or fat in the vertebrate sense, so "Chains", "Mesoglea", "Ring muscle",
  "Sockets"; Parkie's muscles are "Actuators"). `get_anatomy` returns them as `layer_names`.
- `state.volumes` (kind `volume`, listed with the fat layer's parts, not drawn), `state.extra` (character data:
  the jellyfish's pulse, Parkie's limp, the person's id) and `state.note` (it takes the place of the GPU note).
- `spec.ghost(on)`: a character whose skin shares a program with others (the crowd's slots) ghosts itself. The
  crowd sets `p.ghost` on the chosen person; `writeSlot` gives that slot the ghost fade once its cross-fade has
  settled. Skin Off sets `p.skinOff` (the slot is left out of the draw list).
- `spec.place()`: a character drawn by matrix (a fleet unit, a crowd slot) moves its frame object to itself, only
  while the look or a panel needs it.
- `spec.clock === false`: the person runs on the crowd's clock; the panel greys out pause, step and rate, and
  `get_anatomy` says `clock: { own: false }`. The jellyfish and each Parkie unit step by their own provider's clock
  (`inside.clock.scale(dt)`, `u.anatomy.clock.scale(dt)`), so pause, one step and slow motion work for them.
- The crowd provider follows the near person largest on screen (`p.px`, level `near`) and keeps them while they
  stay near; with nobody near it says so in its note.

Zero cost when the panel is off: `provider.frame()` returns at its first test (plain look, not watched), nothing
is read or built, and the panel's own `frame()` returns after a Map size check. Tested:
tests/anatomy-providers.test.js "the crowd provider … costs nothing while the panel is off" (five updates of the
bodies: no read, no inner field).

On the GPU path the jellyfish's numbers come from the last readback (twice a second; up to 0.5 s old, the note
says so), and the state is read once a readback (the GPU tier has 386 points).

Links (they go live after the owner's app rebuild):

- Jellyfish: https://danbri.github.io/glitchcan-minigam/lucidleangoose/#moglob?view=aerial&lon=-0.03612&lat=51.49526&range=12&heading=200&pitch=25&panel=anatomy&follow=jellyfish&comp=L.skin:ghost.anat:bfmj
- Parkie 17: https://danbri.github.io/glitchcan-minigam/lucidleangoose/#moglob?view=aerial&lon=-0.01965&lat=51.504534&range=9&heading=300&pitch=14&panel=anatomy&follow=parkie-17&comp=L.skin:ghost.anat:bmj
- Nearest person (same place): https://danbri.github.io/glitchcan-minigam/lucidleangoose/#moglob?view=aerial&lon=-0.01965&lat=51.504534&range=9&heading=300&pitch=14&panel=anatomy&follow=crowd&comp=L.skin:ghost.anat:bj

Captures (390 x 844, Chromium headless shell, WebGPU on Dawn SwiftShader with `--enable-unsafe-webgpu
--use-webgpu-adapter=swiftshader --enable-features=Vulkan`, the governor's Lite tier; build of this commit):

| image | what |
|---|---|
| img/anatomy-jellyfish-20261215.jpg | the jellyfish from above the dock, x-ray: the chips are Chains, Mesoglea, Ring muscle, Sockets; socket sectors round the bell margin |
| img/anatomy-parkie-20261215.jpg | Parkie 17 at 4.5 m, its clock paused: ghost cabinet, bones (ivory), joints (cyan), the limit sectors; the chips are Bones, Actuators, Joints |
| img/anatomy-crowd-20261215.jpg | the nearest person (a child at the rank, 3 m): joint sectors and the dithered skin; chips Bones and Joints; pause and step greyed out |

Costs (interleaved blocks in the same page, panel closed with the plain look against panel open with its look; 4
blocks of 3 frames an arm, medians; software WebGPU, so ratios only and noisy):

| character | one read in the page | panel frame (CPU) | GPU submission off / on | fields pass off / on |
|---|---|---|---|---|
| Parkie 17 | 0.85 ms | 0.9 ms (overlay 0.6) | 7075 / 7876 ms | 1077 / 751 ms |
| nearest person | 0.87 ms | 0.6 ms (overlay 0.3) | 7918 / 8666 ms | 1828 / 1275 ms |
| jellyfish (GPU path) | 8 ms a read before the once-a-readback change, 25 ms on a loaded machine; now once a readback | first frame 260 ms (the inner field's build), then about 1 ms | 4737 / 2801 ms | 2152 / 610 ms |

The off/on differences change sign between characters: the software renderer cannot resolve the inner field's GPU
cost (as for Crumble above). In Node the jellyfish's CPU-tier read is about 0.8 ms warm.

Seen in the captures and not fixed: in a software page a frame takes seconds, so a capture shows the canvas of an
earlier frame: wait until the look is applied and the inner field is shown, and stop the camera's follow before
the shot (scratch probes did; `scripts/anatomy-browser.mjs` still knows only Crumble). The overlay's marks on a
walking Parkie sat up to about 1 m off while the camera followed him (the overlay and the picture were seconds
apart); with his clock paused they line up. A newly chosen person keeps the crowd's cross-fade dither until it
has settled (the fade clock is the crowd's), and only then takes the ghost.

## Not verified

- Real GPUs, phones and the Quest (all pictures are software WebGPU).
- The WebGL2 stage: it bakes fields to meshes every 2 s and has no ghost; the inner field bakes like any other.
- The jellyfish, Parkie and the near person: see "More characters" below for what is and is not verified.
- Fat lag and belly positions in GPU mode as numbers (see above); tendon ends use the guide points there.
- The overlay projects with `player.camera`, not with a camera derived from a compositor camera node (an overhead or
  inset camera node would misplace the arrows).

## Files

- src/engine/characters/anatomy-view.js — adapter, inner field, colours, tool summary
- src/engine/characters/anatomy-xray.js — provider, ghost fade, character clock
- src/anatomy-panel.js, src/anatomy-panel.css — the sheet, overlay, picking, `get_anatomy`
- src/engine/field-shader.js — `ghostCut`, `ghostTint`
- src/engine/compositor.js, src/compositor-view.js — `skin` and `anatomy` on the layers node
- src/navigation.js, src/navigation.css — card actions
- src/worlds/crumble.js — Crumble's provider and clock
- tests/anatomy-panel.test.js; scripts/anatomy-browser.mjs
- src/engine/characters/anatomy-rig.js — bones, hinges, actuators and state for rigs (Parkie, people, the jellyfish's chains)
- src/worlds/jellyfish.js `jellyAnatomy`, src/worlds/placed.js — the jellyfish's provider
- src/worlds/parkie-anatomy.js, src/worlds/parkie-pose.js `JOINT_LIMITS` `limpOf`, src/worlds/parkie.js — Parkie's
- src/engine/characters/person-anatomy.js, src/engine/characters/body.js `crowdAnatomy` — the nearest person's
- tests/anatomy-providers.test.js
