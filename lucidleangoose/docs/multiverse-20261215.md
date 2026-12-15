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
