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
| Squibb's home of fire | Stromboli, deep inside the volcano | summit about 38.79 N 15.21 E (I Vancori, 924 m; approximate until taken from the OSM natural=volcano node); the home about 200 m under the crater terrace (about 750 m) | designed |
| The wizard battle (Rookstorm: Frost and Ember on the roofs of Bank East) | Canary Wharf | the duel's roofs in the Docklands model; gate `ready_for_wizards` | designed |
| A deranged Parkie | Canary Wharf on Earth -1 (0.0195 E there) | Parkie (another agent: docs/parkie-20261215.md, `parkie-mind.js`) with a deranged temperament, at the cab rank of Earth -1 | designed |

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
and go; Vesuvius has been quiet since 1944 and its crater is closed. **Below ground** needs two things that are not
built:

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
- **Data mirrored on load, not copied.** A mirror image of Earth seen from (lon, lat, heading h) is Earth -1 seen from
  (-lon, lat, 360 - h): a reflection in the plane of the view equals the reflection in the prime meridian's plane
  followed by a rotation, so the two views are the same picture. So `#moglob` shows Earth -1 by negating the x row of
  the camera's projection (`world.setBody`, `mirrorView` in `src/worlds/moglob.js`): the same cells, terrain, trees,
  roads and placed scenes, streamed from the same data with no second copy and no rebuild. Picking stays right
  (three.js unprojects through the mirrored inverse). Mesh passes draw both faces, and the field renderer takes
  mirrored matrices, so nothing is drawn inside out.
- **Speaking the body.** `go_to` takes `body` (`earth`, `earth-1`); lon, lat and heading are in that body. `get_view`
  reports `globe.body`, lon and heading in it, and its `share_url` carries `body=earth-1`. `body` is a share key
  (`SHARE_KEYS`, `readShare`, `shareHash`). A one-finger orbit and a twist turn the other way while the view is
  mirrored, so the world follows the finger.
- **On the map.** An Earth -1 disc beside Earth (its own colours, a dashed mirror line), the site Canary Wharf,
  Earth -1 (0.0195 E), and `list_places {body: "earth-1"}`.
- **The glitch look.** Not built here: the owner's rule is no one-off look flags (docs/convergence-plan-20261214.md,
  section 3c), so it is a preset of the compositor (`comp=glitch`, for example pixel sorting, RGB split and scan
  tearing as post nodes) when that work lands, and Earth -1 links then carry `comp=glitch`.
- **Not yet:** Earth -1 in XR (the XR eyes do not take the mirror), the sun's position in its sky is Earth's mirrored
  (it rises in the west there: intended), the British National Grid output (`crs: EPSG:27700`) is Earth's, and labels
  drawn as text in the scene read backwards.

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
  adapter in Lucid Goose on the finkgame SDK (`onStoryBeat`, `onVariableChanged`, `setVariable`). Not built. Every
  world-only clue needs its text route (the skill's fallback rule).

### What the placed versions do not show yet (so `#arctic` and `#sparring` stay)

Owner rule: delete a separate scene only when the placed version shows what it showed, with no old/new switch. Not
yet, so both stay, and the map lists both:

- The whale in the dock has no fjord, no buoy, no breach displacement or wake in the water (the water pass reads a
  world object named `whale` at the scene origin: `gpu-ocean.js`), no chapter buttons, no whale sound and no whale
  camera. The dock is 9.4 m deep (londat facts) and the circuit dives to 13 m.
- The placed foxes have no Anatomy, Live edit or Agent controls (those read the host world's `sparring` and
  `character`), no sound, no reframing camera and no matchup link; the glade floor is a flat 26 m square on a sloping
  Heath.

Commits of this work: 41b4b186 (the placed scenes, the whale and the fox fight) and a13a8dc1 (Earth -1, this
section, the cost A/B). No old scene was removed, so there is no "last commit of the old scene" yet.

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

`node scripts/placed-browser.mjs --out docs/img` (15 checks passed on 2026-12-15 on the build of a13a8dc1).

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
