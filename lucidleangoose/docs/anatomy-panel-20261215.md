# Anatomy panel: bones, sinew, fat and muscles beneath the skin (2026-12-15)

Owner, verbatim, 2026-12-15: "for debugging we should have a panel for making bones sinew fat and muscle (including
direction of contraction and state) visible despite/beneath skin."

## What it is

A bottom sheet (same look as the node editor and the Compositor sheet) for any character that registers anatomy.
Crumble is the first. The sheet has:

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

`get_anatomy {character?, kinds?, part?}` (WebMCP, registered with the other tools; read-only) returns the summary
(per part: id, name, kind, density, activation, force_n, length_m, rest_length_m, contraction_direction, tension,
lag, socket, angle and limits in degrees), the panel state `{open, character, skin, layers, link}` and the clock.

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

## Not verified

- Real GPUs, phones and the Quest (all pictures are software WebGPU).
- The WebGL2 stage: it bakes fields to meshes every 2 s and has no ghost; the inner field bakes like any other.
- People in the crowd band, the jellyfish and Parkie register no provider yet. The jellyfish now has a read API
  (`jellyfish.inspect()`, async on the GPU path); a provider for it needs an async read and a field of its ring
  muscles and sockets, not bones.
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
