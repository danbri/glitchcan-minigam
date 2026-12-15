# Drift's walkers and robots in the Lucid Goose crowd (2026-12-15)

Owner, 2026-12-15, verbatim: "Port Drift's walkers and robots to our crowd". The owner had played Per Aspera, which
opens the original Drift engine (`drift-city/dist/city.html`), and said that it "looked like the original game
especially the characters, robots".

This document has four parts: what makes Drift's figures read well (with file and line references), how it is now
data for the one parametric SDF person, where the Titan city uses it, and the captures and costs. Lessons for the next
session are in the `goose-crowds` skill (`lucidleangoose/skills/goose-crowds/SKILL.md`, "Mistakes already made").

Live (after the Pages build):
- Market, day: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1
- Market, night: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1&time=2026-12-25T00:00:00Z
- Ferry Street: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=street_1
- The Cold Tap (a room): https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=cold_tap
- Drift, for comparison: https://danbri.github.io/glitchcan-minigam/drift-city/dist/city.html

## 1. What makes Drift's figures read well

All references are to `drift-city/src/scene.wgsl` unless the line names another file.

| aspect | Drift | where |
|---|---|---|
| Kinds | 0 exoskeleton with a rider, 1 android, 2 loper (pressure suit, weighted boots), 3 cape glider, 4 skater on the cable. The mix is one hash per walker: 28 % exo, 18 % android, 36 % loper, 18 % glider; skaters only on lanes with a pulley cable. The mix is the same in every district. | `pedKind` 1472-1479; comment 1466-1467 |
| No ordinary clothes out of doors | Every figure in the street is sealed (suit, helmet) or a machine. This is the strongest single cue: a Titan street has no T-shirts. | 1466-1467, `pedFigure` 1631 |
| Silhouette | Loper: bulk 1.3 (a fat suit), a bubble helmet, a pack. Glider: bulk 0.85, long and thin, a wing cape from the shoulders. Exo: a man-high machine with long legs, a hip frame, struts to a lit ring over the head, the rider from the waist up. Android: a head taller, cinched waist, a masked head with a crest. Each kind reads at 20 px from its outline alone. | `pedFigure` 1631-1800; `HP` 1549 |
| Gait | Planted feet: the phase comes from the distance walked, so feet never slide (exo, android, loper). Stride `gaitS` 0.3 / 0.13 / 0.28 m, foot-time share `gaitSf` 0.56 / 0.6 / 0.4. Android: short quick steps (3.1 Hz). Loper: slow bounding lope (2.2 Hz), weighted boots. Glider: 1.3 Hz push-and-glide. | `gaitS` 1493, `pedPhase` 1481-1488, 1489-1510 |
| The frame rule | The figure is modelled with +z forward; `pedQ` maps the lane so that q.z = dir * (ds - sway). Getting the sign wrong makes the robots walk backwards (the bug the drift-city skill names). The drift and sway scale with the pace, so no walker slides backwards. | `pedQ` 1810-1840 (dir 1821, sway 1830) |
| Suit colours | Teal, off-white, rust red, ochre workwear (linear 0.16,0.36,0.38 / 0.7,0.68,0.62 / 0.5,0.12,0.08 / 0.62,0.42,0.2). Quilted bands, a seam, tholin dust at the soles. | `surface` case 24, 5237-5325 |
| Retroreflective bands | Bands at y 1.24 m (chest) and 0.34 m (shins), albedo 0.6, emission 0.9 x pow(n.v, 4) x (0.04 + 0.35 x windows): they flare when they face you, and more at night. | 5269-5271 |
| Visors | Black glass with the sky in it; gold for gliders and skaters. | 5287 |
| Lights | Suit chest light amber (below 1.5 m) or cyan; android lit rings, slit and keel amber or cyan at 0.6 + 1.4 x windows; exo knee lamps and head ring. At night these are what you see of a figure. | 5237-5325 |
| Android shells | Black lacquer, brass, porcelain, chrome (spec 1.3, rough 0.12). | 5237-5325 |
| Exo frame | Grey or ochre painted steel, chipped (spec 0.85). | 5325 |
| Cape | Neon x 0.6, translucent 0.45, a little emission. Neon hues from `neonColor`. | `neonColor` 4158 |
| Indoor people | In the rooms: a coat, a scarf for half, a beard for 30 %, hats; breathing, sway, head turns. | `propPerson` 1080; materials 1384-1404 |
| Night | The key turns to the moon in Moonglow colour; the figure is dark and the bands and lamps carry it. | `drift-city/src/main.js` 22 ("Moonglow night") |
| LOD | One SDF in the scene raymarch, bounded by a 0.25 m box per walker; no meshes. | `pedQ` 1810 |
| Drift Lite | Lite stubs `pedQ` out: **Drift Lite draws no walkers at all.** A Lite capture shows the city without people. | `drift-city/src/main.js` 1221-1234 (`stubFn(code, "pedQ", ...)` 1230) |

## 2. The port: data for the one parametric person

No second character system and no Drift shader code. Everything is parameters and parts of the one person field
(`src/engine/characters/person-field.js`), so all four levels (near live SDF, mid live SDF, far baked mesh, dots)
come from the same definition.

- `src/engine/characters/outfits.js` (new): the kinds `casual`, `coat` (Earth and Titan rooms), `loper`, `glider`,
  `exo`, `android`; `DRIFT_MIX` (the `pedKind` shares); `PRESETS` (the parts each kind always wears and its bulk);
  `kindOf` (which kind a person is in a setting); `kindParts` (parts by chance: drone 30 % of lopers, a lit ring
  behind the head for half the androids, hats, scarves and beards indoors); `shapeBody` (proportions and gait
  numbers per kind: android x 1.12 tall, short stride, no lope; exo long legs, H about 1.88 m, no lope; glider long
  push, short stance, arms out; loper short heavy push); `kindPalette` and `indoorPalette` (Drift's suit, shell, neon,
  amber and cyan colours as above).
- `person-field.js`: new parts in the one field: suit kit (bubble helmet, collar ring, belt, chest lamp,
  retroreflective band, shin bands, weighted boots), the cape, the drone, the android shell (torso, arms, legs, head,
  slit, crest, keel, rings), the halo ring, the exo legs and frame, the scarf, the beard; Drift's felt hat. New
  vector parameters (`collarAt`, `beltAt`, `lampAt`, `bandAt`, `lShin`, `rShin`, `droneAt`, `capeAt`, ...) and
  scalars (`wCollar`, `wBelt`, `wBand`, `wSole`, `wHead`, `bodyS`). Two new palette slots, `light` and `band`.
  `personLook(p, setting)` gives the kind and the feature bits; `dressPerson(p, setting)` sets look, body and
  palette once. `personSignals` poses every part with +z forward (the frame rule; a test checks it).
- Lamps use the hard finish `lamp` and are scaled by the fleet's light level (`lampLevel` in `body.js`: 1 at night,
  0.6 at dusk, 0.3 by day). The retroreflective band glows more as the sun goes down: the baked levels do this in
  `src/engine/gpu-mesh.js` (kind 29, slot 9: `rgb += base * mix(.6, 2., smoothstep(.05, -.15, sun.up))`).
- **Baked (far and dots only):** two bake groups (`BAKE_GROUPS` in `person-field.js`): `people` (casual, coat,
  loper, glider) and `robot` (exo, android). Each is a tessellation of the mid program (`tessellatePerson`) and is
  drawn instanced with the palette in the instance matrix. Triangles a figure: people far 744, dots 132; robots far
  876, dots 174 (the old single bake: 468 and 102). Earth crowds have no robots, so they draw one group per level.
  Near and mid are live SDF (84 and 54 primitives at most a person, only the parts the person wears are drawn).

### Where it is used

- `#titancity`, out of doors (market, streets): `dressPeople(system, 'titan')` in `src/worlds/titan-crowd.js`:
  Drift's mix, adults by `DRIFT_MIX`, children as lopers. No casual clothes, no coats out of doors on Titan.
- `#titancity`, rooms: new room crowds (`ROOM_PEOPLE`, `roomCrowd`, `updateRooms` in `titan-crowd.js`) for The Cold
  Tap (9), Low Orbit Bar (14), Lantern Cellar (16), Warmhouse Club (30), on the rooms' bars, benches, tables and
  standing spots, at the room's lamp colour, in coats (`'titan-indoor'`). A room crowd is updated and drawn only
  when the eye is within about 45 m of it. The one line in `titan-city.js` passes `rooms` to the crowd.
- Earth crowds (`#moglob`, `#patrol`, ...): unchanged look (`'earth'`: casual or coat by the person's own flag). The
  robot kinds never appear on Earth (a test checks it). On Earth the robots are Parkie units, which are their own
  scene (the `parkie` skill), not this crowd.

Tests: `tests/drift-crowd.test.js` (the mix within 3.5 %, no casual clothes on Titan streets, no robots on Earth,
indoor coats, every kind has parts at every level, the frame rule for each kind, android and exo proportions, room
places inside the room floors, room crowds drawn) and `tests/crowd-sdf.test.js` (bake groups).

## 3. Captures

390 x 844, headless Chromium with WebGPU on Dawn's SwiftShader (ours); Drift on Node Dawn over Mesa lavapipe
(`drift-city/tests/dawn-run.mjs`, the drift-city skill's recipe; night with the hop after the time settles). Ours:
day is the default instant, night is `time=2026-12-25T00:00:00Z` (sun 0.65 below).

| place | day | night |
|---|---|---|
| Night market (market_1) | https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/img/drift-crowd-market_1-day-20261215.jpg | https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/img/drift-crowd-market_1-night-20261215.jpg |
| Ferry Street (street_1) | https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/img/drift-crowd-street_1-day-20261215.jpg | https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/img/drift-crowd-street_1-night-20261215.jpg |
| The Cold Tap (a room) | https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/img/drift-crowd-cold_tap-day-20261215.jpg | https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/img/drift-crowd-cold_tap-night-20261215.jpg |

Each sheet: Drift full, Drift Lite, Lucid Goose, left to right. Close-ups of each kind (loper, glider, exo, android,
room coats; day and night): https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/img/drift-crowd-closeups-20261215.jpg

What the captures show (my own check; the owner judges):
- Market, night: Drift full has a loper at the eye whose chest and shin bands flare white; ours has the same kinds
  at 5 to 20 m, dark suits with lit bands, shin lamps and capes. Drift Lite has no people at all (section 1).
- Ferry Street: Drift's view is a glider with a red cape in front of a shop; ours is a wall with people at the eye
  (the eye stands close to the facade at this place in both builds, before and after).
- The Cold Tap: Drift's view has no person in it at this place; ours has nine people in coats, scarves and hats.
  Our room is brighter and more orange than Drift's (room light, not people).
- Close-ups: lopers read as fat white or teal suits with black bubble helmets and packs; gliders thin with capes;
  exos tall with the lit ring over the head; androids as porcelain, brass or blue-grey mannequins with lit rings.
  At night the lamps and bands carry the figures, as in Drift. Some figures show the cross-fade dither (speckle).

## 4. Cost

Interleaved A/B: before = the commit before this work (5b0e3222), after = this work; same page, same view
(`#titancity?place=market_1&crowd=N&tier=T`), 390 x 844, 45 frames each after 20 s, run order before500, after500,
before2000, after2000 for each tier (two tiers in parallel on the same machine). Software renderer (SwiftShader),
so GPU times are relative only and noisy (5.5 to 6.8 s a frame in both builds). Data:
https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/bench/drift-crowd-ab-20261215.json

| tier | crowd | build | people triangles | people draws | frame triangles | frame draws | people CPU ms (page, median) | scene GPU ms |
|---|---|---|---|---|---|---|---|---|
| quest | 500 | before | 73,884 | 3 | 420,580 | 61 | 13.7 | 6,799 |
| quest | 500 | after | 120,588 | 5 | 467,932 | 63 | 12.6 | 5,495 |
| quest | 2000 | before | 237,396 | 3 | 584,494 | 61 | 20.1 | 5,636 |
| quest | 2000 | after | 367,350 | 5 | 714,742 | 63 | 25.3 | 6,325 |
| phone | 500 | before | 81,456 | 4 | 427,750 | 61 | 10.9 | 6,628 |
| phone | 500 | after | 134,976 | 5 | 481,312 | 63 | 16.3 | 5,469 |
| phone | 2000 | before | 243,498 | 3 | 589,348 | 61 | 22.7 | 6,272 |
| phone | 2000 | after | 379,218 | 5 | 724,402 | 63 | 25.4 | 6,198 |

- Triangles of the people: +55 to +66 % (the far bake 744 or 876 against 468 a figure; dots 132 or 174 against 102).
  The whole frame: +11 to +13 % at 500, +22 to +23 % at 2,000. Draws: +2 (one far and one dot mesh for the robots).
- Page CPU numbers are from a cold JIT on a loaded machine (the skill says 20 to 60 times Node); the steady CPU is the
  Node run below.
- Node, the crowd as the page mounts it (`node scripts/crowds-cpu.mjs --rebuild 500 2000`, eye walking east from
  the market for 60 s at 72 Hz, two interleaved rounds, before checkout 5b0e3222 and after this work rebased on
  master), median ms a frame:

| tier | crowd | before (round 1, 2) | after (round 1, 2) |
|---|---|---|---|
| desktop | 500 | 0.56, 0.52 | 0.73, 0.72 |
| quest | 500 | 0.61, 0.50 | 0.72, 0.52 |
| desktop | 2000 | 3.05, 2.89 | 3.20, 3.24 |
| quest | 2000 | 2.74, 2.68 | 3.10, 3.23 |

  About +0.1 to +0.2 ms at 500 and +0.2 to +0.5 ms at 2,000 (the longer `personSignals` and the dressing of each
  district). The Node runs shared the machine with the browser bench, so p99 and max are not comparable.
- Where the cost could come back: the far bake of a robot is the largest part (876 triangles); a 4-side ring
  tessellation for the far level or dropping the drone and halo from the far bake are the first things to try (not measured).

## 5. What still differs from Drift

- No skaters on the cable (Drift kind 4): our crowd has no cable lanes.
- No quilted weave, seams, chest/shin texture or tholin dust gradient: a part has one colour (a palette slot).
- Retroreflective bands: Drift flares them with pow(n.v, 4); ours glow evenly (near and mid: a fixed `emit`; far:
  by the sun's height), so a band does not flash as a figure turns.
- Exo: no pistons, no two-toed feet; the far bake scales the exo uniformly. Android: no face detail in the mask.
- The pack does not swing; glider legs do not trail behind in the glide.
- Room people are lit by the crowd's fleet light at the room's lamp colour, not by Drift's room light; far room
  people (rare) are lit by the sun term of the baked mesh.
- Drift has no children; ours are lopers (a small suit).
- Drift Lite has no walkers, so "against Drift Lite" compares a city with people to one without; the people
  comparison is against Drift full.

## 6. Not verified

- No real GPU, no phone, no Quest: every frame is software (SwiftShader or lavapipe). Costs are relative.
- The close-up sheet shows each kind in the market crowd, not one figure alone.
- Room crowds in Low Orbit Bar, Lantern Cellar and Warmhouse Club were checked in Node (places inside the floor,
  people drawn), not captured.
