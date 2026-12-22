# Camera navigation: touch, mouse, trackpad and keys (2026-12-15)

Owner, verbatim: "Also think more about ux. In some ui we have had easier ways to set pivot points
for rotation around, and two finger swipes for moving around".

Goal: one set of gestures in every world of Lucid Goose, as good as a good map or 3D viewer, on a
phone first (iOS Chrome at 390 x 844), and the same with a mouse, a trackpad and keys.

## 1. Survey: how navigation worked before this change

Line numbers are for commit `eefe4e24` (origin/master on 2026-12-15).

### Lucid Goose (this folder)

| What | Where | Notes |
|---|---|---|
| The person's camera input | `src/engine/player.js:3,14-23` | three.js `OrbitControls` (r180) on the canvas: one finger or left drag orbits the target, pinch or wheel dollies toward the target, **pan is off** (`enablePan = false`), damping on, `rotateSpeed 0.45`, `minPolarAngle 0.16`, `maxPolarAngle pi/2`. No pivot setting, no zoom to the cursor, no two-finger pan, no twist, no tap, no long press. |
| Ground limit | `src/engine/player.js:156-159` (`home`), `:176-189` (`updateWorld`) | `maxPolarAngle` from the orbit target's height over `view.ground` (default 0.4): the eye cannot go below the target's horizontal plane. A view with `free: true` (Lucid artwork) may go under. |
| Follow cameras | `src/worlds/patrol.js:124`, `src/worlds/crumble.js:67`, `src/worlds/wildlife.js:153`, `src/worlds/flight-camera.js:53` | Each frame they move `controls.target` to the character and keep the offset `camera - target`, so a drag orbits the character and survives. A pan would be undone the next frame. |
| Who the person follows | `src/engine/cameras.js:41` (`personFollows`) | Squibb, the whale, Crumble or Bramble, the rivals, the wildlife subject, or null. |
| Globe camera | `src/engine/globe-camera.js:51-89` | Sets `camera.up` to the ellipsoid normal under the orbit target and rebuilds OrbitControls' private `_quat`, so an orbit is the right way up anywhere on Earth or Titan; sets `maxPolarAngle` from the target's altitude (the eye never goes below the target's horizon plane). Used by `#moglob` (`src/worlds/moglob.js:352`) and Drift City (`src/worlds/titan-city.js:969`). |
| Depth | `src/engine/depth.js` | Reversed-Z `depth32float` in every WebGPU pass. No read-back API for picking exists. |
| Picking | `src/engine/webmcp-world.js:1038-1095` (`features_at`) | The agents' tool marches the centre ray over the knowledge-graph height grid (`kg-world.js`, `kg-occlusion.js`); it takes `point` [x, y, z] in scene metres. `src/engine/sdf.js:86` gives SDF meshes a real `raycast` (sphere tracing), so a three.js `Raycaster` hits Lucid artwork. `src/splat-studio.js:231` picks splats on click in its pick mode. |
| Agent glides | `src/engine/webmcp-world.js:2237-2241` | A pointerdown, wheel or key stops an agent's `go_to` glide of the person's view ("manual input wins"). |
| Page gestures | `src/touch.js` | Stops iOS page zoom: cancels `gesture*` events and multi-touch `touchstart`/`touchmove` at the window (capture). Pointer events still reach the canvas. |
| Taps already used | `src/encounter.js:60-80` (the dragon: a tap throws the lure), `src/main.js:1370-1388` (in the clear view a tap brings the controls back), `src/splat-studio.js:231` (pick mode), `src/portrait.js:236` (the speaker looks at the pointer) | |
| Keys | `src/main.js:1778-1812` | Left and Right arrows change the world or scene, Space plays or pauses, `r` resets the view, `l` labels, `h` the clear view, Escape closes panels. |
| XR | `src/engine/xr-navigation.js`, `src/engine/world-xr.js` | Headset input has its own tour controls; the page loop stops while `player.immersive`. |
| Drift City expedition | `src/expedition/main.js:461-569` | Its own page and its own input (pinch to move, joystick); `player.frame` returns early (`player.js:199`). |

### Moglob (londat `docklands/`, the reference the owner remembers)

`/home/user/londat/docklands/main.js` (the 3D Docklands page):

- `:546-551` the gesture set: one finger or left button turns and tilts (0.006 rad a pixel); right,
  Shift or Ctrl drag moves the view with the ground under the pointer kept under it; **two fingers
  move, pinch about the point between the fingers, and twist**; the wheel zooms about the point under
  the pointer (9.5 % a notch). OrbitControls stays as the holder of camera and target, its own input
  is off (`:553`).
- `:586-621` momentum: the release velocity from the last 80 ms of moves, decay with a 0.35 s time
  constant, at most 3.2 s; slow parts get none; any touch stops it (`:731`); reduced motion: none
  (`:577`).
- `:623-650` the ground limit: the eye stays 1 m over the ground; tilt and zoom slow down near it.
- `:684-690` picking: a march along the ray over the ground (every move), then a `Raycaster` against
  buildings and models (once a gesture).
- `:693-699` `repivot`: at the start of a gesture the orbit target moves along the line of sight to
  the ground under the screen centre, so a turn pivots on what is in the middle of the screen.
- `:701-708` zoom about a point: eye and target scale about the point, so it stays under the pointer.
- `:710-716` pan with the range to the grabbed point, so the ground stays under the finger.
- `:777-781` keys: arrows move 40 px, + and - zoom.
- Pixel-art mode: two fingers up or down tilt (`:551`); in the 3D model two fingers pan.

`/home/user/londat/docklands/globe/globe.js:499-560` (the globe mode): one finger drags the ground
(Google Earth style, the grabbed point stays under the finger), right or Shift drag turns and tilts,
two fingers pinch, twist and drag, wheel zooms to the pointer, double click zooms in there, keys:
arrows move, + and - zoom, N north up; momentum from the last 120 ms with a 400 ms time constant.

The Moglob 1.x data folders in `/home/user/moglob/` have no input code.

### Other viewers in this repository

- `lucid/components/lucid-orbit-controls.js:131-240`: one finger orbits, two fingers pinch zoom and
  pan the target by a fixed scale of the distance (the ground does not stay under the fingers).
- `trees/bristol-scene.js:2241-2300`: the strategic map: drag pans, pinch zooms the map height, tap
  selects or orders.
- `magpie/dbdb/splatpack.html:1498-1523`: drag spins, wheel and pinch zoom, idle drift.

### What was missing in Lucid Goose

No way to choose the point to turn around; no two-finger move; zoom went toward the orbit target,
not toward the fingers or the cursor; no twist; no inertia of our own (OrbitControls' damping is by
frame, so it is slower at low frame rates); no tap, double tap or long press; arrows changed the
world, not the view.

## 2. The new navigation

Code: `src/engine/nav-math.js` (the geometry, no DOM; unit tests in `tests/navigation.test.js`) and
`src/navigation.js` (input, picking, the pivot marker, the hint, the card, the help). Hook: one call
in `src/main.js` (`installNavigation`). OrbitControls stays as the holder of camera, target and
limits (other modules read `controls.target`), but its own input is disconnected.

### Gestures

The current definition for all views (this app and the figure pages) is the [camera-gestures skill](../skills/camera-gestures/SKILL.md). The limits and speeds are in `src/engine/nav-rules.js`.

| Input | Action |
|---|---|
| One finger drag / left mouse drag | Orbit around the pivot (turn and tilt). |
| Two finger drag (any direction) | Pan: the camera moves over the ground, in the plane of the ground; the point under the fingers stays under the fingers. |
| Pinch | Zoom toward the point between the fingers (that point stays under the fingers). |
| Two finger twist | Turn the heading around the point between the fingers. |
| Tap on the world | Set the pivot to the picked 3D point; a small ring shows for 0.7 s (no text). |
| Double tap / double click | Fly gently to the point (0.8 s; a jump with reduced motion). |
| Long press (0.55 s, still) | A small card: what is there (`features_at` in Docklands and Moglob; the object's name elsewhere). |
| Right drag, Shift drag or Ctrl drag | Pan (as two fingers). |
| Wheel (mouse) | Zoom to the cursor. |
| Trackpad pinch (Ctrl + wheel in Chrome, Edge, Firefox; gesture events in Safari) | Zoom to the cursor (Safari: and twist). |
| Trackpad two-finger scroll | Pan (as two fingers on a touch screen). |
| Arrows (with the view focused: click it or Tab to it) or W A S D | Move forward, back and sideways over the ground. |
| Q / E | Turn left / right around the pivot. |
| + / - | Zoom in / out toward the centre. |
| Escape | Stop motion, leave the view (the arrows then change worlds again). |

**Parallel two-finger vertical drags pan; they do not tilt.** Why: the owner asked for "two finger
swipes for moving around"; one finger already tilts (vertical drag), so a second way to tilt adds
nothing; and a tilt mode needs a classifier at the start of each two-finger gesture (Google Maps'
"fingers side by side and moving up together"), which misreads a pan that starts vertical. Moglob's
3D page made the same choice (`main.js:549`); only its pixel-art mode tilts with two fingers.

Mouse wheel or trackpad: a `wheel` event with `ctrlKey` is a pinch; with `deltaMode` lines or pages,
or whole notches (multiples of 100 or 120, or of 4.000244 on macOS), it is a mouse wheel; else
(fractional or small deltas, or any `deltaX`) it is a trackpad scroll. The kind holds for one scroll
session (until 250 ms without a wheel event).

### Two-finger slide: north, south, east, west (owner, 2026-12-15)

Owner, verbatim: "Two fingers should slide map nsew". Three changes in `src/navigation.js`:

1. **A slide stays a slide.** Real fingers that move together also change their gap and angle a
   little. Before, each small change was applied as zoom and twist, so a slide also turned and
   zoomed the map. Now pinch zoom starts only when the gap changes by more than 12 % (`NAV.PINCH_ON`,
   ln ratio 0.12), and twist starts only when the line between the fingers turns by more than
   0.22 rad, 12.6 degrees (`NAV.TWIST_ON`). When one starts, it applies the full change from the
   start of the gesture, so a pinch or a twist keeps its full amount.
2. **A slide lets go of a followed character.** In the street views (`#london`, `#crumble`, `#fox`,
   `#moglob?view=street`) the camera follows a character, and before this change two fingers could
   not move the map there. Now a slide of more than 24 px (`NAV.RELEASE_PX`) without a pinch or a
   twist sets `player.followHeld`: the follow camera stops, and the map slides as in any other view.
   The home button (`player.home()`) and a change of world follow the character again.
3. **The reach of one pan is fixed at the start of the gesture.** Near the horizon a pan is bounded
   by a reach. Before, the reach came from the current eye (4 times the distance to the grabbed
   point, at least 50 m). From a street-level eye with a point grabbed 0.55 units away, each step
   made the next reach larger, and one slide moved the eye 28 km (measured in `#crumble`). Now the
   reach is taken once when the point is grabbed: 4 times the distance, or 40 times the eye's height
   over the point, up to 50 m (`reachFor`).

Checks added to `scripts/navigation-browser.mjs`: "an uneven two-finger slide does not zoom or turn"
(fingers that move 110 px together while their gap goes from 90 to 86 px and their line turns
0.06 rad: no zoom, no twist, heading change below 0.01 rad), and in a follow world "two-finger slide
lets go of the followed character and moves the map" (the grabbed point moves up with the fingers,
and the eye moves less than 20 times its distance to that point). From the street-level eye of
`#crumble` the reach limit holds the grabbed point 52 px short of the fingers: the slide moved the eye
2.85 units, where it moved 28 km before. Results 2026-12-15: 86 of 87 browser checks passed before
this test change (the one failure was this 30 px rule in `#crumble`); unit tests 750 pass, 0 fail.

### The pivot

- The pivot is a real 3D point: a ray from the eye through the pixel, against (1) the visible meshes
  of the world (three.js `Raycaster`; SDF meshes answer with sphere tracing), and (2) the ground:
  `world.groundAt` where the world has it (Moglob), the osculating sphere of the body in globe worlds
  (Moglob from orbit, Drift City), else the plane `y = view.ground`. The nearer hit wins.
- Why a CPU ray and not the depth buffer: the WebGPU depth is reversed-Z float in a texture under a
  floating origin; a read-back is asynchronous (one or two frames late, a copy to a mapped buffer per
  pick) and the WebGL2 fallback has another path. The ray answers in the gesture, at once, the same
  in both back ends, and gives the object as well as the point.
- A tapped pivot holds while it is on the screen. If it goes off the screen (after a pan or a fly),
  the next orbit pivots on the point under the screen centre when that point is nearer than the
  orbit target (as Moglob's `repivot`), else on the orbit target. An object viewer (`view.free` in a
  world with no globe: imported models, donkey, frontier) orbits its target and has no ground limit.
  Moglob and Drift City also set `free`, but there it means "the globe camera sets the tilt limit".
- Cost of a pick (headless, paused, `#rig`, 37 meshes, 224,000 triangles, one SDF mesh): about 0.1
  ms for the ground alone, 11 to 32 ms with the triangle meshes, 60 to 180 ms with the SDF mesh's
  sphere tracing. So the picks at the start of a drag, pinch, wheel or key skip meshes with their own
  `raycast` (SDF); a tap, double tap and long press use every mesh. Picks run once a gesture, not on
  every move (as Moglob).
- The ring shows only while you orbit (and briefly after a tap). It follows the pivot on the screen.
- Orbit never takes the eye under the ground: the pitch is limited by OrbitControls' polar limits
  (which the player and the globe camera set) and by a clearance over `groundAt`; the move stops at
  the last safe fraction (bisection, as Moglob's `navGuard`).
- OrbitControls clamps the polar angle about `camera.up`, which on a globe is the normal under the
  orbit target, not under the pivot. The pitch therefore stops (bisection) where that clamp would
  act; otherwise the clamp moved the eye and the pivot drifted (found by the headless test at 2,000
  km: 1.9 % of the range in one drag).
- On a globe (Moglob, Drift City): "up" is the ellipsoid normal under the pivot, so an orbit turns
  around the picked point on the curved ground. A pan grabs a sphere through the grabbed point
  (centre: the body's osculating centre) and turns the eye and target about the body's centre, so
  from orbit a drag rotates the globe and near the ground it is the same as the plane pan.

### Long press on a character (2026-12-15)

Owner, 2026-12-15: "Long press ape gives a card for a nearby building, consistently" (phone, the default
`#moglob` view where Crumble walks the street). So the Anatomy button never showed for Crumble.

Cause: the pick saw only `Mesh` objects (`meshHit`). Crumble, Bramble, the jellyfish, the crowd's near and mid
people, the Parkie units and the live cabs are fields that the GPU draws (`field-actors.js`): an `Object3D`
with a compiled `program`, or a fleet (`field-fleet.js`) with one world matrix an instance. None of them is a
`Mesh`, so the ray went through them to the building behind. (`sdf.js`'s `raycast` is for the older `createSDF`
mesh; it was not used by any of these.)

The fix (`src/engine/field-pick.js`, used by `navigation.js` `pickAt` and `holdPick`):

- **Targets** are what the renderer draws now: `fieldTargets(scene, camera)` walks the scene as
  `field-actors.js` does (visible up the chain, on the camera's layers, a program with visible regions; a
  fleet's instances up to its count).
- **Posed**: the CPU program is the one the owner poses every frame (`program.update`, `setChannels`), so the
  hit is the shape on the screen, not a rest pose.
- **Broad test**: the ray against each visible region's box in the field's own frame (grown by the
  tolerance); fields nearest first; a field whose box starts past the best hit is not marched.
- **Narrow test**: `marchRegions`, a sphere trace for a pick: a region is evaluated only while a lower bound of
  its distance (its box, or its last distance less the way since) is under the nearest distance so far, cheap
  regions first, steps of 0.9 of the distance, a tolerance of 1/1000 of the field's box or `px` pixels at that
  range, no normal, `airExit` on one cut region, a time budget (10 ms a call; a field still marching then is a
  miss). The unit test compares the first hit with `intersectField` on 300 random scenes (no surface stepped
  over; a mutation of the step to 2.5 x the distance fails it).
- **Nearer wins**: a field hit replaces the mesh or ground hit when it is nearer, or when the field is in
  water (`userData.fieldWater`) under the flat ground plane (the jellyfish under Greenland Dock's surface).
- **A finger, not a pixel**: a tap uses a 2 px tolerance; a long press that finds no field there takes a field
  within 12 px of the ray (`SLOP`) when it is in front of what the ray meets.
- **A walking character**: the field under the finger when the touch begins is kept (`pressed`); if the ray
  at the long press (0.55 s later) no longer meets a field, the one from the start is used (the camera has not
  moved; it must still be in front of what the ray meets).
- **Names on the card**: a character with anatomy: the anatomy panel's provider name (`cardName`) and the
  Anatomy button. The provider is found up the hit's parent chain, or by `userData.pickOwner` on a fleet
  (Parkie: its `· frame`; the crowd's near fleet: the crowd provider's frame). A thing that names itself at
  every level (`userData.cardName`): "Cab" or "Robotaxi" (`vehicle-sdf.js`, the baked far car too), "Person"
  (`characters/body.js`, every level of the crowd). Other fields: the object's name without its level
  (`Cabs · SDF near` -> `Cabs`). The map's answer (`features_at`) is only for what is not a named thing.
- **Cold code**: the first CPU march of a field compiles its code (10 to 60 ms in one press, measured); the
  navigation marches a ray through each new field while the page is idle, for 20 s after a world opens
  (`warmFields`).

Cost (one ray, the median of 15 at the character, headless Chromium on this container's CPU, after the
warm-up): Crumble 0.2 to 0.3 ms, Parkie 0.1 to 0.2 ms, a near person 0.2 to 0.3 ms, a cab 0.1 to 0.2 ms, the
jellyfish 0.4 to 0.5 ms (its eight tentacles are swept curves: 1.3 ms an evaluation of all of them; the full
`intersectField` march took 120 ms a ray, the first pick march 3 to 8 ms, before the lower bound of the last
distance). A long press is one to three rays. A phone CPU is about 3 to 5 times slower: under the 5 ms target for
every character, estimated, not measured. Single presses here showed 10 to 50 ms spikes with no march at all:
SwiftShader's threads take the CPU from the page; that is why the check uses a median.

Check: `node scripts/pick-characters-browser.mjs [--dist <built app>]` (390 x 844, real touches by CDP): a long
press on Crumble in the default `#moglob` view (he walks; not paused), on a cab (paused; the first one in plain
sight), on Parkie 17, on the nearest person (the camera 2.2 m away so the person is at the near level), on a
building from 900 m (no Anatomy, the map's answer), and on the jellyfish by its placed link. Result on
2026-12-15: all passed: "Crumble, 13 m away, Anatomy", "Cab, 10 m away", "Parkie 17, 9 m away, Anatomy",
"Nearest person, 2 m away, Anatomy", "Credit Suisse, 47 m tall, ...", "Jellyfish, 14 m away, Anatomy".
Unit: `tests/field-pick.test.js` (9 tests). Test hook: `lucidGoose.navigation.fieldsAt(x, y, px)` lists the drawn
field targets and the field hit under a pixel. Re-run after the rebase onto the Drift crowd port: all passed.

Not done: a long press on a crowd person opens the anatomy of the crowd provider's person (the one largest on
the screen), which may not be the person pressed (`characters/body.js` `crowdAnatomy` chooses; not changed
here). Not measured on a phone.

Also found (2026-12-15), a load fault: with `moglob.github.io` unreachable by a network error (offline, or a
blocked host as in this container's proxy), `#moglob` never opened: `window.lucidGoose.world` stayed
`undefined`, with no error on the page. The street's road tiles were fetched with no `catch`
(`worlds/moglob.js`, the road `Promise.all`), so one rejected fetch rejected the world's build. A 404 was
handled; a network error was not. Now a network error is a missing tile, as a 404: the world opens with no
street (no Crumble, no crowd). Reproduced and checked headless (fetches to the host aborted: before, no world
after 100 s; after, the world at 35 s).

### A tap that follows (2026-12-15)

`installNavigation(player, { tapFollow })`: a single tap first asks `tapFollow(hit)`; when it returns true (main.js:
a fox or Crumble in the fox encounter, `world.sparring.followable`), the camera follows that character and the tap
sets no pivot. The long-press card of the same character has a **Follow** button. Every committed gesture adds one
to `controls.personMoves`; a scene camera (cameras.js `followRig`) reads it to know that the person has the camera.

### Sticks, gamepads and held keys (2026-12-15)

Before: Drift City's own page (`#expedition`) took the foafos host's two sticks (finkgame SDK `onSticks`: the
shell's on-screen sticks and a gamepad's, through its input service) to steer its drone; `#titancity` and the other
worlds did not, and the keys here moved in 40 px steps. Now every world has continuous movement from the same input.

Code: `src/engine/nav-drive.js` (no DOM; `tests/nav-drive.test.js`, 9 tests, with a fake foafos host whose stick
messages go through the real finkgame SDK) and the "sticks, gamepads and held keys" block of `src/navigation.js`.
Hooks: `fink-world.js` and `fink-drift.js` register `sdk.onSticks` and call `navigation.setSticks(l, r)` (main.js
passes it in), so the `drift` row (`controls: sticks`) and the `goose` world both take the host's sticks.

| Input | Action |
|---|---|
| Left stick up and down | Forward and back over the ground (the view's forward laid on the ground; looking straight down, the screen's up) |
| Left stick left and right | Slide sideways |
| Right stick left and right | Turn about the point under the screen centre (as Q and E) |
| Right stick up and down | In toward that point and out (as + and -) |
| W A S D, arrows, Q E, + - held | The same; a press shorter than 250 ms is still one step, a held key drives (the browser's key repeat is not used) |

Sources: the host's sticks (levels, sent on change); a gamepad the page reads itself (`navigator.getGamepads`,
standard mapping) only while no host sends sticks (the shell reads the same gamepad and sends it as sticks); held
keys. They add and clamp.

Speeds: over the ground 0.55 of the range to the centre point a second (at least 3 m a second), so a view from
orbit moves as fast on the screen as one from a roof; turn 0.8 rad a second; in and out e^0.6 a second. On a globe
(Moglob, Drift City) the move turns eye and target about the body's centre, so the height over the ground holds.
The ground guard and the lift of the gestures apply.

Comfort rules:

- **Acceleration limit**: a speed rises by at most 2.2 of its top a second (0 to full in 0.45 s) and falls by at most
  4 a second (stops in 0.25 s); a long frame is not a jump (the limit is per second, frames capped at 0.1 s).
- **Reduced motion** (`prefers-reduced-motion`): top speeds halved, and the motion stops at once on release.
- **No motion in XR from this path**: nothing moves while `player.immersive` (the headset's sticks have their own
  path, `engine/world-xr.js`), or while the page is hidden.
- A stick or a held key stops inertia, a double-tap flight and an agent's `go_to` glide (main.js `interrupt`:
  `stop_flight`), as a touch or a key press does. A world's own glide (`#titancity`'s story glide, `titan-city.js`
  `trip`) still wins while it runs.
- Following a character: the sticks turn and go in and out about the character; they do not move it.

Checks (`scripts/navigation-browser.mjs`, 390 x 844, SwiftShader WebGPU, 2026-12-15, `#titancity`, `#london`,
`#fox` and desktop `#london`): a fake gamepad's left stick moves the view forward, the first speed under 0.9 of top
(0.26 and 0.12), and it stops on release; the host's right stick turns (about 1 rad in 1.5 s), its left stick
moves forward; reduced motion holds the speed at 0.5 and stops at once; sticks move nothing with `player.immersive`;
desktop: W held 1.5 s moves 60.8 m after the first step of 15.6 m, then stops. In the shell:
`inklet/finkapp/test/e2e-titancity-shell.mjs` (the on-screen sticks and a gamepad on the shell move `#titancity`).

### The headset's sticks (engine/world-xr.js, 2026-12-15)

- Right stick (all worlds, as before): turn about the orbit target and go in or out. The turn's axis is now the
  scene camera's up (the body's normal on a globe; it was +Y, which tilted the turn in `#titancity` and `#moglob`).
- Left stick (new, all worlds): forward, back and sideways over the ground, by `navigation.xrMove` (the same move and
  rate limits, reduced motion respected). With "Stereo motion: Fixed place": one step a flick (0.8 s of the move)
  behind the blink, no continuous motion. This is what Drift's drone did with its left stick on `#expedition`.
- The XR rig's horizon is the scene camera's up (`rook-xr.js` `followScene`): on a globe the headset's floor lies on
  the ground; in flat worlds nothing changes (up +Y). Test: `tests/rook-xr.test.js`.

### Motion, comfort and other cameras

- Inertia: the release speed of the last 80 ms; decay with a 0.35 s time constant, at most 3 s; slow
  releases get none. Any new touch, click, wheel or key stops it. Reduced motion: no inertia, and a
  double tap jumps (no fly).
- Only the person's camera moves (`player.camera` and `player.controls`). Agent look cameras and
  inset cameras in the registry (`cameras.js`) are not touched. An agent's glide of the person's
  view stops on the first touch (existing rule, `webmcp-world.js:2237`).
- XR: these gestures and the sticks' path do nothing while `player.immersive` (the headset has its own input).
- The Drift City expedition keeps its own input (`world.expedition`).
- Following a character (`personFollows` is not null): **a drag orbits around the character**, pinch
  and wheel zoom, twist turns; pan, tap pivot and double tap are not used, because the follow camera
  moves the target to the character every frame and would undo them. Choice: staying with the
  character is what the person asked for when they chose to follow; "Reset" or the view button
  changes it. The wildlife camera (`wildlife.js:153`) also sets its own range every frame, so a pinch
  there has no effect (the test records this); Crumble's and Squibb's keep the person's range.
- Taps that already mean something keep their meaning: in the dragon scene a tap throws the lure,
  and in the splat studio's pick mode a tap picks a splat; in the clear view a tap brings the
  controls back and also sets the pivot.

### Help

- The first time on a touch screen, a 4 s animated hint (finger dots: one drags, two slide, two
  pinch), no text, then it goes away and is not shown again (`localStorage` `lg-nav-hint`). It takes
  no touches (`pointer-events: none`): the first version caught the person's first drag (found by the
  headless test); any touch now hides it.
- The same help, with words, in the "i" panel (Sources and credits), section "Moving around".
- The canvas is focusable (Tab), with a label that names the keys.

## 3. Tests

- Unit (`tests/navigation.test.js`, 13 tests): pan keeps the grabbed point under the finger (to
  1e-6 px); pan near the horizon stays bounded; zoom keeps the point under the cursor and stops short
  of it; zoom under the minimum orbit distance keeps the view; orbit keeps the pivot and, for a yaw,
  its pixel; polar limits; drag direction; ground guard (bisection, rising moves only from below,
  lift); globe pan; twist turns with the fingers; two-pointer middle; release velocity and trimming;
  decay; wheel kinds.
- Browser (`scripts/navigation-browser.mjs`): headless Chromium (WebGPU on SwiftShader) at 390 x 844
  with touches sent by CDP `Input.dispatchTouchEvent`, each touch with its own `timestamp` (16 ms
  apart, the lift 200 ms after the last move), so a page that draws at 2 frames a second reads the
  gesture as a phone would; `navigation.holdMs` is set to 4 s during drags for the same reason. Then
  at 1000 x 700 with a mouse, wheel and keys.

  `node scripts/navigation-browser.mjs [--dist <built app>] [--worlds moglob,london,titancity,rig,meadow,fox] [--desktop london,rig]`

  Results on 2026-12-15 (all passed, no page errors):

  | World | Checks |
  |---|---|
  | `#moglob?view=aerial` | hint (no text, gone after 4 s); tap pivot hits One Canada Square (`features_at` of the pivot names it); one-finger orbit keeps the range to the tapped pivot (91.35 to 91.35); two-finger pan keeps the point under the fingers (195, 440 wanted, 195, 440 got); pinch 372 to 153 with the point fixed; twist 0.500 rad for 0.5; ground; double tap (range 206 to 93, the point straight ahead); long press card; inertia and stop; no move in XR; from 2,000 km a two-finger drag turns the globe (point under the fingers, altitude 2,079 km kept) and a one-finger drag orbits the picked point (range 212,212 kept) |
  | `#london` | as Moglob without the globe steps; the card: "Open ground or street, Beside Mandarin Street, Near Vetro, 27 m south" |
  | `#titancity` (Drift City on the globe frame) | orbit, pan, pinch, twist, ground, double tap, card, inertia, XR |
  | `#rig`, `#meadow` (the dragon) | as above; in the dragon scene the tap throws the lure, so no pivot and no double tap |
  | `#fox` (following) | orbit about the fox, twist; pan, pinch range and double tap not used |
  | desktop `#london`, `#rig` | wheel zooms to the cursor (the point stays at the cursor pixel); trackpad scroll pans; right drag pans with the point under the cursor; W, left arrow, Q and - move, turn and zoom, and the left arrow does not change the world while the view has focus |

Not verifiable here: the feel on a real phone (speeds, inertia, iOS Chrome's own gesture handling,
whether iOS Chrome delivers two-finger pointer events without first starting a page zoom),
real trackpads (the wheel classifier is a heuristic: a mouse that sends small fractional deltas
reads as a trackpad), Safari's gesture events, and a real headset.
