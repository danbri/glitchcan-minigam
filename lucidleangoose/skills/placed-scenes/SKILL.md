---
name: placed-scenes
description: Place a Lucid Goose scene (lucidleangoose/) at a real place on Earth or on Earth -1 inside the streamed globe world (#moglob), with no scene load. Covers the registry (src/engine/placed-scenes.js - anchor, radius, local look, events, gate, link), the loader (src/worlds/placed.js - the sub-world that lets an existing scene builder run unchanged under an anchor, the governor pool 'placed', the A/B switch), how to add a place, the Earth -1 mirrored body (body=earth-1, a mirrored projection, not mirrored data), the ground and water height traps, the headless check (scripts/placed-browser.mjs) and what the placed versions still lack. Use this when adding or moving a placed scene, when a placed scene is underground, invisible or in the wrong place, or when working on Earth -1 links and views.
---

# Placed scenes in #moglob

Design and measurements: `docs/multiverse-20261215.md`, section 0a.

## Files

- `src/engine/placed-scenes.js` (no DOM): `PLACED` (one record a scene), `placedStates` (the streaming state
  machine), `placedLink`, `eventDue`, `gateOpen`, `lookWeight`, `standInRing`. Unit tests: `tests/placed.test.js`.
- `src/worlds/placed.js`: `CONTENT` (one builder a scene) and `attachPlaced(world, {globe, groundAt, ensureGround,
  governor, sun})`, called once by `src/worlds/moglob.js`. Exposed as `world.moglob.placed` (`states`, `instances`,
  `anchorOf`, `stats()`).
- `scripts/placed-browser.mjs --out docs/img [--part first|one-earth]`: headless check and the phone-size captures
  (about 6 minutes a part).
- `src/engine/story-vars.js`: the page's story variables (gates). `tests/one-earth.test.js`: gates, `vars=`, the
  deranged mind, Stromboli's tiles, the opening and the dome.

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
  deep link (booleans and numbers; applied before the camera, so the gate holds on arrival), and later the FINK
  runner's `variable-changed` through the world's guest adapter (`storyVars.set`). `get_view` `share_url` carries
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
  (`scripts/fields/hearth.mjs`): a rock dome with the chamber and the shaft cut out. The dome must stay under the
  ground at every distance from the shaft, or it pokes out of the slope: `tests/one-earth.test.js` checks it
  against the GLO-90 tiles. A cut-away (the compositor's below-ground layer) was not chosen: it is not on master,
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

## Traps (each one cost a run)

- **Underground on arrival.** `go_to` used to put the target at 4 m: right in the Docklands, 108 m under Hampstead.
  `groundUnder` (webmcp-world.js) loads the height tile first and reads the ground; the tile fetch can fail at
  first, so it retries. A placed scene on `ground` is anchored again every 30 updates, because a finer tile can
  arrive after the scene is built.
- **Water height.** Use `globe.seaY(x, z)`, the surface the water pass draws (curved with the Earth), not 0. The real
  water level of Greenland Dock relative to OD is not in the data (londat records it as searched, not found).
- **Top-level ids.** `gpu-ocean.js` couples to world objects named `whale` and `spray` at the scene origin. A placed
  scene's objects live in the sub-world's group, so they do not collide with those ids; keep it so.
- **Black or olive captures.** The sky, the water mirror and the height tiles take 10 to 35 s to arrive in SwiftShader.
  Wait (`settle`) before a shot. To catch a moment (the breach), pause the page clock while it happens.
- **A still view does not re-run the stream.** Anything that must change at once (the Earth -1 projection) is applied
  where it is set (`world.setBody`), not only in `stream.update`.
- **Share keys.** Add a key to `readShare` only when present (`...(x ? {x} : {})`); a `null` field breaks the share
  round-trip test in tests/controls.test.js.

## Earth -1

`body=earth-1` in a link, `go_to {body}`, `list_places {body: "earth-1"}`. The view of Earth -1 at (lon, lat,
heading h) is Earth seen from (-lon, lat, 360 - h) through a projection with its x row negated (`mirrorView` in
moglob.js). Data is not mirrored or copied; picking works through the inverse projection; orbit and twist turn the
other way (navigation.js reads `camera.userData.mirrored`). Not done: XR eyes, text labels (read backwards), the
glitch look (a compositor preset when compositor.js lands; no one-off look flag).

## What the placed versions still lack

So `#arctic` and `#sparring` stay until these are done (owner rule: delete the old scene only when the placed one
shows what it showed): the whale's water displacement and wake, fjord, buoy, chapters, sound and camera; the foxes'
Anatomy, Live edit and Agent controls, sound, camera and matchup links; a glade floor that follows the slope.
