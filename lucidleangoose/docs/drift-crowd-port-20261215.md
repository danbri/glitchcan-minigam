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
- (Section 7 added the quilting, seams, weave and tholin dust at the near and mid levels; far and dot: one colour a part.)
- Retroreflective bands: near and mid flash with pow(n.v, 4) since section 7; far and dot glow evenly (by the sun's height).
- Exo: pistons and two-toed feet at the near level since section 7 (mid and far: not); the far bake scales the exo
  uniformly. Android: the mask has a brow, cheek seams, a grille and a nose ridge (near and mid, section 7).
- The pack swings and glider legs trail in the glide since section 7.
- Room people are lit by the crowd's fleet light at the room's lamp colour, not by Drift's room light; far room
  people (rare) are lit by the sun term of the baked mesh.
- Drift has no children; ours are lopers (a small suit).
- Drift Lite has no walkers, so "against Drift Lite" compares a city with people to one without; the people
  comparison is against Drift full.

## 6. Not verified

- No real GPU, no phone, no Quest: every frame is software (SwiftShader or lavapipe). Costs are relative.
- The close-up sheet of this section shows each kind in the market crowd, not one figure alone (section 7 has
  one figure alone).
- Room crowds in Low Orbit Bar, Lantern Cellar and Warmhouse Club were checked in Node (places inside the floor,
  people drawn); section 7 captures the cellar and the club.

## 7. The near look: soft shapes, Drift's materials, no speckle (2026-12-15, second pass)

The first pass (sections 2 to 4) gave the right kinds and mix, but at the near level the figures read as blocky
mannequins: hard boxes and tubes, one flat colour a part, cross-fade speckle. This pass changes the near and mid
levels only; the far and dot bakes are tessellated from the mid program as before.

### Shape (`src/engine/characters/person-field.js`)

- Smooth unions with a k for each joint: arms 0.02 m (shoulder, elbow, wrist), legs 0.04 m, torso 0.06 m, the
  android head 0.04 m. Parts in different regions do not blend (a region is marched alone), so the torso is one
  region: at the near level a pelvis ellipsoid, an abdomen taper (pelvis to chest, 0.78 of the hip to 0.86 of the
  chest), a chest ellipsoid, the shoulder taper and the neck; at mid the abdomen and the chest.
- Legs at the near level: thigh, shin, a calf ellipsoid turned with the shin, and the shoe; the thigh is first, so
  its frame is the leg's frame for the materials.
- Exo legs (near): thigh and shin, a piston from the thigh to the shin, two toes from the ankle (`ClawA`, `ClawB`),
  and a knee lamp. Pack: a rounded box (0.04 m) that turns with `packTurn`.
- Android: the masked head is a skull and a jaw in a smooth union with the `mask` finish (below).
- Motion: the pack swings from a pivot at the top of the back (0.16 rad at twice the step rate, lagging the step);
  in the glide the glider's legs trail 0.45 rad behind the hip.

### Surface (`src/engine/materials.js`, ids 22 to 31; one s-expression each, compiled to WGSL and GLSL)

Values from `drift-city/src/scene.wgsl`, case 24 (pedestrian materials, parts 1 to 10) and `propPerson` case 20:

| finish | where | from Drift |
|---|---|---|
| `suit` | loper, glider, exo: body and arms | quilt 1 - 0.22 pow(abs(sin(26 y)), 12); weave noise at 55/m (0.82 + 0.26); mottle at 6/m (0.85 + 0.25); seam a*0.55 + 0.03 |
| `suitLeg` | loper, glider: legs | weave and mottle; tholin dust (0.32, 0.2, 0.1) to about 0.5 + 0.2 mottle m above the ground, 0.85 at the boot |
| `boot` | boots and gloves | scuffed rubber at 40/m, tholin cake (0.28, 0.17, 0.09) on what faces down |
| `visor` | visors, bubbles | black glass, the sky at 0.3 + 0.6 Fresnel, glint x 1.6, gold tint from the paint; face glow (1, 0.7, 0.45) |
| `shell` | android body | lacquer: sky at 0.2 + 0.6 Fresnel, pow(n.h, 60) x 0.4 |
| `mask` | android head | the shell plus a brow, cheek seams, a mouth grille and a nose ridge (head frame) |
| `band` | chest and shin bands | (0.9, 0.95, 0.85) x pow(n.v, 4) x (0.04 + 0.35 night): the band flashes where it faces the eye |
| `cape` | glider capes | noise normal, back light 0.45, sheen; emission (0.05 + 0.4 night) |
| `fitting` | packs, belts, frames, exo legs | painted metal chipped to (0.55, 0.56, 0.58), spec 0.85 to 0.9 |
| `cloth` | coats, casual clothes, skirts, hats, hoods, scarves | wool noise at 38/m (x 0.78 + 0.34), fleck 0.05, grazing sheen |

- The clothes' finish of a person is a parameter (`fUpper`, `fLower`; outfits.js `kindFinishes`): a slot of the
  crowd program changes kind as people move between slots. `field-program.js` now accepts `finish: { var: ... }`.
- Night is Drift's `u.windows`: vehicle-sdf.js `fleetLight` gives `night` (0 day, 0.43 dusk, 1 night) and
  field-fleet.js writes it where env 5 finishes read it (`c.species`).
- Changed from Drift's values, with the reason: the visor glow is half Drift's (0.015 + 0.09 night) and fades to the
  rim (n.v squared): our hard emission is added after the tone transform, and at Drift's value the bubble read as an
  opaque peach ball at night. The chips start at 0.8 of our noise, not 0.72 (ours made blotches).
- Fine detail fades out where a pixel is wider than it (`c.footprint`), so the far side of the mid band does not
  shimmer.

### The cross-fade speckle

Three causes, three fixes: (1) the slot cap (`sdfSlots`) traded people between near and mid every frame when two
were at the same size on screen; body.js now sorts with a 1.25 priority for the present holder of a level.
(2) The dither cell was 2 cm of object space, so a near figure showed large blocks; it is now the size of a pixel
at that distance (field-shader.js `ditherCut(w, p, eye)`; gpu-mesh.js kind 29 by `fwidth(i.local)`, computed before
the branch for uniform control flow). (3) Close-up captures were taken during the fade; the capture tool now waits
until nothing fades. The dither stays only during the 0.35 s change of level.

### Room crowds off the band (the Titan agent's report)

After 4e3f9a48 a capture of `#titancity?place=lantern_cellar` showed room people standing in a line in front of the
band. Cause: the cellar's standing spots were at x 8.4 to 9.6 on the centre line, between the door and the stand.
Fix (`src/worlds/titan-crowd.js`): the stand's box (a crowd static) now reaches `STAND_APRON` (1.3 m) toward the
door; the cellar's spots leave the middle open (pairs at z = +/-1.7 to +/-3.6); the club's two spots at x 16.5 moved
to 15.4, z = +/-4.2. Check: tests/drift-crowd.test.js "room crowds keep off the band's stand and its apron" (every
band player on the stand, every spot clear of the apron, 60 s of each band room with nobody on the stand or apron).
A Node run of all four rooms for 180 s: nobody on a stand or an apron; nearest person to a band player 2.76 m
(cellar), 8.18 m (club); The Cold Tap and Low Orbit Bar have no band.
Capture: https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/img/drift-crowd-look-rooms-20261215.jpg
(https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=lantern_cellar and
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=warmhouse_club).

### Captures (390 x 844, headless Chromium, WebGPU on SwiftShader)

- Close-ups, one figure alone (everyone else hidden), loper, glider, exo, android, day and night, eye 2.4 m off the
  head, front three-quarter, `&tier=desktop` and `player.scale = 1` (full-resolution fields, so the surface can be
  seen): https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/img/drift-crowd-look-closeups-20261215.jpg
- Night market beside Drift full (Drift's panel is the committed capture of section 3: Drift did not change),
  ours on the phone tier the headless page picks (half-resolution fields), day and night:
  https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/img/drift-crowd-look-market_1-day-20261215.jpg
  and https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/img/drift-crowd-look-market_1-night-20261215.jpg
  (https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1 and
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1&time=2026-12-25T00:00:00Z).
- What I see (my own check; the owner judges): the figures are rounded, with soft joints, a pelvis, calves, a
  waist; lopers have a quilted, mottled suit with tholin on the shins and caked boots, a black bubble with the sky
  and a glint; by night the chest lamp, the chest and shin bands and the exo knee lamps light, the android bands and
  halo glow, and the visor shows a faint face glow. Gliders' capes are still flat slabs of one colour. Drift full is
  softer still (its whole frame is grainy and bloomed); its figure at the eye is much closer than any of ours.

### Cost

Interleaved A/B, before = 3a913144 (the commit before this work), after = this work; `#titancity?place=market_1`,
crowd 500 and 2,000, `tier=quest` and `tier=phone`, 390 x 844, 42 frames each after 20 s, order before500,
after500, before2000, after2000, the two tiers in parallel (`scripts/crowds-browser.mjs --plan counts --tier`).
Software rendering: GPU ms are relative, and they move 30 to 40 % between runs of the same build. Data:
https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/bench/drift-crowd-look-ab-20261215.json

| tier | crowd | fields GPU ms, run 1 (before / after) | run 2, final (before / after) | triangles before / after (run 2) |
|---|---|---|---|---|
| quest | 500 | 98.6 / 136.0 | 139.2 / 140.6 | 533,980 / 532,522 |
| quest | 2000 | 89.3 / 116.2 | 101.9 / 96.6 | 783,022 / 773,854 |
| phone | 500 | 116.0 / 182.6 | 163.1 / 197.2 | 546,664 / 547,702 |
| phone | 2000 | 73.8 / 95.8 | 85.5 / 90.4 | 790,486 / 780,700 |

In these views the people at the eye are mid (5 to 32 people), none near. Run 1 was before the fine noise became a
branch on the pixel's size (`when` in the finish: a mid figure no longer computes the weave, the wool, the scuffs
or the chips). Draws (65) and the bakes (far and dot) do not change.

Near people (the eye 2.4 m off the nearest person, crowd 500, 40 frames, a scratch tool on the same page timer):

| tier | near / mid | fields GPU ms before | after |
|---|---|---|---|
| phone | 1 / 0 | 196.2 | 249.9 (+27 %) |
| quest | 4 / 3 before, 4 / 1 after | 1,112 | 1,677 (+51 %) |

So a near person costs more to march and shade than before: one more primitive in the torso and in each leg (two
more in an exo leg), bounds grown by the smooth unions, and the finishes' per-pixel code (noise, seams, quilting)
at the near level. The half-resolution fields stay on for Quest and phone (`fieldScale`), and the near slots stay
4 on those tiers (`sdfSlots`). Whether 4 near people fit the Quest's frame time is not known: no Quest was used.
First things to try if they do not: drop the calf ellipsoid and the second toe at the near level on the quest tier,
or march the near people with the mid program beyond 4 m.

CPU (Node, `node scripts/crowds-cpu.mjs --rebuild 500 2000`, two interleaved rounds, median ms a frame): before
0.70 / 1.19 (desktop 500), 0.56 / 0.62 (quest 500), 3.31 / 2.90 (desktop 2000), 3.02 / 2.66 (quest 2000); after 0.56 /
1.06, 0.45 / 0.61, 2.41 / 3.38, 2.59 / 2.81. No difference above the noise (the pack swing, the claws and the
finish lookup are a few multiplications a person).

### What still differs from Drift

- Capes are rounded slabs with a noise normal, not cloth; no glider wing membrane.
- The far and dot bakes keep one colour a part (no quilting, dust or band flash there).
- The dust height is one value for lopers and gliders (0.5 + 0.2 mottle m); Drift uses 0.7 m for lopers and 0.35 m
  for the rest. The quilting is in the crowd's y, not the person's (Drift: the band 0.95 to 1.45 m only).
- The mask's normal ripple turns with the head's frame only, not the actor's heading.
- On Quest and phone the fields are marched at half resolution: edges are stair-stepped at 2 px.
- Drift's whole-frame treatment (grain, bloom, rim light at night) is the compositor's work, not the people's.

### Not verified

- No real GPU, Quest or phone: every frame is SwiftShader; costs are relative, and the Quest frame budget for 4
  near people is not checked.
- Casual and coat close-ups (Earth, rooms) were not captured one figure alone; the `cloth` finish is seen only in
  the room capture.
- The pack swing and the glider leg trail were checked by the frame-rule test and by eye in single frames, not in
  motion.

## 8. Motion faults of the Drift kinds on a phone (2026-12-15, third pass)

Owner, 2026-12-15, verbatim, after the Titan market on an iPhone (Lite): "The humanoids are promising but weird many
have oddly behaved flappy things like capes. Some get stuck in suggestive clusters. Some walk like overactuated
robotics studies of bots looking like they pooped themselves. Some lope along like on moon."

The full record is `docs/characters-20261215.md` section 12; the map of how every animated thing moves is
`docs/animation-map-20261215.md`. What changed for the Drift kinds (`src/engine/characters/outfits.js`,
`person-field.js`):

- **glider**: the hop push is 0.3 to 0.4 m/s (was 1.05 to 1.25), the arms 0.2 out (was 0.36), the lean 0.08 (was
  0.2). The wing-cape hangs from the top of the back on its own physics (an XPBD chain near the eye, a damped
  pendulum at mid), in Titan's gravity and air. Drift draws the cape at an angle from speed; the bakes (far, dot)
  and props still do.
- **loper**: the push is 0.22 to 0.28 m/s (was 0.48 to 0.6). The lope is no longer the kind's look at every speed:
  it starts at the Froude walk limit (about 0.95 m/s on Titan), and 15 % of all people (any kind) start at 0.8 of
  it. This differs from Drift, where every loper hops.
- **android**: stride 0.8 of a human's (was 0.62), step lift 0.07 (was 0.04), the body tremble 1.5 mm (was 5 mm), the
  head turns in eased steps (was a jump).
- **exo**: the same gait as a person (stance knee about 11 degrees, was 41).
- Body radius by kind (`RADIUS_OF`): exo 1.3, loper 1.2, android 1.15, coat 1.05 times a casual person, so the
  crowd keeps the wider bodies apart.
- Rooms (`indoors: true`): no lope.
