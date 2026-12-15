# Time systems and place layers (design, 2026-12-14)

Status: steps 1 and 2 implemented and measured on 2026-12-14 (section 4). Steps 3 to 5 are open.

## Owner direction, 2026-12-14 (verbatim)

> I looked at our webmcp book
>
> "set_time takes a lighting name, not an ISO 8601 time: no world here has a clock."
>
> This is not true. It is a fictional region of multiverse but set on a real world for which earth humans already
> have need for temporal record keeping. Similarly on earth we have complexities eg Pangea times or origin of life,
> or formation of earth, etc.
>
> In practice we may always want interactive scenes, docs, experiences etc where it is more important to attend to
> emotional, historical, artistic. entertainment or imaginary considerations than to demand that all "places" eg
> bars, homes, ... castles etc map perfectly to agreed spacetime regions. In moglob this might manifest as users snd
> communities making placelike addons akin to KML. We have dabbled in this for "viz of a planning application"
> scenarios already in Moglob, the jpmorgan proposed building design, a kml-like model layer. Such things might come
> in as feeds or W3C LWS pods.

## 1. Time: named time systems, as named coordinate systems

Positions already name their CRS ([coordinates-20261214.md](coordinates-20261214.md)). Times get the same
treatment: a time value names its time system, and a result says which system it used and whether the value maps to
a real instant.

| Time system | Value | Maps to an instant? | Use |
| --- | --- | --- | --- |
| `iso8601` (default in Earth worlds) | ISO 8601 with Z or an offset; a time with no offset is the wall-clock time of the place; `now` | yes | Docklands, Moglob. Same form as Moglob's `set_time` (londat `docklands/api.js`). Sun and sky follow from the instant and the place. |
| `geologic` | years before present, or a named interval (for example Pangaea, about 335 to 175 Ma; formation of the Earth, about 4.54 Ga) | yes, with large uncertainty | Deep-time scenes. A world must say what it can show for that time; today none can, so the engine refuses with that reason, not with "no clock". |
| `titan-utc` | ISO 8601 instant | yes (implemented 2026-12-14, `src/engine/titan-time.js`; model and accuracy in [drift-convergence-20261214.md](drift-convergence-20261214.md)) | Drift City as a place on Titan: Titan's real day (15.95 Earth days, one orbit of Saturn) and Saturn's year (29.46 Earth years) give sun and Saturn positions. |
| `titan-settler` | the settlers' calendar of the Drift stories | no (story time) | The Org's calendar. Its confusion of Earth, Saturn and Titan years is a story element (the "calendar bug" in the `drift-city` skill), so the engine must keep it as the story has it and not "correct" it. |
| `lighting` | day, dusk, night, snow | no | A mood or look, chosen for emotional or artistic reasons. Valid in every world that has looks. |
| `narrative` | a named moment of a story or scene ("the night of the flood", "before the shop opened") | no | Scenes, documents and experiences where the story matters more than an agreed instant. |

Rules:
- A result always gives `time_system`, the value as given, and `instant` (UTC ISO 8601) or `instant: null` with the
  reason (story time, a look, no data).
- `set_time` with an ISO 8601 value in an Earth world computes the sun position at the view's place and sets the
  look from it (the current worlds have day and night only; dusk and finer light come later). It reports the sun
  elevation it used.
- A refusal names what is missing (no data for that epoch, no clock in this story), never "no clock" for a real world.

## 2. Place layers: places that need not match agreed space-time

Communities and people add places as layers, as KML does, and as Moglob already does with:
- the KML layer (londat `docklands/layers/kml.js`, `?kml=`, "My KML" feeds),
- the hosted model layer for planning proposals (londat `docklands/layers/riverside-south.js`, manifest version 1:
  `model`, `longitude`, `latitude`, `altitude`, `altitudeMode`, `heading`; shown only for years from 2026 with the
  note "Indicative geometry, not measured or approved"). The proposed JPMorgan building design is in this layer.

A place layer item has:
- **where**: a geometry in a named CRS (WGS 84 by default), or no geometry at all (a place that is only in a story),
  or a geometry that is knowingly approximate ("somewhere near the river").
- **when**: an interval in a named time system (above), or none.
- **status**, shown to the person, never hidden: `existing`, `proposal` (planning application), `historical`,
  `reconstruction`, `artistic`, `fictional`, `memory`. The engine labels anything that is not `existing` so nobody
  takes a proposal or a story for a fact.
- **content**: name, text, a glTF model, an SDF character or scene (Lucid S-expression), a splat, media.
- **source and licence**: the feed or pod it came from, the licence, the credit line.

Format: KML import (as Moglob), and a JSON-LD manifest with an inline `@vocab` only (repository rule: no remote
`@context`). Parse and query with `@factoidal/core` (repository rule).

Sources:
- static files hosted with the page;
- feeds (Atom, RSS, ActivityStreams collections) that list layer items;
- W3C Linked Web Storage (LWS) pods, read with the person's own login; the page fetches only after a tap (londat data
  policy) and never sends the person's location out.

Ethics (glitchcan-minigam `CLAUDE.md`): personal places (homes, memorials, named people) come only from the person
or community that owns them, with consent, and never from a public dataset's personal fields. The Bristol trees
rule stays: no sponsorship or memorial fields in any layer.

## 3. Steps

1. `set_time` with `time_system` and ISO 8601 instants in Docklands and Moglob (sun position from the instant and
   the place); `lighting` everywhere; refusals that name the missing data. Same form in `get_view` (`time`).
2. A place-layer module in Lucid Goose: KML and the manifest above; status labels; the Moglob proposal layer (the
   riverside-south manifest) as the first test, loaded from the same host as the page.
3. Feed and LWS pod sources, after a tap.
4. `titan-utc` and `titan-settler` for Drift City (with the owner's answer to the open question in the `drift-city`
   skill: which "Titan year" the story's 100 years are).
5. `geologic`, when a world can show deep time.

## 4. Implemented (steps 1 and 2), 2026-12-14

### Step 1: time systems

- Code: [`src/engine/time-systems.js`](../src/engine/time-systems.js) (the registry `TIME_SYSTEMS`, `readTime`, the
  sun, the wall clock), `set_time` and `get_view` in [`src/engine/webmcp-world.js`](../src/engine/webmcp-world.js)
  (`WORLD_API_VERSION` 0.2.0). Tool reference: [webmcp-20261214.md](webmcp-20261214.md), "Time systems".
- `set_time {time, time_system, time_zone}`. Implemented systems: `iso8601` (default in `london` and `moglob`: Z or an
  offset; a time with no offset is the wall clock of the place, Europe/London, with Moglob's rule for a repeated or
  skipped hour; `now`) and `lighting` (day, dusk, night, snow; `instant: null`, reason "a look, not an instant").
  `geologic`, `titan-utc`, `titan-settler` and `narrative` are accepted names, refused with the missing data or
  story clock in the reason. Drift City takes lighting names only, and passes them to its own `titan_set_time` as
  before; an Earth instant there is refused with the reason that Titan's systems are not implemented.
- The sun: the NOAA solar position algorithm (Meeus, ch. 25, low accuracy) with the hour angle from the apparent
  sidereal time, at the looked-at point of the view. Not Moglob's code: Moglob uses Astronomy Engine (a vendored
  script, `sky3.js` `sunAltAt`); a 40-line function needs no vendored library, and the tests use Astronomy Engine as
  the reference.
- The look: night when the geometric sun elevation is below -6° (end of civil twilight; Moglob's night switch,
  `main.js` `altGeo < -6`); dusk from -6° to 6° where a world has dusk; else day. `london` and `moglob` have day and
  night only, so twilight is day, and the result says so (`look_reason`).
- `get_view.time` and `set_time` give: `time_system`, `value`, `instant` (UTC ISO 8601 or null with `reason`),
  `wall_clock`, `time_zone`, `place` (WGS 84), `sun_elevation_deg`, `sun_azimuth_deg`, `look`, `look_reason`.
  `describe_view` says, for example, "at 2026-12-14T21:00:00Z (sun -46° below the horizon, by night)".

Measured (`tests/time-systems.test.js`, Node 22):

| Reference | Value | This code | Difference |
| --- | --- | --- | --- |
| Meeus example 25.a, 1992-10-13 0h TD | declination -7.78507°, RA 198.38083° | -7.78481°, 198.38019° | 0.0003°, 0.0006° |
| NREL SPA example, 2003-10-17 19:30:30 UTC, 39.742476 N 105.1786 W | zenith 50.11162° (refracted), azimuth 194.34024° | 50.12688° (geometric), 194.33567° | 0.015° (the refraction at 820 mbar), 0.005° |
| Astronomy Engine, 8 instants and places (London solstices and equinoxes, Tokyo, 40° S, 2000-01-01 at 0, 0) | geometric altitude, azimuth | | at most 0.0021° in elevation, 0.019° in azimuth |

### Step 2: place layers

- Code: [`src/engine/place-layers.js`](../src/engine/place-layers.js) (readers, statuses, the time gate, the
  same-origin rule, credit lines; no three.js), [`src/engine/place-layers-scene.js`](../src/engine/place-layers-scene.js)
  (groups, glTF models, markers and ribbons, pins, the credit line on the page, the clock), and a generic world hook:
  a preset field `placeLayers` in [`src/worlds/index.js`](../src/worlds/index.js), read by `setup()` after a world is
  built. `src/worlds/moglob.js` is not changed. Only `#moglob` has a place layer now; `#london` can take one with
  the same field.
- Readers:
  - KML 2.2 (the browser's DOMParser; written here, not copied from londat `cwplans/docklands/kml.js`, which has no
    stated code licence): Placemarks anywhere under Document and Folder; Point, LineString, Polygon with holes,
    MultiGeometry; LookAt; TimeSpan and TimeStamp as an `iso8601` interval; ExtendedData `status`, `licence`,
    `credit`, `source`, `note` only (the Document's give the layer's). A description is turned into plain text in an
    inert HTML document, scripts and styles dropped. Not read: styles, icons, NetworkLink, KMZ, gx extensions.
  - JSON-LD with `"@context": {"@vocab": "<IRI>"}` and nothing else (any other context is refused). With only
    `@vocab`, the compact keys are the vocabulary terms, so no expansion is needed, and `@factoidal/core` is not used
    (it is not installed in `lucidleangoose/`). Example below.
  - Moglob's hosted model manifest version 1 (`{version: 1, models: [{model, longitude, latitude, altitude,
    altitudeMode, heading, ...}]}`, londat `docklands/layers/riverside-south.js`): status `proposed` becomes
    `proposal`; the item's interval is from 2026 (Moglob shows the layer only for years from 2026); a model on
    another origin than its manifest is dropped, as in Moglob.
- An item: `geometry` (Point, LineString or Polygon in EPSG:4326, or null), `when` (an interval in a named time
  system, or null), `status` (`existing`, `proposal`, `historical`, `reconstruction`, `artistic`, `fictional`,
  `memory`; aliases such as `proposed`, `demolished`), `status_label` (null only for `existing`), name, text, model,
  height, heading, note, source, licence, credit.
- Shown to the person: the pin title starts with the status label ("proposal · JPMorgan Riverside South (proposed)",
  detail: the note); the pins show with the labels button (L). A credit line at the bottom left is always visible
  while a layer is on and has items shown; it names those items with their status first ("PROPOSAL: JPMorgan
  Riverside South (proposed) · Proposed buildings (hosted models) (proposal). Indicative geometry, not measured or
  approved. Model: ... Licence: not stated.").
- Time gate: an `iso8601` interval is compared with the clock's instant, or with today when the clock is a look. An
  interval in another system is shown with the reason that the clock cannot compare it. `set_time` sets the clock of
  the place layers.
- Tools: `list_layers` (place layers with status, credit, licence, counts, errors; then the scene layers) and
  `set_layer {id, on}`. `describe_view` gives `place_items` and names the items in view and shown in its paragraph.
- Loading: same-origin files only. `?places=0` turns the default layers off; `?places=/a.kml,/b.jsonld` adds
  same-origin files (a path on another origin is listed with the error "not on the page origin; not fetched").
  Nothing goes to another origin, and the person's location is never sent: the layers have no location input.
- Ethics: the readers keep only the fields they name; extended data names and values that match sponsorship,
  memorial, dedication, funder or occupant words are dropped (test: a KML `sponsor` and `memorial_text` never reach
  a layer).

Example JSON-LD place layer (`tests/place-layers.test.js`):

```json
{
  "@context": { "@vocab": "https://danbri.github.io/glitchcan-minigam/lucidleangoose/vocab/place#" },
  "@type": "PlaceLayer", "id": "stories", "name": "Places in the stories", "licence": "CC0 1.0", "credit": "Lucid Goose",
  "items": [
    { "@type": "PlaceItem", "name": "Crumble's bench", "status": "fictional",
      "geometry": { "type": "Point", "crs": "EPSG:4326", "coordinates": [-0.0195, 51.5049] },
      "when": { "time_system": "narrative", "start": "the first walk" } }
  ]
}
```

The vocabulary IRI is a name only; no document is published there yet.

### The riverside-south proposal (the first test)

- Source: londat `docklands/model-layers/proposals.json` (manifest v1) and `riverside-south.gltf` (469 kB, glTF
  generator "Moglob procedural proposal export": a procedural estimate, "Site-centre anchor, footprint, depth,
  orientation, floor bands and hidden elevations are estimates"; source named in the manifest:
  https://riverside-south.com/).
- Licence check (2026-12-14): londat has no blanket licence (`LICENSE-DATA.md`), and its data register
  (`cwplans/data-register.json`, `DATA-REGISTER.md`) has no entry for `docklands/model-layers/`. So the files are
  **not copied** into `lucidleangoose/public/`. The page reads them from the same host: the preset URL is
  `/londat/docklands/model-layers/proposals.json`, which on GitHub Pages is
  https://danbri.github.io/londat/docklands/model-layers/proposals.json, the same origin as
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/ (londat's Pages workflow publishes the whole
  repository less `third_party/`). Not verified live from this container: danbri.github.io is not reachable here.
- The credit line says "Licence: not stated" until the owner records one.

### Measured in a browser (this container, 2026-12-14)

`vite build` into a scratch folder (not `app/`), `python3 -m http.server`, links `londat -> /home/user/londat` and
`tiles -> /home/user/moglob`, Chromium 1243 headless shell with WebGPU on Dawn's SwiftShader adapter
(`--enable-unsafe-webgpu --use-vulkan=swiftshader --use-angle=swiftshader --enable-unsafe-swiftshader`), page
`?offscreen#moglob?view=aerial&tiles=/tiles/&dem=/londat/cwplans/docklands/data/world-base/`, 960 x 600, labels on,
`go_to` to the proposal (range 950 m, heading 35°, pitch 9°), 60 s of streaming, then `set_time`:

| `set_time` | Result | Image |
| --- | --- | --- |
| `2026-12-14T12:00Z` | sun 15.26° up, azimuth 181.25°, look day; proposal shown (`shown_now` 1) | ![Day](img/moglob-proposal-day-20261214.jpg) |
| `2026-12-14T21:00` (wall clock of London, GMT) | sun -46.23°, azimuth 293.33°, look night; proposal shown | ![Night](img/moglob-proposal-night-20261214.jpg) |
| `2025-06-01T12:00Z` | sun 60.62° up, look day; proposal hidden (before 2026), its pin and credit line gone | ![2025](img/moglob-proposal-2025-20261214.jpg) |

- The glTF model loaded (`models_loaded` 1) at the site west of the Canary Wharf towers; the pin reads
  "proposal · JPMorgan Riverside South (proposed) / Indicative geometry, not measured or approved"; the credit line
  at the bottom left reads "PROPOSAL: JPMorgan Riverside South (proposed) · Proposed buildings (hosted models)
  (proposal). Indicative geometry, not measured or approved. Model: Moglob procedural proposal export
  (danbri/londat), estimated from published images. Licence: not stated."
- `describe_view` (day): "In Moglob (London), Aerial view, at 2026-12-14T12:00:00Z (sun 15° up, by day). ... Place
  layers: proposal: JPMorgan Riverside South (proposed) ahead, 975 m (Indicative geometry, not measured or
  approved)." In 2025 the "Place layers" sentence is absent.
- `set_layer {id: "riverside-south", on: false}` turned it off; `set_time` with `geologic` was refused with its reason.
- No page errors, no console errors, and no request left the page's origin (all requests logged).
- Rendering is Dawn SwiftShader at "Lite" resolution, 0.3 to 0.5 frames a second; not a picture of real-device
  quality. Images: 960 x 600, JPG quality 82.

Tests (Node 22, `node --test --experimental-test-isolation=none tests/*.test.js`): 579 tests, 571 pass, 0 fail, 8
skipped (GPU tests that need `MERIDIAN_WEBGPU=1`). New: `tests/time-systems.test.js` (6), `tests/place-layers.test.js`
(8; one reads the real londat manifest when a checkout is beside this one), `tests/webmcp-world.test.js` (set_time
cases added). `@xmldom/xmldom` is a new dev dependency: Node has no DOMParser for the KML tests.

## 5. Not done, not verified

- The sky and the light do not follow the sun position: `set_time` changes the look (day or night) only. The sun
  direction of the sky (`preset.sun`) is the world's fixed one.
- Dusk: the London and Moglob worlds have no dusk look; twilight shows as day.
- Moglob's `set_time_zone` and `get_time_zone`; a `?t=` route parameter; the clock in the share link.
- The proposal model at night was a dark shape. Since 2026-12-14 (late) it has lit windows at night: a window grid
  in model metres that follows the sun at the model ([sun-sky-20261214.md](sun-sky-20261214.md) section 6). Moglob's
  rule for its "Facade detail" mesh (shown only within 3 km) is not ported.
- KML: styles (colours, icons, widths), KMZ, NetworkLink, extruded walls, the draped polygon fill of Moglob; lines
  and outlines are flat ribbons 4 m wide, 1.5 m above the ground; points without a model are posts 30 m tall.
- JSON-LD: only WGS 84 geometry is drawn; National Grid items are dropped (crs.js can convert them; not wired yet).
  `memory` and `existing` items have no special drawing.
- Steps 3 (feeds, W3C LWS pods after a tap), 4 (`titan-utc`, `titan-settler`) and 5 (`geologic`).
- On a headset (XR) the pins are not drawn; the credit line is a page element.
