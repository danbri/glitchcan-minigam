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
- `scripts/placed-browser.mjs --out docs/img`: headless check and the phone-size captures (about 6 minutes).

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
