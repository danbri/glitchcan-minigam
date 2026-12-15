# Night windows from building data (2026-12-15)

The owner, on the note "The windows are a pattern. They do not come from data about floor use." (section 6 of
[sun-sky-20261214.md](sun-sky-20261214.md)): "fix it."

Now each building's lit windows come from its floor count, its floor height and its use, and the lit share of each use
follows the local time of day and the day of week of the world's instant. Where the data give no floor count or no use,
a typed default fills the gap, and the tools say so (section 6).

Live after the next rebuild of `app/` (this commit does not rebuild it):
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial, then
`set_time {"time": "2026-12-15T19:00Z"}` and `go_to {"lon": -0.0215, "lat": 51.5045, "range_m": 1300, "pitch_deg": 6,
"heading_deg": 62}` (the towers from across the river, 19:00 London). `features_at {"lon": -0.019461, "lat": 51.50489}`
gives One Canada Square's `building.night`.

## 1. Sources

Open licences only. No names, addresses or other attributes of people. The cwplans personal-data exception does not
apply here (it covers danbri/londat only).

| Source | Gives | Licence | Used | Where |
| --- | --- | --- | --- | --- |
| OpenStreetMap `building=*` per outline, via londat `cwplans/docklands/data/building-keys.json` (`b` building value, `l` building:levels, `p` parent outline) | use per building; for a `building:part` with no use, its parent's | ODbL 1.0 | yes | `public/london/night-use.json` |
| OpenStreetMap `building:levels` (less `building:min_level`) and Wikidata P1101 (floors above ground), via londat `area.js` field `fl` | floor count per building | ODbL 1.0 / CC0 | yes | `night-use.json` `levels`, `lsrc` = 1 |
| OpenStreetMap `building:levels`, via `building-keys.json` `l` | floor count where `area.js` has none | ODbL 1.0 | yes, only when height / floors is 2.4 to 6.5 m (820 rejected) | `night-use.json` `lsrc` = 2 |
| OpenStreetMap shop and amenity tags on or in an outline, via londat `materials.json` evidence bits 32 (shop or amenity tag on the outline) and 64 (a shop point inside) | a shop or café on the ground floor ("podium") | ODbL 1.0 | yes | `night-use.json` `use` (podium flag) |
| `map.json` floors (the #london model's own `building:levels` / Wikidata column) | floor count of the 1,576 #london facade rows | ODbL 1.0 | yes (as before; the night facts now use it) | `public/london/map.json` |
| Moglob compact boxes (cell tiles): height and height source per box | floor count where the height came from OSM `building:levels` or Overture `num_floors` (height = floors x 3 m) | ODbL 1.0 (OSM, Overture) | yes, in the shader (section 3) | instance matrix |
| Moglob `features.json` (named features, kind and levels, per cell) | kind and levels of 6,171 named buildings in cell 8-255-201 | ODbL 1.0 | **no** (not joined to the boxes; next step) | |
| Overture buildings `class`, `subtype`, `num_floors` (S3 `overturemaps-us-west-2`, reachable from this VM) | use and floors per building, London-wide | ODbL 1.0 (OSM-derived parts), CDLA Permissive 2.0 (others) | **no** (the join to the compact boxes is not done; next step) | |
| londat `materials.json` field `u`, evidence bit 128 | a use that mixes in the londat registry | not open; holds personal data | **no**, on purpose | |
| londat `cwplans/registry/buildings.json` | occupiers by building | not open; personal data | **no**, on purpose | |
| JPMorgan Riverside South: londat `proposals.json` (height 265 m, `floorBands` 55 marked "estimates") and the 2008 LDD permission PA/08/02249 (Riverside South 1, Class B1 office, OGL v3.0) | height; an office use class for the site | OGL v3.0 | height only; the 55 bands are estimates, not data, so not used | section 5 |

Registry entry: `osm-building-use` in `src/engine/sources.js` (licence ODbL 1.0, attribution "© OpenStreetMap
contributors ... joined to the Docklands model by danbri/londat"); added to the base sources of `london` and `moglob`.
The `wikidata` entry now names P1101. Credits: `public/london/credits.txt`.

### Coverage

`scripts/build-night-use.mjs` (reads the londat clone; `LONDAT_DIR`, default `/home/user/londat`) writes
`public/london/night-use.json` (format `lucid-goose-night-use-1`, ODbL 1.0, 263 kB): one row per building of the londat
`area.js` model (41,803 rows, export of 3 October 2026).

| Set | Buildings | Use from data | Floors from data | Both |
| --- | --- | --- | --- | --- |
| All `area.js` rows | 41,803 | 29,594 (71 %; 27,987 own tag, 1,607 parent) | 13,782 (33 %; 641 `area.js` `fl`, 13,141 `building:levels`) | |
| Within 1 km of the origin (One Canada Square area) | 1,856 | 1,587 (86 %) | 1,057 (57 %) | 996 (54 %) |
| Within 3 km | 19,856 | 16,795 (85 %) | 8,734 (44 %) | 8,382 (42 %) |
| #london facade rows (`map.json`) | 1,576 (all matched) | 1,365 (87 %) | 918 (58 %) | 865 (55 %) |
| of these 60 m or taller | 141 | 128 (91 %) | 109 (77 %) | 105 (74 %) |
| #moglob gap buildings (`gap.json`) | 34,219 | 23,746 (69 %) | 10,786 (32 %) | 9,068 (27 %) |
| Moglob compact boxes within 5 km | 47,180 | 0 (the tiles carry no use) | 17,395 (37 %, height source `osm-levels`) | 0 |
| Moglob compact boxes within 10 km | 326,918 | 0 | 63,808 (20 %) | 0 |

Uses of all rows: residential 24,491, office 1,531, civic 802, industrial 879, retail 769, car park 493, none 534
(roof, bridge, construction ...), hospital 60, hotel 35, unknown 12,209 (mostly `building=yes`). 3,883 rows have a shop
ground floor. Only 35 hotels: many hotels in OSM are a `tourism=hotel` point or a tag on a `building=yes` outline, which
`building-keys.json` does not carry (next step: the tourism tag on the outline).

## 2. The model

Per building (`src/engine/night-windows.js`):

- **Floors.** A floor count from data (`parseLevels` reads "12", "12;14", "4-6") is believed when the height divided by
  it is 2.4 to 6.5 m; else floors = height / typed floor height, rounded: homes 3.05 m, hotels 3.15 m, offices 4.0 m,
  hospitals 4.0 m, civic 4.2 m, shops 4.5 m, car parks 3.0 m, industrial 6.0 m, unknown 3.3 m (`FLOOR_HEIGHT`). The
  floor height used is height / floors, so the bands fit the walls.
- **Use.** From the OSM `building=*` value (`useOfType`, 95 values in 9 classes), else the parent outline's.
  `building=construction` is "none" (no rooms lit). A shop or amenity on or in the outline sets the podium flag (a shop
  ground floor).
- **Floors in the shader.** Lobby on the ground floor (offices, hotels, and other blocks over 20 m), a shop front when
  the podium flag is set (lit by the shop share), no lit rooms on the top floor of a block over 45 m (plant), and a dark
  plant floor every 14 to 23 floors above 100 m (by the seed).
- **Seed.** FNV-1a of the building's key (the `area.js` row, the gap row), 0 to 1023; stable over reloads. Cells use a
  hash of the box centre. The seed picks which floors, zones and flats are lit, the plant-floor interval, the office
  light colour (3700 to 5200 K) and whether a lower block has a lobby.
- **Occupancy.** A lit share per use from the local hour and day of week of the world's instant (`world.sunInstant` in
  `world.timeZone`, default Europe/London; with no instant, a Wednesday at 22:00, Moglob's default). Homes, offices,
  hotels and shops are Moglob's `nightClock` tables (londat `cwplans/docklands/materials.js` `NT`) with its rules: the
  small hours belong to the evening before, Friday and Saturday nights run later, weekend offices stay mostly dark
  (at least 15 %), Friday offices empty earlier, Sunday shops close early. Added here, and **estimates**: civic
  (schools, stations, churches; dark at night), industrial, car parks 0.85 all night, hospitals 0.62 all night.
  Unknown use: the home share below 30 m, the office share above 60 m, smooth between.

  | Local time, Tuesday | homes | offices | hotels | shops |
  | --- | --- | --- | --- | --- |
  | 07:00 | 0.26 | 0.45 | 0.38 | 0.55 |
  | 13:00 | 0.10 | 0.86 | 0.12 | 0.95 |
  | 19:00 | 0.43 | 0.52 | 0.52 | 0.85 |
  | 22:00 | 0.36 | 0.30 | 0.48 | 0.45 |
  | 23:30 | 0.22 | 0.24 | 0.35 | 0.27 |
  | 00:00 | 0.17 | 0.22 | 0.30 | 0.22 |

  Offices keep about a fifth of their floors lit after midnight (Moglob's table: cleaners, security, trading floors).
- **How a share lights a building.** Offices light whole floors in zones of 6 to 11 bays (a lit floor has 82 % of its
  zones lit; a dark floor a few rooms). Homes and hotels light flats of 2 to 4 bays (hotels 1), the same split on every
  floor, most rooms of a lit flat. Car parks: every floor, dim green-white. Colour: homes mostly warm, hotels warmer,
  offices and hospitals by building.

## 3. Rendering

- **#london towers (facade kinds 1 to 20, `gpu-facade.js` `ldnNightWindows`).** The floors already came from
  `map.json` or `londonFacade.js` `schedule()`; the use code is now packed into the fraction of `panel.w`
  ((1 + use + 16 x podium) / 64, so `round(panel.w)` keeps the wall seed). With a use, the occupancy is the use's share
  (homes and hotels times 0.75 to 1.25 by district, offices whole floors), the ground floor a shop by the shop share
  when the podium flag is set. With no use, the old rule scaled by the clock.
- **Gap buildings in #moglob (`moglob-gap.js`).** A per-vertex Uint16 `panel` record:
  `[floors, floor height cm, (base + 100 m) dm, use + 16 x podium + 32 x seed]` (`nightRecord`), rewritten when the
  ground is resampled. The shader takes the floor from the record's base, so the bands start at the foot.
- **Cell buildings in #moglob.** No new attribute: `mesh-batch.js` does not merge a mesh with a `panel` attribute, and
  the cells are merged. A compact box is a unit box scaled by (length, height + 3 m drop, width), so the vertex shader
  reads the height from the instance matrix: floors = round((height) / 3 m), the cells' storey, which gives the data
  floor count where Moglob took the height from `building:levels` or Overture `num_floors`. Use unknown (the mix by
  height). Merged cell outlines carry no foot: 3.75 m floors from the frame (typed default).
- **Place-layer models (`place-layers-scene.js`).** `markNightWindows(root, gain, record)` adds the same `panel` record
  to each lit mesh; `modelNight` takes floors and use from the manifest when it has them, else the typed office tower.
- **Shader (`gpu-mesh.js` `buildingNight`, kind 0 with a night gain).** Floor bands at the record's floor height from
  the base; bays by use (offices 1.5 m, homes 2.6 m, hotels and car parks 3.6 m); the clock in uniform slots 72 to 74 and 76 to 78 (glow.w, slot 79, is the clear coat of vehicles)
  (`windowClock`, once a minute of the instant). Level of detail as before: where a pixel spans more than a bay a floor
  shows its mean, so lit office floors stay bands; past a floor, the building's mean. By day the function returns
  after the derivatives.
- **`gpu-mesh.js` change (shared file):** the vertex block that fills `o.wall` / `o.panel` for kind 0, `useShare` and
  `buildingNight` in place of `placeNight`, and 7 uniform floats in `draw()`. No new binding, no new vertex buffer for
  cells or #london.

## 4. Cost

Software renderer only (WebGPU on Dawn's SwiftShader in headless Chromium, 960 x 600 at Rendering 0.5): relative
numbers, nothing about a Quest 3. A frame takes 5 to 15 s here, so a 30 s bench gets 1 or 2 frames.

**GPU scene pass, river view at midnight** (`?gputime=split`, `scripts/windows-browser.mjs --time 150`, two runs of
each build, alternating):

| Build | Run 1: frames, median | Run 2: frames, median | Mean of medians |
| --- | --- | --- | --- |
| before (eefe4e24) | 13, 6,585 ms | 17, 4,779 ms | 5,682 ms |
| after | 13, 6,109 ms | 14, 5,553 ms | 5,831 ms (+2.6 %) |

The two runs of one build differ by 27 % (before) and 9 % (after); the difference between the builds (+2.6 %) is
inside that noise. No cost is measurable on this machine.

**Bench, `moglob-night` and `moglob-night-quest`** (`node scripts/bench.mjs --only moglob-night,moglob-night-quest
--dist <build>`, plain and `[gputime=split]`): 1 or 2 frames a scenario, so `--compare` flags changes of -28 % to +43 %
in both directions on identical draw counts; noise, not a result. Scene pass before fields, split variants: moglob-night
6,675 ms before, 7,440 ms after (1 frame each); moglob-night-quest 4,602 ms before (2,394,057 vertices), 5,690 ms after
(2,768,697 vertices: the streaming reached a different state). Draw calls and vertex counts: unchanged by this change
(86 and 4,249,017 in the moglob-night split run of both builds). Page errors: one 404 in both builds, the same.

What the change adds per pixel, on lit materials at night only: about 12 hashes and two `fwidth`s in `buildingNight`
(the old `placeNight` had about 8); by day the function returns after the derivatives. Per frame on the CPU: one
`Intl` call a minute of the instant (`windowClock` is cached) and 7 floats per draw. No new texture, binding or vertex
buffer for the cells or #london; the gap buildings carry 8 more bytes a vertex (a Uint16 x 4 record). A Quest 3 check
(`?gputime=split` on the device, the `quest-webxr` skill) is still to do.

## 5. The proposal (JPMorgan Riverside South)

londat has no scheme floor count and no uses per floor for the proposal: `proposals.json` gives a height of 265 m and
55 "floorBands" marked as estimates; the 2008 permission PA/08/02249 (Riverside South 1) gives Class B1 office for the
site, not floors. So the model takes the **typed office-tower default**: 265 m / 4.0 m = 66 floors of 4.02 m, use
office. `features_at` and `describe_view` say "typed default: 4 m a floor over 265 m" and "typed default (an office
tower); the scheme data give no use per floor". When a manifest item gets `night.floors` / `night.use` from a real
scheme document, `modelNight` uses them and reports the source.

## 6. Tool output

`features_at` (`building.night`) and `describe_view` (place items) report, read-only:

```json
{"floors": 50, "floor_height_m": 4.2, "use": "office", "shop_ground_floor": true,
 "floors_from": "OSM building:levels or Wikidata P1101 (map.json, via londat area.js)",
 "use_from": "OpenStreetMap building=commercial (via londat building-keys.json)",
 "shop_from": "an OpenStreetMap shop or amenity on or in the outline (via londat materials.json)"}
```

That is One Canada Square (`london-map:1457`). For 8 Canada Square (OSM name "Bank of America", `london-map:176`):
22 floors of 3.99 m, office, `floors_from` "typed default ..." (no floor count in the data). Cell boxes say whether the
height (and so the floor count) came from OSM or Overture floors or is a typed default, and that the tiles give no use.

## 7. Pictures

`node scripts/windows-browser.mjs --dist <build> --out <dir> --tag <name> [--world london]` (Chromium 158 headless
shell, WebGPU on Dawn's SwiftShader, `?offscreen&gputime=split`, 960 x 600, the local londat and Moglob clones, this VM
cannot reach the live sites). The river view: 1,300 m from (-0.0215, 51.5045), pitch 6, heading 62. Before = a build of
origin/master eefe4e24, after = this change. No page errors and no WebGPU validation errors in either.
After the rebase onto the shadows, trees and vehicles work (which moved the shop share from `glow.w` to `haze.z`, as
`glow.w` became the clear coat), a build of the rebased change gave the same picture and the same tool output, with no
page errors.

![00:00 London, before (left) and after (right)](img/windows-midnight-20261215.jpg)
![19:00 London](img/windows-1900-20261215.jpg)
![23:30 London](img/windows-2330-20261215.jpg)

- [windows-midnight](img/windows-midnight-20261215.jpg), [windows-1900](img/windows-1900-20261215.jpg),
  [windows-2330](img/windows-2330-20261215.jpg): Tuesday 15 December 2026. Before: the proposal is the same uniform
  grid at every hour. After: the proposal has 66 office floors, with more lit floors at 19:00 than at 23:30 and
  midnight; the towers behind follow their own use.
- The towers of the #london model behind: their facade shader already drew floors; now the lit share of each follows
  its use and the clock.

## 8. Still a default, not data

- Floors of 67 % of all model buildings (56 % within 3 km) and of 63 % of the Moglob boxes within 5 km: height over a
  typed floor height.
- Use of the Moglob cell buildings (all of them) and of 29 % of the model buildings: the home/office mix by height.
- Uses per floor: none in any source. Lobby, plant floors and the top floor are rules, not data; only the shop ground
  floor comes from data (OSM shop and amenity tags).
- The occupancy curves: Moglob's tables (shape from UK time-use surveys and office occupancy, set against photographs),
  not measurements of these buildings. Civic, industrial, car park and hospital shares are estimates added here.
- The proposal: all of it (section 5).
- Hotels are few (35) because `tourism=hotel` is not in the londat keys.
- The 6,013 outer #london context buildings (unlit kind 24) are unchanged.

## 9. Next steps

1. Join Overture `class`, `subtype` and `num_floors` (and the Moglob `features.json` kinds) to the compact boxes in the
   Moglob tile build, as a per-box use byte; the shader reads it from the instance colour's alpha.
2. Add `tourism=hotel`, `office=*` and `amenity` on the outline to `building-keys.json` in londat.
3. A floor count and uses per floor for the proposal from the scheme documents, if published under an open licence.
