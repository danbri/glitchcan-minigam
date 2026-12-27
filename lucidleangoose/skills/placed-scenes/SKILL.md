---
name: placed-scenes
description: Place a Lucid Goose scene (lucidleangoose/) at a real place on Earth or on Earth -1 inside the streamed globe world (#moglob), with no scene load. Covers the registry (src/engine/placed-scenes.js - anchor, radius, local look, events, gate, link), the loader (src/worlds/placed.js - the sub-world that lets an existing scene builder run unchanged under an anchor, the governor pool 'placed', the A/B switch), how to add a place, the Earth -1 mirrored body (body=earth-1: Earth's geography with lon negated, the whole scene drawn through one reflection, data not copied), focus (a scene lends its handles to the page), events in links (event=), the cave light (env 6) and fires, the Earth -1 achievements (earth1_* story variables, the dip), the ground and water height traps and the headless check (scripts/placed-browser.mjs). Use this when adding or moving a placed scene, when a placed scene is underground, invisible, dark or in the wrong place, when retiring a separate scene into a place, or when working on Earth -1 links, views and achievements.
---

# Placed scenes in #moglob

## Persistence under physical dependencies · 27 December 2026

An off-screen actor can carry someone. Keep simulation interest independent of the spectator in inhabited regions. Preserve stable IDs, contact history and local transforms while something depends on the actor. See [moving-support.js](../../src/engine/moving-support.js) and [the Thames tests](../../tests/ferry-support.test.js). Refuse eviction while loaded. Physical removal must return affected contacts and invalidate stale samples even if an ID is reused. A visual loop that teleports at the endpoint cannot carry passengers. Test a full circuit while culled.

Match the commitment to the interaction. A distant vessel can follow a coarse continuous journey, a cloud can be procedural, and a carried leaf needs identity. A future network handoff must transfer riders together with the vehicle, preserving relative velocities. The local registry has no persistence across servers or application reloads yet.

## The Heath and two kinds of place knowledge · 21 December 2026

Use [scene-direction](../scene-direction/SKILL.md) and [the current study record](../../docs/people-body/variation.md). Hampstead Heath on Earth −1 is the entry point for new body work. Do not move it back to South Dock. Distinguish the public study, a venue inside the globe and a deployed simulation in a production world.

* A shared place graph can supply real London locations, businesses, opening state, entrances and consistent Tube flow. A fictional equivalent can supply Titan services and equipment. Keep map facts separate from transient geometry and local sensory evidence. An agent may know every business and still have to detect an unexpected step, blocked route, moving seat or person in their path.
* Vary surface height, orientation, friction, edge position and support motion. Use seeds shared by renderer and solver. Reserve unseen combinations for testing. Compare the same seed with a single factor changed before varying everything. Record at least one failure. The current yard has top contacts, two small risers and an operator-moved chair. General side contact, free furniture, grasp and sit transitions remain open.
* Keep the indoor street study distinct from the Titan exterior physics profile. Gravity, gas density, drag, equipment load and mobility constraints affect the motor task. The illustrative exterior assumes 1.352 m/s², 5.3 kg/m³ and 12 kg of equipment. Suit appearance alone is no evidence of a pressure envelope, life support or validated Titan locomotion.

Design and measurements: `docs/multiverse-20261215.md`, sections 0a to 0d.

## Files

- `src/engine/placed-scenes.js` (no DOM): `PLACED` (one record a scene), `placedStates` (the streaming state
  machine), `placedLink`, `eventDue`, `gateOpen`, `lookWeight`, `standInRing`. Unit tests: `tests/placed.test.js`.
- `src/worlds/placed.js`: `CONTENT` (one builder a scene) and `attachPlaced(world, {globe, groundAt, ensureGround,
  governor, sun})`, called once by `src/worlds/moglob.js`. Exposed as `world.moglob.placed` (`states`, `instances`,
  `anchorOf`, `stats()`).
- `scripts/placed-browser.mjs --out docs/img [--part first|one-earth]`: headless check and the phone-size captures
  (about 6 minutes a part).
- `src/engine/story-vars.js`: the page's story variables (gates). `tests/one-earth.test.js`: gates, `vars=`, the
  deranged mind, Stromboli's tiles, the opening and the rock under the ground.
- `src/engine/earth-mirror.js`: the Earth -1 achievements and the dip. `tests/earth-mirror.test.js`.

## Anchors: four kinds

- `on: 'water'` (the water surface, `globe.seaY`), `on: 'ground'` (the terrain under the anchor, again as finer
  tiles arrive), `on: <number>` (frame metres, above ODN at the frame origin: only near London), `on: 'alt'` with
  `alt_m` (metres above the geoid at lon, lat, as a full point: the only one that is right far from London).
- `frame: 'docklands'`: content authored in the Docklands frame itself (world units, as the London world draws it:
  Rookstorm's roofs). The group matrix is the identity; lon, lat are only for the distance, the map and the link,
  and `point` (frame metres) makes the link frame the roof, not the street under it.

## Add a place

1. A record in `PLACED`: anchor (lon, lat from open data, with the source in a comment; `on: 'water'` or `'ground'`;
   heading of the content's +x from true north), `radius_m {enter, leave}` (leave > enter), `look`, `events`,
   `view` (the link's range, heading, pitch), `site`.
2. A builder in `CONTENT` that takes a sub-world. Reuse the scene's own builder; if it adds a backdrop that is wrong
   on Earth (a far horizon, a floor, its own sky), add an option to leave it out (as `sparClearing({backdrop})`), do
   not copy the builder.
3. An estimate of its bytes in `ESTIMATE` (measure with `geometryBytes` once, round up).
4. The site in `src/multiverse.js` `SITES`; the map and `list_places` take the place from `PLACED`.
5. A test for the link and the state machine; run the browser check.

## Gates and story variables

- A gate is `{ var }` (truthy) or `{ var, equals }`. The page's story variables are one store
  (`src/engine/story-vars.js`), read by the gates, the event triggers and the map (a gated place is not listed
  while its gate is shut). Writers: the `set_story_var` tool (`get_story_vars` reads), `vars=<name>:<value>` in a
  deep link (booleans and numbers; applied before the camera, so the gate holds on arrival), and a FINK story's
  `variable-changed` through the world's guest adapter (`src/fink-world.js`; the story-game-sync skill, "Lucid
  Goose as a world"). `get_view` `share_url` carries
  the variables. A changed variable re-runs the stream at once (a still view does not stream again by itself).
- A gate is a story device, not access control: anyone with a `vars=` link sees the place.
- A content builder that needs a host-world hook (Rookstorm's flocks are drawn from `world.rooks` by
  `gpu-rooks.js`) returns `visible(on)`; the loader calls it on show, hide, free and the A/B switch. The rook pass
  draws only while `world.rooks` is set (`gpu-world.js`).

## Places far from London (Stromboli)

- Height tiles: londat's world base has none there. `scripts/build-dem-region.mjs <region>` builds a region in
  the same format from the same source (Copernicus GLO-90 COGs on AWS, overview 2 for levels 7 to 10, the full
  grid for 11 and 12, box means into 35 x 35 Int16) into `public/terrain/<region>/`; `REGION_BASES` and
  `mergeWorldBases` (terrain-dem.js) join it to the world base. Stromboli: 16 tiles, 39 kB, 11 s to build, one
  GLO-90 cell at full resolution. The fetch needs the `geotiff` package (`GEOTIFF=<path>` if not installed here).
- Heights there: use `on: 'alt'`. `groundAt(x, z)` walks along the frame's y, which leans 16 degrees from the
  local up at 1,800 km: a ground anchor at 750 m would land about 215 m sideways.
- Below the ground: the terrain takes `openings` (geodetic discs; no triangle with a corner inside; only in
  patches of `min_level` 12 or finer, else a coarse cell opens far more than the disc). The cave is a field scene
  (`scripts/fields/hearth.mjs`): a shell and a collar of rock with the chamber, the shaft and a crater cut out.
  The rock must stay under the ground round the opening, or it pokes out of the slope: `tests/one-earth.test.js`
  checks it against the GLO-90 tiles. A cut-away (the compositor's below-ground layer) was not chosen: it is not on master,
  and a cave can be walked into and lit from within.

## Earth -1 content

- Earth -1 shows Earth's data through a mirror, so a thing at Canary Wharf is the same object on both. A unit
  that differs by body takes `bodies[body]` (parkie.js `setBody`, called by `world.setBody`): the deranged Parkie
  is the rank's unit 17 with other parameters (wear 0.6, dents 1.6, the baton) and the mind's `temper: 'deranged'`,
  compiled and baked once on the first visit (156 ms in Node), then kept.
- **Deferred for ever at a full vertex cap.** The streamed tiles refine until the vertex cap, and the governor's
  `room()` asks for vertex headroom, so in a long session the fox fight and Squibb's home stayed `deferred`. The
  placed pool now has a `reserve` (vertices of the scenes that are loading, shown or deferred: `VERTS` in
  `placed.js`); inside its own reserve a pool may always add, and the other pools leave that room.
- **Fields on Earth -1 need the mirrored winding.** Earth -1 negates the projection's x, which turns every
  proxy's winding round. The field renderer took `flipped` from the object's matrix only, and fleets were never
  flipped, so on Earth -1 the cabs dissolved into dither and the rank's Parkie was not drawn at all (fixed
  2026-12-15: `fieldActors` in `field-gpu.js` XORs the view's mirror, `pe[0] * pe[5] < 0`, and `fieldDrawMany` has
  a reflected pipeline). Do not test the mirror with the projection's determinant: a perspective projection's is
  negative unmirrored. Look at an Earth -1 capture beside the Earth one for every new field content.
- **A link with no `body=` is on Earth.** Share links omit `body=earth`, so `applyShare` crosses back from
  Earth -1 when a link names a position and no body. Before that fix, Stromboli's place link opened on Earth -1
  put the camera at the mirrored spot (Earth 15.2 W, in the Atlantic) and the scene never loaded: the browser
  check showed the hearth 2,612 km away and the camera 1,834 km from London.

## Which Earth a scene is on (section 0h, accepted by the owner 2026-12-16: "Which earth- sure")

- Earth 1: the whale, the jellyfish, the fox fight. Earth -1: the wizard battle, the rooftop stand, Squibb's home of
  fire. Both: the patrol (`bodies: ['earth', 'earth-1']`; its link and `#patrol` stay on Earth 1, the testbed).
- Anchors stay in Earth's data frame for every body. `placedAt(p, body)` gives the body's own lon (Earth -1: negated);
  `placedOn(p, body)` says if a scene is on a body; `placedBodies(p)` lists them.
- **The loader must read the body.** Until 2026-12-16 `placed.js` `update` measured distances in data space and
  ignored `body`, so every scene showed on both Earths (Earth -1 draws the same data). Now a scene not on
  `world.body` gets the distance Infinity: it never loads there and a crossing frees it.
- **An Earth -1 link cannot use `point=`.** A frame point is Earth's frame; on mirrored Earth -1 go_to puts the
  target at that point in the reflected scene, the mirror image of a place 2.7 km away at Canary Wharf.
  `placedLink(p, { body: 'earth-1' })` gives lon (negated), lat and `height=` (the roof), the heading as 360 - h,
  and `body=earth-1`. To convert an old `point=` link: `globeFrame(localFrame(DOCKLANDS)).geodetic(point)` and
  `.altitude(point)`.
- **The ground under an Earth -1 point is read at Earth's lon.** `groundUnder` (webmcp-world.js) read the height
  tile at the lon it was given; on Earth -1 at Stromboli that is the Atlantic, so the target was 730 m under the
  terrace. It now negates the lon while `world.mirror.on`.
- A link with `body=earth-1` starts the minute of glitch (`setBody` sets `earth1Since`), as a crossing does.
- The map (`multiversePlaces`) lists a row per body; an Earth -1 row takes the site `<site>-1` (`canary-wharf-1`,
  `stromboli-1`) and the id `placed/<id>@earth-1` when it is not the scene's own body.
- Not solved: the terrain `openings` are shared data, so Squibb's shaft is open on Earth 1's Stromboli too, with no
  cave under it. Body-dependent openings need terrain.js to rebuild those patches on a crossing.

## Traps (each one cost a run)

- **Underground on arrival.** `go_to` used to put the target at 4 m: right in the Docklands, 108 m under Hampstead.
  `groundUnder` (webmcp-world.js) loads the height tile first and reads the ground; the tile fetch can fail at
  first, so it retries. A placed scene on `ground` is anchored again every 30 updates, because a finer tile can
  arrive after the scene is built.
- **Water height.** Use `globe.seaY(x, z)`, the surface the water pass draws (curved with the Earth), not 0. The real
  water level of Greenland Dock relative to OD is not in the data (londat records it as searched, not found).
- **Top-level ids.** A placed scene's objects live in the sub-world's group, so they do not collide with the
  host's ids; keep it so. The water reads the placed whale through `world.waterWhale` (its frame), not an id.
- **Black or olive captures.** The sky, the water mirror and the height tiles take 10 to 35 s to arrive in SwiftShader.
  Wait (`settle`) before a shot. To catch a moment (the breach), pause the page clock while it happens.
- **A still view does not re-run the stream.** Anything that must change at once (the Earth -1 projection) is applied
  where it is set (`world.setBody`), not only in `stream.update`.
- **Scratch builds are shared.** Other sessions write into the same scratch folder: a build named `dist-after`
  was replaced by another session's build between the build and the bench, and the first "after" numbers measured
  someone else's code. Give scratch builds and bench folders unique names, and check a marker string in the built
  assets (`grep -l onFocus <dist>/assets/*.js`) before you measure.
- **The labels follow the focus, and nothing else writes them while a scene is in focus** (2026-12-15). The
  underwater jellyfish capture said "Crumble" with the whale's chapter "Breach": `updateViewButton` (main.js) ran
  after any tool call (`set_time`) and wrote the world's first character (Moglob has Crumble) into the title, and
  `placedFocus` did not clear `#place` when the focus moved from the whale to the jellyfish. Now one pure function,
  `placedLabels(focus, base)` (placed-scenes.js), gives title, sequence and place for the focus (name, its place,
  empty chapter) or the host's own labels (`world.placedBase`, read once), and every writer asks it. A probe that
  sets a `textContent` setter on `h1`, `#sequence`, `#place` and records the stack of each write finds the writer
  in one run (scratch `probe-label.mjs` style). Test: tests/placed.test.js "Placed scene labels".
- **The labels come from what is under the eye, not only from the focus** (2026-12-15, second fix). Above
  Stromboli with no scene in focus the labels still said "Crumble", "Canary Wharf", "Patrol": the focus-only rule
  fell back to the world's base labels, which are the street character's wherever the eye is. Now
  `eyeLabels({ focus, eye, home, sites, shown, ... })` (placed-scenes.js) decides, in this order: the focus; a
  shown or loading scene within its `label_m` (default `focus_m`; the wizard battle has `label_m` 150 and no
  focus, Squibb's home `label_m` 500 because its link's eye is 420 m from the cave floor); the home labels
  (Crumble's street: 1.5 km round Canary Wharf, below 150 m above the ellipsoid); the nearest `SITES` entry
  within max(2 km, 2 x height) of the point under the eye; else the world and the body ("Moglob", "Earth").
  `showLabels(world)` in main.js is the one writer in a globe world; it runs each frame and writes only when the
  labels change, so the live labels of the focused scene (whale chapter, fox move) stay. Characters write into
  `world.labelHome.labels`, never into the page. Checks: tests/placed.test.js "Labels under the eye",
  `node scripts/labels-browser.mjs` (the write probe as a check: every write must come from `showLabels` or the
  focused scene's live label; every PLACED link; mid Atlantic, Alps, orbit, Earth -1).
- **`go_to {link}` with `#moglob?view=street` did not move the view** in the probe (the reply's route was the old
  aerial one), so a street check through it tests the old view. Load the page with the street hash.
- **A placed scene's anatomy lives on its sub-world** (`sub.anatomy`, `registerAnatomy(sub, …)`); the panel merges
  the focused scene's providers with the host's. Step the character with `inside.clock.scale(dt)` so the panel's
  pause, step and rate work, and dispose the provider in the scene's cleanup.
- **Share keys.** Add a key to `readShare` only when present (`...(x ? {x} : {})`); a `null` field breaks the share
  round-trip test in tests/controls.test.js.

## Earth -1

`body=earth-1` in a link, `go_to {body}`, `list_places {body: "earth-1"}`. Earth -1 is Earth's geography with the
longitude negated, at every scale (owner, 2026-12-16: "flying 'east' first ireland then you see atlantic, and when
you fly over Mediterranean the Italy boot looks backwards"). Built as one reflection of the whole Moglob scene
(`bodyMirror` in earth-mirror.js, the scene's matrix, `world.mirror` in moglob.js); the camera, controls, compass and
sun are not mirrored. The glitch look is the compositor's `earth-1-glitch` look (looks.js `LOOK_RULES`, by body).
Not done: text drawn in the scene reads backwards (the HTML labels do not); BNG output is Earth's.

Lessons (2026-12-16):

- **Do not mirror a camera's projection to make a mirrored world.** The first Earth -1 negated the x row of the
  person's camera projection. The compositor draws the main view with its own `PerspectiveCamera` copy
  (`cameraFor`, compositor-view.js), whose plain `updateProjectionMatrix` drops the patch: the owner saw a familiar UK
  from orbit. Any camera copy, drone, inset or XR eye loses such a patch. Put the reflection in the scene's matrix:
  everything that draws, picks or projects through world matrices is then right.
- **Data space and screen space.** The simulations (crowd, traffic, Crumble, Parkie's mind, placed scenes) and the
  streamers stay in Earth's frame. Whatever reads the eye in that frame must take the reflected eye: Moglob's stream
  update passes a data camera (R times the camera; `userData.real` is the camera on screen) to the streamers, trees,
  placed scenes and traffic; the street crowd calls `world.mirror.toData`; follow cameras that work in data space are
  run there and reflected back. A new system that compares the eye with data positions needs the same, or it sees
  the person 2.7 km away (Canary Wharf is 1.37 km west of the mirror plane).
- **Reflect the camera when the mirror turns**, so the person stays at the same place (a crossing at the rank stays
  at the rank).
- **Winding:** a field fleet's instance matrices carry the scene's reflection; take `flipped` from the fleet
  object's world matrix (field-actors.js), not only from the view.
- **Normals:** the mesh shader (gpu-mesh.js) took normals through the cofactor matrix, which is det(M) times
  M^-T. Under the reflection det is -1, so every normal pointed inward: the lit globe went flat grey and Britain could
  not be seen from 1,000 km (2026-12-16). The shader now multiplies by the sign of the determinant. Any new shader
  that builds a normal matrix from cross products needs the same sign.
- **Checking:** headless captures at 390 x 844 of the globe over Britain (Ireland must be east of Britain), the
  Mediterranean (the boot reversed) and the same after `earth1_righted` (Earth's map). Add `vars=earth1_clear:true` to
  see the land: the glitch look's hue turn makes the land and sea look alike from orbit.

## Earth -1 achievements (story state, not a body property)

Owner, verbatim (2026-12-15): "Re reversed glitchy earth-1 in games we'll want to allow user to flip it back via
achievements".

- Three story variables, each its own step (`EARTH1_STEPS`): `earth1_righted` (no mirror), `earth1_clear` (no
  glitch look: `unless` in the look rule), `earth1_calm` (the rank's Parkie is the cranky unit). Set by
  `set_story_var`, `vars=` and later a FINK verb. Earth -1 stays Earth -1 (places, coordinates, links).
- The world applies `world.earth1`, not the store: a change on Earth -1 is applied once at the darkest point of a
  0.9 s dip (`createDip`, `world.veil` times the finish's exposure). Anything that must follow the state (the
  mirror, the look, the Parkie, picking) reads `world.earth1` or `world.mirror.on`, never the store directly, or it
  flips before the screen is dark.
- **Slow frames.** The dip steps with real time capped at 0.3 s a frame. The first cap (0.1 s) made a dip last 20 s
  in SwiftShader (2 s frames), and the browser check read the old state: wait for `world.earth1` to change, do not
  sleep a fixed time.
- A headset shows the mirror: the reflection is in the scene, not in a projection, so both eyes see it with no eye
  swap (not tried on a headset yet).
- **The glitch ends by itself** (2026-12-16, multiverse doc section 0h): `glitchStrength(t)` (earth-mirror.js) is 1
  for 50 s after `world.earth1Since` (set by `setBody` on each change to Earth -1), eases to 0 by 60 s;
  `compositor-view.js` `finishFor` mixes the glitch with the place's own look (`blendFinish`, two tone curves mixed
  in gpu-finish.js). `earth1_clear` still ends it at once. Reduced motion: tint only, 2 s plus a 4 s ease.
  `compositor.get().glitch` gives the strength now.
- **Headless checks of anything timed: wait for drawn frames, not for the clock.** Under load the software GPU
  presented one frame in 100 s (`player.missedFrames` climbed by 60 a second while `stage.busy`). A screenshot "at
  70 s" showed the frame drawn at 40 s, still glitched, and looked like a timer bug. Count `stage.render` calls and
  wait for the next one after the time you want (gate-probe `gate2.mjs` pattern in the 0h captures).
- **To tap Parkie in a headless check, aim at the drawn unit**: the near fleet's matrix
  (`u.nearObject.fieldFleet.matrices[0]`, root times the unit's matrix). `u.frame` (the anatomy frame) follows the
  unit only while the anatomy panel places it, so by default it is at the root's origin; a tap aimed at it missed
  Parkie by 166 px (2026-12-16).
- **The gateway** (Parkie 17, `world.cross`, the gate `parkie_gate`, the plate that sets `earth1_righted`): the parkie
  skill and section 0h. A crossing and a righting share one dip (`createDip` keys: `'body'`, `'state'`).
- **Kept between visits** (2026-12-16; owner: "Achievements-yes. We should store state in lws pods via foafos.").
  The list is `GOOSE_KEEPS` (story-world.js) = the goose row's `variables.keep`
  (inklet/finkapp/apps/goose.jsonld); story-world.test.js fails if they differ. A new achievement or gate that should
  survive a reload goes on BOTH lists (and on the row's read and write lists, or the shell will not keep it). Places
  and the body (`goose_here`, `goose_body`) are not kept on purpose: a visit starts where its link says.
  - In foafos the page keeps NOTHING: the shell (FoafKeep, packages/foafos/src/keep.mjs) writes
    `apps/goose/kept-state.jsonld` to the person's pod, else its own store, and sets the values back in the story
    (`world.var`) and the world when the story opens the world again. The page is an opaque origin there; any
    `localStorage` call in world mode throws.
  - On its own (top-level) the page keeps them in localStorage (`src/engine/kept-vars.js`, key
    `lucidgoose.kept-state`, the same kept-state document), restores them at boot before any world loads, and shows
    a chip (`src/kept-ui.js`) once something is kept. Clear also removes the kept variables from the page.
  - A headless check of state that needs a world (`set_story_var` refuses "No world is open yet"): wait for
    `window.lucidGoose.world`, not only for `window.lucidGoose.tools` (scripts/kept-browser.mjs).
  - Design and tests: docs/pod-achievements-20261216.md.

## Retiring a separate scene into a place (done for `#arctic`, `#sparring`)

Owner rule: delete the old scene only when the placed one shows what it showed, then redirect its hash.

- **Focus lends, the page's UI stays.** Do not write scene-specific panels for placed scenes. The focused scene lends
  its handles (`lend()` with getters: `whaleRun`, `sparring`, `character`, `dragon`) and `onFocus` tells `main.js`
  (`placedFocus`) to refresh the panels, sound, agent list (`registerActors`) and titles.
- **Cameras:** wrap a scene's follow camera with `frameCamera(group, inner)`; it works in the scene's metres. A
  lent follow camera must let go: `go_to` refused while the whale's camera followed, so the person was stuck at the
  dock. `go_to` now sets `followHeld` when the follow is a placed scene's.
- **Coupled shaders:** a pass that read a top-level world object (`gpu-ocean.js` and `whale`) takes the object's frame
  in its uniforms instead (`whaleFrame`), so any anchor, heading and scale works.
- **Events in links:** chapters and matchups are `manual` events; `event=` asks for them. Requested events fire
  after the triggered ones, or the arrival's own event (`bout`) undoes the link's (`bout-red`): that happened.
- **Redirect:** add the route to `retiredRoute` (placed-scenes.js), with its old query keys mapped to events.
- Browser scripts that opened the old hash keep working through the redirect if they wait for the lent handle
  (`player.world.whaleRun`), not just `window.ready`.

## A place's normal state: the patrol at Canary Wharf (2026-12-15)

Record: `docs/patrol-moglob-20261215.md`. `squibb-patrol` is not an event you visit; it is what Canary Wharf does.

- **A ride is a flag, not a world.** The old `#patrol` made the follow camera the world's identity. Now the lent
  handle has `riding`; `cameras.js` and `player.js` follow only when it is true (`view=squibb` sets it). A placed
  scene that lends a follow camera must not take the camera just because it is near.
- **Two characters, one placed scene.** Squibb's sky route and Crumble's ground route coordinate through small verbs
  (`sortie(x,z)`, `goTo(x,z,label)`, `release()`) and a shared `patrolCommand` (`spot`, `alarm`, `lure`). Agent
  cues call the same verbs, so WebMCP and the buttons cannot drift apart.
- **Yield, do not fight.** Another scene that uses the same characters (the rooftop stand) wins: the patrol checks
  for a placed record id `^rooftop` or a key in `world.patrolYield` every frame and hides its copies.
- **Reuse flight physics through a path sampler.** `sortiePath` steps `flyer.js` ahead of time into the same sample
  objects the keyframed route gives, so the pose, camera and shadow code did not change. The physical flyer could
  not climb back to a 235 m perch by steering at it (it porpoised): a spiral climb round the tower, then a Hermite
  glide for the last 70 m, lands it within 0.05 units.
- **Redirect old query keys to events.** `retiredRoute` handles `#patrol` and `#london?patrol`; `act=` becomes
  `event=squibb-patrol.<act>`. Check `url-keys.js` and the controls doc table together (`tests/url-keys.test.js`).
- **Captures under load.** With a load average near 60, one software-GPU frame took about 25 s and `world.time`
  did not move. Pause, step the world by hand, then wait for N presented frames (`player.afterFrame`) before
  each screenshot (`scripts/patrol-browser.mjs`). A "Waiting for a frame" banner in a picture means no frame came.

## Caves and fire (Squibb's home)

Record with measurements: `docs/squibb-chamber-20261215.md`.

- **Light.** A group with `userData.fieldLight(eye)` (flame, beacon, `opening {position, radius}`, `sun`, world
  units) is drawn with env 6. `caveState` (field-actors.js) moves it into each field's frame: slots 20-27 flame and
  beacon (powers times k squared, k = |det inverse|^(1/3)), 28-30 the opening's centre on the ground, 31 its radius,
  34 the sun's azimuth, 35 the sine of its elevation. materials.js env 6 lets the sky in by the depth under the
  opening and the distance from its axis, and the sun only where the sun ray leaves through the mouth disc. So the
  sun does not light the chamber, and the crater bowl is lit on its sunny side. Do not bring back a flat "ground
  line": it lit the whole cave by day.
- **Emitters.** Lava and embers are emissive.js kinds; `caveRadiance(kind)` gives them in units of the cave's own
  level (`CAVE_NITS`). The scene's channels (`glow`, `ember`) and the light powers take one exposure: 1 in the
  chamber, the world's (`host.emitters.lava` over `caveRadiance('lava')`, capped at 1) outside, a log blend along the
  shaft. Above 1 the tone curve turns the orange throat ring cream-white at night.
- **Embers** are emitters, not lit rock: small radii (0.16 to 0.36 m) and a low `ember` gain. At 0.7 m with a gain
  near 1 they were flat cream discs.
- **Fires:** push a function into `world.fires` while shown; field-gpu draws the first that burns with `gpu-fire.js`
  in the dragon's frame (one a frame). The breath shows as a warm wash over Squibb; `scripts/hearth-browser.mjs`
  waits for `fire >= 0.4` before the shot (the `breathe` event throws a crystal first: 2.5 s is too early).
- **Cost: the rock must be one cut region, with convex cutters.** Inside a cave every pixel is SDF, and the cost was
  march steps a pixel (16 a pixel in the shell: a ray in air inside a cutter only learns the distance to the nearest
  wall, which is small near the floor). `airExit` (field-shader.js, WGSL) jumps a ray straight to the exit of the
  cutter it is in, when the region is a cut and the cutters are ellipsoids or sharp boxes: inside a cutter is air by
  construction (the cut takes a max with each negated cutter). That took the rock from 16 to 2.1 steps a pixel. So:
  make chambers, shafts and bays as ellipsoid or box cutters of one rock region, not as a shell and a collar, not
  as rounded or tapered cutters (no exact exit). There is no GLSL march of field programs: WebGL2 bakes them on
  the CPU (gl-stage.js `bakeOf`); the CPU march `intersectField` (field-sample.js) has a line-for-line copy of
  `airExit`, checked against the WGSL itself by `scripts/air-exit-parity-browser.mjs` (2,200 rays, 0 differ) and by
  tests/air-exit.test.js. Change both copies together; the test reads both sources for the same constants.
  `lean/AirExit.lean` proves the jump skips no surface (exact arithmetic; float rounding and the negative `1e-10`
  guard are the stated gap). A change to the 0.9995 shrink, the stop test or the exits must keep `npm run
  verify:lean` passing. A Lean file that `Main.lean` does not import is not checked by `lake exe renderPlans`:
  AirExit is in the `Render` library and `verify:lean` builds that library first (2026-12-15). With no elan
  toolchain online, put the release tarball's `bin/` first in PATH (docs/lean-build-check-20261214.md).
- **Bounds are not the fix** (the 340 m dome to a shell and a collar saved nothing, 0c). A baked far shell was not
  needed after `airExit`; if it is, bake only the shaft walls beyond about 40 m from the eye and the crater seen
  from more than about 500 m, and keep the chamber, the pool, Squibb and the near walls live.
- **LOD by size:** a field document's `lod.minPixels` skips a region whose bounds cover fewer pixels (from the local
  eye, `tooSmall` in field-gpu.js). The hearth uses 1.5.
- **Crater from above.** Terrain openings only cut patches at `min_level` or finer: at Stromboli the data ends at
  level 12 (cells about 150 m), so a 45 m opening needs forced splits (`fine_level` in the registry, `fineOver` in
  terrain.js, within `FINE_REACH` 2.5 km). A region manifest can carry `cover` (`ground: 'volcanic'`,
  `bare_above_m`): `coverColour` gives dark scoria above that height and ash round each opening, in place of the
  olive of `groundColour`. Refinement siblings past the data are drawn with a grid as coarse as the data (else
  53,000 more vertices on every frame near Stromboli). The rampart (a scoria torus) must stand at least 2 m over the tiles all round, and its
  feet must lie between the opening's radius and the radius plus one fine cell (tests/one-earth.test.js).
- Rock under a slope: fit a ground plane (GLO-90 round the opening is planar within 1 m at 45 m, 3 m at 70 m) and cut
  the rock 10 m under it with a tilted box (6 m showed through at 64 m). Test the rock's top against the tiles all
  round.

## A placed scene's camera the person keeps (the fox encounter, 2026-12-15)

Owner: "Camera position seems beyond our control so after the foxes flee it looks v weird and nothing for us to do."
- **Cause.** `player.updateWorld` calls the lent scene camera's `follow` every frame. A follow that sets the pose
  absolutely takes the camera back after every gesture. OrbitControls' `start` event never fires in the page
  (navigation.js owns the input), so a `manual` flag set on `start` stays false. Do not use it.
- **Fix: `followRig` (cameras.js).** Named views: `frame()` gives an eye and a target in the scene's frame. A view
  frames only until `controls.personMoves` changes (navigation.js `commit`, webmcp-world.js glide). After that, a
  follow view only moves the person's framing with its subject. Choosing a view again frames again. Use this rig for
  the next scene with its own views. Do not write another follow that overrides the person.
- **Eyes stay in the clearing.** An OSM wood (Ken Wood) put trees at 20 m from the glade's middle, inside the
  stand-in wood's `hole_m`. The low eye was in a crown: a pale band, big green blobs, "hard to get orientation".
  Now `hole_m` clears trees of every ring (`placeTrees(..., { clear })`, moglob.js). The views keep their eyes
  within 22 m (`around()` in sparring.js picks the bearing that keeps the distance; a clamped eye ended under him).
- **A parameter of an event.** An event with `param` takes `<id>-<n>` (`eventMatches`, placed-scenes.js):
  `fox-fight.crumble-5`. Keep the default (`crumble`) without the number, so old links stay valid.
- **Seven coats cost 3x.** Seven Gaussian-splat fox coats (5,644 strands each) took the scene from 5 to 15-18 ms a
  72 Hz frame in Node. In the encounter the coats use the quarter count (as Lite does): 9 ms. Profile before you
  multiply characters (`node --cpu-prof`; spar-coat.js `update` and `attach` were first).

## Silver fox 5: scaled bodies, holds, and the pressed character (2026-12-15)

Owner: "Bug in silver fox 5. I couldnt select it to dig into details- it just picks Crumble". Record:
`docs/agent-physics-20261215.md` section 5.
- **A world point into a scaled body's pose.** A pack fox is the sparring fox's field in a group scaled 4 times.
  Every world-metre input to `sparPose` is 4 times too large in that frame. `grabPoint` was the worst: the
  N-animal model set `caught` but never `grabPoint`, so the pose pinned the held foreleg to the default vector, the
  world origin, 10 to 20 m away (a body and a leg drawn many metres long). Divide world offsets by the body's
  `size`, bound a pinned point to the body's reach, and set every field the pose reads in every model that drives
  it (the duel's grapple set it; the melee did not).
- **Clear state on every exit.** `fling()` left `caught = 1` (only a slip cleared it): the bad pose lasted the rest
  of the run. For a state with several exits, test that each one clears it (`tests/fox-pack-anatomy.test.js`).
- **"Only fox 5" is a deterministic run.** Fox 5 was the first fox Crumble held in the default run; any held fox
  did it. Before you look for a per-variant cause (coat, colour, index), log the parts of every animal over a long
  run and see which state comes first.
- **Find a rare state by fast-forward.** In the page, `sub.step(1/60)` 600 times between screenshots reaches 80 s of
  the fight in a minute; the stretched fox showed at 80 s (`scripts/pick-foxes-browser.mjs` runs the fight the
  same way).
- **The pressed character, not the one under the finger at the end.** A long press completes 0.55 s after the touch
  begins; a pack fox runs up to 10 m in that time, and Crumble behind it then is under the finger. Keep the field
  under the finger at the touch's start (2 px first, then the 12 px slop) and use it when the end sees another
  field. A check that only presses still characters does not see this: run the scene on while the finger is down.
- **Every character the person can press needs a provider.** With no anatomy provider a fox's card had no Anatomy
  button, and the toolbar's Anatomy button opened the only provider, Crumble. `registerAnatomy` with the body
  group as `object` (a hit finds it up the parent chain); a skeleton from the pose channels is enough
  (`src/worlds/fox-anatomy.js`). Give it the encounter's name ("Fox 5 · silver").
- **A card under the finger.** The long-press card opens under the finger; Chromium sends the lift to the button
  there as a click. A card button acts only on a press that began on it (or a key).

## A placed scene with its own simulation (the rooftop stand, 2026-12-15)

`rooftop-stand` (One Canada Square's pyramid, 238.8 m apex): Crumble perched, Squibb making attack runs, gulls.
Record: `docs/rooftop-stand-20261215.md`; controllers: the `whole-body` skill.
- **Split the sim from the drawing.** `worlds/rooftop-stand-sim.js` has no three.js and runs in Node tests at 1.2 to
  2.5 ms a 60 Hz step; `worlds/rooftop-stand.js` draws it (Crumble's field skin through `startCrumble`'s `control`
  option, Squibb through `dragon()` with a patrol driver `{ ground: false, flight, step }`, gulls instanced). The
  placed loader gives `tier` (`governor.tier`): the flock is 14, 20 or 30 birds.
- **A driver that is not on the ground.** `dragon()` built its patrol shadow and reactive trees from any patrol; with
  `ground: false` it builds neither. `x && y && f()` gives `false`, not `null`: the call `shadow?.()` then throws
  ("shadow is not a function") and the whole place reads `failed` with no message in the page. Use `x ? f() : null`.
- **Controls through the loader.** Hooks `controls()` and `control(args)`; `attachPlaced` exposes them, and the
  WebMCP tool `control_scene` calls them (start, pause, aggression, gulls note, camera, time of day).
- **Deep-link keys**: `aggression`, `gulls`, `shot` (url-keys.js). The scene reads them through `q.get('key')`
  (the url-keys test finds readers only in that form).
- **Headless frames are slow.** At 390 x 844 on software WebGPU the page drew one frame in 15 to 30 s on a shared CPU.
  Wait for drawn frames (`lucidGoose.timing.channel('page').encode.summary().total`), not for a time, before a
  screenshot; pause the scene and step it by fixed seconds between frames of a strip.
