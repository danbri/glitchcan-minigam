# One navigable multiverse, and deep links into every scene, 2026-12-15

Owner, 2026-12-15: "Can we have all scenes in one navigable multiverse?" and, on deep links: "Deep links into a scene."

Live after the next rebuild of `app/`: the map is
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#multiverse

## 0. Owner direction (2026-12-15): scenes are places in one world, and Earth has a mirror

Owner, verbatim:

> Multiverse
>
> I mean eg we might have realism on earth1 and a mirrored glitchiverse earth-1 where east and west are flipped and
> canary wharf has a derranged parkingbot and fink games ultimately tie it together but the whale scene isn't a
> separate scene load but eg found in london greenland dock and dragon squibb home of fire is deep in an italian
> volcano and fox fight is an event in Hampstead woods and wizard battle is also canary wharf for those ready to see it

What this means for the design (it replaces the "pocket place on a ring" idea of section 2 as the target):

- One continuous world, no scene loads: each scene is content placed at a real location on Earth and streamed in as
  the person arrives, through the same camera, deep link, time and tools.
  - The whale: in Greenland Dock (London).
  - Squibb the dragon's home of fire: deep inside an Italian volcano.
  - The fox fight: an event in Hampstead woods (Hampstead Heath).
  - The wizard battle: at Canary Wharf, shown only to those ready to see it (gated by story progress).
- Earth 1 (realism) and Earth -1, a mirrored "glitchiverse" Earth: east and west flipped (longitude negated), glitchy,
  with a deranged Parkie at Canary Wharf. Both are bodies in the named-CRS registry; a link names which Earth.

**Correction, 2026-12-16: the geography is mirrored, not the view.** Owner, verbatim: "The flip is not what i had in
mind. Simply rotating the scene if i put O2 on rhs of the isle of dogs, zoom out, i get familiar uk. By contrast
imagine a simple threejs scene with a mercator ie equirectangular projected texture. Now imagine flipping that
texture east-west so flying 'east' first ireland then you see atlantic, and when you fly over Mediterranean the Italy
boot looks backwards etc etc."

What was wrong: the first build mirrored the person's camera projection (`mirrorView`). The compositor draws the main
view with its own copy of the camera (`cameraFor` in `src/compositor-view.js`: a new `PerspectiveCamera`, whose
`updateProjectionMatrix` is the plain one), so the mirror was lost whenever the main output had a finish: the camera
stood at the mirrored spot but the picture was Earth's, which reads as a turned map and a familiar UK when zoomed out.
A headless capture of the old build at 1,500 km over Britain on `body=earth-1` was the same picture as Earth's.

Now (built 2026-12-16): Earth -1 is Earth's geography with the longitude negated, for every layer, at every scale.
The whole Moglob scene is drawn through one reflection in the plane of the prime meridian (`bodyMirror` in
`src/engine/earth-mirror.js`; the scene's matrix, `world.mirror` in `src/worlds/moglob.js`): terrain, height tiles,
building cells, roads, trees, traffic, crowds, Parkie, Crumble and the placed scenes. Buildings are real mirror
buildings (their geometry is reflected, and fields whose winding turns over take the reflected pipeline). The data is
not copied: it is streamed as on Earth and reflected when drawn. The camera, the controls, the compass and the sun
are not mirrored: flying east from London on Earth -1 reaches Ireland and then the Atlantic, Italy's boot points the
other way, and zoomed out the UK is not the familiar one. Details and captures: section 0d.
- FINK stories tie the places and both Earths together (the story runner, `# APP:` and the story-game-sync skill): a
  story unlocks events, gates the wizard battle, and moves the person between Earth 1 and Earth -1.
- The map of section 2 stays as an index of these places, not as a list of separate scenes.

## 0a. Placed scenes: a scene is content at a place on a body (design, and the first slice built)

A placed scene is a scene's content set at a real place, streamed in as the person comes near, in the world they are
already in (`#moglob`, the streamed Earth). There is no scene load: the camera, the deep link, the clock, the tools
and the governor stay the same; only the content near the person changes.

### What a placed scene is

One record each (`PLACED` in `src/engine/placed-scenes.js`, no DOM, Node tests run it):

| Part | What it holds | Built |
| --- | --- | --- |
| Content | the scene's own builder (SDF fields, meshes, characters, splats, its sounds), in its own metres, y up | `CONTENT` in `src/worlds/placed.js`: `whale`, `fox-fight` |
| Anchor | `lon`, `lat` (WGS 84, EPSG:4326, on a named body), `on` (`water`: the engine's water surface; `ground`: the terrain; a height), `heading_deg` (the content's +x, clockwise from true north), `scale` | yes |
| Activation radius | `enter` (load and show) and `leave` (free); between them a scene stays, hidden, as an idle item the governor can free | yes |
| Local look | `inner_m`, `outer_m`, a fog colour and a strength: the post-process volume idea. The weight is a smoothstep of the distance | fog tint only (below) |
| Events | `near_m` (and `rearm_m`), `hours` (local mean solar time, may wrap past midnight), `var` (a story variable) | whale `breach` at 150 m; fox `bout` at 60 m |
| Gate | a story variable that must hold before the scene loads ("for those ready to see it") | in the state machine and tests; no gated scene built yet |
| Link | `#moglob?view=aerial&lon=&lat=&range=&heading=&pitch=` (and `body=earth-1` on Earth -1) | `placedLink` |

How it runs (`src/worlds/placed.js`, `attachPlaced`, called once by `src/worlds/moglob.js`):

- **Anchor transform.** `globe.point(lon, lat, 0)` gives the anchor in the scene frame (metres, doubles); `y` is
  `globe.seaY(x, z)` on water (the same curved surface the water pass draws) or `groundAt(x, z)` on ground (after the
  height tile is loaded, and again twice a second while finer tiles arrive). The basis is the ellipsoid's east, north
  and up at lon, lat (`globe.tangentAt`), turned by the heading, times the world scale (0.1 world units a metre). The
  floating origin and the globe camera need nothing new: the anchor is an ordinary object in the frame.
- **The content's own builder, unchanged.** A sub-world (`subWorld`) gives the builder what a world gives it: `add`,
  `animate`, `cleanup`, `scene` (the anchor group), `revision`, `character`. So the whale and the fox fight use their
  existing code (`createWhale`, `createWhaleRun`, `createSpray`, `createWhalePlume`; `sparring` and `sparClearing`)
  with no copy. The sub-world has its own clock (from activation) and is freed whole (geometry, materials, textures,
  its cleanups).
- **Streaming under the governor.** The state machine (`placedStates`): `away` → `loading` (only if the governor's
  pool `placed` has `room()` for an estimate: whale 6 MB, fox fight 12 MB; else `deferred` until it has) → `active`
  (shown, stepped) ↔ `kept` (past `enter`, before `leave`: hidden, not stepped, offered to the governor as an idle
  item) → `away` (freed past `leave`, or by the governor). The bytes are measured after the build (`geometryBytes`)
  and reported to the pool. A distance test per scene per frame is the whole cost when nothing is near.
- **Local look.** The fog colour moves towards the scene's colour by the weight (whale: a cold dock blue within
  60 to 450 m; fox fight: a woodland green within 25 to 160 m). The base colour is taken again whenever no scene
  weighs in, so a look change (set_time, Night) is kept. Next: the compositor's finish node (another agent's
  `src/engine/compositor.js`, not on master yet; docs/compositor-20261215.md) takes the volume weight and a grade,
  so a place can change exposure, grade and post passes, not only fog.
- **Events.** An event fires once when its triggers hold and is armed again when the person goes past `rearm_m`.
  The whale breaches when a person comes within 150 m (its circuit seeks the Breach chapter); the foxes start a bout
  within 60 m (`setMatch('wild')`, the 9.5 kg and 4.2 kg pair with both coats).
- **Measurement switch.** `placed` (src/engine/ab-toggles.js; bench only, no UI): A draws and steps no placed scene,
  B does as the page does.

### The places

| Scene | Place | Anchor and source | State |
| --- | --- | --- | --- |
| The whale (Whale Sound's humpback) | Greenland Dock, London SE16 | 51.49499 N, 0.03756 W: the centroid of OSM way 259674282 (waterway=dock, Wikidata Q1544727), from londat `cwplans/feeds/river/osm-river.json`. Heading 110 degrees: the dock's long axis, towards the South Dock lock (OSM way 411108591, 51.49409 N 0.03349 W). On the water | built |
| The fox fight (Rivals) | Ken Wood, Hampstead Heath | 51.5733 N, 0.1645 W, about 250 m north-east of Kenwood House (OSM way 24653374, 51.57144 N 0.16752 W, from the Moglob London features in londat). **Approximate**: no OSM woods for Hampstead in this checkout (below). On the ground | built |
| Squibb's home of fire | Stromboli, deep inside the volcano | 38.7937 N, 15.211 E (approximate: chosen on the GLO-90 tiles, not from OSM), the chamber floor 520 m above sea level, about 200 m under the crater terrace (about 750 m). Section 0b | built |
| The wizard battle (Rookstorm: Frost and Ember on the roofs of Bank East) | Canary Wharf | the duel's roofs in the Docklands model (frame point -35.45, 157.8, 257.35 m: the Bank East roofs, 51.502598 N 0.020109 W); gate `ready_for_wizards`. Section 0b | built |
| A deranged Parkie | Canary Wharf on Earth -1 (0.0195 E there) | Parkie (another agent: docs/parkie-20261215.md, `parkie-mind.js`) with a deranged temperament, at the cab rank of Earth -1 (51.504534 N, 0.019650 E there). Section 0b | built |

**Data at Hampstead (checked 2026-12-15).** Moglob building cells cover all of Great Britain (`public/moglob/cells.json`:
129 level-8 cells; 8-255-201 holds London with 1,788,707 buildings, and the local Moglob clone has it), so Hampstead's
buildings stream in. DEM (londat world-base, Copernicus GLO-90): levels 7 to 11 over Hampstead, not 12. OSM green
areas (`public/moglob/greens.json`) cover only the Docklands model box, and the OSM Greater London extract is not in
this checkout (Overpass is not reachable from this container). So the wood round the glade is a stand-in: a green ring
of 170 m (`standInRing`, kind natural=wood, id `stand-in:ken-wood`, the glade left open) added to the greens on load,
which gives illustrative SDF trees of the existing tree layer (`moglob-trees.js`) on the DEM terrain. To replace it:
add Hampstead Heath's OSM woods to greens.json (scripts/build-greens.mjs, from a London extract that covers it).

**Why Stromboli for Squibb's home of fire.** Stromboli has erupted almost without a stop for at least 2,000 years
("the lighthouse of the Mediterranean"): fire at its summit craters is there on any day a person visits, so "home of
fire" is literally true. It is small (12.6 km², one island in the sea), so a few DEM tiles cover it and the engine's
sea-level water surface is right on all sides. Etna is much larger (more tiles, more streaming) and its eruptions come
and go; Vesuvius has been quiet since 1944 and its crater is closed. **Below ground** needed two things (both built on
2026-12-15, section 0b: a Stromboli DEM region, and option (b), the cave with a hole in the terrain):

1. Terrain DEM there. londat world-base has no tiles for Stromboli at any level (checked: levels 7 to 12 hold none;
   its regions are docklands, leon, sarajevo, dublin, berlin, stuttgart, dagstuhl), so the globe shows only the ETOPO
   2022 relief there. A world-base region `stromboli` must be built in londat first. The globe frame itself works
   there: tests/placed.test.js checks that a point at the summit, 1,800 km from the frame origin, round-trips to the
   millimetre.
2. A way into the ground: (a) the compositor's below-ground layer (`layers` with `under` and a cut; another agent's
   work) shows the home through a cut in the terrain from above; (b) a walkable cave: the terrain leaves a hole in
   the cave's footprint (as `createTerrain` already does for the London extract with `hole`), the cave is an SDF
   (Squibb's Cinder Rift of `#dragon` as the content) whose walls the field renderer draws, and the entrance is on the
   Sciara del Fuoco. Squibb's patrol over Canary Wharf (`#patrol`) is the portal: the dragon flies home.

### Earth -1, the mirrored Earth (built: the body, links, the view)

- **The body.** `BODIES['earth-1']` in `src/engine/crs.js`: Earth's ellipsoid, `mirror_of: 'earth'`. `mirrorOf(body)`
  maps its lon to Earth's (`-lon`) and a heading (`360 - h`).
- **Data mirrored, not copied.** First built as a mirrored camera projection (`mirrorView`); replaced on 2026-12-16
  by a reflection of the whole scene (`world.mirror`, sections 0 and 0d), because the compositor's own copy of the
  camera dropped the mirror and the camera, controls and compass had to be patched to turn the other way.
- **Speaking the body.** `go_to` takes `body` (`earth`, `earth-1`); lon, lat and heading are in that body. `get_view`
  reports `globe.body`, lon and heading in it, and its `share_url` carries `body=earth-1`. `body` is a share key
  (`SHARE_KEYS`, `readShare`, `shareHash`).
- **On the map.** An Earth -1 disc beside Earth (its own colours, a dashed mirror line), the site Canary Wharf,
  Earth -1 (0.0195 E), and `list_places {body: "earth-1"}`.
- **The glitch look.** A look of the compositor's finish node (`earth-1-glitch` in `src/engine/looks.js`
  `LOOK_RULES`, by the compositor work, docs/compositor-20261215.md section 13): the rule takes the body, so no flag
  and no `comp=` key. Since section 0d the story variable `earth1_clear` ends it; since section 0h it also ends by itself 60 s after each crossing.
- **The mirror, the look and the Parkie follow story state** (section 0d): the achievements `earth1_righted`,
  `earth1_clear`, `earth1_calm`.
- **Not yet:** the British National Grid output (`crs: EPSG:27700`) is Earth's; labels drawn as text in the scene
  read backwards (the HTML labels do not). Since 2026-12-16 the sun is not mirrored (it rises in the east) and a
  headset shows the mirror too (section 0d).

### FINK ties them together (design; the sandbox and the runner do not change)

The story-game-sync skill, model C ("a world beside the story"), is the fit: the story plays in the foafos runner;
Lucid Goose is its WORLD, a stage app beside it that never completes.

- **Open the world:** `# WORLD: goose place=greenland-dock` (tag values are plain tokens, so a link with `#` and `?`
  cannot be a value: places are named by id, and the world turns the id into its link with `list_places`).
- **Story to world, per beat** (world tags, sent by the runner as `story-beat`; the runner's `RUNNER_TAGS` do not
  change): `# goose.place: fox-fight` (travel: the world calls `go_to {link}`, a fade, never a flight in XR),
  `# goose.body: earth-1` (cross to the mirrored Earth), `# goose.event: bout` (start an event now),
  `# goose.time: dusk`.
- **Story to world, on change:** the registry row's `variables.read` (`ready_for_wizards`, `earth`, `met_fox`); the
  world gets `variable-changed` and copies them into `world.storyVars`, which the gates and `var` triggers read.
- **World to story:** the row's `variables.write` (`saw_breach`, `fox_winner`, `found_rift`), through the broker
  with `vars:write` on the world's node; an event that fires sets its variable.
- **World moves the story:** only through `reenterScene(scene)` with `story:steer` (spec 5.8), for example when the
  person walks into the gated wizard battle.
- New pieces needed: a registry row for `goose` in `foafos-apps.js` (with its `variables` lists) and a small guest
  adapter in Lucid Goose on the finkgame SDK (`onStoryBeat`, `onVariableChanged`, `setVariable`). Built: section 0e. Every
  world-only clue needs its text route (the skill's fallback rule).

### The placed versions at parity; `#arctic` and `#sparring` retired (section 0c)

The gaps listed here on 2026-12-15 morning (the water's breach and wake, the whale camera, chapters and sound; the
fox panels, camera, matchup links, sound and the flat glade floor) are closed in section 0c, and both old routes are
now redirects. Commits of the first slice: 41b4b186 (the placed scenes, the whale and the fox fight) and a13a8dc1
(Earth -1, this section, the cost A/B).

### Cost (interleaved A/B, software renderer)

`node scripts/bench.mjs --only placed-whale,placed-foxes --ab placed --frames 40 --viewport 390x844` on commit
41b4b186 (results: `bench/2026-12-15-41b4b186-placed-ab.md` and `.json`). The switch `placed` hides and stops all
placed scenes (A) or leaves them as the page has them (B), in blocks of 6 frames with the first 2 of each block
dropped, so A and B have the same camera, tiles and clock. 40 frames a side. Chromium headless shell, WebGPU on
SwiftShader: compare A with B only; the times say nothing about a Quest 3.

| Metric (median) | Whale, A (none) | Whale, B (placed) | B/A | Foxes, A (none) | Foxes, B (placed) | B/A |
| --- | --- | --- | --- | --- | --- | --- |
| Frame (ms) | 3,370 | 3,207 | 0.95 | 2,885 | 5,141 | 1.78 |
| CPU work (ms) | 39.4 | 39.5 | 1.00 | 31.7 | 68.1 | 2.15 |
| GPU scene pass (ms) | 1,892 | 1,951 | 1.03 | 1,928 | 4,082 | 2.12 |
| Draw calls | 82 | 84 | 1.02 | 66 | 92 | 1.39 |
| Vertices | 2,511,243 | 2,681,907 | 1.07 | 1,775,800 | 2,499,708 | 1.41 |

Governor: the pool `placed` holds 1.5 MB (the whale: 1,566,912 bytes of geometry, built in 100 to 430 ms) or
4.1 MB (the fox fight: 4,308,160 bytes, built in 1.0 to 4.3 s). It is a geometry pool, so it is outside the
vertex budget's own counter (`vertices: 0`) but inside the streamed-bytes budget (51 of 300 MB and 43 of 300 MB on
the phone tier at the end of each run). With no placed scene near, the cost is one distance test a scene a frame.

What it says: the whale costs almost nothing here (2 draws, 170,000 vertices: the whale, its spray and plume). The fox
fight doubles the frame on this software renderer: 26 more draws and 724,000 more vertices (the glade of `sparClearing` and the two foxes with their
fur coats; not split further), and the CPU step of the two foxes each frame. Before the fox fight goes to a Quest:
measure the glade and the coats apart, then thin with distance or draw the detail only within the event radius. The field renderer's own pass was not timed apart (the bench reports `gpu fields: –` for these two scenes);
the GPU scene pass includes it.

### Captures (Chromium headless shell, WebGPU on SwiftShader, 390 x 844)

`node scripts/placed-browser.mjs --out docs/img` (15 checks passed on 2026-12-15 on the build of a13a8dc1; the
pictures were made again with the section 0b build, where all 28 checks pass).

| The whale breaches in Greenland Dock | The fox fight in Ken Wood | Ken Wood from 140 m: the stand-in wood |
| --- | --- | --- |
| ![](img/placed-whale-20261215.jpg) | ![](img/placed-foxes-20261215.jpg) | ![](img/placed-ken-wood-20261215.jpg) |

| Canary Wharf on Earth | The same place on Earth -1 | The map with Earth -1 |
| --- | --- | --- |
| ![](img/placed-earth-20261215.jpg) | ![](img/placed-earth-1-20261215.jpg) | ![](img/placed-map-20261215.jpg) |

Links (live after the next rebuild of `app/`):

- The whale: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=-0.03756&lat=51.49499&range=40&heading=200&pitch=10
- The fox fight: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=-0.1645&lat=51.5733&range=7&heading=210&pitch=18
- Canary Wharf on Earth -1: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&body=earth-1&lon=0.0195&lat=51.5049&range=900&heading=110&pitch=25
- The map: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#multiverse

## 0b. One Earth, second slice (2026-12-15): the wizard battle, the deranged Parkie, Squibb's home of fire

Second slice of section 0a. Three more places are built; `#arctic` and `#sparring` stay (list below).

### The wizard battle at Canary Wharf, behind the gate `ready_for_wizards`

- **Registry:** `wizard-battle` in `src/engine/placed-scenes.js`. Its anchor is in the Docklands frame
  (`frame: 'docklands'`, frame point -35.45, 157.8, 257.35 m: the Bank East roofs), because Rookstorm's coordinates
  are already in that frame (the frame of `#london`, `#rookstorm` and `#moglob`, 0.1 world units a metre). So the
  sub-world takes the identity transform and the duel stands on the same roofs as in `#rookstorm`.
- **Content, no copy:** `src/worlds/rookstorm.js` now exports `rookBattle(world, { watch })` (the charms, the
  flocks, the duel, the stage). `#rookstorm` calls it after `london()`; the placed scene calls it in the sub-world
  (`wizardContent`, `src/worlds/placed.js`). The flocks are drawn by `gpu-rooks.js` from the host's `world.rooks`:
  the placed scene sets it while shown and removes it when hidden or freed. The event `clash` (within 250 m, again
  after 600 s) fires a clash.
- **The gate.** A gated place is not loaded, not listed by `list_places` and not drawn on the map while its gate is
  shut; when the gate opens the place streams in where the person is (no camera move), and when it shuts the place
  is freed. Gate values live in one store, `src/engine/story-vars.js` (`storyVars`: booleans, numbers, short text).
  Three ways to set it, none of them a look flag:
  1. **WebMCP:** `set_story_var {name: "ready_for_wizards", value: "true"}` (and `remove: true`); `get_story_vars`
     reads them. `get_view` reports `story_vars`, and its `share_url` carries them.
  2. **A deep link:** the share key `vars=` (booleans and numbers only), for example
     `vars=ready_for_wizards:true`. It is story state in the link, the same kind as `time=`, not a switch of how
     anything looks; a link without it changes nothing. `placedLink(p, { gate: true })` writes it.
  3. **FINK (built, section 0e):** the `goose` row in `foafos-apps.js` lists `ready_for_wizards` in
     `variables.read`; the guest adapter (finkgame SDK) takes `variable-changed` and calls `storyVars.set(name,
     value)`. The story's ink sets the VAR when the person is ready (for example after the Rookstorm chapter); the
     world needs no other change, because the gates already listen to the store.
- Link: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=0.020109&lat=51.502598&height=157.8&body=earth-1&range=80&heading=10&pitch=8&vars=ready_for_wizards:true
- Known limit: `get_view`'s `share_url` gives lon and lat, so reopening it frames the street under the roofs, not
  the roofs; the registry link (`point=`) frames the roofs.

### The deranged Parkie of Earth -1

The same unit at the same rank, with other parameters and another mind mode; no second model. The rank unit carries
`bodies: { 'earth-1': { wear: 0.6, dents: 1.6, tool: 1, temper: 'deranged' } }` (`src/worlds/moglob-cabs.js`).
`world.setBody` in `#moglob` calls `world.parkies.setBody(id)` (`src/worlds/parkie.js`): the variant compiles and
bakes once (156 ms in Node; then 0.03 ms a switch), and the mind changes temper (`parkie-mind.js`, `temper:
'deranged'`): it beckons people, refuses arriving cabs, flip-flops wave and block at passing cabs and holds them,
glitches (the yaw snaps 90 degrees, the look jumps, the lamp stutters, then it hits itself), patrols backwards and
says `DERANGED_LINES`, a third of them reversed. Detail: docs/parkie-20261215.md section 2a.

**Fixed on the way: field content on Earth -1.** The first Earth -1 capture showed no Parkie and the rank's cabs
dissolved into dither. The mirrored projection turns the proxies' winding round, and the field renderer took the
winding from each object's matrix only (fleets never flipped). `fieldActors` in `src/engine/field-gpu.js` now
takes the view's mirror into account, and the instanced pipeline has a reflected variant. This affected every
field on Earth -1 (cabs, Parkie, the placed scenes) since a13a8dc1.

A link with no `body=` is now on Earth: `applyShare` (`src/engine/webmcp-world.js`) crosses back from Earth -1
when a link names a position and no body. Before, a place link opened on Earth -1 went to the mirrored spot (the
browser check found it: Stromboli's link from Earth -1 landed 1,834 km from London in the Atlantic).

- Link: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&body=earth-1&lon=0.019650&lat=51.504534&range=9&heading=60&pitch=14
- The glitch look of Earth -1 is not built: it belongs to the compositor graph, which is not on master
  (2026-12-15: no `src/engine/compositor.js`). When it lands, add a graph preset; do not add a flag.

### Squibb's home of fire, inside Stromboli

**Height data.** `scripts/build-dem-region.mjs` builds a world-base region with the londat method and source:
Copernicus DEM GLO-90 COGs from the public AWS bucket `copernicus-dem-90m` (the bucket londat's
`cwplans/tools/build-world-base.mjs` reads), box means, Int16 35 x 35 tiles, levels 7 to 12 round 15.2135 E 38.7915 N
(radius 40 km at level 7 down to 5 km at level 12). Run on 2026-12-15: 7 GLO-90 cells read, 16 tiles, 39,200 bytes,
11 s; the highest level-12 sample is 869 m (15.21194 E 38.78723 N; I Vancori is 924 m, and a 90 m box mean takes
the top off). Output: `public/terrain/stromboli/` (`base.json` and `dem/`); the raw COGs are cached in
`data/raw/dem-region/` (not committed). Moglob merges the region with the londat bases (`REGION_BASES`,
`mergeWorldBases` in `src/engine/terrain-dem.js`). Licence: free, worldwide, any purpose, including redistribution
of derived products, with the attribution (londat DATA-REGISTER `copernicus-glo90`). Recorded in the sources
registry (`src/engine/sources.js`, `copernicus-glo90`) and docs/sources-and-credits-20261214.md.

**Below ground: an SDF cave with a hole in the terrain (chosen), not a cut-away.** Why:

1. The cut-away needs the compositor's below-ground layer, which is not on master. The cave needs only what is
   there: the field renderer and the terrain.
2. A cave is a place the person goes into (fly down the shaft, stand in the chamber, look at Squibb). A cut-away
   shows the inside from above only, and it cuts every other layer too.
3. It is SDF first (owner rule): the cave is one Lucid field document; nothing is baked.

What is built:

- **The cave:** `scripts/fields/hearth.mjs` writes `public/places/stromboli-hearth.json` (and `.sexpr`): a basalt
  dome 160 m high with a chamber 60 m across cut out of it (`smoothSubtract`), a side bay with a lava pool (emissive),
  a ring of 9 embers, 3 basalt columns and a shaft from the roof to the top of the dome. 17 shapes in 14 regions.
- **The hole:** `createTerrain` takes `openings` (geodetic discs; `src/engine/terrain.js` `patchGeometry`): a
  terrain triangle with a corner inside the disc is not drawn (skirts too) on patches of level 12 and finer
  (`min_level`). The registry row's `opening` (radius 45 m at the anchor) is the shaft's mouth on the crater
  terrace. A test checks that the dome's top is under the ground at every radius, so the rock closes the hole.
- **The anchor:** `on: 'alt'`, 520 m above the geoid (EGM96 from Moglob's `geoidAt`). At 1,800 km from the frame
  origin, the frame's y axis leans about 16 degrees from local up, so "ground along frame y" is wrong there; the
  anchor uses the geodetic altitude and the local tangent frame.
  The same lean put `go_to` targets under the ground there (`groundUnder` read 653 m, about 200 m to one side;
  the terrace is about 735 m): far from the frame origin it now reads `world.groundHeightAt(lon, lat)` (the
  height data plus the geoid, `src/worlds/moglob.js`).
- **Squibb:** the `#dragon` builder runs unchanged in the sub-world (`dragon(sub, squibb)`, no copy), resting by the
  pool; the event `wake` (within 80 m, again after 300 s) makes it look up at the person.
- Links: from above
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=-15.211&lat=38.7937&body=earth-1&range=260&heading=200&pitch=35
  and in the chamber
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=-15.211035&lat=38.793664&height=521.38&body=earth-1&range=14&heading=150&pitch=10

**Fixed on the way: placed scenes that waited for ever.** In a long session (the whole browser check: Greenland
Dock, Ken Wood, Canary Wharf, then Stromboli) the fox fight and Squibb's home stayed `deferred`: the streamed tiles
refine until the vertex cap, and the governor's `room()` asks for vertex headroom. The placed pool now keeps a
vertex reserve for the scenes near the person (`VERTS` in `src/worlds/placed.js`), so the other pools leave room.

### Cost (interleaved A/B, software renderer)

`node scripts/bench.mjs --only placed-wizards,placed-hearth --ab placed --frames 40 --viewport 390x844` on the
working tree over ea43dcb9 (results: `bench/2026-12-15-ea43dcb9-one-earth-ab.md` and `.json`). A: no placed scene;
B: the page as it is; blocks of 6 frames, the first 2 of each block dropped; 40 frames a side. Chromium headless
shell, WebGPU on SwiftShader: compare A with B only; the times say nothing about a Quest 3.

| Metric (median) | Wizards, A | Wizards, B | B/A | Hearth, A | Hearth, B | B/A |
| --- | --- | --- | --- | --- | --- | --- |
| Frame (ms) | 3,344 | 3,632 | 1.09 | 280 | 2,523 | 9.01 |
| CPU work (ms) | 26.9 | 29.1 | 1.08 | 14.0 | 23.3 | 1.66 |
| GPU submission (ms) | 3,204 | 3,297 | 1.03 | 260 | 2,498 | 9.61 |
| GPU scene pass (ms) | 1,952 | 2,053 | 1.05 | 240 | 276 | 1.15 |
| Draw calls | 106 | 131 | 1.24 | 10 | 12 | 1.20 |
| Vertices | 2,929,519 | 2,978,419 | 1.02 | 172,407 | 187,275 | 1.09 |

Build and memory (browser check): the wizard battle builds in 239 ms the first time and 35 ms from a link
(1,034,660 bytes of geometry in the pool 'placed'); Squibb's home builds in 37 to 56 ms and adds no geometry bytes
(the cave and Squibb are fields). Governor at the end: 20 MB and 10 MB streamed of 300 MB (phone tier). Each bench
page logged one 404 (a resource the local copies do not hold; not traced).

What it says: the wizard battle costs about a tenth of the frame at Canary Wharf (25 more draws: the duellists, the
charms and the flocks). Squibb's home is cheap in draws and vertices but costly in the field pass: inside the
chamber every pixel is ray-marched (the cave, Squibb, the embers), so the frame is 9 times A's, where A is an almost
empty view of the terrain. Before a Quest: draw the cave at a lower field resolution, cull the embers by distance,
or give the chamber walls a baked stand-in past 60 m (the dome is not visible from outside: it is under the ground).

### Captures (Chromium headless shell, WebGPU on SwiftShader, 390 x 844)

`node scripts/placed-browser.mjs --out docs/img` (28 checks passed on 2026-12-15, the build of this commit's tree;
the Stromboli picture from 4 km was made with the same build and view by a one-off probe, and the script now takes it).

| The roofs with the gate shut | `ready_for_wizards`: Frost and Ember on the roofs | The rank Parkie on Earth | The same unit on Earth -1 |
| --- | --- | --- | --- |
| ![](img/one-earth-wizards-gate-shut-20261215.jpg) | ![](img/one-earth-wizards-20261215.jpg) | ![](img/one-earth-parkie-earth-20261215.jpg) | ![](img/one-earth-parkie-earth-1-20261215.jpg) |

| Stromboli from 4 km on its GLO-90 tiles | Squibb in the chamber (shaft above, embers round) |
| --- | --- |
| ![](img/one-earth-stromboli-20261215.jpg) | ![](img/one-earth-hearth-20261215.jpg) |

### `#arctic` and `#sparring`: retired (section 0c)

Both are redirects to the placed links since 7b3ee340. Last commit where they opened their own scenes: 536a70d2.

### Real OSM woods for Hampstead Heath: not done (no data)

Checked 2026-12-15: londat's London `features.json` holds 0 areas; the Moglob checkouts hold building cells and
roads only, no landuse or natural polygons for Hampstead. Overpass and Geofabrik are not reachable from this
container. No data was invented: the stand-in ring (section 0a) stays. To do: take Hampstead Heath's natural=wood
polygons from a London OSM extract into `greens.json` (`scripts/build-greens.mjs`).

### Not done, not verified

- The Earth -1 glitch look, the cave light and Squibb's fire: done in sections 0c and 0d.
- XR: the placed scenes were not tried in XR; a headset shows Earth -1 unmirrored (section 0d).
- The deranged mind steps slowly in the software browser (one idle in 15 s); its behaviour is checked in Node
  (`tests/one-earth.test.js`), not in a capture.
- The site's summit position is approximate (chosen on the GLO-90 tiles, not from an OSM natural=volcano node).

## 0c. One Earth, third slice (2026-12-15): the old scenes retired, Squibb's home lit by its own fire

Owner, verbatim: "the whale scene isn't a separate scene load but eg found in london greenland dock and dragon squibb
home of fire is deep in an italian volcano and fox fight is an event in Hampstead woods and wizard battle is also
canary wharf for those ready to see it". And: "We cannot afford a complete graphics pipeline for one sloppy demo
game". So the placed versions became the only versions: one engine, the scenes as content in one world.

### The whale at parity, `#arctic` retired

- **The water takes any placed whale.** `gpu-ocean.js` read a top-level world object named `whale` at the scene's
  origin. Now the uniform block has the whale's frame (`whaleAt`, `whaleAxes`: 152 floats, `whaleFrame(group, data)`),
  and the water's fragment pass maps each point into the whale's own metres: the breach's rings, the wake, the slick
  and the shape under the surface, at any anchor, heading and scale. The normal is tilted by the gradient of the same
  height field. The placed whale sets `world.waterWhale` while it is shown (`whaleContent` in `src/worlds/placed.js`).
- **Focus lends the scene's handles.** The person "is in" a placed scene when it is active and within its `focus_m`
  (whale 160 m, foxes 45 m, Squibb 90 m; 1.25 times that to leave). The focused scene lends its handles to the
  page's world (`lend()`: `whaleRun`, `sparring`, `character`, `dragon`), so the page's panels, chapter buttons,
  sound (`whale-player.js`), agent controls (`registerActors` in `agent-control.js`) and titles work on it with no
  scene load; `onFocus` tells `main.js` (`placedFocus`) to refresh them.
- **The focused scene's camera lets go.** The whale's follow camera made `go_to` refuse ("the camera follows the
  whale"), so the person could not be sent from the dock to Ken Wood (found by `placed-browser.mjs` after the
  retirement). `go_to` on the person's view now releases a placed scene's follow (`followHeld`) and moves.
- **The scene's camera in the anchor's frame.** `frameCamera(group, inner)` runs a scene's own follow camera
  (`whaleCamera(run)`, moved to `whale-run.js`; the foxes' reframing camera) in the anchor's frame: the camera and the
  orbit target go into the scene's metres, the scene's camera moves them, and they come back.
- **Chapters and events in links.** Registry events can be `manual` (fired only when asked: the whale's `breath`,
  `flukes`, `roll`, `pass`, `dive`; the foxes' `bout-stock`, `bout-red`, `bout-silver`, `pick-red`, `pick-silver`;
  Squibb's `breathe`). A link asks for them with `event=<scene>.<event>,...` (`SHARE_KEYS`, `parseEvents`,
  `formatEvents`); `placed.request(id, event)` queues them and they fire when the scene shows, after its own
  triggered events (so `event=fox-fight.bout-red` is not undone by the `bout` the arrival triggers). `get_view`'s
  `share_url` carries the focused scene's state (the foxes' matchup and pick) back as `event=`.
- **Removed:** `src/worlds/arctic.js`, `src/worlds/fjord.js`, the `arctic` preset, the fjord colour (mesh kind 22)
  and the arctic dense water grid in `gpu-ocean.js`. **Last commit with that code: 4b307a68** (before the rebase:
  d7e645f7). **Last commit where `#arctic` opened its own scene: 536a70d2.** The fjord itself is gone: the dock is
  the place. The whale's scene JSON and media are kept.

### The fox fight at parity, `#sparring` retired

- Anatomy, Live edit and Agent controls are the page's panels for any focused scene (not fox-only UI): the arena is
  lent as `sparring` and the picked fox as `character`, and `registerActors` registers the lent actors.
- The matchup and the picked fox are events (`bout-red`, `pick-silver`), so a matchup is a deep link; the spar panel
  writes them into the address (`withEvents`).
- The woodland sound's recordings are declared in the world's Sources while the foxes have been there (`fox-calls`).
- **The glade floor follows the slope.** `sparClearing` takes `lift` (the Heath's ground under each point, from the
  placed loader's `ground(x, z)`): the ring where they fight stays flat, and from 4 m to 12.5 m out the floor blends
  into the terrain (`spar-clearing.js`).
- **Removed:** the `sparring` preset and route, its world entry in the sources and multiverse lists, its branches in
  `main.js`, `spar-panel.js` and the scripts. Last commit where `#sparring` opened its own scene: 536a70d2. The fox
  and glade JSON are kept.
- **The redirect.** `retiredRoute(hash)` (`src/engine/placed-scenes.js`), first in `navigate()`: `#arctic?act=X` opens
  the whale's link with `event=whale.X`; `#sparring?match=M&view=silver` opens the foxes' link with
  `event=fox-fight.bout-M,fox-fight.pick-silver` (`match=wild`: `bout`). The old `sexpr` and `grab` keys are not
  carried: Live and Grapple are one tap in the panel.

Deep links (live after the next rebuild of `app/`):

- The whale rolling: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=-0.03756&lat=51.49499&range=40&heading=200&pitch=10&event=whale.roll
- The red-heavy matchup, Silver picked: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=-0.1645&lat=51.5733&range=7&heading=210&pitch=18&event=fox-fight.bout-red,fox-fight.pick-silver
- The old addresses, now redirects: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#arctic?act=breach and
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#sparring?match=red&view=silver

Browser check (scratch probe, the build of 4b307a68 plus the retirement): `#arctic?act=roll` redirected to the whale's
link with `event=whale.roll`; the whale active (126 to 135 ms to build, 1,923,964 bytes); focus lent `whaleRun` and
the water's whale; the Next button and the scene sound shown. `#sparring?match=red&view=silver` redirected; the
foxes active (4.3 s to build in software, 4,308,160 bytes); match `red`, Silver picked; agents bramble, crumble,
parkie-17, redFox, silverFox; `get_view` gave back `event=fox-fight.bout-red,fox-fight.pick-silver`; no page errors.

| The whale in Greenland Dock: the side roll, the wake rings round it | The fox fight in Ken Wood, the floor on the slope |
| --- | --- |
| ![](img/placed-whale-parity-20261215.jpg) | ![](img/placed-foxes-parity-20261215.jpg) |

### The wizard battle's share link keeps the roof

`get_view`'s `share_url` dropped to the street under the roof: a link names lon and lat, and the view's target
landed on the ground. The share keys now have `height=` (the target's height in metres, written when the target is
more than 15 m above or below the ground reading, `shareFromView`), and `readShare` gives it to `go_to` (`go.height_m`). Checked in the browser
(`scripts/placed-browser.mjs`): the battle's share link carried `height=157.8`, and reopening it gave the same
target height within 4 m.

### Squibb's home: lit by its own fire

- **A cave light model (env 6).** A group can carry its own light (`userData.fieldLight`, a function giving the
  flame, the beacon and the ground line in world units). `field-gpu.js` draws every field under that group with env
  6 (`caveState`: the lights moved into each field's frame, their power scaled to its units), and the field shader's
  env 6 has no sun and no sky under the ground line (a faint warm bounce only); above it the normal light fades back
  in, so the crater rim is lit by the day. The flame is Squibb's mouth (power from the breath), the beacon the lava
  pool.
- **The breath and the embers.** The placed builder lists the dragon's fire in `world.fires`; `field-gpu.js` draws
  the first that burns with the dragon scene's own fire pass (`gpu-fire.js`) in the dragon's frame, as the patrol
  does. The event `breathe` (a link's `event=squibb-hearth.breathe`) throws a crystal in front of Squibb, as `#dragon`'s
  throw does, and the breath follows.
- **Focus.** In the chamber Squibb is the page's character and agent (`lend: { character, dragon }`).
- **The rock.** The 340 m dome is gone (it saved no time in the chamber: see the cost below): a shell round the chamber and a collar from the chamber to 6 m under the
  terrace's ground plane (fitted to the GLO-90 ground: up 0.32 m a metre to the east, down 0.26 m to the north), a
  crater at the top of the shaft and a glowing ring 40 m down its throat, so the terrain's opening shows a crater with
  a glow from above. 23 shapes in 16 regions (`scripts/fields/hearth.mjs`; the test checks the rock's top is under the
  ground all round to 59 m).
- **The summit.** GLO-90's highest level-12 sample is 869 m at 15.21194 E 38.78723 N; I Vancori is 924 m at about
  38.789 N 15.211 E (a 90 m box mean takes the top off: 55 m lower, about 200 m from the published point). The
  opening at 15.211 E 38.7937 N reads 736 m (the crater terrace, NW of the summit), now in the registry as
  `opening.ground_alt_m`.

Browser check (scratch probe on the build of 1fc37886): the scene active at Stromboli; in the chamber the focus lent
Squibb (`character`, `dragon`) and one fire; the event `breathe` gave `Breathing fire`, fire 1.0; no page errors. The
chamber link's `share_url` keeps the depth (`height=522.3`, the target's height in metres, 2 m over the chamber floor; written because the target is more
than 15 m off the ground reading, so the link reopens the chamber, not the terrace):
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=-15.211035&lat=38.793664&height=522.3&body=earth-1&range=14&heading=139&pitch=5&time=day
(the bench link with `point=` works too). Seen at phone size: the rock is a warm dark brown with no daylight, Squibb
is lit from its mouth and the pool. Faults seen: the 9 embers read as flat pale cream discs (their emission
saturates the finish; tone them down), and the two views from above (260 m and 150 m, pitch 70) are one olive
colour in software (no ground image at the terrace and the opening not seen): the crater and the throat's glow from
above are **not verified**. A paused frame captured black in software (as the whale's breach), so the breath has no
capture; its state is checked.

![](img/placed-hearth-cave-light-20261215.jpg)

### Cost of the chamber (interleaved A/B, software renderer)

`node scripts/bench.mjs --dist <build> --only placed-hearth --ab placed --frames 30 --viewport 390x844`, the person in
the chamber 14 m from Squibb (`point=1341292.4,-264329.2,1228331.7`). A: no placed scene; B: the cave and Squibb.
Before: the build of a317cc9c (the 340 m dome, sun light). After: 1fc37886 (shell and collar, env 6, the fire pass
ready). Results: `bench/2026-12-15-hearth-before.md` and `bench/2026-12-15-hearth-after.md`. Chromium headless
shell, WebGPU on SwiftShader, render 195 x 422; the two runs one after the other on the same machine.

| Median (ms) | Before, A | Before, B | Before, B - A | After, A | After, B | After, B - A |
| --- | --- | --- | --- | --- | --- | --- |
| Frame | 286.9 | 2,094.0 | 1,807 | 238.4 | 2,070.7 | 1,832 |
| GPU submission | 256.3 | 1,907.5 | 1,651 | 214.1 | 1,934.8 | 1,721 |
| GPU scene pass (no fields) | 204.4 | 211.1 | 7 | 176.9 | 193.5 | 17 |
| Draws | 13 | 15 | 2 | 12 | 15 | 3 |

**Result: no saving.** The tighter rock did not lower the cave's cost (1,807 against 1,832 ms of frame: within the
noise). In the chamber the fields fill the whole screen and every ray hits rock within a few tens of metres, so the
cost is march steps a pixel, which the rock's outer bounds do not change; the dome's bounds would cost only from
outside, where the terrain hides it. (A first "after" run read 1,019 ms: another session had replaced that scratch
build, so it measured other code; discarded.) Not done: a step cap and a level of detail for the rock; the depth test
against the terrain already applies, but in the chamber nothing is in front of the rock.

**Quest verdict (from this, not measured on a Quest):** not ready. In software the chamber costs about 7 to 9 times
the rest of the frame, all in the field pass. Next steps, in order: a step cap and a coarser surface epsilon for the
rock (large, slow-curving surfaces: fewer steps lose little); the field pass at the Quest tier's lower render scale;
then the chamber's far walls as a baked mesh stand-in (WebGL2 fallback style) with only Squibb, the pool and the near
walls as SDF.

### Squibb's home, fourth pass: the cost, the light and the crater (docs/squibb-chamber-20261215.md)

The next steps above are done or replaced: the rock is one cut region and rays jump through the air of its convex
cutters (`airExit`, field-shader.js), 16 to 2.1 march steps a pixel; the cave light knows the opening and the sun
(the sun stays out of the chamber); lava and embers are emissive.js emitters with one exposure; the crater has a
scoria rampart, a hole cut by refined terrain patches, a glowing throat and a volcanic ground cover. Record,
A/B ratios and captures: https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/squibb-chamber-20261215.md

### The bench's 404

Each Moglob bench page logged one 404: `https://goose.test/londat/docklands/model-layers/proposals.json`. The place
layers read londat on the page's own host (`PROPOSALS` in `src/worlds/index.js`; on the live site that is
danbri.github.io), and the bench served `/londat/` only for danbri.github.io. `scripts/bench.mjs`,
`draw-breakdown.mjs`, `near-ground-browser.mjs` and `sdf-overdraw-browser.mjs` now answer `/londat/` on the page's
host from the londat clone (as `placed-browser.mjs` did). The app is unchanged. Commit a317cc9c.

## 0d. Earth -1's achievements: the mirror, the glitch and Parkie as story state

Owner, verbatim (2026-12-15): "Re reversed glitchy earth-1 in games we'll want to allow user to flip it back via
achievements".

Earth -1 stays Earth -1: its places, its coordinates (lon negated), its links and its Parkie. What a story can earn
back is three steps, each its own story variable in the page's store (`src/engine/story-vars.js`), like
`ready_for_wizards`; not a look flag:

| Variable | When true | Where it acts |
| --- | --- | --- |
| `earth1_righted` | Earth -1's geography is Earth's again (no reflection: it looks like Earth 1) | `moglob.js` `world.mirror` (`mirroredFor`) |
| `earth1_clear` | the glitch look is gone at once (without it, the glitch ends 60 s after each crossing: section 0h) | `looks.js` `LOOK_RULES` (`unless: 'earth1_clear'`) |
| `earth1_calm` | the cab rank's Parkie is the cranky unit, not the deranged one | `moglob.js` `applyBody` (parkie `setBody`) |

- **Where achievements live.** Now: story variables (`earth-mirror.js` `EARTH1_STEPS`), set by `set_story_var`, by a
  link's `vars=` and, later, by a FINK story through the variables broker (the runner's variable-changed messages).
  Later: a FINK achievement verb (for example `# ACHIEVE: earth1_righted`) that sets the same variable and shows the
  achievement in the shell; the world does not change for it.
- **How the world listens.** The Moglob world subscribes to the store (`storyVars.on`). A change of an `earth1_*`
  variable while the person is on Earth -1 starts a dip (`createDip`): the view fades to dark (the finish pass's
  exposure times 1 - `world.veil`, `compositor-view.js`), the new state is applied once at the darkest point
  (`world.earth1`), and the view fades back, 0.9 s in all. The mirror is never seen turning, so there is no
  vestibular jolt; reduced motion keeps the same dip (a fade has no motion; it is not cut to a flip). On Earth, at a
  body change or at load, the state is applied at once (the view is new). The compositor's look follows
  `world.earth1` (`placeTime` gives `vars` to `lookFor`).
- **How the mirror is drawn (2026-12-16, replaces the mirrored projection; section 0).** `bodyMirror(frame, scale)`
  (`src/engine/earth-mirror.js`) is the reflection in the plane of the prime meridian in the Docklands frame:
  R = F diag(1, -1, 1) F^-1 (F the frame's ECEF-to-local matrix), its own inverse, determinant -1. While Earth -1 is
  not righted it is the matrix of Moglob's scene (`world.mirror` in `src/worlds/moglob.js`), so every layer is drawn
  reflected and anything that reads a world matrix (picking, the HTML labels, the anatomy panel, the Parkie bubble)
  is right with no change. The data and the simulations stay in Earth's frame ("data space"); the parts that read
  the eye there get the reflected eye: the cell and terrain streamers, the trees, the placed scenes and the traffic
  get a data camera (R times the camera); the street crowd maps the eye (`world.mirror.toData`); `world.groundAt`,
  `world.waterAreas` and `world.underwater` take points on screen; Crumble's follow camera runs in data space;
  `features_at` looks its point up in data space. A field fleet takes its winding from its own world matrix
  (`field-actors.js`), so a reflected fleet is not drawn inside out. The mesh shader (`gpu-mesh.js`) multiplies its
  normals by the sign of the model matrix's determinant: without it the reflected normals point inward and the lit
  globe is flat grey. When the mirror turns on or off (a crossing, or
  `earth1_righted` at the darkest point of the dip) the person's camera is reflected with it, so they stay at the
  same place. Coordinates: mirrored, Earth -1's lon and heading are the frame's own (no conversion); righted, the
  geography is Earth's and `get_view` and `go_to` convert (lon negated, heading 360 - h), so a place keeps its
  Earth -1 coordinates in both states. Orbit and twist no longer turn the other way (navigation.js).
- **How a link shows it.** `get_view`'s `share_url` carries the story variables (`vars=earth1_righted:true,...`)
  with `body=earth-1`, so a link opens the righted Earth -1. Example:
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&body=earth-1&lon=0.0195&lat=51.5049&range=900&heading=110&pitch=25&vars=earth1_righted:true
- **XR.** With the mirror in the scene's matrix a headset shows Earth -1 mirrored too, with correct stereo and head
  motion (nothing in the eyes' projections changes). Not tried in a headset.
- **Tests.** `tests/earth-mirror.test.js` (the steps, the mirror rule, the dip: applied once at the darkest point,
  joined or queued, and the look rule). In the browser (`scripts/placed-browser.mjs`, part one-earth): the three
  variables right the mirror, clear the look and calm the Parkie behind a dip; removing them puts all three back.

## 0e. FINK ties the places together: Lucid Goose as the world beside a story (built 2026-12-15)

Owner, verbatim (2026-12-15): "fink games ultimately tie it together", and "Re reversed glitchy earth-1 in games
we'll want to allow user to flip it back via achievements".

The design of section 0a ("FINK ties them together") is built: a story in the foafos story runner opens Lucid Goose
as its WORLD (the story-game-sync skill, model C). The runner sandbox and capture code did not change.

Start the story (live after the next rebuild of `app/`, which carries the adapter):
https://danbri.github.io/glitchcan-minigam/inklet/finkapp/?story=/glitchcan-minigam/lucidleangoose/story/one-earth.fink.js

### The pieces

| Piece | File | What it does |
| --- | --- | --- |
| Registry row `goose` | `inklet/finkapp/apps/goose.jsonld` (generated into `foafos-apps-data.js`) | stage app, url `../../lucidleangoose/app/index.html`, capabilities `vars:read`, `vars:write`, `story:steer`, arg `place`, the `variables` lists; from the launcher it opens the story |
| Rules (no DOM) | `src/engine/story-world.js` | the story places, the tags, arrival (`placeAt`), the event-to-variable table, the two-way link with no echo; `tests/story-world.test.js` |
| Guest adapter | `src/fink-world.js`, called once in `src/main.js` | only with `?world=1` in a frame: puts the place's link in the address, loads `packages/finkgame/src/minigame-sdk.js`, runs the tags through the world tools, writes back |
| Event hook | `src/worlds/placed.js` `onEvent` | tells listeners each placed event that fires; keeps the last 20 for a late listener |
| First story | `lucidleangoose/story/one-earth.fink.js` | the whale, the foxes, Parkie, Earth -1 and its three achievements, the gate; Stromboli and Squibb as a side trip |
| Browser test | `inklet/finkapp/test/e2e-goose.mjs` | the story in the shell, choices through `window.__storyrunner`, the world read in the goose frame |

### Story to world

- **Open:** `# WORLD: goose place=greenland-dock` (story-level tag). The shell adds `world=1`; the page opens
  `#moglob` at the place's link.
- **Per beat** (tags the runner does not handle, sent as `story-beat`): `# goose.place: <id>` (go_to with the
  place's link; skipped when the person is already there), `# goose.body: earth|earth-1` (go_to with body),
  `# goose.event: <scene>.<event>` (the placed scene's `request`: it fires when the scene shows),
  `# goose.time: <time>` (set_time). `# scene: <knot>` names the knot the world may re-enter.
- **Places:** `greenland-dock` (the whale), `ken-wood` (the fox fight), `cab-rank` (Parkie 17, Earth),
  `cab-rank-1` (the deranged Parkie, Earth -1), `wizard-battle` (Bank East roofs, gated), `stromboli` (Squibb's
  home). The placed ids `whale`, `fox-fight`, `squibb-hearth` are accepted too.
- **On change:** `variables.read` (`ready_for_wizards`, `earth1_righted`, `earth1_clear`, `earth1_calm`,
  `saw_breach`, `saw_bout`, `saw_clash`, `woke_squibb`) go into the page's `storyVars`. The gate and the Earth -1
  achievements (section 0d) already follow that store, so nothing else in the world changed.

### World to story

- **Arrival:** once a second the adapter reads the person's view (get_view): the looked-at point within a place's
  radius on the same body (and the eye under 3 km from it) gives `goose_here` (the place id, or empty) and
  `goose_body`.
- **An event seen:** `whale.breach` sets `saw_breach`, `fox-fight.bout` `saw_bout`, `wizard-battle.clash`
  `saw_clash`, `squibb-hearth.wake` `woke_squibb`; then the adapter asks the story to re-enter the last `# scene:`
  (SDK `reenterScene`, which needs `story:steer`; the runner allows only that knot).
- **An achievement changed in the world** (a WebMCP `set_story_var`, a `vars=` link): every name in
  `variables.write` that changes in the store goes to the story once; a removed boolean goes as false.
- Every write goes through the broker: the shell checks `vars:write` on the node and the row's list. A name outside
  the list is refused (the test checks it).

### The story: One Earth

Greenland Dock (wait for the whale) → Ken Wood (the bout) → the cab rank (Parkie 17 tells you how it calms its lamp)
→ optional: Stromboli, Squibb wakes and gives an ember → through to Earth -1 → **earth1_righted** (read Parkie's
mirrored plate the right way) → **earth1_clear** (pay at the machine, or hold up Squibb's ember) →
**earth1_calm** (hum the low note) → back to Earth, **ready_for_wizards** → the roofs of Bank East. Each world event
has a text route (the story finishes with no world): `npm run fink:check` plays it (1,500 paths, clean); a Node
walk of the whole path reaches the end with all four variables true.

### What the browser test proved (2026-12-15)

`node inklet/finkapp/test/e2e-goose.mjs` (Chromium headless shell, WebGPU on SwiftShader, 1100 x 800; requests
from this checkout, a scratch build of the app, and the local Moglob and londat clones). 24 checks passed:

- the shell opens the goose frame with `world=1&place=greenland-dock`; its node holds exactly `story:steer`,
  `vars:read`, `vars:write`;
- Goose opens `#moglob` at the dock; arrival reaches the story (`goose_here`);
- the whale's breach on arrival sets `saw_breach` and re-enters the scene, so the onward choice appears with no
  choice taken; at Ken Wood the bout did the same;
- `# goose.place:` moves the world to Ken Wood and the cab rank; `# goose.body: earth-1` mirrors the view;
- `earth1_righted` from the story unmirrors the view (the others unchanged); `earth1_clear` and `earth1_calm`
  follow; an achievement changed in the world by a tool reaches the story and back; a write outside the row is
  refused;
- `ready_for_wizards` reaches the world, and the wizard battle streams in on Earth at Bank East.

| The dock, the whale seen | Earth -1 at the rank | Earth -1 righted, clear and calm |
| --- | --- | --- |
| ![](img/fink-world-dock-20261215.jpg) | ![](img/fink-world-earth-1-20261215.jpg) | ![](img/fink-world-earth-1-calm-20261215.jpg) |

Found on the way: the whale breaches the moment it streams in, which was before the adapter's SDK had loaded, so
the first run missed it. `onEvent` now replays the last events, and an event seen before the first beat re-enters
the scene when the beat names it.

### Not done, not verified

- Not tried on a phone, a Quest or a real GPU; the test frames are SwiftShader.
- No WebXR in the stage frame: the frame's permissions policy does not allow `xr-spatial-tracking` (no capability
  grants it), and Chromium logs it as an error.
- The page does not obey the shell's master volume (no `audio` capability) and does not post its menu or status
  to the shell, apart from a Place status item; its own top bar and scene title stay on screen.
- The fox fight's winner is not written to the story (no event reports it).
- `place=` in the url and `# goose.place:` take story place ids only; any other link needs a new row in
  `STORY_PLACES`.
- `app/` is not rebuilt by this work: the live row loads the committed `app/`, which has no adapter until the
  owner rebuilds it. Until then the story plays as text with an inert world frame.

## 0f. The labels say what is under the eye (2026-12-15)

Fault: from above Stromboli (https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=15.211&lat=38.7937&range=6000&heading=160&pitch=35)
the title, `#sequence` and `#place` said "Crumble", "Canary Wharf", "Patrol". A probe that records each write to
the three labels and `document.title` with the writer's stack found the writers: `load()` wrote the street
character's labels (Moglob's `world.crumble`), `updateViewButton()` wrote the character's name again, and the
first fix (`placedLabels`) replaced them only while a scene had the focus.

Now, in a globe world (#moglob), the labels come from what is under the eye and from nothing else
(`eyeLabels`, src/engine/placed-scenes.js), in this order:

| under the eye | title | sequence | place |
|---|---|---|---|
| a placed scene in focus (within `focus_m`) | scene name | scene place | empty, then the scene's live label (whale chapter, fox move) |
| a shown or loading scene within `label_m` (default `focus_m`) | scene name | scene place | empty |
| Crumble's street (1.5 km round Canary Wharf, below 150 m above the ellipsoid) | Crumble or Bramble | Canary Wharf | Crumble's state |
| a site of `SITES` (multiverse.js) within max(2 km, 2 x eye height) of the ground point; eye below 20 km | site name | body name | empty |
| anything else (open sea, mountains, orbit) | Moglob | Earth or Earth -1 | empty |

`showLabels(world)` (src/main.js) is the one writer of the labels in a globe world. It runs each frame and writes
only on a change. The characters write into `world.labelHome.labels`. Worlds with no globe keep their own labels
from `load()`.

Checks: tests/placed.test.js ("Labels under the eye", 3 tests, every PLACED entry and world-level views) and
`node scripts/labels-browser.mjs` (17 views; each label write must come from `showLabels` or from the focused
scene's live label). Result on 2026-12-15: all passed (WebGPU on SwiftShader, 390 x 844).

## 0g. The retired routes keep their keys (2026-12-15)

`#arctic` and `#sparring` redirect to the placed whale and the fox fight (`retiredRoute`, src/engine/placed-scenes.js).
Before, the redirect dropped every key but `act`, `match` and `view`, so `#arctic?sexpr` and `#sparring?grab` lost
`sexpr` and `grab`. Now every other key that #moglob reads stays, as it was written; the list of keys and the routes
that read each one is `URL_KEYS` (src/engine/url-keys.js; prose: docs/controls-20261215.md section 6).

| Old key | New link |
|---|---|
| `#arctic?act=<chapter>` | `event=whale.<chapter>` |
| `#sparring?match=<m>` | `event=fox-fight.bout-<m>` (`wild`: `fox-fight.bout`) |
| `#sparring?view=silver` | `event=fox-fight.pick-silver` |
| `#sparring?body` (the spar editor) | not kept: in #moglob, `body` is the celestial body |
| `grab` | kept; #moglob now reads it: when the fox fight takes the focus, the bout starts with a grab by the picked fox (`pick-silver`) or the leader, once a page (main.js `placedFocus`) |
| `sexpr`, `live`, `panel`, `nodes`, `vars`, `time`, `comp`, `tier` and every other key #moglob reads | kept as written (a bare flag stays bare) |
| the link's own keys (`view`, `lon`, `lat`, `range`, `heading`, `pitch`, `point`, `body`, `place`, `follow`) | the placed scene's link wins |
| keys #moglob does not read (`chars`, `match` ...) | not kept |

Examples (live after the next rebuild of `app/`):
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#arctic?act=roll&sexpr and
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#sparring?grab&view=silver

Checks: tests/placed.test.js (retired routes: every key of `URL_KEYS` is kept exactly when #moglob reads it and the
link does not set it) and `node scripts/redirects-browser.mjs` (7 checks, all passed on 2026-12-15: the hash keeps
`sexpr` and `grab`, Live edit opens, the silver fox is picked and `grab` runs once at the focus).

## 0h. The gateway, a glitch that ends, the plate that rights the map, the entry point (2026-12-16)

Owner, 2026-12-15, verbatim: "Should we put all our weird shit in Earth 2? Which scene is the ultimate entry point?
There was an ageing robot gateway to twin earth ... glitchy (it should only glitch for a minute after transit to
avoid annoyance). Also did you manage to make the east-is-west map flip? It is very confusing so we need narrative
way to flip it back..."

The east-is-west flip itself was redone first (section 0, "Correction, 2026-12-16"): Earth -1 is now Earth's
geography with the longitude negated, at every scale.

### The glitch runs for a minute after each crossing

- `glitchStrength(t)` (src/engine/earth-mirror.js, `GLITCH_TIMES`): 1 for 50 s after the crossing, then a smooth
  ease to 0 over the next 10 s. After 60 s the view is clean, with or without `earth1_clear`.
- `world.earth1Since` (src/worlds/moglob.js `setBody`) is the time of the last change of body to Earth -1. A crossing,
  a link with `body=earth-1` and `go_to` all count. Each crossing starts the minute again.
- `compositor-view.js` `finishFor` mixes the glitch look with the place's own look (`blendFinish`, looks.js) by the
  strength. The finish pass mixes the two tone curves (`curve2`, `curveMix` in gpu-finish.js), so the ease has no
  step. `stats.glitch` gives the strength now.
- `earth1_clear` still ends the glitch at once (`LOOK_RULES` `unless: 'earth1_clear'`): the story's way.
- Reduced motion (`prefers-reduced-motion: reduce`): no chroma split and no tearing bands; only the hue tint, held 2 s
  and eased out over 4 s.
- There is no look flag and no switch.
- Tests: tests/gateway.test.js (the hold, the ease, the end, reduced motion, the mix).

### Parkie 17 is the gateway, in the world

- Earth 1: Parkie 17, the rank marshal at the cab rank by One Canada Square (moglob-traffic.js `rankParkie`).
  Earth -1: the same unit, deranged, at the mirrored rank. A unit with an Earth -1 variant is a gateway
  (`isGatewayUnit`, src/engine/gateway.js).
- A tap on the unit (parkie.js `world.parkies.onTap`) or a long press (the navigation card, navigation.js
  `cardLines` and `cardActions`) opens its card: "Cross to Earth -1" on Earth 1, "Cross back to Earth 1" on Earth -1
  (src/gateway-ui.js; the card's lines and actions: `gatewayCard`).
- The crossing is `world.cross(to, { by })` (moglob.js): the dip (a fade to dark; at the darkest point the body
  changes and the camera is reflected with the geography, so the person stays at the rank), a Parkie line
  (`GATE_LINES`, for example "Mind the mirror. Queue on the right.") and a two-tone beep. No flight and no visible
  turn, so it is safe in a headset.
- The same crossing from a tool: `cross_gateway { to }` (webmcp-world.js). From a story: the One Earth story's
  `# goose.body:` tag (fink-world.js calls `world.cross(..., { by: 'story' })`).
- The gate: with no story it is open. While a story runs (fink-world.js sets `gateState.story`) it is shut until the
  story sets `parkie_gate` (`gateOpen`). The card then shows "Gate shut. Not yet, the story says." The One Earth
  story sets `parkie_gate = true` at the start of `=== other_rank ===`. The story's own crossing always passes.
  `parkie_gate` is in the goose app row (inklet/finkapp/apps/goose.jsonld, read and write) and in story-world.js
  `GOOSE_READS`.

### The plate rights the map; the indicator says why it feels wrong

- On an unrighted Earth -1 the card shows the unit plate as a mirror shows it (the digits 17 drawn reflected,
  `.nav-card-mirror`) and a "Read the plate" action. Reading it sets `earth1_righted`: the world dips and the
  geography goes back to Earth's. The deranged unit says "Seventeen. Seventeen is me." and one line explains:
  "The plate reads 17 the right way round: you were seeing Earth -1 in a mirror. East is east again."
- The One Earth story keeps its own route to the same variable.
- While Earth -1 is not righted, a small "Mirrored" button sits at the top left: a compass rose with E and W
  swapped and the letters reflected. A tap explains: the compass is true, but the land is swapped east for west
  (Ireland lies east of Britain); read Parkie's plate at the cab rank to set it right.
- Achievements do not persist across sessions: the story-vars store (src/engine/story-vars.js) is an in-memory Map
  with no storage. The task said to persist them only if the store persists, so nothing was added.
  **Superseded 2026-12-16** (owner: "Achievements-yes. We should store state in lws pods via foafos."): they are now
  kept between visits, by the foafos shell in the person's LWS pod (else its own store) and, on the page opened on its
  own, in localStorage. See [docs/pod-achievements-20261216.md](../../docs/pod-achievements-20261216.md).

### The entry point: #moglob at street level by the cab rank, Parkie 17 in view

The candidates were the FINK shell with the One Earth story, `#moglob` at the cab rank, and the `#multiverse` map.
Recommendation: **#moglob at street level by the cab rank, with Parkie 17 in view.**

- It shows the work at once: real London data, traffic, crowds and the ageing robot, with no story to load first.
- The gateway is one tap away, so the second Earth is found in the world, not in a menu.
- The FINK shell is the platform. The One Earth story is the guided way in, and it opens the same place (its first
  knot is at the cab rank, story-world.js `STORY_PLACES` 'cab-rank'). The shell stays the entry for stories.
- The `#multiverse` map is an index of places. It is good as a second step, not as the first view.

Built: the app's address with no route (no hash, or `#`) now opens `ENTRY_ROUTE` (src/engine/gateway.js; main.js
`navigate`): https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/ goes to
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=-0.019606&lat=51.504641&range=15&heading=345&pitch=10
Every other route stays.

### What lives on which Earth (accepted by the owner, 2026-12-16)

**Accepted on 2026-12-16.** Owner, verbatim, asked to accept this placement: "Which earth- sure". Applied the same
day; see "Applied (2026-12-16)" after the table.

Earth 1: realism, real data, traffic, crowds, the testbed. Earth -1: the glitchiverse. Both draw the same data
(Earth -1 mirrors it on load), so the streets, traffic and crowds are on both. A placed scene has a body (`body`
in src/engine/placed-scenes.js), or several (`bodies`). The column "Now" was the state before the owner accepted;
"Proposed" is now the state.

| Scene or event | Place | Now | Proposed | Why |
|---|---|---|---|---|
| Humpback whale (breach, breath, flukes, roll, pass, dive) | Greenland Dock | Earth 1 | Earth 1 | real dock, real animal; a stray whale in London has happened |
| Jellyfish | Greenland Dock | Earth 1 | Earth 1 | real animal, quiet |
| Fox fight (bouts, picks, Crumble) | Ken Wood, Hampstead Heath | Earth 1 | Earth 1 | real animals in a real wood |
| Wizard battle, Rookstorm (clash; gate `ready_for_wizards`) | Bank East roofs, Canary Wharf | Earth 1 | Earth -1 | magic is the clearest "weird" content; the One Earth story would end with it after the crossing back, so the story's last knot must change too |
| Squibb and Crumble on patrol (trees, leaps, climb, summit, dive, walk, spot, alarm, lure, ride) | Canary Wharf | Earth 1 | Earth -1, or both | a dragon on patrol is not realism; but it is the main #moglob character test now, so keep a copy on Earth 1 until the testbed needs it no more |
| Rooftop stand (stand, attack, pause, wide, chase, low, crumble; gate `rooftop_stand`) | One Canada Square | Earth 1 | Earth -1 | a dragon fight on the tower roof |
| Squibb's home of fire (wake, breathe) | Stromboli | Earth 1 | Earth -1 | a dragon's lair in a volcano; it suits the mirrored world |
| Parkie 17, rank marshal (cranky) | cab rank, One Canada Square | Earth 1 | Earth 1 | the gateway on the real side |
| Parkie 17, deranged | mirrored cab rank | Earth -1 | Earth -1 | the gateway back |
| The glitch look (60 s after a crossing) | everywhere | Earth -1 | Earth -1 | the crossing's signature |
| Traffic, cab rank cycle, street crowds, buildings, terrain, trees, water | the streamed world | both (Earth -1 mirrored) | both | the data is one; Earth -1 is the same data in a mirror |
| One Earth story knots (the rank, the other rank, the plate, the machine, the low note, the roofs) | Canary Wharf | both | both | the story crosses between them |

#### Applied (2026-12-16)

| Placed scene | Earth now | Link (live after a release of `app/`) |
|---|---|---|
| Humpback whale | Earth 1 (no change) | https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=-0.03756&lat=51.49499&range=40&heading=200&pitch=10 |
| Jellyfish | Earth 1 (no change) | https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=-0.03612&lat=51.49526&range=12&heading=200&pitch=25 |
| Fox fight | Earth 1 (no change) | https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=-0.1645&lat=51.5733&range=7&heading=210&pitch=18 |
| Wizard battle | Earth -1 | https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=0.020109&lat=51.502598&height=157.8&body=earth-1&range=80&heading=10&pitch=8&vars=ready_for_wizards:true |
| Rooftop stand | Earth -1 | https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=0.019477&lat=51.504931&height=238.8&body=earth-1&range=95&heading=135&pitch=8&vars=rooftop_stand:true |
| Squibb's home of fire | Earth -1 | https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=-15.211&lat=38.7937&body=earth-1&range=260&heading=200&pitch=35 |
| Squibb and Crumble on patrol | both | Earth 1: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=-0.019498&lat=51.504902&range=420&heading=200&pitch=25 ; Earth -1: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=0.019498&lat=51.504902&body=earth-1&range=420&heading=160&pitch=25 |

- The patrol: the table above recommends "Earth -1, or both" and keeps a copy on Earth 1 while #moglob's character
  testbed needs it, so the option taken is **both** (`bodies: ['earth', 'earth-1']`). Its link and its retired
  routes (`#patrol`, `#london?patrol` to `#moglob?view=squibb`) stay on Earth 1. When the testbed no longer needs it,
  remove `'earth'` from `bodies` and set `body: 'earth-1'`.
- The loader (src/worlds/placed.js `update`) gives a scene that is not on `world.body` the distance Infinity, so it
  never loads there and a crossing frees it. Before this, the loader did not read `body` at all: every scene showed
  on both Earths.
- Links on Earth -1 (`placedLink(p, { body })`): lon and heading in Earth -1's terms (lon negated, heading
  360 - h) and `body=earth-1`. A scene drawn in the Docklands frame (`anchor.point`: the wizards, the rooftop) goes as
  lon, lat and `height=` on Earth -1: a `point=` is in Earth's frame, and the mirror draws that point 2.7 km away
  at Canary Wharf.
- go_to on mirrored Earth -1 with no `height`: the ground was read at Earth's lon (15.211 W, the Atlantic, so the
  target was at sea level, 730 m under the crater terrace). `groundUnder` (src/engine/webmcp-world.js) now reads the
  height data at the longitude negated while the mirror is on. Measured: the hearth's link frames the terrace at
  732.9 m.
- The gateway rules: a link with `body=earth-1` counts as a crossing (`setBody` sets `world.earth1Since`), so the
  glitch runs for a minute after the link opens and then stops. Measured headless: glitch 1 at 8 s, 0 at 78 s.
- The map (#multiverse, `list_places`): a row on each body of the scene. New site `stromboli-1` (15.211 W on Earth
  -1); the patrol's Earth -1 row is `placed/squibb-patrol@earth-1`.
- The One Earth story (story/one-earth.fink.js): the hearth knot and the wizards knot cross to Earth -1 first
  (`# goose.body: earth-1`); the `ready` knot is on the mirrored rank (Parkie, calmed, points at Bank East: "Only on
  this side of the mirror"); "Go back through to Earth" is offered at the mirrored rank at all times. STORY_PLACES
  (story-world.js) take the scene's body and lon. `npm run fink:check`: clean.
- Links fixed in worklog.html and the docs: the rooftop stand (worklog.html, docs/rooftop-stand-20261215.md,
  docs/patrol-moglob-20261215.md), the wizard battle and the hearth (this file), the chamber
  (docs/squibb-chamber-20261215.md), Stromboli on Earth -1 (docs/flight-20261215.md: it was at 15.213 E, the mirror of
  the Atlantic). Not changed: the 6 km views of Stromboli on Earth 1 (flights to the island, outside the scene's
  radius) and the measured table of docs/xr-everywhere-20261215.md (a record of a run; a note there gives the new links).

Not done:

- The terrain opening over the hearth (`opening`, moglob.js `openings`) is in the shared height data, so Earth 1's
  Stromboli still has the open shaft on the crater terrace, with no cave under it. To fix: the terrain must take the
  openings by body and rebuild the patches over them on a crossing (terrain.js).
- At the wizards' link the title says "Squibb and Crumble on patrol": the patrol (focus 1,500 m) has the focus, as it
  had on Earth 1 before the move.
- Not checked in a headset or on a phone.

So, to the owner's question: yes, put the fantasy (dragons, wizards, the deranged robot) on Earth -1, and keep
Earth 1 for real data, real animals and the testbed. Two costs: the One Earth story ends on Earth 1 with the
wizards, and Squibb's patrol is the current character testbed in #moglob.

### Captures (Chromium headless shell, WebGPU on SwiftShader, 390 x 844)

Build of the 0h work, Chromium headless shell, 2026-12-16. A script opened the app with no hash, tapped Parkie with
a real touch event, pressed the card's buttons and waited for drawn frames (the software GPU drew one frame in 7 to
100 s, so a picture on a clock repeats an old frame). The state on each line is from the page.

| The entry (no hash): Parkie 17 behind the cabs | A tap on Parkie: its card | Earth -1, glitch on (50 s after the crossing) | Earth -1, 77 s after: clean, "Mirrored" shown |
| --- | --- | --- | --- |
| ![](img/gate-entry.jpg) | ![](img/gate-card-earth.jpg) | ![](img/gate-earth1-glitch.jpg) | ![](img/gate-earth1-after-60s.jpg) |

The crossing, six drawn frames after "Cross to Earth -1" (veil 0, 0.93 on Earth, 0.93 on Earth -1 with Parkie's line
"Through the cabs. Do not touch the glass.", then 0 at 23 s, 31 s and 40 s after the crossing, glitch 1):

![](img/gate-crossing-strip.jpg)

| The plate card on Earth -1 (the digits drawn as a mirror image) | After "Read the plate": righted, no indicator, Earth's colours |
| --- | --- |
| ![](img/gate-plate-card.jpg) | ![](img/gate-righted.jpg) |

The globe, contrast stretched (the headless haze makes the land pale): Earth -1 over Britain (Ireland east of
Britain), Earth -1 righted, Earth, and Earth -1 over the Mediterranean (Italy reversed, Sardinia and Corsica to the
east of it):

![](img/earth1-flip-globe.jpg)

Tests: `node --test --experimental-test-isolation=none tests/*.test.js`, 1084 pass, 0 fail (2026-12-16).
tests/gateway.test.js covers the glitch timer, reduced motion, the gate, the card, the plate, the entry route and the
keyed dip.

### Not done, not verified

- The crossing strip is drawn frames, not real time: on a phone the dip is 0.9 s.
- A tap on Parkie also moves the camera: the navigation's tap sets the pivot as well (the plate card frame has a
  wider view than the frame before it). The card should take the tap and leave the pivot alone. Not fixed.
- The indicator sits under the top toolbar's right end and over the "Waiting for a frame" notice at 390 px.
- The beep was not heard (no audio headless). The reduced-motion path was checked in Node only.
- The cross_gateway tool and the story tag were checked in Node only (tests), not in the browser run.
- Achievements are not kept across sessions (the story-vars store has no storage). Done 2026-12-16:
  [docs/pod-achievements-20261216.md](../../docs/pod-achievements-20261216.md).
- Not tried in a headset.

## 1. Deep links into any scene

Every scene (each world, each route alias such as `#fox`, each Lucid artwork) has one link form:

    #<route>?<other options of the route>&view=&place=&lon=&lat=&alt=&range=&heading=&pitch=&point=&time=&follow=&params=

The keys and what each does on load are in one table: docs/controls-20261215.md, section 3 (`SHARE_KEYS` in
`src/time-place.js`; one parser, `readShare`). There is no second key for the same thing: the framed thing is `place`
(the key the sheet and Drift City already used), not a new `focus` key. Rules:

- Geo worlds (`london`, `moglob`) take WGS 84 `lon` and `lat` (EPSG:4326); Drift City (`titancity`, `expedition`)
  takes IAU_2015:60600 `lon` (east) and `lat` with `alt`; every other scene uses the `local` CRS: `point=x,y,z` in
  world units, with `range`, `heading` (clockwise from world -z) and `pitch` (look-down, 5 to 89 degrees).
- `place=<id or name>` frames a landmark, character or object; `follow=<character id>` makes the person's view follow
  it (the eye and target move with it each frame; orbit and zoom stay free; `go_to {follow: "none"}` stops).
- `params=` carries only the Lucid parameters that differ from the scene file (numbers, lists with `;`, booleans).
- A camera that the world itself makes follow a character (Squibb's patrol, the fox and gull, Crumble on `#london`
  street) cannot be placed by `go_to`: its link keeps the route and the time and leaves the pose out.

Where the link is made: `get_view` returns `share_url` (the page address less `?offscreen`, plus the hash) and
`share_hash`, always in the CRS of the world's body, whatever `crs` the caller asked for (`src/engine/webmcp-world.js`,
`shareOfView`; the state is `shareOf` in `src/time-place.js`). The Share tab of the Time and place sheet (the clock
button) shows `share_url` in every scene; no new control was added. `go_to {link}` opens a link (a full URL or a hash):
it opens the route when the route or its other options differ, then applies the share keys once per world and hash
(`applyLinkOnce`; the page calls the same function after each load, so a link is applied once). An agent needs the
person's `move_view` grant for a link to another scene.

Examples (full URLs, live after the next rebuild of `app/`):

- Squibb's rift, a pose in the scene frame:
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#dragon?range=9&heading=40&pitch=18&point=0,1,0
- A Lucid artwork at a pose: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#lucid/nature/sunflower?range=4&heading=300&pitch=12&point=0,0.5,0
- A Lucid artwork with changed parameters (names are the scene file's `params`):
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#lucid/ablation/whale-parametric-v3?fit&params=<name>:<value>
- Docklands at a WGS 84 pose: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#london?lon=-0.0195&lat=51.5049&range=400&heading=250&pitch=30&time=day
- Frame Crumble: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#london?place=crumble&range=50&heading=90&pitch=30
- Follow Bramble: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#london?follow=bramble&range=60&heading=180&pitch=25
- Drift City from orbit: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?lon=42&lat=58&alt=5000000
- Earth from 20,000 km: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=-0.0195&lat=51.5049&alt=20000000&pitch=89

Round trips (open a link, `get_view`, the same link): `tests/multiverse.test.js` (scene frame, WGS 84 and another
output CRS, place, follow while the character moves, Lucid parameters, a full URL, the map route, the agent grant) and,
through a real page load, `scripts/multiverse-browser.mjs` (`#dragon`, `#lucid/nature/sunflower`, `#london`).

## 2. The multiverse: every scene is a place

### Places and bodies

`src/multiverse.js` lists every scene as a place (`multiversePlaces`): 14 worlds, 4 route aliases, 2 views from orbit and
the 72 Lucid artworks of the catalogue (92 places in 13 map sites).

| Body | CRS | Sites (places) |
| --- | --- | --- |
| Earth | EPSG:4326 | Canary Wharf, 51.5049 N 0.0195 W (Moglob, Docklands, Rookstorm, Squibb on patrol, Crumble, red fox, herring gull); North Atlantic, nominal 60 N 40 W (Whale Sound); Earth from orbit (`#moglob` at 20,000 km) |
| Earth, placed (section 0a) | EPSG:4326 | Greenland Dock, 51.49499 N 0.03756 W (the whale, in `#moglob`); Ken Wood, Hampstead Heath, 51.5733 N 0.1645 W (the fox fight, approximate) |
| Earth -1 | EPSG:4326 on the mirrored body | Canary Wharf, Earth -1, 51.5049 N 0.0195 E (`#moglob?body=earth-1`) |
| Titan | IAU_2015:60600, longitude east | Drift City, 58 N 42 E (`#titancity`, `#expedition`; drift-city gives 318 W); Kraken Mare, 68 N 50 E (`#titan`; Drift Harbour, nominal on its shore); Titan from orbit (`#titancity` at 5,000 km) |
| Pocket | local | Squibb (`#dragon`, portal host: Squibb on patrol), Bramble (`#donkey`, host: Crumble), Pip (`#rig`), Saffron Reach (`#frontier`), Sunbird (`#splats`), Rivals (`#sparring`), the Lucid gallery (72 artworks, one site, grouped by category) |

Earth and Titan are bodies (`src/engine/crs.js` BODIES); the globe camera already goes from street level to orbit on
Earth in Moglob and to 10,000 km over Drift City.

### How pocket places attach

A pocket place has no real position. It attaches in two ways:

1. On the map: a position on the pocket ring between Earth and Titan, reached by a tap. This is built.
2. Through a portal object in its host world: a visible door (a lit arch or a ring, an SDF with a label pin) placed at a
   real position in the host world, which travels to the pocket place with the same fade, and a portal back in the
   pocket world. The host is recorded per place (`host` in `list_places`; drawn as a dashed line on the map): Squibb's
   rift opens from Squibb's patrol over Canary Wharf, Bramble's place from Crumble's street. The portal objects are not
   built yet; a world adds one as a pin with a link (`go_to {link}`), so no new mechanism is needed.

### The map view (built)

Route `#multiverse` (`src/multiverse-map.js`, `src/multiverse-map.css`). A DOM and SVG overlay: no WebGL or WebGPU work,
and the scene behind it is paused (`player.suspended`) while it is open, so it costs nothing on a Quest or a phone.

- Earth and Titan as discs (orthographic projection with a 30-degree graticule; Earth centred on 48 N 18 W, Titan on
  52 N 46 E; north up, east right), the pocket ring between them, dashed portal lines to the host worlds. Not to scale
  (the map says so): the bodies are drawn large enough to tap, and the distance is left out.
- Markers are real buttons, 44 px, with a count of their places. Markers closer than 52 px on screen merge into one
  (`clusterSites`); a tap on a merged marker flies in to part it, a tap on a site opens its card.
- Gestures: one- or two-finger slide pans, pinch zooms about the fingers, the wheel zooms about the pointer; arrows and
  + and - on the focused map. Earth, Pockets and Titan buttons fly there.
- The card (a bottom sheet on a phone, a side card on a desktop) gives the site, its body, coordinates and CRS ("nominal"
  where the position is not surveyed), and its places with pictures; Go travels.
- Travel: the map camera flies to the site (the zoom eases out and back in, so that the flight from Earth to Titan
  shows both: `mapFlight`), then a 0.3 s fade to dark, then the place's link opens; the fade lifts when the scene has
  loaded. With `prefers-reduced-motion: reduce` the flight is a jump and there is no fade.
- Back to the map from any place: Scenes, then Map (a button in the heading of the Scenes list; no new control in the
  top bar). The map marks the current site ("you are here"). The close button, or Escape, returns to the open scene
  without reloading it.

### Comfort in XR

The map is a 2D overlay and is not shown in a headset session. In XR, travel between places stays a fade (never a
flight: a moving horizon the person does not control causes sickness), through the existing XR visit menu
(`world-xr.js` `visit`). A 3D map in XR (the discs as objects at arm's length, picked with a ray) is the next step, not
built.

### WebMCP

`list_places` (read only; `body` filter) gives every place with its body, CRS, lon and lat where real, `approximate`,
host, route, link and `current`. `go_to {link}` travels there; `go_to {link: "#multiverse"}` opens the map.
`get_view` `share_url` is the link of the view now. So an agent lists and travels the same way as the map.

## 3. Captures (Chromium headless shell, WebGPU on SwiftShader, 390 x 844, synthetic touches)

`node scripts/multiverse-browser.mjs --dist <build> --out docs/img`: 16 checks passed on 2026-12-15 (every site shown;
44 px markers; pinch zooms in and parts the two Titan sites; two-finger slide pans; the Earth-to-Titan flight zooms
out; a tap opens the Canary Wharf card; Go opens Docklands; `share_url` given; the fade lifts; Scenes, Map marks the
current site; three round trips through a page load; the Share tab in a Lucid scene; no page errors).

| Map | Titan after a pinch | Earth to Titan, half way | Canary Wharf card | Share tab, Lucid scene |
| --- | --- | --- | --- | --- |
| ![](img/multiverse-map-phone-20261215.jpg) | ![](img/multiverse-titan-phone-20261215.jpg) | ![](img/multiverse-flight-phone-20261215.jpg) | ![](img/multiverse-card-phone-20261215.jpg) | ![](img/multiverse-share-phone-20261215.jpg) |

Software rendering is slow: in the Share capture the artwork has not drawn its first frame yet.

## 4. Not done, not verified

- Not tried on a real phone or a Quest; the touches are synthetic (Chrome DevTools protocol).
- No 3D flight from Earth to Titan in the engine: the flight is the map camera's; the scene change is a fade.
- Portal objects in host worlds: designed (section 2), not built.
- The map is not in XR (section 2).
- `follow` works on the person's view for characters that `list_characters` gives; not tried with Drift City's walkers
  (`#titancity` uses its own camera for go_to).
- `params` round-trips numbers, lists of numbers and booleans; other parameter kinds are left out of the link.
- `place` in a link is matched by id or name at load time; a name that is not unique frames the first match.
- `#expedition` hides the top bar, so neither the sheet nor Scenes is there; `list_places` and the map still reach it.
- `app/` is not rebuilt by this work.
